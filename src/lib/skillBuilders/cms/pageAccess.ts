/**
 * Server-side membership for a Watson Skill Builder page.
 * The lesson is rendered only after a verified Memberstack session has member access.
 * A missing, invalid, or unconfirmed session receives the public preview.
 */
import {
  astroServerAdminEnv,
  requireVerifiedMemberForRequest,
  type RequireAdminResult,
} from "../../admin/requireAdminRequest";
import { evaluateMemberAccessForRecord, type EvaluatedMemberAccess } from "../../memberAccessServer";

type CookieStore = {
  get: (name: string) => { value: string } | undefined;
};

export type SkillBuilderLessonAccess = {
  /** Verified Memberstack session. Dev-only bypass identities do not count. */
  signedIn: boolean;
  /** Active membership. Only then may the lesson be placed in the HTML. */
  hasMemberAccess: boolean;
  /** Signed in, but membership could not be confirmed. The lesson stays withheld. */
  unconfirmed: boolean;
};

const SIGNED_OUT: SkillBuilderLessonAccess = {
  signedIn: false,
  hasMemberAccess: false,
  unconfirmed: false,
};

export type SkillBuilderLessonDelivery = "lesson" | "preview";

/** Staff draft preview and verified members receive the lesson. Everyone else gets the preview. */
export function decideSkillBuilderLessonDelivery(input: {
  staffPreview: boolean;
  hasMemberAccess: boolean;
}): SkillBuilderLessonDelivery {
  if (input.staffPreview || input.hasMemberAccess) return "lesson";
  return "preview";
}

export function applySkillBuilderPageCacheHeaders(headers: Headers): void {
  headers.set("Cache-Control", "private, no-store");
  headers.set("CDN-Cache-Control", "no-store");
  headers.set("Netlify-CDN-Cache-Control", "no-store");
}

type LessonAccessDeps = {
  verify: (
    request: Request,
    cookies?: CookieStore,
  ) => Promise<RequireAdminResult>;
  loadRecord: (memberId: string) => Promise<unknown>;
  evaluate: (record: unknown) => Promise<EvaluatedMemberAccess>;
};

async function defaultLoadRecord(memberId: string): Promise<unknown> {
  const { getMemberstackAdminClientForMemberId } = await import(
    "../../../../netlify/functions/lib/memberstack-admin.js"
  );
  const client = getMemberstackAdminClientForMemberId(memberId, astroServerAdminEnv());
  if (!client?.getMember) {
    throw new Error("Membership lookup is unavailable.");
  }
  return client.getMember(memberId);
}

export async function loadSkillBuilderLessonAccess(
  options: {
    request: Request;
    cookies?: CookieStore;
    /** Debug-only. Must not affect the access decision. */
    collectReason?: (reason: string) => void;
  },
  deps: LessonAccessDeps = {
    verify: requireVerifiedMemberForRequest,
    loadRecord: defaultLoadRecord,
    evaluate: evaluateMemberAccessForRecord,
  },
): Promise<SkillBuilderLessonAccess> {
  const note = (reason: string) => options.collectReason?.(reason);
  let auth: RequireAdminResult;
  try {
    auth = await deps.verify(options.request, options.cookies);
  } catch (error) {
    console.error(
      "[skill-builder] membership verification failed:",
      error instanceof Error ? error.message : "unknown error",
    );
    note("Verification failed before a session could be confirmed.");
    return SIGNED_OUT;
  }

  if (!auth.ok || auth.mode === "dev") {
    note(
      auth.ok
        ? "Dev bypass was ignored."
        : "Session was not verified.",
    );
    return SIGNED_OUT;
  }

  let record: unknown;
  try {
    record = await deps.loadRecord(auth.member.id);
  } catch (error) {
    console.error(
      "[skill-builder] membership lookup failed:",
      error instanceof Error ? error.message : "unknown error",
    );
    note("Session verified. Membership lookup failed.");
    return { signedIn: true, hasMemberAccess: false, unconfirmed: true };
  }

  if (!record || typeof record !== "object") {
    note("Session verified. Membership record was missing.");
    return { signedIn: true, hasMemberAccess: false, unconfirmed: false };
  }

  try {
    const evaluated = await deps.evaluate(record);
    if (evaluated.hasMemberAccess) {
      note("Active membership verified.");
      return { signedIn: true, hasMemberAccess: true, unconfirmed: false };
    }
    if (evaluated.legacyLookupFailed) {
      note("Session verified. Membership could not be confirmed.");
      return { signedIn: true, hasMemberAccess: false, unconfirmed: true };
    }
    note("Session verified. No active membership.");
    return { signedIn: true, hasMemberAccess: false, unconfirmed: false };
  } catch (error) {
    console.error(
      "[skill-builder] membership decision failed:",
      error instanceof Error ? error.message : "unknown error",
    );
    note("Session verified. Membership decision failed.");
    return { signedIn: true, hasMemberAccess: false, unconfirmed: true };
  }
}
