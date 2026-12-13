/**
 * Campaign visits already collected by the GA4 tag in BaseLayout.
 * Production pages, including the homepage, send utm_source, utm_medium,
 * and utm_campaign with the normal page view. This does not add a tag.
 *
 * Everyday Admin has no Analytics Data API client, so the visit list stays
 * unavailable and the card links to the existing Traffic acquisition report
 * for property 315918071 (measurement id G-WK4VG3CNQM).
 */

export const UTM_CAMPAIGN_WINDOW_DAYS = 30;

/** GA4 Traffic acquisition, with Session campaign as the primary dimension. */
export const UTM_CAMPAIGN_REPORT_HREF =
  "https://analytics.google.com/analytics/web/#/p315918071/reports/explorer?params=_u..nav%3Dmaui%26_r.explorerCard..seldim%3D%5B%22sessionCampaignName%22%5D&r=lifecycle-traffic-acquisition-v2&ruid=lifecycle-traffic-acquisition-v2,life-cycle,acquisition&collectionId=life-cycle";

export const UTM_TRACKING_TITLE = "UTM Tracking";
export const UTM_CAMPAIGN_REPORT_LINK_LABEL = "Open campaign report";
export const UTM_CAMPAIGN_COLUMN = "Campaign";
export const UTM_SOURCE_COLUMN = "Source";
export const UTM_VISITS_COLUMN = "Visits";
export const UTM_VISITS_WINDOW_LABEL = "Visits in the last 30 days";
export const UTM_VISITS_UNAVAILABLE_LABEL = "Unavailable";
export const UTM_VISITS_UNAVAILABLE_MESSAGE =
  "Visit counts for the last 30 days are unavailable.";
export const UTM_VISITS_UNAVAILABLE_NOTE =
  "Unavailable is not zero. A campaign with no visits shows 0 in the campaign report.";
export const UTM_NO_CAMPAIGN_VISITS_MESSAGE = "No campaign visits in the last 30 days.";

/** Links already sent for the Knitcraft LK150 yarn article. */
export const LK150_YARN_ARTICLE_CAMPAIGN = "lk150_yarn_article";

export const LK150_YARN_ARTICLE_LINKS = [
  {
    label: "Knit It Now homepage",
    href: "https://knititnow.com/?utm_source=knitcraft&utm_medium=referral&utm_campaign=lk150_yarn_article",
  },
  {
    label: "LK150 Quick Start course",
    href: "https://knititnow.com/courses/50?utm_source=knitcraft&utm_medium=referral&utm_campaign=lk150_yarn_article&utm_content=quick_start_course",
  },
] as const;

export type UtmCampaignVisit = {
  campaign: string;
  source: string;
  visits: number;
};

export type UtmCampaignReport =
  | {
      status: "ready";
      days: number;
      rows: UtmCampaignVisit[];
    }
  | {
      status: "unavailable";
      days: number;
      reportHref: string;
    };

export type UtmCampaignRowView = {
  campaign: string;
  source: string;
  visits: string;
};

export type UtmTrackingCard = {
  title: typeof UTM_TRACKING_TITLE;
  campaign: typeof LK150_YARN_ARTICLE_CAMPAIGN;
  links: typeof LK150_YARN_ARTICLE_LINKS;
  reportHref: string;
  reportLinkLabel: typeof UTM_CAMPAIGN_REPORT_LINK_LABEL;
  columns: {
    campaign: typeof UTM_CAMPAIGN_COLUMN;
    source: typeof UTM_SOURCE_COLUMN;
    visits: typeof UTM_VISITS_COLUMN;
  };
} & (
  | {
      status: "unavailable";
      message: typeof UTM_VISITS_UNAVAILABLE_MESSAGE;
      note: typeof UTM_VISITS_UNAVAILABLE_NOTE;
      visitsLabel: typeof UTM_VISITS_UNAVAILABLE_LABEL;
    }
  | {
      status: "ready";
      windowLabel: typeof UTM_VISITS_WINDOW_LABEL;
      rows: UtmCampaignRowView[];
      emptyMessage: typeof UTM_NO_CAMPAIGN_VISITS_MESSAGE | null;
    }
);

/**
 * Whole-number visit count for a loaded report row.
 * Zero stays "0". This is never used for a report the page could not read.
 */
export function formatUtmVisitCount(visits: number): string {
  if (!Number.isInteger(visits) || visits < 0) {
    throw new Error("A campaign visit count must be a whole number, or stay unavailable.");
  }
  return String(visits);
}

/**
 * No Analytics Data API client is configured for Everyday Admin.
 * A missing report is unavailable. It is not a campaign with zero visits.
 */
export function loadUtmCampaignReport(): UtmCampaignReport {
  return {
    status: "unavailable",
    days: UTM_CAMPAIGN_WINDOW_DAYS,
    reportHref: UTM_CAMPAIGN_REPORT_HREF,
  };
}

export function utmTrackingCard(report: UtmCampaignReport): UtmTrackingCard {
  const shared = {
    title: UTM_TRACKING_TITLE,
    campaign: LK150_YARN_ARTICLE_CAMPAIGN,
    links: LK150_YARN_ARTICLE_LINKS,
    reportHref: UTM_CAMPAIGN_REPORT_HREF,
    reportLinkLabel: UTM_CAMPAIGN_REPORT_LINK_LABEL,
    columns: {
      campaign: UTM_CAMPAIGN_COLUMN,
      source: UTM_SOURCE_COLUMN,
      visits: UTM_VISITS_COLUMN,
    },
  } as const;

  if (report.status === "unavailable") {
    return {
      ...shared,
      status: "unavailable",
      message: UTM_VISITS_UNAVAILABLE_MESSAGE,
      note: UTM_VISITS_UNAVAILABLE_NOTE,
      visitsLabel: UTM_VISITS_UNAVAILABLE_LABEL,
    };
  }

  return {
    ...shared,
    status: "ready",
    windowLabel: UTM_VISITS_WINDOW_LABEL,
    rows: report.rows.map((row) => ({
      campaign: row.campaign,
      source: row.source,
      visits: formatUtmVisitCount(row.visits),
    })),
    emptyMessage: report.rows.length === 0 ? UTM_NO_CAMPAIGN_VISITS_MESSAGE : null,
  };
}
