import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it, vi } from "vitest";

import { parseKnitAbleCampaignUrl, parseKnitAbleEmailSendDate } from "./emailTracking";
import {
  buildEverydayFeatureSummary,
  buildEverydayKnitAbleRows,
  knitAbleAdminMatchesSearch,
  knitAbleAdminSearchText,
  knitAbleEmailSendDateLabel,
} from "./everydayAdmin";
import {
  EVERYDAY_KNIT_ABLE_SCHEMA,
  KNIT_ABLE_EMAIL_TRACKING_UPSERT_SQL,
  loadEverydayKnitAbleAdmin,
  loadHomepageFeaturedKnitAble,
  setEverydayHomepageFeature,
  updateEverydayEmailTracking,
} from "./everydayStore";
import {
  builtinHomepageFeaturedKnitAble,
  homepageFeatureSaveError,
  resolveHomepageFeaturedSlug,
} from "./homepageFeature";
import {
  NIFTY_GIFTY_STOCKING_DESCRIPTION,
  NIFTY_GIFTY_STOCKING_IMAGES,
} from "./niftyGiftyStocking";
import { buildKnitAbleAdminRows, formatKnitAblePublishDate } from "./schedule";
import { formatKnitAbleScheduleDateLabel } from "../../scripts/watsonKnitAbleSchedule";
import type { WatsonQueryFn } from "../watson/memberSearch";

/** Noon Pacific on November 30, 2026. */
const NOW = new Date("2026-11-30T20:00:00.000Z");

type EmailRecord = { sendDate: string | null; campaignUrl: string | null };

function memoryQuery(state: {
  dates: Map<string, string | null>;
  emails: Map<string, EmailRecord>;
  featured: string | null;
  homepageWrites: number;
}): WatsonQueryFn {
  return async (sql, params = []) => {
    if (sql.includes("INSERT INTO watson_knit_able_email_tracking")) {
      const slug = String(params[0]);
      const record = {
        sendDate: (params[1] as string | null) ?? null,
        campaignUrl: (params[2] as string | null) ?? null,
      };
      state.emails.set(slug, record);
      return [{ slug, send_date: record.sendDate, campaign_url: record.campaignUrl }];
    }
    if (sql.includes("FROM watson_knit_able_email_tracking")) {
      return [...state.emails.entries()].map(([slug, record]) => ({
        slug,
        send_date: record.sendDate,
        campaign_url: record.campaignUrl,
      }));
    }
    if (sql.includes("INSERT INTO watson_knit_able_homepage_settings")) {
      state.homepageWrites += 1;
      state.featured = (params[0] as string | null) ?? null;
      return [{ featured_slug: state.featured }];
    }
    if (sql.includes("FROM watson_knit_able_homepage_settings")) {
      return state.featured == null ? [] : [{ featured_slug: state.featured }];
    }
    if (sql.includes("FROM watson_knit_able_schedules")) {
      return [...state.dates.entries()].map(([slug, publish_date]) => ({ slug, publish_date }));
    }
    throw new Error(`Unexpected SQL: ${sql}`);
  };
}

