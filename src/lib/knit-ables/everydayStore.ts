/**
 * Dev Watson store for the Everyday Admin Knit-able homepage feature
 * and the manually tracked announcement email.
 * Publish dates stay in watson_knit_able_schedules.
 */
import type { WatsonQueryFn } from "../watson/memberSearch";
import { getWatsonPool, queryWatson } from "../watson/db";
import { applySchemaStatements, type SchemaStatement } from "../watson/schema";
import { knitAbleCampaignLinkHref, parseKnitAbleCampaignUrl, parseKnitAbleEmailSendDate } from "./emailTracking";
import {
  buildEverydayFeatureSummary,
  buildEverydayKnitAbleRows,
  everydayFeatureResponse,
  knitAbleEmailSendDateLabel,
  type EverydayFeatureResponse,
  type EverydayFeatureSummary,
  type EverydayKnitAbleRow,
  type KnitAbleEmailRecord,
} from "./everydayAdmin";
import { builtinHomepageFeaturedKnitAble, homepageFeatureSaveError } from "./homepageFeature";
import type { HomepageFeaturedKnitAble } from "./homepageFeature";
import { isKnownKnitAbleSlug, knitAblePublishDateFromDb } from "./schedule";
import { listKnitAbleAdminRows, loadKnitAblePublishDates } from "./scheduleStore";

export const EVERYDAY_KNIT_ABLE_SCHEMA: SchemaStatement[] = [
  {
    label: "table watson_knit_able_homepage_settings",
    sql: `CREATE TABLE IF NOT EXISTS watson_knit_able_homepage_settings (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  featured_slug TEXT,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
)`,
  },
  {
    label: "rls watson_knit_able_homepage_settings",
    sql: "ALTER TABLE watson_knit_able_homepage_settings ENABLE ROW LEVEL SECURITY",
  },
  {
    label: "revoke watson_knit_able_homepage_settings",
    sql: "REVOKE ALL ON TABLE watson_knit_able_homepage_settings FROM PUBLIC, anon, authenticated, service_role",
  },
  {
    label: "table watson_knit_able_email_tracking",
    sql: `CREATE TABLE IF NOT EXISTS watson_knit_able_email_tracking (
  slug TEXT PRIMARY KEY,
  send_date DATE,
  campaign_url TEXT,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
)`,
  },
  {
    label: "rls watson_knit_able_email_tracking",
    sql: "ALTER TABLE watson_knit_able_email_tracking ENABLE ROW LEVEL SECURITY",
  },
  {
    label: "revoke watson_knit_able_email_tracking",
    sql: "REVOKE ALL ON TABLE watson_knit_able_email_tracking FROM PUBLIC, anon, authenticated, service_role",
  },
];

export const KNIT_ABLE_HOMEPAGE_FEATURE_SQL = `
  SELECT featured_slug
  FROM watson_knit_able_homepage_settings
  WHERE id = 1
`;

export const KNIT_ABLE_HOMEPAGE_FEATURE_UPSERT_SQL = `
  INSERT INTO watson_knit_able_homepage_settings (id, featured_slug, updated_at)
  VALUES (1, $1, NOW())
  ON CONFLICT (id) DO UPDATE
  SET featured_slug = EXCLUDED.featured_slug,
      updated_at = NOW()
  RETURNING featured_slug
`;

export const KNIT_ABLE_EMAIL_TRACKING_SQL = `
  SELECT slug, to_char(send_date, 'YYYY-MM-DD') AS send_date, campaign_url
  FROM watson_knit_able_email_tracking
`;

export const KNIT_ABLE_EMAIL_TRACKING_UPSERT_SQL = `
  INSERT INTO watson_knit_able_email_tracking (slug, send_date, campaign_url, updated_at)
  VALUES ($1, $2::date, $3, NOW())
  ON CONFLICT (slug) DO UPDATE
  SET send_date = EXCLUDED.send_date,
      campaign_url = EXCLUDED.campaign_url,
      updated_at = NOW()
  RETURNING slug, to_char(send_date, 'YYYY-MM-DD') AS send_date, campaign_url
`;

type FeatureQueryRow = { featured_slug?: unknown };

type EmailQueryRow = {
  slug?: unknown;
  send_date?: unknown;
  campaign_url?: unknown;
};

export type EverydayEmailSave = {
  slug: string;
  emailSendDate: string | null;
  emailCampaignUrl: string | null;
  emailSendDateLabel: string;
  campaignHref: string | null;
};

export type EverydayAdminSnapshot = {
  rows: EverydayKnitAbleRow[];
  feature: EverydayFeatureSummary;
};

let schemaReady = false;

export function resetEverydayKnitAbleSchemaGuard(): void {
  schemaReady = false;
}

export async function ensureEverydayKnitAbleSchema(): Promise<void> {
  if (schemaReady) return;
  const pool = await getWatsonPool();
  await applySchemaStatements(pool, EVERYDAY_KNIT_ABLE_SCHEMA);
  schemaReady = true;
}

function textOrNull(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  return trimmed || null;
}

