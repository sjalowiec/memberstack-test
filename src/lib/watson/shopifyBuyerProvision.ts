/**
 * Shopify buyer account and ActiveCampaign steps.
 *
 * Orders paid after the launch cutoff are linked to a free Memberstack account
 * or given one, using the verified checkout email. Password setup stays on
 * My Account and is started by the buyer. No setup email is sent. ActiveCampaign
 * is stored separately, so a contact sync failure can be retried without
 * touching the account or the purchase row. The order itself is never removed.
 * Live writes run only when the site flag allows them.
 */
import { randomBytes } from "node:crypto";

import type { ActiveCampaignListStatus } from "../activecampaign/client";
import { SHOPIFY_BUYER_ACCOUNT_ORIGIN } from "../shopify/shopifyBuyerMemberCreated";
import { isShopifyBuyerAccountRecord } from "../shopify/shopifyBuyerMemberCreated";
import {
  customerEmailLookupKeys,
  isCompleteCustomerEmail,
  normalizeCustomerEmail,
} from "./customerIdentifier";
import {
  isKinDevMemberstackRuntime,
} from "../../../netlify/functions/lib/memberstack-admin.js";

export const SHOPIFY_CUSTOMER_TAG = "Shopify customer";
export const PRODUCTION_BUYER_SITE_ID = "7a6a8dde-c0a0-4a21-960d-dff3f0ba358b";

export const PAID_SHOPIFY_FINANCIAL_STATUSES = [
  "paid",
  "partially_paid",
  "partially_refunded",
] as const;

export type ShopifyBuyerProvisionMode = "live" | "dry_run";

export type BuyerReviewReason =
  | "no_usable_email"
  | "ambiguous_identity"
  | "unclear_email_owner";

/**
 * Orders paid after this instant can get an account. #1059 was paid
 * 2026-12-03 23:18 UTC, so it and every earlier stored order stay out.
 */
export const SHOPIFY_BUYER_LAUNCH_CUTOFF = "2026-12-04T00:00:00.000Z";
const SHOPIFY_BUYER_LAUNCH_CUTOFF_MS = Date.parse(SHOPIFY_BUYER_LAUNCH_CUTOFF);

export function isAfterShopifyBuyerLaunch(processedAt: string | null | undefined): boolean {
  if (!processedAt) return false;
  const paidAt = Date.parse(processedAt);
  if (Number.isNaN(paidAt)) return false;
  return paidAt > SHOPIFY_BUYER_LAUNCH_CUTOFF_MS;
}

export type BuyerAccountStatus =
  | "pending"
  | "linked"
  | "created"
  | "needs_review"
  | "failed"
  | "skipped";

export type BuyerEmailStatus =
  | "pending"
  | "sending"
  | "sent"
  | "skipped_existing"
  | "not_applicable"
  | "failed";

export type BuyerAcStatus = "pending" | "synced" | "skipped" | "failed";

export type BuyerMarketingAction =
  | "subscribe"
  | "preserve_unsubscribe"
  | "preserve_existing"
  | "no_consent"
  | "blocked_status"
  | "skip";

export interface ShopifyBuyerOrder {
  shopifyOrderId: string;
  orderNumber: string;
  orderName: string | null;
  checkoutEmail: string | null;
  /**
   * Address stored only on customer_email. Before 21 Oct 2026 that column was
   * order.email, otherwise the Shopify customer profile. It is not proof of
   * who checked out, so it is held for review and is not used to create an
   * account or show the purchase.
   */
  unconfirmedEmail?: string | null;
  emailSource?: "checkout" | "stored_customer_email";
  firstName: string | null;
  lastName: string | null;
  financialStatus: string | null;
  /** Shopify processed_at. Missing or unparseable dates are before the launch cutoff. */
  processedAt?: string | null;
  itemTitles: string[];
  /** Null means the checkout checkbox was not stored. Undefined asks the reader. */
  buyerAcceptsMarketing?: boolean | null;
}

export interface ShopifyBuyerMember {
  id: string;
  planConnections?: Array<{ planId?: string; active?: boolean; status?: string } | null>;
  json?: Record<string, unknown> | null;
  metaData?: Record<string, unknown> | null;
  customFields?: Record<string, unknown> | null;
}

