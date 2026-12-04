import { describe, expect, it, vi } from "vitest";

import { SHOPIFY_BUYER_ACCOUNT_ORIGIN } from "../shopify/shopifyBuyerMemberCreated";
import { shopifyOrderVisibleToVerifiedEmail } from "./shopifyPurchaseHistory";
import { SHOPIFY_CUSTOMER_TAG } from "./shopifyBuyerProvision";
import {
  createMemoryBuyerProvisionStore,
  decideShopifyMarketing,
  isAfterShopifyBuyerLaunch,
  provisionShopifyBuyer,
  resolveBuyerProvisionScope,
  shopifyBuyerProvisionMode,
  type ShopifyBuyerMember,
  type ShopifyBuyerOrder,
  type ShopifyBuyerProvisionDeps,
} from "./shopifyBuyerProvision";
import { provisionShopifyBuyerOrders } from "./shopifyBuyerProvisionStore";

const ORDER_1059: ShopifyBuyerOrder = {
  shopifyOrderId: "gid-sanitized-1059",
  orderNumber: "1059",
  orderName: "#1059",
  checkoutEmail: "Buyer.1059@Example.com",
  firstName: "Pat",
  lastName: "Buyer",
  financialStatus: "paid",
  itemTitles: ["Taitexma TR260"],
  buyerAcceptsMarketing: false,
  processedAt: "2026-12-04T00:00:01.000Z",
};

function member(id: string, extra: Partial<ShopifyBuyerMember> = {}): ShopifyBuyerMember {
  return { id, planConnections: [], ...extra };
}

function deps(overrides: Partial<ShopifyBuyerProvisionDeps> = {}): ShopifyBuyerProvisionDeps & {
  calls: {
    create: Array<Record<string, unknown>>;
    send: string[];
    sync: string[];
    subscribe: string[];
    tags: string[];
  };
} {
  const calls = {
    create: [] as Array<Record<string, unknown>>,
    sync: [] as string[],
    subscribe: [] as string[],
    tags: [] as string[],
  };
  const members = new Map<string, ShopifyBuyerMember>();
  return {
    calls,
    async getMember(email) {
      return members.get(email) ?? null;
    },
    async createMember(payload) {
      calls.create.push(payload);
      const created = member("mem_new", {
        json: { accountOrigin: SHOPIFY_BUYER_ACCOUNT_ORIGIN },
      });
      members.set(String(payload.email), created);
      return created;
    },
    async findContactByEmail() {
      return null;
    },
    async syncContact(input) {
      calls.sync.push(input.email);
      return { id: "ac-1" };
    },
    async getListStatus() {
      return "not_on_list" as const;
    },
    async subscribeToList(contactId) {
      calls.subscribe.push(contactId);
    },
    async resolveTagId(tagName) {
      calls.tags.push(tagName);
      return "tag-shopify";
    },
    async addTag() {
      return undefined;
    },
    listId: "list-kin",
    ...overrides,
  };
}

describe("shopify buyer provision mode", () => {
  it("stays a dry run unless the matching site flag is set", () => {
    expect(
      shopifyBuyerProvisionMode({
        SITE_NAME: "kin-dev",
        SHOPIFY_BUYER_PROVISION_LIVE: "true",
      }),
    ).toBe("live");
    expect(shopifyBuyerProvisionMode({ SITE_NAME: "kin-dev" })).toBe("dry_run");
    expect(
      shopifyBuyerProvisionMode({
        SITE_ID: "7a6a8dde-c0a0-4a21-960d-dff3f0ba358b",
        CONTEXT: "production",
        SHOPIFY_BUYER_PROVISION_PRODUCTION_LIVE: "true",
      }),
    ).toBe("live");
    expect(
      shopifyBuyerProvisionMode({
        SITE_ID: "7a6a8dde-c0a0-4a21-960d-dff3f0ba358b",
        CONTEXT: "production",
        SHOPIFY_BUYER_PROVISION_LIVE: "true",
      }),
    ).toBe("dry_run");
    expect(
      shopifyBuyerProvisionMode({
        SITE_NAME: "kin-dev",
        SHOPIFY_BUYER_PROVISION_PRODUCTION_LIVE: "true",
      }),
    ).toBe("dry_run");
  });
});

