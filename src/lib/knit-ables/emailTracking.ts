/**
 * Manually recorded Knit-able announcement email.
 * ActiveCampaign still sends and schedules the campaign. This record only
 * stores the date and link Sue writes down.
 */
import { parseKnitAblePublishDate } from "./schedule";

export const KNIT_ABLE_EMAIL_UNRECORDED_LABEL = "No send date recorded.";

export const KNIT_ABLE_EMAIL_DATE_LABEL = "Email send date (manually tracked)";

export const KNIT_ABLE_EMAIL_TRACKING_NOTE =
  "Manually tracked. ActiveCampaign scheduling stays in ActiveCampaign.";

const CAMPAIGN_URL_MAX = 2000;

export function parseKnitAbleEmailSendDate(
  value: unknown,
): { ok: true; emailSendDate: string | null } | { ok: false; error: string } {
  const parsed = parseKnitAblePublishDate(value);
  if (!parsed.ok) {
    return {
      ok: false,
      error: "Enter the email send date as YYYY-MM-DD, or leave it blank.",
    };
  }
  return { ok: true, emailSendDate: parsed.publishDate };
}

export function parseKnitAbleCampaignUrl(
  value: unknown,
): { ok: true; campaignUrl: string | null } | { ok: false; error: string } {
  if (value == null) return { ok: true, campaignUrl: null };
  if (typeof value !== "string") {
    return {
      ok: false,
      error: "Enter an ActiveCampaign campaign link, or leave it blank.",
    };
  }
  const trimmed = value.trim();
  if (!trimmed) return { ok: true, campaignUrl: null };
  if (trimmed.length > CAMPAIGN_URL_MAX) {
    return { ok: false, error: "That campaign link is too long." };
  }
  let url: URL;
  try {
    url = new URL(trimmed);
  } catch {
    return {
      ok: false,
      error: "Enter a full ActiveCampaign campaign link, starting with https://.",
    };
  }
  if (url.protocol !== "https:") {
    return {
      ok: false,
      error: "Enter a full ActiveCampaign campaign link, starting with https://.",
    };
  }
  return { ok: true, campaignUrl: url.toString() };
}

export function knitAbleCampaignLinkHref(value: string | null | undefined): string | null {
  const parsed = parseKnitAbleCampaignUrl(value ?? null);
  if (!parsed.ok) return null;
  return parsed.campaignUrl;
}