describe("homepage Knit-able feature", () => {
  it("keeps Nifty Gifty Stocking as the built-in homepage feature", () => {
    const feature = builtinHomepageFeaturedKnitAble();
    expect(feature.slug).toBe("nifty-gifty-stocking");
    expect(feature.title).toBe("Nifty Gifty Stocking");
    expect(feature.description).toBe(NIFTY_GIFTY_STOCKING_DESCRIPTION);
    expect(feature.description).toBe(
      "A mini stocking you can personalize with a small motif. Knit this little Christmas stocking, then add a Christmas tree, an initial, or a design of your own.",
    );
    expect(feature.href).toBe("/knit-ables/nifty-gifty-stocking");
    expect(feature.exploreLabel).toBe("Explore Nifty Gifty Stocking");
    expect(feature.image).toEqual(NIFTY_GIFTY_STOCKING_IMAGES.hero);
    expect(resolveHomepageFeaturedSlug({ storedSlug: null, publishDates: {}, now: NOW })).toMatchObject({
      displaySlug: "nifty-gifty-stocking",
      source: "builtin",
      savedSlug: null,
    });
  });

  it("uses a saved Knit-able only while it is published", () => {
    expect(
      resolveHomepageFeaturedSlug({
        storedSlug: "puppy-love-mittens",
        publishDates: { "puppy-love-mittens": "2026-11-01" },
        now: NOW,
      }),
    ).toMatchObject({ displaySlug: "puppy-love-mittens", source: "saved" });
    expect(
      homepageFeatureSaveError("puppy-love-mittens", { "puppy-love-mittens": "2026-12-20" }, NOW),
    ).toBe("Feature a published Knit-able. This one is not public yet.");
    expect(
      resolveHomepageFeaturedSlug({
        storedSlug: "puppy-love-mittens",
        publishDates: { "puppy-love-mittens": "2026-12-20" },
        now: NOW,
      }).source,
    ).toBe("builtin");
  });
});

describe("Everyday Admin Knit-able search and email labels", () => {
  const rows = buildKnitAbleAdminRows(
    {
      "puppy-love-mittens": "2026-11-01",
      "cap-sleeve-tank": "2026-12-20",
    },
    NOW,
  );
  const puppy = rows.find((row) => row.slug === "puppy-love-mittens");
  const tank = rows.find((row) => row.slug === "cap-sleeve-tank");

  it("matches title, publication status, and publish date", () => {
    expect(puppy?.statusLabel).toBe("Published");
    expect(tank?.statusLabel).toBe("Scheduled");
    expect(knitAbleAdminMatchesSearch(puppy!, "puppy love")).toBe(true);
    expect(knitAbleAdminMatchesSearch(puppy!, "published")).toBe(true);
    expect(knitAbleAdminMatchesSearch(puppy!, "november 1, 2026")).toBe(true);
    expect(knitAbleAdminMatchesSearch(puppy!, "2026-11-01")).toBe(true);
    expect(knitAbleAdminMatchesSearch(tank!, "scheduled")).toBe(true);
    expect(knitAbleAdminMatchesSearch(tank!, "puppy")).toBe(false);
    expect(knitAbleAdminSearchText(puppy!)).toContain("puppy love mittens");
  });

  it("says when no email send date is recorded", () => {
    expect(knitAbleEmailSendDateLabel(null)).toBe("No send date recorded.");
    expect(knitAbleEmailSendDateLabel("2026-11-02")).toBe("November 2, 2026");
    const [withEmail] = buildEverydayKnitAbleRows([puppy!], {});
    expect(withEmail?.emailSendDateLabel).toBe("No send date recorded.");
    expect(withEmail?.previewPath).toBe("/knit-ables/puppy-love-mittens?preview=1");
  });

  it("uses the same publish-date words as the Watson schedule control", () => {
    expect(formatKnitAbleScheduleDateLabel("2026-11-01")).toBe(formatKnitAblePublishDate("2026-11-01"));
  });
});

describe("email record validation", () => {
  it("accepts a blank date and an https campaign link", () => {
    expect(parseKnitAbleEmailSendDate("")).toEqual({ ok: true, emailSendDate: null });
    expect(parseKnitAbleEmailSendDate(null)).toEqual({ ok: true, emailSendDate: null });
    expect(parseKnitAbleCampaignUrl("  https://knititnow.activehosted.com/campaigns/12  ")).toEqual({
      ok: true,
      campaignUrl: "https://knititnow.activehosted.com/campaigns/12",
    });
  });

  it("rejects a campaign link that is not https", () => {
    const parsed = parseKnitAbleCampaignUrl("http://example.com/campaign");
    expect(parsed.ok).toBe(false);
    if (!parsed.ok) expect(parsed.error).toContain("https://");
  });
});

