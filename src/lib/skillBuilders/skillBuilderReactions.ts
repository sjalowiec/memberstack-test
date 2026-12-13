/**
 * Skill Builder practice reactions — client helpers.
 *
 * Mirrors Tip of the Week: localStorage keeps one choice per Skill Builder;
 * Netlify Blobs upserts by skillBuilderId + visitorId so a changed choice
 * replaces the previous record instead of counting twice.
 *
 * "I need more help" also creates a Contact Message. Reaction totals stay here.
 */
import { isMemberstackLoggedInPayload } from "../patterns/memberstackMember";
import { getTipVisitorId } from "../tipOfTheWeekReactions";
import {
  SKILL_BUILDER_FEEDBACK_SAVE_ERROR,
  SKILL_BUILDER_FEEDBACK_THANKS,
  SKILL_BUILDER_HELP_ENDPOINT,
  SKILL_BUILDER_REACTION_CONTENT_TYPE,
  SKILL_BUILDER_REACTIONS,
  isSkillBuilderReactionId,
  type SkillBuilderReactionId,
} from "./skillBuilderFeedback";
import { SKILL_BUILDER_MEMBER_BODY_MOUNTED_EVENT } from "./skillBuilderMemberGate";
import { ensureTurnstileWidget, whenTurnstileReady } from "../../scripts/turnstile";

export const SKILL_BUILDER_REACTION_ENDPOINT = "/.netlify/functions/log-skill-builder-reaction";
export { SKILL_BUILDER_HELP_ENDPOINT };

export { SKILL_BUILDER_REACTIONS, isSkillBuilderReactionId };
export type { SkillBuilderReactionId };

export function skillBuilderReactionStorageKey(skillBuilderId: string): string {
  return `kin_sb_reaction_${String(skillBuilderId || "").trim()}`;
}

export function readStoredSkillBuilderReaction(
  skillBuilderId: string,
  storage: Pick<Storage, "getItem"> | null = typeof localStorage !== "undefined"
    ? localStorage
    : null,
): SkillBuilderReactionId | null {
  if (!storage) return null;
  try {
    const raw = storage.getItem(skillBuilderReactionStorageKey(skillBuilderId));
    return isSkillBuilderReactionId(raw) ? raw : null;
  } catch {
    return null;
  }
}

export function writeStoredSkillBuilderReaction(
  skillBuilderId: string,
  reaction: SkillBuilderReactionId,
  storage: Pick<Storage, "setItem"> | null = typeof localStorage !== "undefined"
    ? localStorage
    : null,
): void {
  if (!storage) return;
  try {
    storage.setItem(skillBuilderReactionStorageKey(skillBuilderId), reaction);
  } catch {
    /* ignore quota / private mode */
  }
}

export type SkillBuilderReactionButtonEl = {
  getAttribute: (name: string) => string | null;
  setAttribute: (name: string, value: string) => void;
  classList: { add: (c: string) => void; remove: (c: string) => void };
};

export type SkillBuilderReactionStatusEl = {
  hidden: boolean;
  textContent: string | null;
  setAttribute: (name: string, value: string) => void;
  removeAttribute: (name: string) => void;
};

export type SkillBuilderReactionHelpEl = {
  hidden: boolean;
};

export type SkillBuilderReactionDomRoot = {
  querySelectorAll: (selectors: string) => ArrayLike<SkillBuilderReactionButtonEl>;
  querySelector: (selectors: string) => SkillBuilderReactionStatusEl | SkillBuilderReactionHelpEl | null;
};

function setStatus(
  status: SkillBuilderReactionStatusEl | null,
  message: string,
  kind: "success" | "error" | "polite",
): void {
  if (!status) return;
  status.hidden = false;
  status.textContent = message;
  if (kind === "error") {
    status.setAttribute("role", "alert");
    status.setAttribute("aria-live", "assertive");
  } else {
    status.removeAttribute("role");
    status.setAttribute("aria-live", "polite");
  }
}

