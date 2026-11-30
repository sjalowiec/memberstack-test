/**
 * Everyday Admin view of the existing Knit-able catalog.
 * Publish dates stay on the Watson schedule. Email dates are a separate manual record.
 */
import { knitAbleCampaignLinkHref } from "./emailTracking";
import { KNIT_ABLE_EMAIL_UNRECORDED_LABEL } from "./emailTracking";
import {
  knitAbleHomepageFeatureContent,
  resolveHomepageFeaturedSlug,
  type HomepageFeaturedKnitAble,
} from "./homepageFeature";
import {
  formatKnitAblePublishDate,
  knitAblePreviewPath,
  type KnitAbleAdminRow,
} from "./schedule";

export type KnitAbleEmailRecord = {
  sendDate: string | null;
  campaignUrl: string | null;
};

export type EverydayKnitAbleRow = KnitAbleAdminRow & {
  previewPath: string;
  emailSendDate: string | null;
  emailCampaignUrl: string | null;
  emailSendDateLabel: string;
  campaignHref: string | null;
  searchText: string;
};

export type EverydayFeatureSummary = {
  display: HomepageFeaturedKnitAble;
  source: "saved" | "builtin";
  sourceLabel: "Saved homepage setting" | "Built-in homepage feature";
  savedSlug: string | null;
  savedTitle: string | null;
  note: string | null;
  publishedChoices: { slug: string; title: string }[];
  statusLabel: KnitAbleAdminRow["statusLabel"];
  publishDateLabel: string;
};

export type EverydayFeatureResponse = {
  slug: string;
  title: string;
  href: string;
  source: EverydayFeatureSummary["source"];
  sourceLabel: EverydayFeatureSummary["sourceLabel"];
  statusLabel: EverydayFeatureSummary["statusLabel"];
  publishDateLabel: string;
  note: string | null;
  savedSlug: string | null;
};

export function knitAbleEmailSendDateLabel(emailSendDate: string | null): string {
  if (!emailSendDate) return KNIT_ABLE_EMAIL_UNRECORDED_LABEL;
  return formatKnitAblePublishDate(emailSendDate);
}

export function knitAbleAdminSearchText(row: {
  title: string;
  statusLabel: string;
  publishDate: string | null;
}): string {
  const formatted = row.publishDate ? formatKnitAblePublishDate(row.publishDate) : "No date";
  return [row.title, row.statusLabel, row.publishDate ?? "", formatted].join(" ").toLowerCase();
}

export function knitAbleAdminMatchesSearch(
  row: { title: string; statusLabel: string; publishDate: string | null },
  query: string,
): boolean {
  const needle = query.trim().toLowerCase();
  if (!needle) return true;
  return knitAbleAdminSearchText(row).includes(needle);
}

export function buildEverydayKnitAbleRows(
  rows: readonly KnitAbleAdminRow[],
  tracking: Readonly<Record<string, KnitAbleEmailRecord | undefined>>,
): EverydayKnitAbleRow[] {
  return rows.map((row) => {
    const email = tracking[row.slug];
    const emailSendDate = email?.sendDate ?? null;
    const emailCampaignUrl = email?.campaignUrl?.trim() ? email.campaignUrl.trim() : null;
    return {
      ...row,
      previewPath: knitAblePreviewPath(row.path),
      emailSendDate,
      emailCampaignUrl,
      emailSendDateLabel: knitAbleEmailSendDateLabel(emailSendDate),
      campaignHref: knitAbleCampaignLinkHref(emailCampaignUrl),
      searchText: knitAbleAdminSearchText(row),
    };
  });
}

export function buildEverydayFeatureSummary(
  rows: readonly KnitAbleAdminRow[],
  storedSlug: string | null,
  now: Date = new Date(),
): EverydayFeatureSummary {
  const dates: Record<string, string | null> = {};
  for (const row of rows) dates[row.slug] = row.publishDate;
  const resolution = resolveHomepageFeaturedSlug({
    storedSlug,
    publishDates: dates,
    now,
  });
  const display = knitAbleHomepageFeatureContent(resolution.displaySlug);
  if (!display) {
    throw new Error("Homepage Knit-able is missing from the catalog.");
  }
  const displayRow = rows.find((row) => row.slug === resolution.displaySlug);
  const savedRow = resolution.savedSlug
    ? rows.find((row) => row.slug === resolution.savedSlug)
    : undefined;
  const note =
    resolution.savedSlug && resolution.source === "builtin"
      ? `${savedRow?.title ?? resolution.savedSlug} is saved as the homepage feature, but it is not published. The homepage is showing ${display.title}.`
      : null;
  return {
    display,
    source: resolution.source,
    sourceLabel:
      resolution.source === "saved" ? "Saved homepage setting" : "Built-in homepage feature",
    savedSlug: resolution.savedSlug,
    savedTitle: savedRow?.title ?? null,
    note,
    publishedChoices: rows
      .filter((row) => row.status === "published")
      .map((row) => ({ slug: row.slug, title: row.title })),
    statusLabel: displayRow?.statusLabel ?? "Unpublished",
    publishDateLabel: displayRow?.publishDate
      ? formatKnitAblePublishDate(displayRow.publishDate)
      : "No date",
  };
}

export function everydayFeatureResponse(summary: EverydayFeatureSummary): EverydayFeatureResponse {
  return {
    slug: summary.display.slug,
    title: summary.display.title,
    href: summary.display.href,
    source: summary.source,
    sourceLabel: summary.sourceLabel,
    statusLabel: summary.statusLabel,
    publishDateLabel: summary.publishDateLabel,
    note: summary.note,
    savedSlug: summary.savedSlug,
  };
}
