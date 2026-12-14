/**
 * Postgres storage and batch runner for Shopify buyer provision.
 * Dry runs do not write provision rows, accounts, email, or ActiveCampaign.
 */
import {
  createActiveCampaignClient,
  getActiveCampaignConfig,
  getActiveCampaignKinListId,
  type ActiveCampaignClient,
} from "../activecampaign/client";
import { getMemberstackAdminClient } from "../../../netlify/functions/lib/memberstack-admin.js";
import { queryWatson } from "./db";
import type { WatsonQueryFn } from "./memberSearch";
import { resolveShopifyAccessToken } from "./shopifyAccessToken";
import { getShopifyAdminConfig, shopifyAdminBaseUrl } from "./shopifyEnv";
import { ensureShopifyBuyerSchema } from "./shopifyBuyerSchema";
import {
  isAfterShopifyBuyerLaunch,
  isPaidShopifyFinancialStatus,
  PAID_SHOPIFY_FINANCIAL_STATUSES,
  provisionShopifyBuyer,
  resolveBuyerProvisionScope,
  SHOPIFY_BUYER_LAUNCH_CUTOFF,
  shopifyBuyerProvisionMode,
  type BuyerMarketingAction,
  type BuyerProvisionResult,
  type BuyerProvisionState,
  type BuyerProvisionStore,
  type ShopifyBuyerMember,
  type ShopifyBuyerOrder,
  type ShopifyBuyerProvisionDeps,
  type ShopifyBuyerProvisionMode,
} from "./shopifyBuyerProvision";

interface ProvisionRow {
  shopify_order_id: string;
  order_number: string | null;
  checkout_email: string | null;
  review_status: BuyerProvisionState["reviewStatus"];
  review_reason: BuyerProvisionState["reviewReason"];
  account_status: BuyerProvisionState["accountStatus"];
  account_memberstack_id: string | null;
  account_error: string | null;
  email_status: BuyerProvisionState["emailStatus"];
  email_error: string | null;
  ac_status: BuyerProvisionState["acStatus"];
  ac_contact_id: string | null;
  ac_marketing_action: string | null;
  ac_error: string | null;
  buyer_accepts_marketing: boolean | null;
}

function rowToState(row: ProvisionRow): BuyerProvisionState {
  return {
    shopifyOrderId: row.shopify_order_id,
    orderNumber: row.order_number ?? "",
    checkoutEmail: row.checkout_email,
    reviewStatus: row.review_status,
    reviewReason: row.review_reason,
    accountStatus: row.account_status,
    accountMemberstackId: row.account_memberstack_id,
    accountError: row.account_error,
    emailStatus: row.email_status,
    emailError: row.email_error,
    acStatus: row.ac_status,
    acContactId: row.ac_contact_id,
    acMarketingAction: (row.ac_marketing_action as BuyerMarketingAction | null) ?? null,
    acError: row.ac_error,
    buyerAcceptsMarketing: row.buyer_accepts_marketing,
  };
}

