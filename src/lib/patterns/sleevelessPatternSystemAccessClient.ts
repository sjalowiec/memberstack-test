/**
 * Memberstack-backed resolver for {@link SleevelessUserAccess}.
 *
 * Per-system free claims are stored on Memberstack member JSON (`getMemberJSON` /
 * `updateMemberJSON`) — account-tied, not localStorage.
 */
import {
  getActivePlanIds,
  hasMemberAccess,
  rememberedComplimentaryThroughYmdForMember,
  rememberedLegacyPaidThroughYmdForMember,
} from "../memberAccess";
import {
  invalidateVerifiedMemberAccess,
  resolveVerifiedMemberAccess,
} from "../memberAccessClient";
import { memberIdFromMemberstackPayload } from "./memberstackMember";
import { isSharedMemberstackPayloadResolved } from "../sharedMemberAccessPublish";
import { logPatternEditGateDebug } from "./patternEditGateDebug";
import { waitForMemberstackDom, waitForMemberstackReady } from "./sleevelessPatternLoginGate";
import {
  mergeFreeClaimForSystemIntoMemberJson,
  mergeAllFreeClaimsResetIntoMemberJson,
  readFreeClaimsBySystemFromMemberJson,
} from "./patternSystemFreeClaim";
import type { PatternSystemId } from "./patternSystemId";
import {
  isLocalPatternTestingEnabled,
  localPatternTestingAccess,
} from "./localPatternTesting";
import {
  isHostedMeasurementCopyDevTesting,
  isHostedSetInSleeveDevTesting,
  setInSleeveDevTestingAccess,
} from "./setInSleeveDevTesting";
import {
  computeHasSystemAccessFlag,
  LOGGED_OUT_SLEEVELESS_ACCESS,
  readSleevelessSystemUnlockFromMemberJson,
  type SleevelessUserAccess,
} from "./sleevelessPatternSystemAccess";

type MemberstackDom = NonNullable<Window["$memberstackDom"]>;

export type SleevelessAccessSource =
  | "memberstack-plan"
  | "free"
  | "logged-out"
  | "local-pattern-testing"
  | "set-in-sleeve-dev-testing";

export interface SleevelessAccessDebug {
  source: SleevelessAccessSource;
  loggedIn: boolean;
  hasSystemAccess: boolean;
  freeClaimsBySystem: SleevelessUserAccess["freeClaimsBySystem"];
  memberId?: string;
  planIds: string[];
  unlockedViaJson: boolean;
  reason?: string;
  at: number;
}

declare global {
  interface Window {
    __KBM_SLEEVELESS_ACCESS__?: SleevelessUserAccess;
    __KBM_SLEEVELESS_ACCESS_PROMISE__?: Promise<SleevelessUserAccess>;
    __KBM_SLEEVELESS_ACCESS_DEBUG__?: SleevelessAccessDebug;
  }
}

function recordAccessDebug(debug: SleevelessAccessDebug): void {
  if (typeof window === "undefined") return;
  if (!import.meta.env?.DEV) return;
  window.__KBM_SLEEVELESS_ACCESS_DEBUG__ = debug;
}

export function getSleevelessAccessDebug(): SleevelessAccessDebug | null {
  if (typeof window === "undefined") return null;
  return window.__KBM_SLEEVELESS_ACCESS_DEBUG__ ?? null;
}

function asRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};
}

async function readMemberJson(ms: MemberstackDom): Promise<unknown> {
  if (typeof ms.getMemberJSON !== "function") return {};
  try {
    const res = await ms.getMemberJSON();
    const root = asRecord(res);
    return root.data !== undefined ? root.data : res;
  } catch {
    return {};
  }
}

function loggedOutAccessSnapshot(reason: string): SleevelessUserAccess {
  recordAccessDebug({
    source: "logged-out",
    loggedIn: false,
    hasSystemAccess: false,
    freeClaimsBySystem: {},
    planIds: [],
    unlockedViaJson: false,
    reason,
    at: Date.now(),
  });
  return LOGGED_OUT_SLEEVELESS_ACCESS;
}

function resolveAccessSource(memberPayload: unknown): SleevelessAccessSource {
  return hasMemberAccess(memberPayload) ? "memberstack-plan" : "free";
}

/**
 * Header membership uses `getAppAndMember()` and treats a null payload as still loading.
 * `getCurrentMember()` can return a logged-out payload before that session is restored, and
 * `member.login` does not fire on a reload, so the pattern gate would stay on Log In.
 * Prefer the same app-and-member read, and keep reading until the payload is settled.
 */