function setHelpVisible(root: SkillBuilderReactionDomRoot, visible: boolean): void {
  const help = root.querySelector("[data-sb-feedback-help]");
  if (help && "hidden" in help) {
    (help as SkillBuilderReactionHelpEl).hidden = !visible;
  }
}

/**
 * Apply selected state. Labels (not emoji) communicate the choice.
 * Only one reaction is active at a time.
 */
export function applySkillBuilderReactionSelection(
  root: SkillBuilderReactionDomRoot,
  reactionId: SkillBuilderReactionId,
): void {
  const buttons = Array.from(root.querySelectorAll("[data-sb-feedback-reaction]"));
  for (const btn of buttons) {
    const id = btn.getAttribute("data-sb-feedback-reaction");
    const selected = id === reactionId;
    if (selected) {
      btn.classList.add("is-selected");
      btn.setAttribute("aria-pressed", "true");
    } else {
      btn.classList.remove("is-selected");
      btn.setAttribute("aria-pressed", "false");
    }
  }
  setHelpVisible(root, reactionId === "need_help");
}

export async function persistSkillBuilderReaction(input: {
  skillBuilderId: string;
  reaction: SkillBuilderReactionId;
  fetchImpl?: typeof fetch;
  storage?: Pick<Storage, "getItem" | "setItem"> | null;
}): Promise<boolean> {
  try {
    const fetchImpl = input.fetchImpl ?? (typeof fetch === "function" ? fetch : undefined);
    if (!fetchImpl) return false;

    const storage =
      input.storage !== undefined
        ? input.storage
        : typeof localStorage !== "undefined"
          ? localStorage
          : null;
    const visitorId = getTipVisitorId(storage);

    const payload: Record<string, unknown> = {
      contentType: SKILL_BUILDER_REACTION_CONTENT_TYPE,
      skillBuilderId: input.skillBuilderId,
      reaction: input.reaction,
      createdAt: new Date().toISOString(),
      sourcePage: typeof window !== "undefined" ? window.location?.pathname : "",
    };
    if (visitorId) payload.visitorId = visitorId;

    try {
      const auth = (window as unknown as { __KBM_AUTH?: { memberId?: string | null } }).__KBM_AUTH;
      const memberId = auth?.memberId;
      if (typeof memberId === "string" && memberId) payload.memberId = memberId;
    } catch {
      /* optional */
    }

    const res = await fetchImpl(SKILL_BUILDER_REACTION_ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      keepalive: true,
    });
    return Boolean(res && res.ok);
  } catch {
    return false;
  }
}

export async function selectSkillBuilderReaction(
  root: SkillBuilderReactionDomRoot,
  skillBuilderId: string,
  reactionId: SkillBuilderReactionId,
  options?: {
    storage?: Pick<Storage, "getItem" | "setItem"> | null;
    fetchImpl?: typeof fetch;
    skipPersist?: boolean;
  },
): Promise<void> {
  const storage =
    options?.storage !== undefined
      ? options.storage
      : typeof localStorage !== "undefined"
        ? localStorage
        : null;

  applySkillBuilderReactionSelection(root, reactionId);
  writeStoredSkillBuilderReaction(skillBuilderId, reactionId, storage);

  const status = root.querySelector("[data-sb-feedback-status]") as SkillBuilderReactionStatusEl | null;

  if (options?.skipPersist) {
    setStatus(status, SKILL_BUILDER_FEEDBACK_THANKS, "success");
    return;
  }

  const saved = await persistSkillBuilderReaction({
    skillBuilderId,
    reaction: reactionId,
    fetchImpl: options?.fetchImpl,
    storage,
  });
  setStatus(
    status,
    saved ? SKILL_BUILDER_FEEDBACK_THANKS : SKILL_BUILDER_FEEDBACK_SAVE_ERROR,
    saved ? "success" : "error",
  );
}

