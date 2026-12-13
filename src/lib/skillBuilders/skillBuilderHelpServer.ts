/**
 * Skill Builder "I need more help" → existing Contact Messages + Resend.
 * Member identity comes from a verified Memberstack session, never from the body.
 * Reaction totals are not written here.
 */
import { getStore } from "@netlify/blobs";
import {
  appendContactMessageBody,
  getContactMessageById,
  insertContactMessage,
  updateContactMessageNotification,
} from "../contact/contactMessagesDb";
import {
  buildContactNotificationEmail,
  sendContactNotificationEmail,
} from "../contact/sendContactNotificationEmail";
import { readResendConfig } from "../email/resendConfig";
import {
  emailFromMemberstackMemberRecord,
  getMemberstackAdminClient,
  getMemberstackSecretKey,
  logMemberstackEnvironmentMismatch,
} from "../../../netlify/functions/lib/memberstack-admin.js";
import { verifyTurnstileToken } from "../../../netlify/functions/lib/turnstile.js";
import {
  absoluteSkillBuilderHelpUrl,
  appendSkillBuilderHelpDetails,
  catalogSkillBuilderHelpTarget,
  formatSkillBuilderHelpDate,
  memberNameFromAdminRecord,
  normalizeSkillBuilderHelpDetails,
  normalizeSkillBuilderHelpEmail,
  resolveSkillBuilderHelpTarget,
  skillBuilderHelpIdentityKey,
  skillBuilderHelpMessage,
  skillBuilderHelpNoticeKey,
  skillBuilderHelpPagePath,
  skillBuilderHelpSubject,
  SKILL_BUILDER_HELP_SOURCE,
  SKILL_BUILDER_HELP_STORE,
  type SkillBuilderHelpCmsRecord,
  type SkillBuilderHelpTarget,
} from "./skillBuilderHelp";

const VERIFIED_IDENTITY = "Verified Memberstack session. The member id was not taken from the page.";
const EMAIL_IDENTITY = "Email entered on the page. This visitor was not signed in.";
const BUSY_MS = 30_000;

type HelpNotice = {
  status?: "pending" | "saved";
  contactMessageId?: string;
  notificationSent?: boolean;
  createdAt: string;
  skillBuilderId: string;
};

export type SkillBuilderHelpStore = {
  get(key: string, options: { type: "text" }): Promise<string | null>;
  set(
    key: string,
    value: string,
    options?: { onlyIfNew?: boolean },
  ): Promise<{ modified?: boolean }>;
  delete(key: string): Promise<unknown>;
};

type MemberClient = {
  verifyMemberToken: (token: string) => Promise<{ id?: string } | null>;
  getMember: (id: string) => Promise<Record<string, unknown> | null>;
};

export type SkillBuilderHelpDeps = {
  now?: () => string;
  getClient?: () => MemberClient | null;
  listCms?: () => Promise<SkillBuilderHelpCmsRecord[]>;
  store?: SkillBuilderHelpStore;
  verifyTurnstile?: typeof verifyTurnstileToken;
  insertMessage?: typeof insertContactMessage;
  appendMessage?: typeof appendContactMessageBody;
  getMessage?: typeof getContactMessageById;
  recordNotification?: typeof updateContactMessageNotification;
  sendEmail?: typeof sendContactNotificationEmail;
  rateLimit?: Map<string, { count: number; resetAt: number }>;
};

type Identity =
  | { kind: "member"; id: string; email: string; name: string }
  | { kind: "anonymous"; email: string };

