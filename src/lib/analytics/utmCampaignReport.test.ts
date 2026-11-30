import { describe, expect, it } from "vitest";

import {
  LK150_YARN_ARTICLE_CAMPAIGN,
  LK150_YARN_ARTICLE_LINKS,
  loadUtmCampaignReport,
  UTM_CAMPAIGN_REPORT_HREF,
  UTM_NO_CAMPAIGN_VISITS_MESSAGE,
  UTM_VISITS_UNAVAILABLE_LABEL,
  UTM_VISITS_UNAVAILABLE_MESSAGE,
  utmTrackingCard,
} from "./utmCampaignReport";

describe("Everyday UTM campaign report", () => {
  it("keeps visit counts unavailable when Everyday Admin cannot read Analytics", () => {
    const report = loadUtmCampaignReport();
    const card = utmTrackingCard(report);

    expect(report.status).toBe("unavailable");
    expect(card.status).toBe("unavailable");
    if (card.status !== "unavailable") return;

    expect(card.message).toBe(UTM_VISITS_UNAVAILABLE_MESSAGE);
    expect(card.visitsLabel).toBe(UTM_VISITS_UNAVAILABLE_LABEL);
    expect(card.visitsLabel).not.toBe("0");
    expect(card.reportHref).toBe(UTM_CAMPAIGN_REPORT_HREF);
    expect(card.reportHref).toContain("/p315918071/");
    expect(card.reportHref).toContain("lifecycle-traffic-acquisition-v2");
    expect(card.reportHref).toContain("sessionCampaignName");
    expect(card.reportLinkLabel).toBe("Open campaign report");
    expect(card.note).toContain("not zero");
    expect(card.campaign).toBe(LK150_YARN_ARTICLE_CAMPAIGN);
    expect(card.links).toEqual(LK150_YARN_ARTICLE_LINKS);
    expect(card.links[0]).toEqual({
      label: "Knit It Now homepage",
      href: "https://knititnow.com/?utm_source=knitcraft&utm_medium=referral&utm_campaign=lk150_yarn_article",
    });
    expect(card.links[1]).toEqual({
      label: "LK150 Quick Start course",
      href: "https://knititnow.com/courses/50?utm_source=knitcraft&utm_medium=referral&utm_campaign=lk150_yarn_article&utm_content=quick_start_course",
    });
    expect(card.links[1].href).toContain("utm_content=quick_start_course");
    expect(card.links[0].href).not.toContain("utm_content=");
  });

  it("shows zero when a loaded campaign has no visits", () => {
    const card = utmTrackingCard({
      status: "ready",
      days: 30,
      rows: [{ campaign: "lk150_yarn_article", source: "knitcraft", visits: 0 }],
    });

    expect(card.status).toBe("ready");
    if (card.status !== "ready") return;
    expect(card.rows).toEqual([
      { campaign: "lk150_yarn_article", source: "knitcraft", visits: "0" },
    ]);
    expect(card.emptyMessage).toBeNull();
    expect(card.windowLabel).toBe("Visits in the last 30 days");
  });

  it("says there were no campaign visits only after the report loads empty", () => {
    const card = utmTrackingCard({ status: "ready", days: 30, rows: [] });

    expect(card.status).toBe("ready");
    if (card.status !== "ready") return;
    expect(card.rows).toEqual([]);
    expect(card.emptyMessage).toBe(UTM_NO_CAMPAIGN_VISITS_MESSAGE);
    expect(card.emptyMessage).not.toBe(UTM_VISITS_UNAVAILABLE_MESSAGE);
  });
});