export interface BuyerProvisionState {
  shopifyOrderId: string;
  orderNumber: string;
  checkoutEmail: string | null;
  reviewStatus: "clear" | "needs_review";
  reviewReason: BuyerReviewReason | null;
  accountStatus: BuyerAccountStatus;
  accountMemberstackId: string | null;
  accountError: string | null;
  emailStatus: BuyerEmailStatus;
  emailError: string | null;
  acStatus: BuyerAcStatus;
  acContactId: string | null;
  acMarketingAction: BuyerMarketingAction | null;
  acError: string | null;
  buyerAcceptsMarketing: boolean | null;
}

export interface BuyerProvisionStore {
  get(shopifyOrderId: string): Promise<BuyerProvisionState | null>;
  save(state: BuyerProvisionState): Promise<void>;
  /**
   * One account creation at a time for this buyer.
   * claimed is false when another order holds the claim or the account is already ready.
   */
  claimBuyerAccount(
    checkoutEmail: string,
    shopifyOrderId: string,
  ): Promise<{ claimed: boolean; memberstackId: string | null }>;
  completeBuyerAccount(checkoutEmail: string, memberstackId: string): Promise<void>;
  releaseBuyerAccount(checkoutEmail: string, shopifyOrderId: string): Promise<void>;
}

export function resolveBuyerProvisionScope(options: {
  orderNumber?: string;
  shopifyOrderId?: string;
  allowBulk?: boolean;
}): { orderNumber?: string; shopifyOrderId?: string } {
  const orderNumber = options.orderNumber?.trim().replace(/^#/, "") || undefined;
  const shopifyOrderId = options.shopifyOrderId?.trim() || undefined;
  if (!orderNumber && !shopifyOrderId) {
    if (options.allowBulk === true) return {};
    throw new Error(
      `Buyer setup processes one Shopify order at a time. Orders paid at or before ${SHOPIFY_BUYER_LAUNCH_CUTOFF}, including #1059, are left out. Pass one order number, or run the separate bulk report with --all-paid.`,
    );
  }
  return { orderNumber, shopifyOrderId };
}

export interface ShopifyBuyerProvisionDeps {
  getMember: (email: string) => Promise<ShopifyBuyerMember | null>;
  createMember: (payload: Record<string, unknown>) => Promise<ShopifyBuyerMember>;
  findContactByEmail: (email: string) => Promise<{ id: string } | null>;
  syncContact: (input: {
    email: string;
    firstName?: string;
    lastName?: string;
  }) => Promise<{ id: string }>;
  getListStatus: (contactId: string, listId: string) => Promise<ActiveCampaignListStatus>;
  subscribeToList: (contactId: string, listId: string) => Promise<void>;
  resolveTagId: (tagName: string) => Promise<string | null>;
  addTag: (contactId: string, tagId: string) => Promise<void>;
  readMarketingConsent?: (shopifyOrderId: string) => Promise<boolean | null>;
  listId: string | null;
}

export interface BuyerProvisionResult {
  mode: ShopifyBuyerProvisionMode;
  orderNumber: string;
  shopifyOrderId: string;
  checkoutEmail: string | null;
  processedAt: string | null;
  emailSource: "checkout" | "stored_customer_email" | null;
  paid: boolean;
  reviewReason: BuyerReviewReason | null;
  accountAction:
    | "create_free"
    | "link_existing"
    | "review"
    | "skip_unpaid"
    | "skip_before_launch"
    | "unchanged";
  memberstackId: string | null;
  existingPlanIds: string[];
  emailAction: "skip";
  marketingAction: BuyerMarketingAction;
  acAction: "sync" | "skip" | "failed" | "unchanged";
  contactId: string | null;
  state: BuyerProvisionState;
}

export function shopifyBuyerProvisionMode(
  env: NodeJS.ProcessEnv = process.env,
): ShopifyBuyerProvisionMode {
  if (isKinDevMemberstackRuntime(env) && env.SHOPIFY_BUYER_PROVISION_LIVE === "true") {
    return "live";
  }
  const siteId = String(env.SITE_ID || "").trim().toLowerCase();
  if (
    !isKinDevMemberstackRuntime(env) &&
    siteId === PRODUCTION_BUYER_SITE_ID &&
    env.SHOPIFY_BUYER_PROVISION_PRODUCTION_LIVE === "true"
  ) {
    return "live";
  }
  return "dry_run";
}

export function usableCheckoutEmail(raw: string | null | undefined): string | null {
  const normalized = normalizeCustomerEmail(raw);
  if (!normalized || !isCompleteCustomerEmail(normalized)) return null;
  return normalized;
}

export function isPaidShopifyFinancialStatus(status: string | null | undefined): boolean {
  const value = (status || "").trim().toLowerCase();
  return (PAID_SHOPIFY_FINANCIAL_STATUSES as readonly string[]).includes(value);
}

/**
 * Checkout opt-in may subscribe only when the contact is not already on the
 * list. An existing unsubscribe, bounce, or unconfirmed status is left as-is.
 * An existing active subscription is also left as-is when this checkout did
 * not opt in. Missing consent does not enable marketing.
 */
export function decideShopifyMarketing(input: {
  buyerAcceptsMarketing: boolean | null;
  listStatus: ActiveCampaignListStatus | null;
}): BuyerMarketingAction {
  const status = input.listStatus;
  if (status === "unsubscribed") return "preserve_unsubscribe";
  if (status === "bounced" || status === "unconfirmed" || status === "unknown") {
    return "blocked_status";
  }
  if (status === "active") return "preserve_existing";
  if (input.buyerAcceptsMarketing === true && (status === "not_on_list" || status === null)) {
    return "subscribe";
  }
  return "no_consent";
}

export function createUnsentBuyerPassword(): string {
  return randomBytes(24).toString("base64url");
}

export function emptyBuyerProvisionState(order: ShopifyBuyerOrder): BuyerProvisionState {
  return {
    shopifyOrderId: order.shopifyOrderId,
    orderNumber: order.orderNumber,
    checkoutEmail: usableCheckoutEmail(order.checkoutEmail),
    reviewStatus: "clear",
    reviewReason: null,
    accountStatus: "pending",
    accountMemberstackId: null,
    accountError: null,
    emailStatus: "pending",
    emailError: null,
    acStatus: "pending",
    acContactId: null,
    acMarketingAction: null,
    acError: null,
    buyerAcceptsMarketing:
      order.buyerAcceptsMarketing === undefined ? null : order.buyerAcceptsMarketing,
  };
}

function accountStepDone(status: BuyerAccountStatus): boolean {
  return status === "linked" || status === "created" || status === "skipped" || status === "needs_review";
}

function emailStepDone(status: BuyerEmailStatus): boolean {
  return status === "sent" || status === "skipped_existing" || status === "not_applicable";
}

function acStepDone(status: BuyerAcStatus): boolean {
  return status === "synced" || status === "skipped";
}

async function matchMembers(
  email: string,
  getMember: ShopifyBuyerProvisionDeps["getMember"],
): Promise<
  | { status: "none" }
  | { status: "unique"; member: ShopifyBuyerMember }
  | { status: "ambiguous"; memberIds: string[] }
> {
  const found = new Map<string, ShopifyBuyerMember>();
  for (const key of customerEmailLookupKeys(email)) {
    const member = await getMember(key);
    if (!member?.id) continue;
    found.set(member.id, member);
  }
  if (found.size === 0) return { status: "none" };
  if (found.size > 1) return { status: "ambiguous", memberIds: [...found.keys()] };
  return { status: "unique", member: [...found.values()][0]! };
}

function planIds(member: ShopifyBuyerMember | null): string[] {
  if (!member?.planConnections) return [];
  return member.planConnections
    .map((connection) => connection?.planId?.trim() || "")
    .filter(Boolean);
}

async function resolveConsent(
  order: ShopifyBuyerOrder,
  deps: ShopifyBuyerProvisionDeps,
): Promise<boolean | null> {
  if (order.buyerAcceptsMarketing !== undefined) return order.buyerAcceptsMarketing;
  if (!deps.readMarketingConsent) return null;
  return deps.readMarketingConsent(order.shopifyOrderId);
}

function resultFrom(
  mode: ShopifyBuyerProvisionMode,
  order: ShopifyBuyerOrder,
  state: BuyerProvisionState,
  extra: Partial<BuyerProvisionResult> = {},
): BuyerProvisionResult {
  return {
    mode,
    orderNumber: order.orderNumber,
    shopifyOrderId: order.shopifyOrderId,
    checkoutEmail: state.checkoutEmail,
    processedAt: order.processedAt ?? null,
    emailSource: order.emailSource ?? (state.checkoutEmail ? "checkout" : null),
    paid: isPaidShopifyFinancialStatus(order.financialStatus),
    reviewReason: state.reviewReason,
    accountAction: extra.accountAction ?? "unchanged",
    memberstackId: state.accountMemberstackId,
    existingPlanIds: extra.existingPlanIds ?? [],
    emailAction: extra.emailAction ?? "skip",
    marketingAction: state.acMarketingAction ?? extra.marketingAction ?? "skip",
    acAction: extra.acAction ?? "unchanged",
    contactId: state.acContactId,
    state,
  };
}

export async function provisionShopifyBuyer(
  order: ShopifyBuyerOrder,
  store: BuyerProvisionStore,
  deps: ShopifyBuyerProvisionDeps,
  mode: ShopifyBuyerProvisionMode,
): Promise<BuyerProvisionResult> {
  const existing = await store.get(order.shopifyOrderId);
  const state = existing ?? emptyBuyerProvisionState(order);
  state.orderNumber = order.orderNumber;
  const email = usableCheckoutEmail(order.checkoutEmail);
  state.checkoutEmail = email;
  const paid = isPaidShopifyFinancialStatus(order.financialStatus);

  if (!paid) {
    if (!accountStepDone(state.accountStatus)) state.accountStatus = "skipped";
    if (!emailStepDone(state.emailStatus)) state.emailStatus = "not_applicable";
    if (!acStepDone(state.acStatus)) state.acStatus = "skipped";
    state.reviewStatus = "clear";
    state.reviewReason = null;
    if (mode === "live") await store.save(state);
    return resultFrom(mode, order, state, {
      accountAction: "skip_unpaid",
      emailAction: "skip",
      acAction: "skip",
      marketingAction: "skip",
    });
  }

  if (!isAfterShopifyBuyerLaunch(order.processedAt)) {
    if (!accountStepDone(state.accountStatus)) state.accountStatus = "skipped";
    state.emailStatus = "not_applicable";
    state.emailError = null;
    if (!acStepDone(state.acStatus)) state.acStatus = "skipped";
    state.reviewStatus = "clear";
    state.reviewReason = null;
    if (mode === "live") await store.save(state);
    return resultFrom(mode, order, state, {
      accountAction: "skip_before_launch",
      emailAction: "skip",
      acAction: "skip",
      marketingAction: "skip",
    });
  }

  if (order.emailSource === "stored_customer_email") {
    state.checkoutEmail = usableCheckoutEmail(order.unconfirmedEmail);
    state.reviewStatus = "needs_review";
    state.reviewReason = "unclear_email_owner";
    state.accountStatus = "needs_review";
    state.accountError =
      "Stored customer email is not a confirmed checkout address. Review before provisioning or showing this purchase.";
    state.emailStatus = "not_applicable";
    state.acStatus = "skipped";
    state.acMarketingAction = "skip";
    if (mode === "live") await store.save(state);
    return resultFrom(mode, order, state, {
      accountAction: "review",
      emailAction: "skip",
      acAction: "skip",
      marketingAction: "skip",
    });
  }

  if (!email) {
    state.reviewStatus = "needs_review";
    state.reviewReason = "no_usable_email";
    state.accountStatus = "needs_review";
    state.emailStatus = "not_applicable";
    state.acStatus = "skipped";
    state.acMarketingAction = "skip";
    if (mode === "live") await store.save(state);
    return resultFrom(mode, order, state, {
      accountAction: "review",
      emailAction: "skip",
      acAction: "skip",
      marketingAction: "skip",
    });
  }

  if (state.reviewStatus !== "needs_review" && state.accountStatus !== "needs_review") {
    // A later retry may clear review when the match becomes unique.
  }

  let match: Awaited<ReturnType<typeof matchMembers>>;
  try {
    match = await matchMembers(email, deps.getMember);
  } catch (error) {
    state.accountStatus = "failed";
    state.accountError = error instanceof Error ? error.message : "Member lookup failed.";
    if (mode === "live") await store.save(state);
    return resultFrom(mode, order, state, {
      accountAction: "unchanged",
      emailAction: "skip",
      acAction: "unchanged",
      marketingAction: "skip",
    });
  }

  if (match.status === "ambiguous") {
    state.reviewStatus = "needs_review";
    state.reviewReason = "ambiguous_identity";
    state.accountStatus = "needs_review";
    state.accountMemberstackId = null;
    state.emailStatus = "not_applicable";
    state.acStatus = "skipped";
    state.acMarketingAction = "skip";
    if (mode === "live") await store.save(state);
    return resultFrom(mode, order, state, {
      accountAction: "review",
      emailAction: "skip",
      acAction: "skip",
      marketingAction: "skip",
    });
  }

  state.reviewStatus = "clear";
  state.reviewReason = null;
  const existingPlans = match.status === "unique" ? planIds(match.member) : [];
  let accountAction: BuyerProvisionResult["accountAction"] = "unchanged";
  const shopifyCreatedMember =
    match.status === "unique" && isShopifyBuyerAccountRecord(match.member);

  if (state.accountStatus === "created" || state.accountStatus === "linked") {
    accountAction = "unchanged";
  } else if (match.status === "unique" && !shopifyCreatedMember) {
    state.accountStatus = "linked";
    state.accountMemberstackId = match.member.id;
    state.accountError = null;
    accountAction = "link_existing";
  } else if (match.status === "unique" && shopifyCreatedMember) {
    state.accountStatus = state.accountStatus === "created" ? "created" : "linked";
    state.accountMemberstackId = match.member.id;
    state.accountError = null;
    accountAction = "link_existing";
  } else if (mode === "dry_run") {
    accountAction = "create_free";
  } else {
    const accountClaim = await store.claimBuyerAccount(email, order.shopifyOrderId);
    if (!accountClaim.claimed) {
      const holder = await deps.getMember(email);
      if (holder?.id && !isShopifyBuyerAccountRecord(holder)) {
        state.accountStatus = "linked";
        state.accountMemberstackId = holder.id;
        state.accountError = null;
        accountAction = "link_existing";
      } else if (holder?.id) {
        state.accountStatus = "created";
        state.accountMemberstackId = holder.id;
        state.accountError = null;
        accountAction = "link_existing";
      } else {
        state.accountStatus = "pending";
        state.accountError = "Another order is creating this buyer's account.";
        accountAction = "unchanged";
      }
    } else {
      try {
        const created = await deps.createMember({
          email,
          password: createUnsentBuyerPassword(),
          json: { accountOrigin: SHOPIFY_BUYER_ACCOUNT_ORIGIN },
          metaData: { accountOrigin: SHOPIFY_BUYER_ACCOUNT_ORIGIN },
          loginRedirect: "/account#purchase-history",
          ...(order.firstName || order.lastName
            ? {
                customFields: {
                  ...(order.firstName ? { "first-name": order.firstName } : {}),
                  ...(order.lastName ? { "last-name": order.lastName } : {}),
                },
              }
            : {}),
        });
        if (!created?.id) {
          throw new Error("Memberstack create returned no member id.");
        }
        await store.completeBuyerAccount(email, created.id);
        state.accountStatus = "created";
        state.accountMemberstackId = created.id;
        state.accountError = null;
        accountAction = "create_free";
      } catch (error) {
        await store.releaseBuyerAccount(email, order.shopifyOrderId);
        const message = error instanceof Error ? error.message : "Account creation failed.";
        const duplicate = /already exists|duplicate|409/i.test(message);
        if (duplicate) {
          const again = await deps.getMember(email);
          if (again?.id && !isShopifyBuyerAccountRecord(again)) {
            state.accountStatus = "linked";
            state.accountMemberstackId = again.id;
            state.accountError = null;
            accountAction = "link_existing";
          } else if (again?.id) {
            state.accountStatus = "created";
            state.accountMemberstackId = again.id;
            state.accountError = null;
            accountAction = "create_free";
          } else {
            state.accountStatus = "failed";
            state.accountError = message;
            accountAction = "unchanged";
          }
        } else {
          state.accountStatus = "failed";
          state.accountError = message;
          accountAction = "unchanged";
        }
      }
    }
  }

  state.emailStatus = "not_applicable";
  state.emailError = null;
  if (
    mode === "live" &&
    (state.accountStatus === "created" || state.accountStatus === "linked")
  ) {
    await store.save(state);
  }

  let marketingAction: BuyerMarketingAction = "skip";
  let acAction: BuyerProvisionResult["acAction"] = "unchanged";
  if (acStepDone(state.acStatus)) {
    acAction = "unchanged";
    marketingAction = state.acMarketingAction ?? "skip";
  } else if (state.accountStatus === "needs_review" || !email) {
    state.acStatus = "skipped";
    acAction = "skip";
  } else {
    const consent = await resolveConsent(order, deps);
    state.buyerAcceptsMarketing = consent;
    try {
      const found = await deps.findContactByEmail(email);
      const listStatus = found && deps.listId
        ? await deps.getListStatus(found.id, deps.listId)
        : found
          ? null
          : null;
      marketingAction = decideShopifyMarketing({
        buyerAcceptsMarketing: consent,
        listStatus: found ? listStatus : null,
      });
      if (!deps.listId && marketingAction === "subscribe") {
        marketingAction = "no_consent";
      }
      state.acMarketingAction = marketingAction;

      if (mode === "dry_run") {
        acAction = "sync";
        state.acContactId = found?.id ?? null;
      } else {
        const contact = await deps.syncContact({
          email,
          ...(order.firstName ? { firstName: order.firstName } : {}),
          ...(order.lastName ? { lastName: order.lastName } : {}),
        });
        state.acContactId = contact.id;
        const tagId = await deps.resolveTagId(SHOPIFY_CUSTOMER_TAG);
        if (!tagId) {
          throw new Error("Shopify customer tag could not be resolved.");
        }
        await deps.addTag(contact.id, tagId);
        if (marketingAction === "subscribe" && deps.listId) {
          const current = await deps.getListStatus(contact.id, deps.listId);
          const confirmed = decideShopifyMarketing({
            buyerAcceptsMarketing: consent,
            listStatus: current,
          });
          state.acMarketingAction = confirmed;
          marketingAction = confirmed;
          if (confirmed === "subscribe") {
            await deps.subscribeToList(contact.id, deps.listId);
          }
        }
        state.acStatus = "synced";
        state.acError = null;
        acAction = "sync";
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : "ActiveCampaign sync failed.";
      const notConfigured = /not configured/i.test(message);
      if (mode === "dry_run" && notConfigured) {
        state.acError = message;
        state.acMarketingAction = "skip";
        marketingAction = "skip";
        acAction = "skip";
      } else {
        state.acStatus = "failed";
        state.acError = message;
        state.acMarketingAction = marketingAction;
        acAction = "failed";
      }
    }
  }

  if (mode === "live") await store.save(state);

  return resultFrom(mode, order, state, {
    accountAction,
    existingPlanIds: existingPlans,
    emailAction: "skip",
    marketingAction,
    acAction,
  });
}

export function createMemoryBuyerProvisionStore(): BuyerProvisionStore & {
  states: Map<string, BuyerProvisionState>;
  accounts: Map<string, { shopifyOrderId: string; memberstackId: string | null; status: "creating" | "ready" }>;
} {
  const states = new Map<string, BuyerProvisionState>();
  const accounts = new Map<
    string,
    { shopifyOrderId: string; memberstackId: string | null; status: "creating" | "ready" }
  >();
  return {
    states,
    accounts,
    async get(shopifyOrderId) {
      const state = states.get(shopifyOrderId);
      return state ? { ...state } : null;
    },
    async save(state) {
      states.set(state.shopifyOrderId, { ...state });
    },
    async claimBuyerAccount(checkoutEmail, shopifyOrderId) {
      const current = accounts.get(checkoutEmail);
      if (!current) {
        accounts.set(checkoutEmail, { shopifyOrderId, memberstackId: null, status: "creating" });
        return { claimed: true, memberstackId: null };
      }
      if (current.memberstackId || current.status === "ready") {
        return { claimed: false, memberstackId: current.memberstackId };
      }
      if (current.shopifyOrderId === shopifyOrderId) {
        return { claimed: true, memberstackId: null };
      }
      return { claimed: false, memberstackId: null };
    },
    async completeBuyerAccount(checkoutEmail, memberstackId) {
      const current = accounts.get(checkoutEmail);
      accounts.set(checkoutEmail, {
        shopifyOrderId: current?.shopifyOrderId ?? "",
        memberstackId,
        status: "ready",
      });
    },
    async releaseBuyerAccount(checkoutEmail, shopifyOrderId) {
      const current = accounts.get(checkoutEmail);
      if (
        current?.status === "creating" &&
        current.shopifyOrderId === shopifyOrderId &&
        !current.memberstackId
      ) {
        accounts.delete(checkoutEmail);
      }
    },
  };
}
