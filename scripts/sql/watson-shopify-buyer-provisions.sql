-- Shopify buyer account steps. Safe to re-run.
-- Does not change watson_shopify_orders or checkout.
-- The provision job also applies this SQL itself.

CREATE TABLE IF NOT EXISTS watson_shopify_buyer_provisions (
  shopify_order_id TEXT PRIMARY KEY,
  order_number TEXT,
  checkout_email TEXT,
  review_status TEXT NOT NULL DEFAULT 'clear'
    CHECK (review_status IN ('clear', 'needs_review')),
  review_reason TEXT,
  account_status TEXT NOT NULL DEFAULT 'pending'
    CHECK (account_status IN ('pending', 'linked', 'created', 'needs_review', 'failed', 'skipped')),
  account_memberstack_id TEXT,
  account_error TEXT,
  email_status TEXT NOT NULL DEFAULT 'pending'
    CHECK (email_status IN ('pending', 'sending', 'sent', 'skipped_existing', 'not_applicable', 'failed')),
  email_error TEXT,
  ac_status TEXT NOT NULL DEFAULT 'pending'
    CHECK (ac_status IN ('pending', 'synced', 'skipped', 'failed')),
  ac_contact_id TEXT,
  ac_marketing_action TEXT,
  ac_error TEXT,
  buyer_accepts_marketing BOOLEAN,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_watson_shopify_buyer_provisions_review
  ON watson_shopify_buyer_provisions (review_status, updated_at DESC);

CREATE INDEX IF NOT EXISTS idx_watson_shopify_buyer_provisions_email
  ON watson_shopify_buyer_provisions (lower(checkout_email));

CREATE TABLE IF NOT EXISTS watson_shopify_buyer_setup_emails (
  checkout_email TEXT PRIMARY KEY,
  shopify_order_id TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('sending', 'accepted', 'sent')),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE watson_shopify_buyer_setup_emails
  DROP CONSTRAINT IF EXISTS watson_shopify_buyer_setup_emails_status_check;

ALTER TABLE watson_shopify_buyer_setup_emails
  ADD CONSTRAINT watson_shopify_buyer_setup_emails_status_check
  CHECK (status IN ('sending', 'accepted', 'sent'));

CREATE TABLE IF NOT EXISTS watson_shopify_buyer_accounts (
  checkout_email TEXT PRIMARY KEY,
  shopify_order_id TEXT NOT NULL,
  memberstack_id TEXT,
  status TEXT NOT NULL CHECK (status IN ('creating', 'ready')),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE watson_shopify_buyer_provisions ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE watson_shopify_buyer_provisions FROM PUBLIC, anon, authenticated, service_role;

ALTER TABLE watson_shopify_buyer_setup_emails ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE watson_shopify_buyer_setup_emails FROM PUBLIC, anon, authenticated, service_role;

ALTER TABLE watson_shopify_buyer_accounts ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE watson_shopify_buyer_accounts FROM PUBLIC, anon, authenticated, service_role;