export function emailRecordsFromRows(rows: EmailQueryRow[]): Record<string, KnitAbleEmailRecord> {
  const records: Record<string, KnitAbleEmailRecord> = {};
  for (const row of rows) {
    if (typeof row.slug !== "string" || !row.slug.trim()) continue;
    records[row.slug] = {
      sendDate: knitAblePublishDateFromDb(row.send_date),
      campaignUrl: textOrNull(row.campaign_url),
    };
  }
  return records;
}

export async function loadEverydayKnitAbleAdmin(
  now: Date = new Date(),
  queryFn: WatsonQueryFn = queryWatson,
): Promise<EverydayAdminSnapshot> {
  if (queryFn === queryWatson) await ensureEverydayKnitAbleSchema();
  const rows = await listKnitAbleAdminRows(now, queryFn);
  const emailRows = await queryFn<EmailQueryRow>(KNIT_ABLE_EMAIL_TRACKING_SQL);
  const featureRows = await queryFn<FeatureQueryRow>(KNIT_ABLE_HOMEPAGE_FEATURE_SQL);
  const storedSlug = textOrNull(featureRows[0]?.featured_slug);
  return {
    rows: buildEverydayKnitAbleRows(rows, emailRecordsFromRows(emailRows)),
    feature: buildEverydayFeatureSummary(rows, storedSlug, now),
  };
}

export async function loadHomepageFeaturedKnitAble(
  now: Date = new Date(),
  queryFn: WatsonQueryFn = queryWatson,
): Promise<HomepageFeaturedKnitAble> {
  const builtin = builtinHomepageFeaturedKnitAble();
  try {
    const snapshot = await loadEverydayKnitAbleAdmin(now, queryFn);
    return snapshot.feature.display;
  } catch (error) {
    if (queryFn !== queryWatson) throw error;
    console.error(
      "[home] featured Knit-able lookup failed:",
      error instanceof Error ? error.message : "unknown error",
    );
    return builtin;
  }
}

export async function updateEverydayEmailTracking(
  slug: string,
  rawSendDate: unknown,
  rawCampaignUrl: unknown,
  queryFn: WatsonQueryFn = queryWatson,
): Promise<{ ok: true; value: EverydayEmailSave } | { ok: false; error: string }> {
  const trimmed = typeof slug === "string" ? slug.trim() : "";
  if (!trimmed || !isKnownKnitAbleSlug(trimmed)) {
    return { ok: false, error: "Unknown Knit-able." };
  }
  const sendDate = parseKnitAbleEmailSendDate(rawSendDate);
  if (!sendDate.ok) return sendDate;
  const campaignUrl = parseKnitAbleCampaignUrl(rawCampaignUrl);
  if (!campaignUrl.ok) return campaignUrl;

  if (queryFn === queryWatson) await ensureEverydayKnitAbleSchema();
  const rows = await queryFn<EmailQueryRow>(KNIT_ABLE_EMAIL_TRACKING_UPSERT_SQL, [
    trimmed,
    sendDate.emailSendDate,
    campaignUrl.campaignUrl,
  ]);
  const saved = rows[0];
  if (!saved || saved.slug !== trimmed) {
    return { ok: false, error: "Could not save the email record." };
  }
  const emailSendDate = knitAblePublishDateFromDb(saved.send_date);
  const emailCampaignUrl = textOrNull(saved.campaign_url);
  return {
    ok: true,
    value: {
      slug: trimmed,
      emailSendDate,
      emailCampaignUrl,
      emailSendDateLabel: knitAbleEmailSendDateLabel(emailSendDate),
      campaignHref: knitAbleCampaignLinkHref(emailCampaignUrl),
    },
  };
}

export async function setEverydayHomepageFeature(
  rawSlug: unknown,
  queryFn: WatsonQueryFn = queryWatson,
  now: Date = new Date(),
): Promise<{ ok: true; value: EverydayFeatureResponse } | { ok: false; error: string }> {
  let slug: string | null = null;
  if (rawSlug != null && rawSlug !== "") {
    if (typeof rawSlug !== "string") {
      return { ok: false, error: "Choose a published Knit-able." };
    }
    slug = rawSlug.trim();
    if (!slug || !isKnownKnitAbleSlug(slug)) {
      return { ok: false, error: "Unknown Knit-able." };
    }
    const dates = await loadKnitAblePublishDates(queryFn);
    const error = homepageFeatureSaveError(slug, dates, now);
    if (error) return { ok: false, error };
  }

  if (queryFn === queryWatson) await ensureEverydayKnitAbleSchema();
  const saved = await queryFn<FeatureQueryRow>(KNIT_ABLE_HOMEPAGE_FEATURE_UPSERT_SQL, [slug]);
  if (!saved[0] || textOrNull(saved[0].featured_slug) !== slug) {
    return { ok: false, error: "Could not save the homepage feature." };
  }
  const snapshot = await loadEverydayKnitAbleAdmin(now, queryFn);
  return { ok: true, value: everydayFeatureResponse(snapshot.feature) };
}
