import { getPublicBillboard, losAngelesCalendarDate } from "./billboard";
import { isPopupAnnouncementActive, type WhatsNewPopupAnnouncement } from "./popupAnnouncement";
import type { WhatsNewBillboardSettings } from "./types";

/** First safe image in billboard HTML, for the admin list thumbnail. */
export function firstBillboardImageSrc(html: string): string | null {
  const match = /<img\b[^>]*\bsrc\s*=\s*["']([^"']+)["']/i.exec(html || "");
  if (!match) return null;
  const src = match[1].trim();
  if (src.startsWith("/") || src.startsWith("https://")) return src;
  return null;
}

export function siteBillboardStatusLabel(
  announcement: WhatsNewPopupAnnouncement | null,
  now: Date = new Date(),
): string {
  if (!announcement) return "Not saved";
  if (isPopupAnnouncementActive(announcement, now)) return "Live";
  if (announcement.enabled) return "Not showing";
  return "Disabled";
}

export function pageBillboardStatusLabel(
  settings: WhatsNewBillboardSettings | null,
  now: Date = new Date(),
): string {
  if (!settings) return "Not saved";
  if (!settings.enabled) return "Disabled";
  if (getPublicBillboard(settings, now)) return "Live";
  const today = losAngelesCalendarDate(now);
  if (settings.startDate && settings.startDate > today) return "Scheduled";
  if (settings.endDate && settings.endDate < today) return "Ended";
  return "Not showing";
}

/** What Save does to the site billboard, given the copy already stored. */
export function siteSaveEffect(options: { enabled: boolean; live: boolean }): string {
  if (options.live) return "Save replaces the live billboard members see now.";
  if (options.enabled) {
    return "Save keeps this billboard enabled. Members still do not see it until the copy and expiration qualify.";
  }
  return "Save stores this copy and leaves it off the site.";
}

/** What Make this the live billboard does. */
export function siteEnableEffect(liveTitle: string | null): string {
  if (liveTitle) {
    return `Make this the live billboard replaces “${liveTitle}”, the billboard members see now.`;
  }
  return "Nothing is live. Make this the live billboard shows this to members.";
}

/** What Save does to the What’s New page billboard, based on the Enabled checkbox. */
export function pageSaveEffect(options: {
  enabledChecked: boolean;
  liveTitle: string | null;
}): string {
  if (options.enabledChecked && options.liveTitle) {
    return `Saving now replaces “${options.liveTitle}” on the What’s New page.`;
  }
  if (options.enabledChecked) return "Saving now shows this billboard on the What’s New page.";
  if (options.liveTitle) {
    return `Saving now hides “${options.liveTitle}” on the What’s New page.`;
  }
  return "Saving now keeps this billboard off the What’s New page.";
}
