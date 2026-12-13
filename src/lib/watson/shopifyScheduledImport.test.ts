import { describe, expect, it } from "vitest";

import { SHOPIFY_BUYER_ACCOUNT_ORIGIN } from "../shopify/shopifyBuyerMemberCreated";
import type { ShopifySyncResult } from "./shopifyOrdersSync";
import { runScheduledShopifyImport } from "./shopifyScheduledImport";
import {
  createMemoryBuyerProvisionStore,
  type ShopifyBuyerMember,
  type ShopifyBuyerOrder,
  type ShopifyBuyerProvisionDeps,
} from "./shopifyBuyerProvision";
import {
  buyerSetupStillNeeded,
  provisionBuyersAfterShopifyImport,
} from "./shopifyBuyerProvisionStore";

function savedSync(): ShopifySyncResult {
  return {
    ok: true,
    syncRunId: "1",
    lookbackDays: 90,
    ordersFetched: 1,
    ordersAdded: 1,
    ordersUpdated: 0,
    errorMessage: null,
    completedAt: "2026-12-04T01:00:00.000Z",
  };
}

function order(partial: Partial<ShopifyBuyerOrder> & Pick<ShopifyBuyerOrder, "shopifyOrderId" | "orderNumber">): ShopifyBuyerOrder {
  return {
    orderName: `#${partial.orderNumber}`,
    checkoutEmail: `${partial.orderNumber}@example.com`,
    firstName: "Pat",
    lastName: "Buyer",
    financialStatus: "paid",
    itemTitles: ["Scheduled buyer test swatch"],
    buyerAcceptsMarketing: false,
    processedAt: "2026-12-04T00:00:01.000Z",
    ...partial,
  };
}

function client(overrides: Partial<ShopifyBuyerProvisionDeps> = {}): ShopifyBuyerProvisionDeps & {
  calls: { create: string[]; sync: string[] };
} {
  const calls = { create: [] as string[], sync: [] as string[] };
  const members = new Map<string, ShopifyBuyerMember>();
  return {
    calls,
    listId: "list-kin",
    async getMember(email) {
      return members.get(email) ?? null;
    },
    async createMember(payload) {
      const email = String(payload.email);
      calls.create.push(email);
      const created = {
        id: `mem_${email}`,
        planConnections: [],
        json: { accountOrigin: SHOPIFY_BUYER_ACCOUNT_ORIGIN },
      };
      members.set(email, created);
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
    async subscribeToList() {
      return undefined;
    },
    async resolveTagId() {
      return "tag-shopify";
    },
    async addTag() {
      return undefined;
    },
    ...overrides,
  };
}

describe("scheduled buyer setup", () => {
  it("does not run buyer setup when the import did not save orders", async () => {
    let provisioned = false;
    const run = await runScheduledShopifyImport({
      syncOrders: async () => ({ ...savedSync(), ok: false, errorMessage: "Shopify unavailable" }),
      provisionBuyers: async () => {
        provisioned = true;
        return { mode: "live", orders: 0, results: [], failures: [] };
      },
    });
    expect(run.buyerSetup).toBeNull();
    expect(provisioned).toBe(false);
  });

  it("runs buyer setup after a saved import and keeps going when one order throws", async () => {
    const store = createMemoryBuyerProvisionStore();
    const realGet = store.get.bind(store);
    store.get = async (shopifyOrderId) => {
      if (shopifyOrderId === "gid-fail") throw new Error("Watson unavailable");
      return realGet(shopifyOrderId);
    };
    const deps = client();
    const early = order({
      shopifyOrderId: "gid-1059",
      orderNumber: "1059",
      checkoutEmail: "kerry.example@example.com",
      processedAt: "2026-12-03T23:18:07.000Z",
    });
    const failing = order({ shopifyOrderId: "gid-fail", orderNumber: "1101" });
    const eligible = order({ shopifyOrderId: "gid-ok", orderNumber: "1102" });
    const run = await runScheduledShopifyImport({
      syncOrders: async () => savedSync(),
      provisionBuyers: (options) =>
        provisionBuyersAfterShopifyImport({
          ...options,
          mode: "live",
          store,
          deps,
          orders: [early, failing, eligible],
        }),
    });
    expect(run.sync.ok).toBe(true);
    expect(run.buyerSetup?.failures).toEqual([
      {
        shopifyOrderId: "gid-fail",
        orderNumber: "1101",
        error: "Watson unavailable",
      },
    ]);
    expect(deps.calls.create).toEqual(["1102@example.com"]);
    expect(store.states.get("gid-ok")?.accountStatus).toBe("created");
    expect(store.states.has("gid-1059")).toBe(false);
    expect(run.buyerSetup?.results.every((result) => result.emailAction === "skip")).toBe(true);
  });

  it("creates one account when the same eligible order is set up twice", async () => {
    const store = createMemoryBuyerProvisionStore();
    const deps = client();
    const eligible = order({ shopifyOrderId: "gid-twice", orderNumber: "1103" });
    const first = await provisionBuyersAfterShopifyImport({
      mode: "live",
      store,
      deps,
      orders: [eligible],
    });
    const second = await provisionBuyersAfterShopifyImport({
      mode: "live",
      store,
      deps,
      orders: [eligible],
    });
    expect(first.results[0]?.accountAction).toBe("create_free");
    expect(second.orders).toBe(0);
    expect(deps.calls.create).toEqual(["1103@example.com"]);
  });

  it("retries ActiveCampaign without creating a second account", async () => {
    const store = createMemoryBuyerProvisionStore();
    let attempts = 0;
    const deps = client({
      async syncContact() {
        attempts += 1;
        throw new Error("ActiveCampaign HTTP 403");
      },
    });
    const eligible = order({ shopifyOrderId: "gid-ac", orderNumber: "1104" });
    const first = await provisionBuyersAfterShopifyImport({
      mode: "live",
      store,
      deps,
      orders: [eligible],
    });
    const second = await provisionBuyersAfterShopifyImport({
      mode: "live",
      store,
      deps,
      orders: [eligible],
    });
    expect(first.results[0]?.state.accountStatus).toBe("created");
    expect(first.results[0]?.state.acStatus).toBe("failed");
    expect(second.results[0]?.state.accountStatus).toBe("created");
    expect(second.results[0]?.acAction).toBe("failed");
    expect(deps.calls.create).toHaveLength(1);
    expect(attempts).toBe(2);
    expect(buyerSetupStillNeeded(store.states.get("gid-ac") ?? null)).toBe(true);
  });
});
