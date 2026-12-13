# Watson — Live Shopify Recent Sales

Watson can sync **live Shopify orders** into Postgres and show them on **Recent Sales**. This path is separate from legacy ColdFusion CSV imports (`legacy_store_transactions`).

## What this is for

Sue can:

- See Shopify orders from at least the last 90 days
- Search by email, name, order number, or product title
- Filter by brand (Knit it Now vs DesignaKnit), payment/fulfillment status, product, date
- View money breakdowns and refund/cancel status
- Record DesignaKnit license numbers against an order
- Run **Sync Shopify Orders** manually (and rely on an optional Netlify schedule)

## Store layout

This installation uses **one Shopify store** (`vjzu11-86.myshopify.com` in current product links). Knit it Now merchandise and DesignaKnit software SKUs share that store.

**Learn DesignaKnit courses** are not sold through this Shopify store (Memberstack / learndesignaknit.com). Brand classification here means:

| `site_brand` | Meaning |
|---|---|
| `designaknit` | Order contains DesignaKnit software (handle/title/tags) — needs license ops |
| `knit_it_now` | Everything else on the Shopify store |

Classification rules live in `src/lib/watson/shopifyOrderClassify.ts` (known handles from `src/data/designaknit-products.json`, plus title/vendor/tag cues).

## Data model

Watson-native tables (not `legacy_*`):

| Table | Purpose |
|---|---|
| `watson_shopify_orders` | Order header; `source='shopify'`; unique `shopify_order_id` |
| `watson_shopify_order_items` | Line items; unique `(shopify_order_id, shopify_line_item_id)` |
| `watson_shopify_sync_runs` | Sync status / counts / errors |
| `watson_dak_licenses` | License number, assigned date, notes, status per DesignaKnit order |

Apply SQL once (or let sync apply native schema):

```bash
psql "$WATSON_DATABASE_URL" -f scripts/sql/watson-shopify-orders.sql
```

Canonical builders: `getWatsonNativeSchemaStatements()` in `src/lib/watson/schema.ts`.

## Credentials (Sue / ops)

Create a Shopify app on the store with Admin API scope:

- `read_orders` only (least privilege)