export function createPostgresBuyerProvisionStore(
  query: WatsonQueryFn = queryWatson,
): BuyerProvisionStore {
  return {
    async get(shopifyOrderId) {
      const rows = await query<ProvisionRow>(
        `SELECT shopify_order_id, order_number, checkout_email, review_status, review_reason,
                account_status, account_memberstack_id, account_error, email_status, email_error,
                ac_status, ac_contact_id, ac_marketing_action, ac_error, buyer_accepts_marketing
         FROM watson_shopify_buyer_provisions
         WHERE shopify_order_id = $1`,
        [shopifyOrderId],
      );
      return rows[0] ? rowToState(rows[0]) : null;
    },
    async save(state) {
      await query(
        `INSERT INTO watson_shopify_buyer_provisions (
           shopify_order_id, order_number, checkout_email, review_status, review_reason,
           account_status, account_memberstack_id, account_error, email_status, email_error,
           ac_status, ac_contact_id, ac_marketing_action, ac_error, buyer_accepts_marketing, updated_at
         ) VALUES (
           $1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,NOW()
         )
         ON CONFLICT (shopify_order_id) DO UPDATE SET
           order_number = EXCLUDED.order_number,
           checkout_email = EXCLUDED.checkout_email,
           review_status = EXCLUDED.review_status,
           review_reason = EXCLUDED.review_reason,
           account_status = EXCLUDED.account_status,
           account_memberstack_id = EXCLUDED.account_memberstack_id,
           account_error = EXCLUDED.account_error,
           email_status = EXCLUDED.email_status,
           email_error = EXCLUDED.email_error,
           ac_status = EXCLUDED.ac_status,
           ac_contact_id = EXCLUDED.ac_contact_id,
           ac_marketing_action = EXCLUDED.ac_marketing_action,
           ac_error = EXCLUDED.ac_error,
           buyer_accepts_marketing = EXCLUDED.buyer_accepts_marketing,
           updated_at = NOW()`,
        [
          state.shopifyOrderId,
          state.orderNumber,
          state.checkoutEmail,
          state.reviewStatus,
          state.reviewReason,
          state.accountStatus,
          state.accountMemberstackId,
          state.accountError,
          state.emailStatus,
          state.emailError,
          state.acStatus,
          state.acContactId,
          state.acMarketingAction,
          state.acError,
          state.buyerAcceptsMarketing,
        ],
      );
    },
    async claimBuyerAccount(checkoutEmail, shopifyOrderId) {
      const inserted = await query<{ checkout_email: string }>(
        `INSERT INTO watson_shopify_buyer_accounts (
           checkout_email, shopify_order_id, status, updated_at
         ) VALUES ($1, $2, 'creating', NOW())
         ON CONFLICT (checkout_email) DO NOTHING
         RETURNING checkout_email`,
        [checkoutEmail, shopifyOrderId],
      );
      if (inserted.length > 0) return { claimed: true, memberstackId: null };
      const existing = await query<{
        shopify_order_id: string;
        memberstack_id: string | null;
        status: string;
      }>(
        `SELECT shopify_order_id, memberstack_id, status
         FROM watson_shopify_buyer_accounts
         WHERE checkout_email = $1`,
        [checkoutEmail],
      );
      const row = existing[0];
      if (!row) return { claimed: false, memberstackId: null };
      if (row.memberstack_id || row.status === "ready") {
        return { claimed: false, memberstackId: row.memberstack_id };
      }
      if (row.shopify_order_id === shopifyOrderId) {
        return { claimed: true, memberstackId: null };
      }
      return { claimed: false, memberstackId: null };
    },
    async completeBuyerAccount(checkoutEmail, memberstackId) {
      await query(
        `UPDATE watson_shopify_buyer_accounts
         SET memberstack_id = $2, status = 'ready', updated_at = NOW()
         WHERE checkout_email = $1`,
        [checkoutEmail, memberstackId],
      );
    },
    async releaseBuyerAccount(checkoutEmail, shopifyOrderId) {
      await query(
        `DELETE FROM watson_shopify_buyer_accounts
         WHERE checkout_email = $1
           AND shopify_order_id = $2
           AND status = 'creating'
           AND memberstack_id IS NULL`,
        [checkoutEmail, shopifyOrderId],
      );
    },
  };
}

export async function listBuyerProvisionAttention(
  query: WatsonQueryFn = queryWatson,
): Promise<BuyerProvisionState[]> {
  await ensureShopifyBuyerSchema(query);
  const rows = await query<ProvisionRow>(
    `SELECT shopify_order_id, order_number, checkout_email, review_status, review_reason,
            account_status, account_memberstack_id, account_error, email_status, email_error,
            ac_status, ac_contact_id, ac_marketing_action, ac_error, buyer_accepts_marketing
     FROM watson_shopify_buyer_provisions
     WHERE review_status = 'needs_review'
        OR account_status = 'failed'
        OR email_status = 'failed'
        OR ac_status = 'failed'
     ORDER BY updated_at DESC
     LIMIT 200`,
  );
  return rows.map(rowToState);
}