export function hydrateSkillBuilderReactions(
  root: SkillBuilderReactionDomRoot,
  skillBuilderId: string,
  storage: Pick<Storage, "getItem" | "setItem"> | null = typeof localStorage !== "undefined"
    ? localStorage
    : null,
): SkillBuilderReactionId | null {
  const existing = readStoredSkillBuilderReaction(skillBuilderId, storage);
  if (existing) {
    applySkillBuilderReactionSelection(root, existing);
    const status = root.querySelector("[data-sb-feedback-status]") as SkillBuilderReactionStatusEl | null;
    setStatus(status, SKILL_BUILDER_FEEDBACK_THANKS, "polite");
  }
  return existing;
}

const MEMBERSTACK_READY_WAIT_MS = 4000;
const SESSION_RETRY_MS = 150;
const SESSION_RETRIES = 8;

export type SkillBuilderHelpSession = {
  signedIn: boolean;
  token: string | null;
};

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Memberstack often is not on the page when the help form first runs.
 * An empty member read before onReady is still loading, not a signed-out visitor.
 */
async function waitForSkillBuilderMemberstack(): Promise<Window["$memberstackDom"] | null> {
  if (typeof window === "undefined") return null;
  const started = Date.now();
  while (Date.now() - started <= MEMBERSTACK_READY_WAIT_MS) {
    const memberstack = window.$memberstackDom;
    if (memberstack?.getMemberCookie || memberstack?.getCurrentMember || memberstack?.getAppAndMember) {
      if (memberstack.onReady) {
        await Promise.race([
          Promise.resolve(memberstack.onReady).catch(() => undefined),
          sleep(MEMBERSTACK_READY_WAIT_MS),
        ]);
      }
      return window.$memberstackDom ?? memberstack;
    }
    await sleep(SESSION_RETRY_MS);
  }
  return window.$memberstackDom ?? null;
}

async function memberstackLooksSignedIn(memberstack: Window["$memberstackDom"] | null): Promise<boolean> {
  const read = memberstack?.getAppAndMember ?? memberstack?.getCurrentMember;
  if (!read) return false;
  try {
    return isMemberstackLoggedInPayload(await read.call(memberstack));
  } catch {
    return false;
  }
}

/**
 * Signed-in members are identified from the Memberstack session, not from a
 * typed email. The cookie can arrive after getCurrentMember, so keep reading it.
 */
export async function readSkillBuilderHelpSession(): Promise<SkillBuilderHelpSession> {
  if (typeof window === "undefined") return { signedIn: false, token: null };
  try {
    const memberstack = await waitForSkillBuilderMemberstack();
    let signedIn = false;
    const memberApi = Boolean(memberstack?.getAppAndMember || memberstack?.getCurrentMember);
    for (let attempt = 0; attempt < SESSION_RETRIES; attempt += 1) {
      const token = await memberstack?.getMemberCookie?.();
      if (typeof token === "string" && token.trim()) {
        return { signedIn: true, token: token.trim() };
      }
      if (attempt === 0 || attempt === 3 || attempt === SESSION_RETRIES - 1) {
        signedIn = (await memberstackLooksSignedIn(memberstack)) || signedIn;
      }
      if (!signedIn && memberstack && !memberApi && attempt >= 1) {
        return { signedIn: false, token: null };
      }
      if (!signedIn && memberApi && attempt >= 2) {
        signedIn = await memberstackLooksSignedIn(memberstack);
        if (!signedIn) return { signedIn: false, token: null };
      }
      if (signedIn && attempt >= SESSION_RETRIES - 1) {
        return { signedIn: true, token: null };
      }
      if (attempt < SESSION_RETRIES - 1) await sleep(SESSION_RETRY_MS);
    }
    return { signedIn, token: null };
  } catch {
    return { signedIn: false, token: null };
  }
}

export async function readSkillBuilderSessionToken(): Promise<string | null> {
  return (await readSkillBuilderHelpSession()).token;
}

function helpStatus(root: ParentNode): HTMLElement | null {
  return root.querySelector<HTMLElement>("[data-sb-feedback-help-status]");
}

function setHelpStatus(root: ParentNode, message: string, isError = false): void {
  const status = helpStatus(root);
  if (!status) return;
  status.hidden = false;
  status.textContent = message;
  if (isError) status.setAttribute("role", "alert");
  else status.removeAttribute("role");
}