function json(body: Record<string, unknown>, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

function clientIp(req: Request): string {
  return (
    req.headers.get("x-nf-client-connection-ip") ||
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    "unknown"
  );
}

function allowRequest(ip: string, limits: Map<string, { count: number; resetAt: number }>, nowMs: number): boolean {
  const windowMs = 60_000;
  const maxPerWindow = 5;
  const entry = limits.get(ip);
  if (!entry || nowMs > entry.resetAt) {
    limits.set(ip, { count: 1, resetAt: nowMs + windowMs });
    return true;
  }
  entry.count += 1;
  if (entry.count > maxPerWindow) return false;
  return true;
}

function defaultStore(): SkillBuilderHelpStore {
  const store = getStore({ name: SKILL_BUILDER_HELP_STORE, consistency: "strong" });
  return {
    get: (key, options) => store.get(key, options),
    set: (key, value, options) => store.set(key, value, options),
    delete: (key) => store.delete(key),
  };
}

async function defaultListCms(): Promise<SkillBuilderHelpCmsRecord[]> {
  const { listSkillBuilders } = await import("./cms/store");
  const records = await listSkillBuilders();
  return records.map((record) => ({
    reactionId: record.reactionId,
    title: record.title,
    slug: record.slug,
  }));
}

function bearerToken(req: Request): string {
  const header = req.headers.get("authorization") || "";
  const match = header.match(/^Bearer\s+(.+)$/i);
  return match?.[1]?.trim() || "";
}

async function verifiedMember(
  req: Request,
  getClient: () => MemberClient | null,
  checkEnvironment: boolean,
): Promise<
  | { ok: true; member: { id: string; email: string; name: string } }
  | { ok: false; status: number; error: string }
  | { ok: true; member: null }
> {
  const token = bearerToken(req);
  if (!token) return { ok: true, member: null };
  const client = getClient();
  if (!client) {
    return { ok: false, status: 503, error: "Help requests are unavailable right now." };
  }
  let verified: { id?: string } | null;
  try {
    verified = await client.verifyMemberToken(token);
  } catch {
    return { ok: false, status: 401, error: "Invalid or expired session." };
  }
  const id = typeof verified?.id === "string" ? verified.id.trim() : "";
  if (!id) return { ok: false, status: 401, error: "Invalid or expired session." };
  if (
    checkEnvironment &&
    logMemberstackEnvironmentMismatch(id, getMemberstackSecretKey(), "skill-builder-help")
  ) {
    return { ok: false, status: 401, error: "Invalid or expired session." };
  }
  let record: Record<string, unknown> | null;
  try {
    record = await client.getMember(id);
  } catch {
    return { ok: false, status: 503, error: "Help requests are unavailable right now." };
  }
  const email = emailFromMemberstackMemberRecord(record);
  if (!record || !email) {
    return { ok: false, status: 401, error: "Invalid or expired session." };
  }
  return {
    ok: true,
    member: { id, email, name: memberNameFromAdminRecord(record) },
  };
}

function readNotice(raw: string | null): HelpNotice | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as HelpNotice;
    if (!parsed || typeof parsed !== "object" || !parsed.createdAt) return null;
    return parsed;
  } catch {
    return null;
  }
}

async function claimNotice(
  store: SkillBuilderHelpStore,
  key: string,
  skillBuilderId: string,
  now: string,
): Promise<{ kind: "created" } | { kind: "existing"; notice: HelpNotice } | { kind: "busy" }> {
  const pending = JSON.stringify({ status: "pending", createdAt: now, skillBuilderId });
  const write = await store.set(key, pending, { onlyIfNew: true });
  if (write.modified !== false) return { kind: "created" };
  const existing = readNotice(await store.get(key, { type: "text" }));
  if (existing?.contactMessageId) return { kind: "existing", notice: existing };
  const age = Date.now() - Date.parse(existing?.createdAt || "");
  if (existing?.status === "pending" && Number.isFinite(age) && age < BUSY_MS) {
    return { kind: "busy" };
  }
  await store.delete(key);
  const retry = await store.set(key, pending, { onlyIfNew: true });
  if (retry.modified === false) return { kind: "busy" };
  return { kind: "created" };
}

async function saveNotice(
  store: SkillBuilderHelpStore,
  key: string,
  notice: HelpNotice,
): Promise<void> {
  await store.set(key, JSON.stringify(notice));
}