interface OrderRow {
  shopify_order_id: string;
  order_number: string;
  order_name: string | null;
  checkout_email: string | null;
  customer_email: string | null;
  customer_first_name: string | null;
  customer_last_name: string | null;
  financial_status: string | null;
  processed_at: string | Date | null;
}

export async function loadShopifyBuyerOrders(options: {
  orderNumber?: string;
  shopifyOrderId?: string;
  /** When set, only orders paid strictly after this instant are loaded. */
  processedAfter?: string | null;
  query?: WatsonQueryFn;
} = {}): Promise<ShopifyBuyerOrder[]> {
  const query = options.query ?? queryWatson;
  const orderNumber = options.orderNumber?.trim().replace(/^#/, "") || null;
  const shopifyOrderId = options.shopifyOrderId?.trim() || null;
  const specific = Boolean(orderNumber || shopifyOrderId);
  const processedAfter = specific ? null : options.processedAfter ?? null;
  const rows = await query<OrderRow>(
    `SELECT shopify_order_id, order_number, order_name, checkout_email, customer_email,
            customer_first_name, customer_last_name, financial_status, processed_at
     FROM watson_shopify_orders
     WHERE (
       $1::boolean = FALSE
       OR order_number = $2
       OR shopify_order_id = $3
       OR regexp_replace(COALESCE(order_name, ''), '^#', '') = $2
     )
     AND (
       $1::boolean = TRUE
       OR financial_status = ANY($4::text[])
     )
     AND ($5::timestamptz IS NULL OR processed_at > $5::timestamptz)
     ORDER BY processed_at DESC NULLS LAST, shopify_order_id ASC`,
    [specific, orderNumber, shopifyOrderId, [...PAID_SHOPIFY_FINANCIAL_STATUSES], processedAfter],
  );
  if (rows.length === 0) return [];
  const ids = rows.map((row) => row.shopify_order_id);
  const items = await query<{ shopify_order_id: string; title: string }>(
    `SELECT shopify_order_id, title
     FROM watson_shopify_order_items
     WHERE shopify_order_id = ANY($1::text[])
     ORDER BY shopify_line_item_id ASC`,
    [ids],
  );
  const titles = new Map<string, string[]>();
  for (const item of items) {
    const list = titles.get(item.shopify_order_id) ?? [];
    list.push(item.title);
    titles.set(item.shopify_order_id, list);
  }
  return rows.map((row) => {
    const checkout = row.checkout_email?.trim() || "";
    const stored = row.customer_email?.trim() || "";
    const emailSource = checkout ? "checkout" : stored ? "stored_customer_email" : undefined;
    return {
      shopifyOrderId: row.shopify_order_id,
      orderNumber: row.order_number,
      orderName: row.order_name,
      checkoutEmail: checkout || null,
      unconfirmedEmail: checkout ? null : stored || null,
      emailSource,
      firstName: row.customer_first_name,
      lastName: row.customer_last_name,
      financialStatus: row.financial_status,
      processedAt:
        row.processed_at instanceof Date
          ? row.processed_at.toISOString()
          : row.processed_at,
      itemTitles: titles.get(row.shopify_order_id) ?? [],
    };
  });
}

export async function fetchShopifyBuyerAcceptsMarketing(
  shopifyOrderId: string,
  fetchImpl: typeof fetch = fetch,
): Promise<boolean | null> {
  const config = getShopifyAdminConfig();
  if ("error" in config) return null;
  try {
    const token = await resolveShopifyAccessToken(config, fetchImpl);
    const url = `${shopifyAdminBaseUrl(config)}/orders/${encodeURIComponent(shopifyOrderId)}.json?fields=id,buyer_accepts_marketing`;
    const response = await fetchImpl(url, {
      headers: {
        "X-Shopify-Access-Token": token,
        Accept: "application/json",
      },
    });
    if (!response.ok) return null;
    const body = (await response.json()) as { order?: { buyer_accepts_marketing?: unknown } };
    const value = body.order?.buyer_accepts_marketing;
    return typeof value === "boolean" ? value : null;
  } catch {
    return null;
  }
}

export function memberFromAdmin(data: Record<string, unknown> | null): ShopifyBuyerMember | null {
  if (!data || typeof data.id !== "string" || !data.id) return null;
  return {
    id: data.id,
    planConnections: Array.isArray(data.planConnections)
      ? (data.planConnections as ShopifyBuyerMember["planConnections"])
      : [],
    json: data.json && typeof data.json === "object" ? (data.json as Record<string, unknown>) : null,
    metaData:
      data.metaData && typeof data.metaData === "object"
        ? (data.metaData as Record<string, unknown>)
        : null,
    customFields:
      data.customFields && typeof data.customFields === "object"
        ? (data.customFields as Record<string, unknown>)
        : null,
  };
}

export function createLiveShopifyBuyerDeps(
  env: NodeJS.ProcessEnv = process.env,
): ShopifyBuyerProvisionDeps {
  const admin = getMemberstackAdminClient({ secretKey: env.MEMBERSTACK_SECRET_KEY });
  const acConfig = getActiveCampaignConfig(env);
  const ac: ActiveCampaignClient | null = acConfig ? createActiveCampaignClient(acConfig) : null;
  const listId = getActiveCampaignKinListId(env);
  return {
    listId,
    async getMember(email) {
      if (!admin) throw new Error("Memberstack admin API is not configured.");
      const data = await admin.getMember(email);
      return memberFromAdmin(data);
    },
    async createMember(payload) {
      if (!admin) throw new Error("Memberstack admin API is not configured.");
      const data = await admin.createMember(payload);
      const member = memberFromAdmin(data);
      if (!member) throw new Error("Memberstack create returned no member id.");
      return member;
    },
    async findContactByEmail(email) {
      if (!ac) throw new Error("ActiveCampaign is not configured.");
      return ac.findContactByEmail(email);
    },
    async syncContact(input) {
      if (!ac) throw new Error("ActiveCampaign is not configured.");
      return ac.syncContact(input);
    },
    async getListStatus(contactId, list) {
      if (!ac) throw new Error("ActiveCampaign is not configured.");
      return ac.getListStatus(contactId, list);
    },
    async subscribeToList(contactId, list) {
      if (!ac) throw new Error("ActiveCampaign is not configured.");
      return ac.subscribeToList(contactId, list);
    },
    async resolveTagId(tagName) {
      if (!ac) throw new Error("ActiveCampaign is not configured.");
      return ac.resolveTagId(tagName, { create: true });
    },
    async addTag(contactId, tagId) {
      if (!ac) throw new Error("ActiveCampaign is not configured.");
      return ac.addTag(contactId, tagId);
    },
    readMarketingConsent: (shopifyOrderId) => fetchShopifyBuyerAcceptsMarketing(shopifyOrderId),
  };
}

export interface ShopifyBuyerBatchResult {
  mode: ShopifyBuyerProvisionMode;
  orders: number;
  results: BuyerProvisionResult[];
  failures?: Array<{ shopifyOrderId: string; orderNumber: string; error: string }>;
}

/** True when this order still needs an account, or ActiveCampaign can be retried on its own. */
export function buyerSetupStillNeeded(state: BuyerProvisionState | null): boolean {
  if (!state) return true;
  if (state.reviewStatus === "needs_review" || state.accountStatus === "needs_review") return false;
  const accountReady = state.accountStatus === "created" || state.accountStatus === "linked";
  if (!accountReady) return true;
  return state.acStatus !== "synced" && state.acStatus !== "skipped";
}

export function orderEligibleForScheduledBuyerSetup(order: ShopifyBuyerOrder): boolean {
  return (
    isPaidShopifyFinancialStatus(order.financialStatus) &&
    isAfterShopifyBuyerLaunch(order.processedAt)
  );
}

/**
 * Buyer setup for paid orders saved after the launch cutoff that still need an
 * account. One order's failure is recorded and the rest continue. Orders paid
 * at or before the cutoff, including #1059, are not loaded.
 */
export async function provisionBuyersAfterShopifyImport(options: {
  mode?: ShopifyBuyerProvisionMode;
  env?: NodeJS.ProcessEnv;
  orders?: ShopifyBuyerOrder[];
  store?: BuyerProvisionStore;
  deps?: ShopifyBuyerProvisionDeps;
} = {}): Promise<ShopifyBuyerBatchResult> {
  const env = options.env ?? process.env;
  const mode = options.mode ?? shopifyBuyerProvisionMode(env);
  const store = options.store ?? createPostgresBuyerProvisionStore();
  const deps = options.deps ?? createLiveShopifyBuyerDeps(env);
  if (!options.store) await ensureShopifyBuyerSchema();
  const loaded =
    options.orders ??
    (await loadShopifyBuyerOrders({ processedAfter: SHOPIFY_BUYER_LAUNCH_CUTOFF }));
  const eligible = loaded.filter(orderEligibleForScheduledBuyerSetup);
  const results: BuyerProvisionResult[] = [];
  const failures: Array<{ shopifyOrderId: string; orderNumber: string; error: string }> = [];
  for (const order of eligible) {
    try {
      const existing = await store.get(order.shopifyOrderId);
      if (!buyerSetupStillNeeded(existing)) continue;
      results.push(await provisionShopifyBuyer(order, store, deps, mode));
    } catch (error) {
      failures.push({
        shopifyOrderId: order.shopifyOrderId,
        orderNumber: order.orderNumber,
        error: error instanceof Error ? error.message : "Buyer setup failed.",
      });
    }
  }
  return { mode, orders: results.length, results, failures };
}

export async function provisionShopifyBuyerOrders(options: {
  mode?: ShopifyBuyerProvisionMode;
  orderNumber?: string;
  shopifyOrderId?: string;
  /** Separate from the one-order pilot. Required to load every paid order. */
  allowBulk?: boolean;
  env?: NodeJS.ProcessEnv;
  orders?: ShopifyBuyerOrder[];
  store?: BuyerProvisionStore;
  deps?: ShopifyBuyerProvisionDeps;
} = {}): Promise<ShopifyBuyerBatchResult> {
  const env = options.env ?? process.env;
  const mode = options.mode ?? shopifyBuyerProvisionMode(env);
  const scope = options.orders
    ? null
    : resolveBuyerProvisionScope({
        orderNumber: options.orderNumber,
        shopifyOrderId: options.shopifyOrderId,
        allowBulk: options.allowBulk,
      });
  const store = options.store ?? createPostgresBuyerProvisionStore();
  const deps = options.deps ?? createLiveShopifyBuyerDeps(env);
  if (mode === "live" && !options.store) {
    await ensureShopifyBuyerSchema();
  }
  if (!options.store && mode === "dry_run") {
    await ensureShopifyBuyerSchema();
  }
  const orders =
    options.orders ??
    (await loadShopifyBuyerOrders({
      orderNumber: scope?.orderNumber,
      shopifyOrderId: scope?.shopifyOrderId,
    }));
  const results: BuyerProvisionResult[] = [];
  for (const order of orders) {
    results.push(await provisionShopifyBuyer(order, store, deps, mode));
  }
  return { mode, orders: results.length, results };
}

export function summarizeBuyerProvision(results: BuyerProvisionResult[]): {
  createAccounts: number;
  linkAccounts: number;
  skippedBeforeLaunch: number;
  subscribe: number;
  preserveUnsubscribe: number;
  noMarketingConsent: number;
  needsReview: number;
  failed: number;
} {
  return {
    createAccounts: results.filter((result) => result.accountAction === "create_free").length,
    linkAccounts: results.filter((result) => result.accountAction === "link_existing").length,
    skippedBeforeLaunch: results.filter((result) => result.accountAction === "skip_before_launch")
      .length,
    subscribe: results.filter((result) => result.marketingAction === "subscribe").length,
    preserveUnsubscribe: results.filter((result) => result.marketingAction === "preserve_unsubscribe")
      .length,
    noMarketingConsent: results.filter((result) => result.marketingAction === "no_consent").length,
    needsReview: results.filter((result) => result.reviewReason).length,
    failed: results.filter(
      (result) =>
        result.state.accountStatus === "failed" ||
        result.state.acStatus === "failed" ||
        result.acAction === "failed",
    ).length,
  };
}
