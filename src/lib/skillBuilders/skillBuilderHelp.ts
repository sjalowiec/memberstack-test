/**
 * Copy and message shape for Skill Builder help requests.
 * Stored as Contact Messages. Reaction blobs stay unchanged.
 */
import { isValidEmailAddress } from "../email/validateEmailAddress";
import { CONTACT_MESSAGE_MAX_LENGTH, CONTACT_SUBJECT_MAX_LENGTH } from "../contact/contactMessageRecord";
import {
  getSkillBuilderFeedbackByReactionId,
  SKILL_BUILDER_HELP_ENDPOINT,
  type SkillBuilderFeedbackConfig,
} from "./skillBuilderFeedback";

export { SKILL_BUILDER_HELP_ENDPOINT };
import { sanitizeSkillBuilderReactionKeySegment } from "./skillBuilderReactionsAggregate";

export const SKILL_BUILDER_HELP_SOURCE = "Skill Builder";
export const SKILL_BUILDER_HELP_STORE = "skill-builder-help";
export const SKILL_BUILDER_HELP_DETAILS_MAX = 4_000;

export type SkillBuilderHelpTarget = {
  id: string;
  title: string;
  path: string;
};

export type SkillBuilderHelpCmsRecord = {
  reactionId: string;
  title: string;
  slug: string;
};

export function skillBuilderHelpSubject(title: string): string {
  const prefix = "Skill Builder Help - ";
  const clean = title.replace(/\s+/g, " ").trim();
  const room = CONTACT_SUBJECT_MAX_LENGTH - prefix.length;
  return `${prefix}${clean.slice(0, Math.max(0, room))}`;
}

export function formatSkillBuilderHelpDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  const formatted = new Intl.DateTimeFormat("en-US", {
    timeZone: "America/Los_Angeles",
    dateStyle: "full",
    timeStyle: "short",
  }).format(date);
  return `${formatted} PT`;
}

export function skillBuilderHelpPagePath(canonicalPath: string, requestedPath: string): string {
  const canonical = canonicalPath.startsWith("/") ? canonicalPath : `/${canonicalPath}`;
  const requested = requestedPath.trim().split("?")[0]?.split("#")[0] ?? "";
  if (requested === canonical || requested.startsWith(`${canonical}/`)) {
    return requested;
  }
  return canonical;
}

export function absoluteSkillBuilderHelpUrl(origin: string, path: string): string {
  return new URL(path, origin.endsWith("/") ? origin : `${origin}/`).toString();
}

export function normalizeSkillBuilderHelpEmail(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const email = value.trim();
  if (!email || email.length > 320 || !isValidEmailAddress(email)) return null;
  return email;
}

export function normalizeSkillBuilderHelpDetails(value: unknown): string | null {
  if (value == null) return "";
  if (typeof value !== "string") return null;
  const details = value.replace(/\u0000/g, "").trim();
  if (details.length > SKILL_BUILDER_HELP_DETAILS_MAX) return null;
  return details;
}

export function skillBuilderHelpIdentityKey(input: { memberId?: string; email?: string }): string {
  if (input.memberId) {
    return `member-${sanitizeSkillBuilderReactionKeySegment(input.memberId)}`;
  }
  return `email-${sanitizeSkillBuilderReactionKeySegment((input.email || "").toLowerCase())}`;
}

export function skillBuilderHelpNoticeKey(skillBuilderId: string, identityKey: string): string {
  return `notices/${sanitizeSkillBuilderReactionKeySegment(skillBuilderId)}/${sanitizeSkillBuilderReactionKeySegment(identityKey)}.json`;
}

export function skillBuilderHelpMessage(input: {
  name: string;
  email: string;
  title: string;
  pageUrl: string;
  dateLabel: string;
  identityLabel: string;
  details?: string;
}): string {
  const lines = [
    `Name: ${input.name || "(no name on account)"}`,
    `Email: ${input.email}`,
    `Skill Builder: ${input.title}`,
    `Page: ${input.pageUrl}`,
    `Date: ${input.dateLabel}`,
    `Identity: ${input.identityLabel}`,
  ];
  const details = input.details?.trim();
  if (details) {
    lines.push("", "Details:", details);
  } else {
    lines.push("", "No additional details yet.");
  }
  return lines.join("\n");
}

export function skillBuilderHelpDetailsAddition(details: string, dateLabel: string): string {
  return `Additional details (${dateLabel}):\n${details.trim()}`;
}

export function appendSkillBuilderHelpDetails(
  existingMessage: string,
  details: string,
  dateLabel: string,
): { ok: true; message: string } | { ok: false; error: string } {
  const addition = skillBuilderHelpDetailsAddition(details, dateLabel);
  const message = `${existingMessage.trim()}\n\n${addition}`;
  if (message.length > CONTACT_MESSAGE_MAX_LENGTH) {
    return { ok: false, error: "That note is too long to add to this request." };
  }
  return { ok: true, message };
}

export function memberNameFromAdminRecord(record: Record<string, unknown> | null): string {
  if (!record) return "";
  const auth =
    record.auth && typeof record.auth === "object" && !Array.isArray(record.auth)
      ? (record.auth as Record<string, unknown>)
      : {};
  const fields =
    record.customFields && typeof record.customFields === "object" && !Array.isArray(record.customFields)
      ? (record.customFields as Record<string, unknown>)
      : {};
  const text = (...keys: string[]): string => {
    for (const key of keys) {
      const value = fields[key];
      if (typeof value === "string" && value.trim()) return value.trim();
    }
    return "";
  };
  const first = text("first-name", "firstName") || (typeof auth.firstName === "string" ? auth.firstName.trim() : "");
  const last = text("last-name", "lastName") || (typeof auth.lastName === "string" ? auth.lastName.trim() : "");
  const combined = [first, last].filter(Boolean).join(" ");
  if (combined) return combined;
  return text("name");
}

export function catalogSkillBuilderHelpTarget(reactionId: string): SkillBuilderHelpTarget | null {
  const config: SkillBuilderFeedbackConfig | null = getSkillBuilderFeedbackByReactionId(reactionId);
  if (!config) return null;
  return { id: config.id, title: config.title, path: config.path };
}

export function cmsSkillBuilderHelpTarget(record: SkillBuilderHelpCmsRecord): SkillBuilderHelpTarget | null {
  const id = record.reactionId.trim();
  const title = record.title.trim();
  const slug = record.slug.trim();
  if (!id || !title || !slug) return null;
  return { id, title, path: `/learn/skill-builders/${slug}` };
}

export async function resolveSkillBuilderHelpTarget(
  reactionId: string,
  listCms: () => Promise<SkillBuilderHelpCmsRecord[]> = async () => [],
): Promise<SkillBuilderHelpTarget | null> {
  const catalog = catalogSkillBuilderHelpTarget(reactionId);
  if (catalog) return catalog;
  const records = await listCms();
  const match = records.find((record) => record.reactionId === reactionId);
  return match ? cmsSkillBuilderHelpTarget(match) : null;
}