export async function handleSkillBuilderHelpRequest(
  req: Request,
  deps: SkillBuilderHelpDeps = {},
): Promise<Response> {
  if (req.method !== "POST") {
    return json({ ok: false, error: "Method not allowed" }, 405);
  }

  let body: Record<string, unknown>;
  try {
    const parsed = await req.json();
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return json({ ok: false, error: "Help request body required." }, 400);
    }
    body = parsed as Record<string, unknown>;
  } catch {
    return json({ ok: false, error: "Invalid JSON body." }, 400);
  }

  if (typeof body.botField === "string" && body.botField.trim()) {
    return json({ ok: true, alreadyNotified: true });
  }

  const limits = deps.rateLimit ?? defaultRateLimits();
  if (!allowRequest(clientIp(req), limits, Date.now())) {
    return json({ ok: false, error: "Please wait a moment and try again." }, 429);
  }

  const action = body.action === "details" ? "details" : body.action === "notify" ? "notify" : "";
  if (!action) return json({ ok: false, error: "Unknown help request." }, 400);

  const skillBuilderId = typeof body.skillBuilderId === "string" ? body.skillBuilderId.trim() : "";
  if (!skillBuilderId) return json({ ok: false, error: "skillBuilderId is required." }, 400);

  const session = await verifiedMember(
    req,
    deps.getClient ?? (() => getMemberstackAdminClient()),
    deps.getClient == null,
  );
  if (!session.ok) return json({ ok: false, error: session.error }, session.status);

  const details = normalizeSkillBuilderHelpDetails(body.details);
  if (details == null) {
    return json({ ok: false, error: "Please shorten that note and try again." }, 400);
  }

  let identity: Identity;
  if (session.member) {
    identity = { kind: "member", ...session.member };
  } else if (action === "notify") {
    return json({ ok: false, error: "Sign in required." }, 401);
  } else {
    const email = normalizeSkillBuilderHelpEmail(body.email);
    if (!email) return json({ ok: false, error: "Email is required." }, 400);
    const turnstile = await (deps.verifyTurnstile ?? verifyTurnstileToken)(
      typeof body.turnstileToken === "string" ? body.turnstileToken : "",
      clientIp(req),
    );
    if (!turnstile.ok) {
      return json({ ok: false, error: "Please confirm you are not a robot and try again." }, 400);
    }
    identity = { kind: "anonymous", email };
  }

  let target: SkillBuilderHelpTarget | null;
  try {
    target = catalogSkillBuilderHelpTarget(skillBuilderId);
    if (!target) {
      target = await resolveSkillBuilderHelpTarget(skillBuilderId, deps.listCms ?? defaultListCms);
    }
  } catch {
    return json({ ok: false, error: "That Skill Builder could not be checked." }, 503);
  }
  if (!target) return json({ ok: false, error: "That Skill Builder was not found." }, 400);

  const now = (deps.now ?? (() => new Date().toISOString()))();
  const pagePath = skillBuilderHelpPagePath(
    target.path,
    typeof body.pagePath === "string" ? body.pagePath : "",
  );
  const pageUrl = absoluteSkillBuilderHelpUrl(new URL(req.url).origin, pagePath);
  const dateLabel = formatSkillBuilderHelpDate(now);
  const subject = skillBuilderHelpSubject(target.title);
  const name = identity.kind === "member" ? identity.name || identity.email : "Not signed in";
  const identityLabel = identity.kind === "member" ? VERIFIED_IDENTITY : EMAIL_IDENTITY;
  const store = deps.store ?? defaultStore();
  const key = skillBuilderHelpNoticeKey(
    target.id,
    skillBuilderHelpIdentityKey(
      identity.kind === "member" ? { memberId: identity.id } : { email: identity.email },
    ),
  );

  const insertMessage = deps.insertMessage ?? insertContactMessage;
  const appendMessage = deps.appendMessage ?? appendContactMessageBody;
  const getMessage = deps.getMessage ?? getContactMessageById;
  const recordNotification = deps.recordNotification ?? updateContactMessageNotification;
  const sendEmail = deps.sendEmail ?? sendContactNotificationEmail;

  let claim = await claimNotice(store, key, target.id, now);
  if (claim.kind === "busy") {
    return json({ ok: false, error: "Please wait a moment and try again." }, 429);
  }

  if (claim.kind === "existing") {
    const storedId = claim.notice.contactMessageId || "";
    const existing = storedId ? await getMessage(storedId) : null;
    if (!existing) {
      await store.delete(key);
      claim = await claimNotice(store, key, target.id, now);
      if (claim.kind !== "created") {
        return json({ ok: false, error: "Please wait a moment and try again." }, 429);
      }
    } else if (
      (action === "notify" && claim.notice.notificationSent) ||
      (action === "details" && !details)
    ) {
      return json({ ok: true, alreadyNotified: true, contactMessageId: existing.id });
    } else if (action === "notify") {
      const sent = await deliver(sendEmail, subject, existing.message, identity.email);
      await recordNotification(existing.id, {
        notificationEmailSent: sent.ok,
        notificationEmailError: sent.ok ? null : sent.error,
        now,
      });
      await saveNotice(store, key, {
        status: "saved",
        contactMessageId: existing.id,
        notificationSent: sent.ok,
        createdAt: claim.notice.createdAt,
        skillBuilderId: target.id,
      });
      if (!sent.ok) {
        return json({ ok: false, error: "Sue's notification could not be sent. Please try again." }, 502);
      }
      return json({ ok: true, alreadyNotified: false, contactMessageId: existing.id });
    } else {
      const appended = appendSkillBuilderHelpDetails(existing.message, details, dateLabel);
      if (!appended.ok) return json({ ok: false, error: appended.error }, 400);
      const saved = await appendMessage(existing.id, appended.message, undefined, now);
      if (!saved.ok) return json({ ok: false, error: saved.error }, saved.status);
      const confirmed = await getMessage(existing.id);
      if (!confirmed || !confirmed.message.includes(details)) {
        return json(
          {
            ok: false,
            error: "Your note could not be saved on this request. Please try again.",
            contactMessageId: existing.id,
          },
          500,
        );
      }
      const sent = await deliver(
        sendEmail,
        subject,
        additionalDetailsText({
          name,
          email: identity.email,
          title: target.title,
          pageUrl,
          dateLabel,
          details,
        }),
        identity.email,
      );
      if (!sent.ok) {
        return json({
          ok: false,
          error: "Your note was saved, but Sue's notification could not be sent. Please try again.",
          contactMessageId: existing.id,
        }, 502);
      }
      return json({ ok: true, alreadyNotified: false, contactMessageId: existing.id, detailsSaved: true });
    }
  }

  if (claim.kind !== "created") {
    return json({ ok: false, error: "Please wait a moment and try again." }, 429);
  }

  const message = skillBuilderHelpMessage({
    name,
    email: identity.email,
    title: target.title,
    pageUrl,
    dateLabel,
    identityLabel,
    details: action === "details" ? details : "",
  });
  let created: { id: string; message: string };
  try {
    created = await insertMessage({
      name,
      email: identity.email,
      subject,
      message,
      source: SKILL_BUILDER_HELP_SOURCE,
      pageUrl,
      now,
    });
    const readable = await getMessage(created.id);
    if (!readable) {
      throw new Error("Contact message was not readable after save.");
    }
  } catch {
    await store.delete(key);
    return json({ ok: false, error: "We couldn't save that request. Please try again." }, 500);
  }

  const sent = await deliver(sendEmail, subject, message, identity.email);
  await recordNotification(created.id, {
    notificationEmailSent: sent.ok,
    notificationEmailError: sent.ok ? null : sent.error,
    now,
  });
  await saveNotice(store, key, {
    status: "saved",
    contactMessageId: created.id,
    notificationSent: sent.ok,
    createdAt: now,
    skillBuilderId: target.id,
  });
  if (!sent.ok) {
    return json({ ok: false, error: "Sue's notification could not be sent. Please try again.", contactMessageId: created.id }, 502);
  }
  return json({
    ok: true,
    alreadyNotified: false,
    contactMessageId: created.id,
    detailsSaved: Boolean(action === "details" && details),
  });
}

