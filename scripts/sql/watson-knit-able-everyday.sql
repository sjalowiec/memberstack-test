-- Everyday Admin settings for Knit-ables.
-- Safe to re-run. Does not change publish dates or Knit-able content.
-- The running app also creates these tables on first use.
--
-- watson_knit_able_homepage_settings stores which published Knit-able the
-- homepage features. No row, or a blank featured_slug, keeps the built-in
-- homepage feature (Nifty Gifty Stocking).
--
-- watson_knit_able_email_tracking stores a manually written email send date
-- and an ActiveCampaign campaign link. It does not send or schedule email.
--
-- Do not apply this on production until this Everyday Admin release is approved.
-- Apply against the dev Watson Postgres database (WATSON_DATABASE_URL), e.g.:
--   psql "$WATSON_DATABASE_URL" -f scripts/sql/watson-knit-able-everyday.sql

CREATE TABLE IF NOT EXISTS watson_knit_able_homepage_settings (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  featured_slug TEXT,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS watson_knit_able_email_tracking (
  slug TEXT PRIMARY KEY,
  send_date DATE,
  campaign_url TEXT,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE watson_knit_able_homepage_settings ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE watson_knit_able_homepage_settings FROM PUBLIC, anon, authenticated, service_role;

ALTER TABLE watson_knit_able_email_tracking ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE watson_knit_able_email_tracking FROM PUBLIC, anon, authenticated, service_role;