**Dev Dashboard apps (Spring '26+)** no longer show a pasteable Admin API token. Use **Client ID** and **Client secret** from the app Settings page. Watson requests a short-lived access token via:

`POST https://{SHOPIFY_STORE_DOMAIN}/admin/oauth/access_token`

with form body `grant_type=client_credentials`, `client_id`, and `client_secret`. The token is sent as `X-Shopify-Access-Token`, cached in memory, and refreshed shortly before `expires_in` (~24 hours).

**Legacy custom apps** may still use a static Admin API access token (`shpat_…`). If `SHOPIFY_ADMIN_ACCESS_TOKEN` is set, Watson uses it and does not call the client-credentials endpoint.

Set Netlify / `.env` (see `.env.example`):

| Variable | Required | Notes |
|---|---|---|
| `WATSON_DATABASE_URL` | Yes | Existing Watson Postgres |
| `SHOPIFY_STORE_DOMAIN` | Yes | e.g. `vjzu11-86.myshopify.com` |
| `SHOPIFY_CLIENT_ID` | Yes* | Dev Dashboard Client ID |
| `SHOPIFY_CLIENT_SECRET` | Yes* | Dev Dashboard Client secret |
| `SHOPIFY_ADMIN_ACCESS_TOKEN` | Yes* | Legacy static Admin API token (`shpat_…`); preferred when set |
| `SHOPIFY_API_VERSION` | No | Default `2025-01` |
| `WATSON_SHOPIFY_SYNC_SECRET` | No | If set, scheduled function requires `X-Watson-Sync-Secret` |

\* Provide either `SHOPIFY_ADMIN_ACCESS_TOKEN`, or both `SHOPIFY_CLIENT_ID` and `SHOPIFY_CLIENT_SECRET`.

Tokens and secrets stay server-side only. Never expose them to the browser.

## Sync

- **Manual:** Watson ? Recent Sales ? **Sync Shopify Orders** ? `POST /api/watson/shopify/sync` (Watson session).
- **Scheduled:** Netlify function `watson-shopify-sync` every 6 hours (`netlify.toml`). Needs the same env vars on the Netlify site. There was no prior scheduled-function pattern in this repo; this uses Netlify’s supported `[functions."name"].schedule` cron.

Sync upserts by `shopify_order_id` (and replaces line items for that order), so re-runs do not duplicate orders.

The scheduled function runs every 6 hours. A purchase can take that long to show on the customer Account page and in Watson. Each run requests orders created in the last 90 days (`DEFAULT_SHOPIFY_LOOKBACK_DAYS`). Older Shopify orders stay in Postgres only when an earlier sync already stored them. Orders that aged out of that window before the first successful sync are not imported.

Guest checkout is linked by the checkout email (`contact_email`, otherwise the order `email`). The Shopify customer profile email is stored separately and is not treated as proof of who paid. The mapper stores tracking links from fulfillments and discards shipping addresses.

Customers see their own rows on **Account ? Purchases** only when the stored checkout email matches the verified Memberstack sign-in. A row with no checkout email stays off that page until someone reviews it. That section is separate from membership billing.

## Buyer accounts

Orders paid after `2026-12-04T00:00:00.000Z` with a usable checkout email are linked to an existing Memberstack account or given a free account with no plan change. Order #1059 was paid on 2026-12-03 at 23:18 UTC, so it and every earlier stored order are left out of provisioning. The order row stays in Watson. Purchases still shows a pre-cutoff order when its checkout email matches the signed-in account. Orders with no usable checkout email, an unclear stored customer email, or an email that matches more than one account stay on this sales list and are flagged under **Buyer account setup**.

Shopify provisioning does not send a setup email. A buyer sets a password on My Account. `/account?buyer-setup=1` opens the existing Memberstack 6-digit password setup. Existing members sign in as usual.

ActiveCampaign is a separate retryable step. A contact sync failure does not change the account status and does not hide the order from Purchases. When the step runs, the contact gets a **Shopify customer** tag. That tag is not a marketing subscription. Marketing uses the regular Knit it Now list (`ACTIVECAMPAIGN_KIN_LIST_ID`, list status 1) only when the Shopify checkout checkbox was accepted and the contact is not already unsubscribed, bounced, or unconfirmed. The member-created webhook skips the Knit it Now signup tag for these accounts so the member welcome series does not start.

knititnow.com writes accounts when `SHOPIFY_BUYER_PROVISION_PRODUCTION_LIVE` is true. kin-dev stays off unless `SHOPIFY_BUYER_PROVISION_LIVE` is set. Orders paid at or before the cutoff, including #1059, are not provisioned and stay available for manual review.

| Site | Flag |
|---|---|
| kin-dev | `SHOPIFY_BUYER_PROVISION_LIVE=true` |
| knititnow.com | `SHOPIFY_BUYER_PROVISION_PRODUCTION_LIVE=true` |

Orders imported before 21 Oct 2026 stored one address on `customer_email`: the order email, or the Shopify customer profile when the order email was blank. Those rows, and any later row whose checkout email is still blank, are flagged `unclear_email_owner`. They are not provisioned and do not appear under Purchases until the checkout address is confirmed.

The scheduled order import (`watson-shopify-sync`, every 6 hours) is unchanged. After that import saves orders, it runs buyer setup for each paid order after the cutoff that still needs an account. A failure on one order stays available for retry and does not stop the others. ActiveCampaign is retried on its own and does not block the account or Purchases. The Watson buyer-setup button remains for a manual retry. An empty order number does not process every stored order. The bulk report is a separate command.

Dry run of #1059. It is before the cutoff, so the result is a skip and no writes:

```bash
npx vite-node scripts/shopify/buyer-provision-pilot.ts
```

Separate bulk dry run:

```bash
npx vite-node scripts/shopify/buyer-provision-dry-run.ts --all-paid
```

## UI

| Path | Purpose |
|---|---|
| `/watson/sales` | Recent Sales: totals, filters, table, sync button |
| `/watson/sales/[orderId]` | Order detail + DesignaKnit license form |

Live rows show a **Live Shopify** badge. Legacy ColdFusion orders remain on member Orders / legacy reports only.

## DesignaKnit license workflow

1. Sync orders.
2. Filter brand = DesignaKnit (or open a DesignaKnit order).
3. **Record license** ? enter license number, assigned date, status, internal notes.
4. Optionally copy into Responses ? **DAK License Delivery**.

Physical machine shipping costs remain on customer **Store Fulfillment** (manual Shopify order number). License ops use `watson_dak_licenses` because store fulfillments are shipping-cost oriented and had no license fields.

## Distinction from legacy

| | Live Shopify | Legacy |
|---|---|---|
| Tables | `watson_shopify_*` | `legacy_store_transactions` |
| Ingest | Admin API sync | CSV import |
| UI | `/watson/sales` | Member Orders, Store Sales by Year |
| Badge | Live Shopify | (legacy context only) |