describe("marketing consent", () => {
  it("subscribes only with checkout opt-in and no protected status", () => {
    expect(decideShopifyMarketing({ buyerAcceptsMarketing: true, listStatus: "not_on_list" })).toBe(
      "subscribe",
    );
    expect(decideShopifyMarketing({ buyerAcceptsMarketing: false, listStatus: "not_on_list" })).toBe(
      "no_consent",
    );
    expect(decideShopifyMarketing({ buyerAcceptsMarketing: null, listStatus: null })).toBe("no_consent");
    expect(decideShopifyMarketing({ buyerAcceptsMarketing: true, listStatus: "unsubscribed" })).toBe(
      "preserve_unsubscribe",
    );
    expect(decideShopifyMarketing({ buyerAcceptsMarketing: true, listStatus: "active" })).toBe(
      "preserve_existing",
    );
    expect(decideShopifyMarketing({ buyerAcceptsMarketing: false, listStatus: "active" })).toBe(
      "preserve_existing",
    );
  });
});

describe("provision shopify buyer", () => {
  it("leaves order 1059 out because it was paid before the launch cutoff", () => {
    expect(isAfterShopifyBuyerLaunch("2026-12-03T23:18:07.000Z")).toBe(false);
    expect(isAfterShopifyBuyerLaunch("2026-12-04T00:00:00.000Z")).toBe(false);
    expect(isAfterShopifyBuyerLaunch("2026-12-04T00:00:01.000Z")).toBe(true);
  });

  it("does not create an account for an order paid before the launch cutoff", async () => {
    const store = createMemoryBuyerProvisionStore();
    const client = deps();
    const result = await provisionShopifyBuyer(
      { ...ORDER_1059, processedAt: "2026-12-03T23:18:07.000Z" },
      store,
      client,
      "live",
    );
    expect(result.accountAction).toBe("skip_before_launch");
    expect(result.emailAction).toBe("skip");
    expect(result.acAction).toBe("skip");
    expect(client.calls.create).toEqual([]);
    expect(client.calls.sync).toEqual([]);
    expect(client.calls.subscribe).toEqual([]);
  });

  it("creates a free account without sending email for an order paid after the cutoff", async () => {
    const store = createMemoryBuyerProvisionStore();
    const client = deps();
    const first = await provisionShopifyBuyer(ORDER_1059, store, client, "live");
    expect(first.accountAction).toBe("create_free");
    expect(first.emailAction).toBe("skip");
    expect(first.state.emailStatus).toBe("not_applicable");
    expect(first.marketingAction).toBe("no_consent");
    expect(first.checkoutEmail).toBe("buyer.1059@example.com");
    expect(client.calls.create).toHaveLength(1);
    expect(client.calls.create[0]).not.toHaveProperty("plans");
    expect(client.calls.create[0]?.json).toEqual({ accountOrigin: SHOPIFY_BUYER_ACCOUNT_ORIGIN });
    expect(client.calls.create[0]?.loginRedirect).toBe("/account#purchase-history");
    expect(String(client.calls.create[0]?.password).length).toBeGreaterThanOrEqual(8);
    expect(client.calls.subscribe).toEqual([]);
    expect(client.calls.tags).toEqual([SHOPIFY_CUSTOMER_TAG]);

    const retry = await provisionShopifyBuyer(ORDER_1059, store, client, "live");
    expect(retry.emailAction).toBe("skip");
    expect(client.calls.create).toHaveLength(1);
    expect(client.calls.sync).toHaveLength(1);
  });

  it("links an existing member, keeps plans untouched, and does not send setup email", async () => {
    const store = createMemoryBuyerProvisionStore();
    const existing = member("mem_member", {
      planConnections: [{ planId: "pln_paid", active: true, status: "ACTIVE" }],
    });
    const client = deps({
      getMember: async () => existing,
    });
    const result = await provisionShopifyBuyer(
      { ...ORDER_1059, checkoutEmail: "member@example.com", buyerAcceptsMarketing: true },
      store,
      client,
      "live",
    );
    expect(result.accountAction).toBe("link_existing");
    expect(result.existingPlanIds).toEqual(["pln_paid"]);
    expect(result.memberstackId).toBe("mem_member");
    expect(result.emailAction).toBe("skip");
    expect(client.calls.create).toEqual([]);
    expect(result.marketingAction).toBe("subscribe");
    expect(client.calls.subscribe).toEqual(["ac-1"]);
  });

  it("does not subscribe without checkout opt-in", async () => {
    const store = createMemoryBuyerProvisionStore();
    const client = deps();
    const result = await provisionShopifyBuyer(ORDER_1059, store, client, "live");
    expect(result.marketingAction).toBe("no_consent");
    expect(client.calls.subscribe).toEqual([]);
    expect(client.calls.sync).toEqual(["buyer.1059@example.com"]);
  });

  it("preserves an unsubscribed contact even when checkout opted in", async () => {
    const store = createMemoryBuyerProvisionStore();
    const client = deps({
      findContactByEmail: async () => ({ id: "ac-old" }),
      getListStatus: async () => "unsubscribed",
    });
    const result = await provisionShopifyBuyer(
      { ...ORDER_1059, buyerAcceptsMarketing: true },
      store,
      client,
      "live",
    );
    expect(result.marketingAction).toBe("preserve_unsubscribe");
    expect(client.calls.subscribe).toEqual([]);
    expect(client.calls.tags).toEqual([SHOPIFY_CUSTOMER_TAG]);
  });

  it("flags a missing email and an ambiguous match without hiding the order", async () => {
    const store = createMemoryBuyerProvisionStore();
    const client = deps();
    const missing = await provisionShopifyBuyer(
      { ...ORDER_1059, shopifyOrderId: "no-email", checkoutEmail: "not-an-email" },
      store,
      client,
      "live",
    );
    expect(missing.reviewReason).toBe("no_usable_email");
    expect(missing.accountAction).toBe("review");
    expect(client.calls.create).toEqual([]);

    const ambiguous = deps({
      getMember: async (email) =>
        email.endsWith("@gmail.com") ? member("mem_a") : member("mem_b"),
    });
    const review = await provisionShopifyBuyer(
      {
        ...ORDER_1059,
        shopifyOrderId: "ambiguous",
        checkoutEmail: "shared.name@gmail.com",
      },
      store,
      ambiguous,
      "live",
    );
    expect(review.reviewReason).toBe("ambiguous_identity");
    expect(ambiguous.calls.create).toEqual([]);
    expect(store.states.has("no-email")).toBe(true);
    expect(store.states.has("ambiguous")).toBe(true);
  });

  it("retries a failed ActiveCampaign step without a second account or email", async () => {
    const store = createMemoryBuyerProvisionStore();
    const sync = vi.fn(async () => {
      throw new Error("ActiveCampaign unavailable");
    });
    const client = deps({ syncContact: sync });
    const failed = await provisionShopifyBuyer(ORDER_1059, store, client, "live");
    expect(failed.state.accountStatus).toBe("created");
    expect(failed.state.emailStatus).toBe("not_applicable");
    expect(failed.state.acStatus).toBe("failed");

    client.syncContact = async (input) => {
      client.calls.sync.push(input.email);
      return { id: "ac-retry" };
    };
    const retried = await provisionShopifyBuyer(ORDER_1059, store, client, "live");
    expect(retried.state.acStatus).toBe("synced");
    expect(retried.state.accountStatus).toBe("created");
    expect(client.calls.create).toHaveLength(1);
    expect(client.calls.sync).toEqual(["buyer.1059@example.com"]);
  });

  it("holds a stored customer email for review and does not create or email", async () => {
    const store = createMemoryBuyerProvisionStore();
    const client = deps();
    const result = await provisionShopifyBuyer(
      {
        ...ORDER_1059,
        shopifyOrderId: "old-row",
        checkoutEmail: null,
        unconfirmedEmail: "stored@example.com",
        emailSource: "stored_customer_email",
      },
      store,
      client,
      "live",
    );
    expect(result.reviewReason).toBe("unclear_email_owner");
    expect(result.accountAction).toBe("review");
    expect(result.emailAction).toBe("skip");
    expect(client.calls.create).toEqual([]);
    expect(client.calls.sync).toEqual([]);
  });

  it("creates one account when two orders for the same new email run together", async () => {
    const store = createMemoryBuyerProvisionStore();
    const client = deps({
      async createMember(payload) {
        await new Promise((resolve) => setTimeout(resolve, 30));
        client.calls.create.push(payload);
        return member("mem_new", {
          json: { accountOrigin: SHOPIFY_BUYER_ACCOUNT_ORIGIN },
        });
      },
    });
    const second: ShopifyBuyerOrder = {
      ...ORDER_1059,
      shopifyOrderId: "gid-1060",
      orderNumber: "1060",
    };
    const [first, other] = await Promise.all([
      provisionShopifyBuyer(ORDER_1059, store, client, "live"),
      provisionShopifyBuyer(second, store, client, "live"),
    ]);
    expect(client.calls.create).toHaveLength(1);
    expect(first.emailAction).toBe("skip");
    expect(other.emailAction).toBe("skip");
  });

  it("keeps the account when ActiveCampaign fails and does not send email", async () => {
    const store = createMemoryBuyerProvisionStore();
    const client = deps({
      syncContact: async () => {
        throw new Error("ActiveCampaign unavailable");
      },
    });
    const result = await provisionShopifyBuyer(ORDER_1059, store, client, "live");
    expect(result.accountAction).toBe("create_free");
    expect(result.state.accountStatus).toBe("created");
    expect(result.state.acStatus).toBe("failed");
    expect(result.emailAction).toBe("skip");
    expect(store.states.get("gid-sanitized-1059")?.accountStatus).toBe("created");
    expect(
      shopifyOrderVisibleToVerifiedEmail(
        { checkout_email: "buyer.1059@example.com" },
        ["buyer.1059@example.com"],
      ),
    ).toBe(true);
  });

  it("does not create, email, or subscribe during a dry run", async () => {
    const store = createMemoryBuyerProvisionStore();
    const client = deps();
    const result = await provisionShopifyBuyer(
      { ...ORDER_1059, buyerAcceptsMarketing: true },
      store,
      client,
      "dry_run",
    );
    expect(result.mode).toBe("dry_run");
    expect(result.accountAction).toBe("create_free");
    expect(result.emailAction).toBe("skip");
    expect(result.marketingAction).toBe("subscribe");
    expect(client.calls.create).toEqual([]);
    expect(client.calls.sync).toEqual([]);
    expect(client.calls.subscribe).toEqual([]);
    expect(store.states.size).toBe(0);
  });
});

describe("buyer provision scope", () => {
  it("keeps the pilot on one order and refuses every stored order", async () => {
    expect(resolveBuyerProvisionScope({ orderNumber: "#1059" })).toEqual({
      orderNumber: "1059",
      shopifyOrderId: undefined,
    });
    expect(resolveBuyerProvisionScope({ allowBulk: true })).toEqual({});
    expect(() => resolveBuyerProvisionScope({})).toThrow(/2026-12-04/);

    const store = createMemoryBuyerProvisionStore();
    await expect(
      provisionShopifyBuyerOrders({
        mode: "live",
        env: { SITE_NAME: "kin-dev", SHOPIFY_BUYER_PROVISION_LIVE: "true" },
        store,
      }),
    ).rejects.toThrow(/one Shopify order/);
    expect(store.states.size).toBe(0);
  });
});