function showAnonymousHelpFields(root: ParentNode, anonymous: boolean): void {
  const email = root.querySelector<HTMLElement>("[data-sb-feedback-email-wrap]");
  if (email) email.hidden = !anonymous;
  const input = root.querySelector<HTMLInputElement>("[data-sb-feedback-email]");
  if (input) {
    input.hidden = !anonymous;
    input.required = anonymous;
    if (!anonymous) input.value = "";
  }
  const turnstile = root.querySelector<HTMLElement>("[data-sb-turnstile]");
  if (!turnstile) return;
  turnstile.hidden = !anonymous;
  if (anonymous) {
    whenTurnstileReady(() => {
      ensureTurnstileWidget(turnstile);
    });
  }
}

/** Hide or show the email field if the member signs in or out while the form is open. */
function watchSkillBuilderHelpAuth(root: HTMLElement): void {
  if (root.dataset.sbHelpAuthWatch === "true" || typeof window === "undefined") return;
  const memberstack = window.$memberstackDom;
  if (!memberstack?.on) return;
  root.dataset.sbHelpAuthWatch = "true";
  const apply = () => {
    void readSkillBuilderHelpSession().then((session) => {
      showAnonymousHelpFields(root, !session.signedIn);
    });
  };
  memberstack.on("member.login", apply);
  memberstack.on("member.logout", apply);
}

function turnstileToken(root: ParentNode): string {
  const slot = root.querySelector("[data-sb-turnstile]");
  const field = slot?.querySelector<HTMLInputElement | HTMLTextAreaElement>(
    "textarea[name='cf-turnstile-response'], input[name='cf-turnstile-response']",
  );
  return field?.value?.trim() || "";
}

async function postSkillBuilderHelp(
  root: ParentNode,
  skillBuilderId: string,
  body: Record<string, unknown>,
  token: string | null,
  fetchImpl?: typeof fetch,
): Promise<boolean> {
  const fetchFn = fetchImpl ?? fetch;
  const headers: Record<string, string> = { "Content-Type": "application/json" };
  if (token) headers.Authorization = `Bearer ${token}`;
  try {
    const response = await fetchFn(SKILL_BUILDER_HELP_ENDPOINT, {
      method: "POST",
      headers,
      body: JSON.stringify({
        skillBuilderId,
        pagePath: typeof window !== "undefined" ? window.location.pathname : "",
        ...body,
      }),
    });
    const payload = (await response.json().catch(() => null)) as {
      ok?: boolean;
      alreadyNotified?: boolean;
      detailsSaved?: boolean;
      error?: string;
    } | null;
    if (!response.ok || !payload?.ok) {
      setHelpStatus(root, payload?.error || "We couldn’t send that to Sue. Please try again.", true);
      return false;
    }
    if (payload.detailsSaved) {
      setHelpStatus(root, "Sue has your details.");
      return true;
    }
    setHelpStatus(
      root,
      payload.alreadyNotified ? "Sue already has this request." : "Sue has been notified.",
    );
    return true;
  } catch {
    setHelpStatus(root, "We couldn’t send that to Sue. Please try again.", true);
    return false;
  }
}

/** Signed-in knitters notify Sue when they choose help. Anonymous visitors enter an email first. */
export async function prepareSkillBuilderHelpPanel(
  root: HTMLElement,
  skillBuilderId: string,
  options: { notify: boolean; fetchImpl?: typeof fetch } = { notify: false },
): Promise<void> {
  const session = await readSkillBuilderHelpSession();
  showAnonymousHelpFields(root, !session.signedIn);
  watchSkillBuilderHelpAuth(root);
  if (!options.notify || !session.signedIn || !session.token) return;
  if (root.dataset.sbHelpNotified === "true" || root.dataset.sbHelpNotifying === "true") return;
  root.dataset.sbHelpNotifying = "true";
  setHelpStatus(root, "Notifying Sue…");
  const notified = await postSkillBuilderHelp(
    root,
    skillBuilderId,
    { action: "notify" },
    session.token,
    options.fetchImpl,
  );
  delete root.dataset.sbHelpNotifying;
  if (notified) root.dataset.sbHelpNotified = "true";
}