function additionalDetailsText(input: {
  name: string;
  email: string;
  title: string;
  pageUrl: string;
  dateLabel: string;
  details: string;
}): string {
  return [
    "Additional details were added to this Skill Builder help request.",
    "",
    `Name: ${input.name}`,
    `Email: ${input.email}`,
    `Skill Builder: ${input.title}`,
    `Page: ${input.pageUrl}`,
    `Date: ${input.dateLabel}`,
    "",
    "Additional details:",
    input.details.trim(),
  ].join("\n");
}

async function deliver(
  sendEmail: typeof sendContactNotificationEmail,
  subject: string,
  text: string,
  replyTo: string,
): Promise<{ ok: true } | { ok: false; error: string }> {
  const email = buildContactNotificationEmail({ subject, text, replyTo });
  return sendEmail(email);
}

function defaultRateLimits(): Map<string, { count: number; resetAt: number }> {
  const holder = globalThis as typeof globalThis & {
    __kbmSkillBuilderHelpRateLimit?: Map<string, { count: number; resetAt: number }>;
  };
  if (!holder.__kbmSkillBuilderHelpRateLimit) {
    holder.__kbmSkillBuilderHelpRateLimit = new Map();
  }
  return holder.__kbmSkillBuilderHelpRateLimit;
}