export async function readSettledMemberstackPayload(
  ms: MemberstackDom,
  options: { attempts?: number; intervalMs?: number } = {},
): Promise<unknown> {
  const attempts = options.attempts ?? 30;
  const intervalMs = options.intervalMs ?? 200;
  const readMember = ms.getAppAndMember ?? ms.getCurrentMember;
  let last: unknown = null;
  if (typeof readMember !== "function") return last;

  let sessionReady = !ms.onReady || typeof (ms.onReady as Promise<unknown>).then !== "function";
  if (!sessionReady) {
    void Promise.resolve(ms.onReady)
      .then(() => {
        sessionReady = true;
      })
      .catch(() => {
        sessionReady = true;
      });
  }

  for (let i = 0; i < attempts; i++) {
    try {
      last = await readMember.call(ms);
    } catch {
      last = null;
    }
    if (isSharedMemberstackPayloadResolved(last, sessionReady)) return last;
    if (i < attempts - 1) {
      await new Promise((resolve) => setTimeout(resolve, intervalMs));
    }
  }
  return last;
}

async function resolveMemberstackAccess(ms: MemberstackDom): Promise<SleevelessUserAccess | null> {
  // Shared verification: the same settled app-and-member read as
  // readSettledMemberstackPayload, plus Watson dates once per page and a
  // distinct error result when membership cannot be confirmed.
  const verified = await resolveVerifiedMemberAccess();
  let memberPayload: unknown;
  if (verified.status === "verified") {
    memberPayload = verified.payload;
  } else {
    // Unconfirmed: keep the logged-in identity but no access (fail closed), and
    // do not cache it so the next read retries.
    lastResolveUnverified = true;
    if (verified.payload === undefined) return null;
    memberPayload = verified.payload;
  }
  const memberId = memberIdFromMemberstackPayload(memberPayload);
  if (!memberId) return null;

  const activePlanIds = getActivePlanIds(memberPayload);
  const memberJson = await readMemberJson(ms);
  // Historical JSON unlock / free-claim metadata — read for admin/debug only; never grants access.
  const sleevelessUnlockedViaJson = readSleevelessSystemUnlockFromMemberJson(memberJson);
  const freeClaimsBySystem = readFreeClaimsBySystemFromMemberJson(memberJson);
  const legacyPaidThroughYmd = rememberedLegacyPaidThroughYmdForMember(memberId) ?? null;
  const complimentaryThroughYmd = rememberedComplimentaryThroughYmdForMember(memberId);

  const base = {
    loggedIn: true as const,
    memberId,
    activePlanIds,
    sleevelessUnlockedViaJson,
    freeClaimsBySystem,
    legacyPaidThroughYmd,
    ...(complimentaryThroughYmd !== undefined ? { complimentaryThroughYmd } : {}),
  };
  const hasSystemAccess = computeHasSystemAccessFlag(base);

  recordAccessDebug({
    source: resolveAccessSource(memberPayload),
    loggedIn: true,
    hasSystemAccess,
    freeClaimsBySystem,
    memberId,
    planIds: [...activePlanIds],
    unlockedViaJson: sleevelessUnlockedViaJson,
    at: Date.now(),
  });

  return {
    ...base,
    hasSystemAccess,
  };
}

/** Set when membership could not be verified; that snapshot is not cached. */
let lastResolveUnverified = false;

async function resolveAccessUncached(): Promise<SleevelessUserAccess> {
  if (isLocalPatternTestingEnabled()) {
    const access = localPatternTestingAccess();
    recordAccessDebug({
      source: "local-pattern-testing",
      loggedIn: access.loggedIn,
      hasSystemAccess: access.hasSystemAccess,
      freeClaimsBySystem: access.freeClaimsBySystem,
      memberId: access.memberId,
      planIds: [],
      unlockedViaJson: false,
      reason: "local-pattern-testing",
      at: Date.now(),
    });
    return access;
  }

  if (isHostedSetInSleeveDevTesting() || isHostedMeasurementCopyDevTesting()) {
    const access = setInSleeveDevTestingAccess();
    recordAccessDebug({
      source: "set-in-sleeve-dev-testing",
      loggedIn: access.loggedIn,
      hasSystemAccess: access.hasSystemAccess,
      freeClaimsBySystem: access.freeClaimsBySystem,
      memberId: access.memberId,
      planIds: [],
      unlockedViaJson: false,
      reason: "set-in-sleeve-dev-testing",
      at: Date.now(),
    });
    return access;
  }

  if (typeof window === "undefined") return LOGGED_OUT_SLEEVELESS_ACCESS;
  lastResolveUnverified = false;

  // Wait for Memberstack before resolving so a real session is not mis-read as logged-out.
  await waitForMemberstackDom();

  const ms = window.$memberstackDom;
  if (ms?.getCurrentMember || ms?.getAppAndMember) {
    // Also wait for the session to be RESTORED (not just the method to exist) so a member
    // returning right after a login reload — when `member.login` does not fire — is not read as
    // logged-out and cached that way.
    await waitForMemberstackReady(ms);
    const memberAccess = await resolveMemberstackAccess(ms);
    if (memberAccess) return memberAccess;
  }

  // No localhost/dev bypass: pattern access always requires active membership.
  if (!ms?.getCurrentMember && !ms?.getAppAndMember) {
    return loggedOutAccessSnapshot("memberstack-dom-unavailable");
  }
  return loggedOutAccessSnapshot("no-member-id");
}