export async function submitSkillBuilderHelpDetails(
  root: HTMLElement,
  skillBuilderId: string,
  options: { fetchImpl?: typeof fetch } = {},
): Promise<void> {
  const honeypot = root.querySelector<HTMLInputElement>("[data-sb-feedback-honeypot]")?.value || "";
  const details = root.querySelector<HTMLTextAreaElement>("[data-sb-feedback-details]")?.value || "";
  const email = root.querySelector<HTMLInputElement>("[data-sb-feedback-email]")?.value || "";
  const session = await readSkillBuilderHelpSession();
  showAnonymousHelpFields(root, !session.signedIn);
  if (!session.signedIn && !email.trim()) {
    setHelpStatus(root, "Email is required.", true);
    return;
  }
  if (session.signedIn && !session.token) {
    setHelpStatus(root, "Please wait a moment and try again.", true);
    return;
  }
  const token = session.signedIn ? session.token : null;
  if (session.signedIn && !details.trim()) {
    if (root.dataset.sbHelpNotified === "true") {
      setHelpStatus(root, "Add a note if you want Sue to know where you got stuck.");
      return;
    }
    setHelpStatus(root, "Notifying Sue…");
    const notified = await postSkillBuilderHelp(
      root,
      skillBuilderId,
      { action: "notify" },
      token,
      options.fetchImpl,
    );
    if (notified) root.dataset.sbHelpNotified = "true";
    return;
  }
  setHelpStatus(root, "Sending to Sue…");
  await postSkillBuilderHelp(
    root,
    skillBuilderId,
    {
      action: "details",
      details,
      email: session.signedIn ? undefined : email,
      turnstileToken: session.signedIn ? undefined : turnstileToken(root),
      botField: honeypot,
    },
    token,
    options.fetchImpl,
  );
}

function bindSkillBuilderFeedbackRoot(root: HTMLElement): void {
  if (root.dataset.sbFeedbackBound === "true") return;
  const skillBuilderId = root.getAttribute("data-sb-feedback-id")?.trim() || "";
  if (!skillBuilderId) return;
  root.dataset.sbFeedbackBound = "true";

  const restored = hydrateSkillBuilderReactions(root, skillBuilderId);
  if (restored === "need_help") {
    void prepareSkillBuilderHelpPanel(root, skillBuilderId, { notify: false });
  }

  root.querySelectorAll<HTMLButtonElement>("[data-sb-feedback-reaction]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const reaction = btn.getAttribute("data-sb-feedback-reaction");
      if (!isSkillBuilderReactionId(reaction)) return;
      void (async () => {
        await selectSkillBuilderReaction(root, skillBuilderId, reaction);
        if (reaction === "need_help") {
          await prepareSkillBuilderHelpPanel(root, skillBuilderId, { notify: true });
        }
      })();
    });
  });

  root.querySelector<HTMLButtonElement>("[data-sb-feedback-send]")?.addEventListener("click", () => {
    void submitSkillBuilderHelpDetails(root, skillBuilderId);
  });
}

/** Hydrate every feedback block currently in the live DOM (idempotent). */
export function bootSkillBuilderFeedback(root: ParentNode = document): void {
  root.querySelectorAll<HTMLElement>("[data-sb-feedback]").forEach((el) => {
    bindSkillBuilderFeedbackRoot(el);
  });
}

let pageBootBound = false;

/** Bind once per page; re-run after member-gated markup is mounted. */
export function bindSkillBuilderFeedbackPage(): void {
  bootSkillBuilderFeedback();
  if (pageBootBound) return;
  pageBootBound = true;
  window.addEventListener(SKILL_BUILDER_MEMBER_BODY_MOUNTED_EVENT, () => {
    bootSkillBuilderFeedback();
  });
}

export function resetSkillBuilderFeedbackPageBindForTests(): void {
  pageBootBound = false;
}