describe("Everyday Admin Knit-able store", () => {
  it("keeps the schema statements in the SQL file", () => {
    const sql = readFileSync(resolve("scripts/sql/watson-knit-able-everyday.sql"), "utf8").replace(
      /\r\n/g,
      "\n",
    );
    for (const statement of EVERYDAY_KNIT_ABLE_SCHEMA) {
      expect(sql).toContain(statement.sql);
    }
    expect(KNIT_ABLE_EMAIL_TRACKING_UPSERT_SQL).toContain("ON CONFLICT (slug)");
  });

  it("rejects an unknown or unpublished feature without saving it", async () => {
    const state = {
      dates: new Map<string, string | null>([["puppy-love-mittens", "2026-12-20"]]),
      emails: new Map<string, EmailRecord>(),
      featured: null,
      homepageWrites: 0,
    };
    const query = vi.fn(memoryQuery(state));
    const unknown = await setEverydayHomepageFeature("not-a-real-knit-able", query, NOW);
    expect(unknown).toEqual({ ok: false, error: "Unknown Knit-able." });
    expect(query).not.toHaveBeenCalled();

    const scheduled = await setEverydayHomepageFeature("puppy-love-mittens", query, NOW);
    expect(scheduled.ok).toBe(false);
    expect(state.homepageWrites).toBe(0);
  });

  it("features a published Knit-able, records the email, and reloads the same values", async () => {
    const state = {
      dates: new Map<string, string | null>([["puppy-love-mittens", "2026-11-01"]]),
      emails: new Map<string, EmailRecord>(),
      featured: null,
      homepageWrites: 0,
    };
    const query = memoryQuery(state);

    const featured = await setEverydayHomepageFeature("puppy-love-mittens", query, NOW);
    expect(featured.ok).toBe(true);
    if (!featured.ok) return;
    expect(featured.value).toMatchObject({
      slug: "puppy-love-mittens",
      title: "Puppy Love Mittens",
      source: "saved",
      statusLabel: "Published",
    });

    const email = await updateEverydayEmailTracking(
      "puppy-love-mittens",
      "2026-11-02",
      "https://knititnow.activehosted.com/campaigns/44",
      query,
    );
    expect(email.ok).toBe(true);
    if (!email.ok) return;
    expect(email.value.emailSendDateLabel).toBe("November 2, 2026");
    expect(email.value.campaignHref).toBe("https://knititnow.activehosted.com/campaigns/44");

    const snapshot = await loadEverydayKnitAbleAdmin(NOW, query);
    const puppy = snapshot.rows.find((row) => row.slug === "puppy-love-mittens");
    expect(puppy?.statusLabel).toBe("Published");
    expect(puppy?.publishDate).toBe("2026-11-01");
    expect(puppy?.emailSendDateLabel).toBe("November 2, 2026");
    expect(snapshot.feature.display.slug).toBe("puppy-love-mittens");
    expect(await loadHomepageFeaturedKnitAble(NOW, query)).toMatchObject({
      slug: "puppy-love-mittens",
      title: "Puppy Love Mittens",
    });

    const cleared = await updateEverydayEmailTracking("puppy-love-mittens", null, null, query);
    expect(cleared.ok).toBe(true);
    if (!cleared.ok) return;
    expect(cleared.value.emailSendDateLabel).toBe("No send date recorded.");

    const builtin = await setEverydayHomepageFeature(null, query, NOW);
    expect(builtin.ok).toBe(true);
    if (!builtin.ok) return;
    expect(builtin.value.slug).toBe("nifty-gifty-stocking");
    expect(builtin.value.source).toBe("builtin");

    const summary = buildEverydayFeatureSummary(snapshot.rows, "puppy-love-mittens", NOW);
    expect(summary.display.slug).toBe("puppy-love-mittens");
  });

  it("does not save an invalid campaign link", async () => {
    const query = vi.fn();
    const result = await updateEverydayEmailTracking(
      "puppy-love-mittens",
      "2026-11-02",
      "not a link",
      query,
    );
    expect(result.ok).toBe(false);
    expect(query).not.toHaveBeenCalled();
  });
});