export function resolveSleevelessUserAccessSnapshot(): Promise<SleevelessUserAccess> {
  return resolveAccessUncached();
}

export function resolveSleevelessUserAccess(): Promise<SleevelessUserAccess> {
  if (typeof window === "undefined") return resolveAccessUncached();
  if (!window.__KBM_SLEEVELESS_ACCESS_PROMISE__) {
    const pending = resolveAccessUncached().then((access) => {
      if (window.__KBM_SLEEVELESS_ACCESS_PROMISE__ !== pending) return access;
      if (lastResolveUnverified) {
        // Verification failed (not a confirmed result): let the next caller retry.
        window.__KBM_SLEEVELESS_ACCESS_PROMISE__ = undefined;
        return access;
      }
      window.__KBM_SLEEVELESS_ACCESS__ = access;
      return access;
    });
    window.__KBM_SLEEVELESS_ACCESS_PROMISE__ = pending;
    wireMemberstackAccessCacheInvalidation();
  }
  return window.__KBM_SLEEVELESS_ACCESS_PROMISE__;
}

let memberstackAccessInvalidationWired = false;

function wireMemberstackAccessCacheInvalidation(): void {
  if (memberstackAccessInvalidationWired || typeof window === "undefined") return;
  memberstackAccessInvalidationWired = true;

  const rebind = (): void => {
    invalidateVerifiedMemberAccess();
    invalidateSleevelessUserAccessCache();
    logPatternEditGateDebug("access-cache.invalidated", {
      extra: { reason: "memberstack-auth-change" },
    });
  };

  void waitForMemberstackDom().then(() => {
    const ms = window.$memberstackDom;
    if (ms && typeof ms.on === "function") {
      ms.on("member.login", rebind);
      ms.on("member.logout", rebind);
    }
  });
}

export function getCachedSleevelessUserAccess(): SleevelessUserAccess | null {
  if (typeof window === "undefined") return null;
  return window.__KBM_SLEEVELESS_ACCESS__ ?? null;
}

export function invalidateSleevelessUserAccessCache(): void {
  if (typeof window === "undefined") return;
  window.__KBM_SLEEVELESS_ACCESS__ = undefined;
  window.__KBM_SLEEVELESS_ACCESS_PROMISE__ = undefined;
}

/**
 * Records that the account has used its one-time free pattern allowance for a pattern system.
 * Updates the local cache.
 */
export async function markFreePatternClaimedForSystem(
  systemId: PatternSystemId,
  patternId: string,
): Promise<boolean> {
  if (typeof window === "undefined") return false;
  const ms = window.$memberstackDom;
  if (!ms || typeof ms.getMemberJSON !== "function" || typeof ms.updateMemberJSON !== "function") {
    return false;
  }

  try {
    const current = await readMemberJson(ms);
    const merged = mergeFreeClaimForSystemIntoMemberJson(current, systemId, patternId);
    await ms.updateMemberJSON({ json: merged });

    const prev = getCachedSleevelessUserAccess();
    if (prev) {
      const nextClaims = readFreeClaimsBySystemFromMemberJson(merged);
      const next: SleevelessUserAccess = {
        ...prev,
        freeClaimsBySystem: nextClaims,
      };
      window.__KBM_SLEEVELESS_ACCESS__ = next;
      window.__KBM_SLEEVELESS_ACCESS_PROMISE__ = Promise.resolve(next);
    }
    return true;
  } catch {
    return false;
  }
}

/** @deprecated Use {@link markFreePatternClaimedForSystem}. */
export async function markFreeSleevelessPatternClaimed(patternId: string): Promise<boolean> {
  return markFreePatternClaimedForSystem("sleeveless", patternId);
}

export interface ResetFreeSleevelessClaimResult {
  ok: boolean;
  memberId?: string;
  reason?: string;
}

/** ADMIN/SUPPORT ONLY — clears all per-system free claims for the current member. */
export async function resetFreeSleevelessPatternClaimForCurrentMember(): Promise<ResetFreeSleevelessClaimResult> {
  if (typeof window === "undefined") {
    return { ok: false, reason: "no-window" };
  }
  const ms = window.$memberstackDom;
  if (!ms || typeof ms.getMemberJSON !== "function" || typeof ms.updateMemberJSON !== "function") {
    return { ok: false, reason: "memberstack-json-unavailable" };
  }

  let memberId: string | undefined;
  try {
    if (typeof ms.getCurrentMember === "function") {
      memberId = memberIdFromMemberstackPayload(await ms.getCurrentMember());
    }
  } catch {
    memberId = undefined;
  }
  if (!memberId) {
    return { ok: false, reason: "no-member-id" };
  }

  try {
    const current = await readMemberJson(ms);
    const merged = mergeAllFreeClaimsResetIntoMemberJson(current);
    await ms.updateMemberJSON({ json: merged });
    invalidateSleevelessUserAccessCache();
    return { ok: true, memberId };
  } catch {
    return { ok: false, memberId, reason: "update-failed" };
  }
}

export { hasSystemAccessRule as hasSleevelessPatternSystemAccess };
