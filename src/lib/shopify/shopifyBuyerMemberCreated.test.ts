import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it, vi } from "vitest";

import {
  isShopifyBuyerAccountRecord,
  shopifyBuyerWelcomeDecision,
  SHOPIFY_BUYER_ACCOUNT_ORIGIN,
} from "./shopifyBuyerMemberCreated";

describe("shopify buyer member-created guard", () => {
  it("recognizes the Shopify origin on json, metadata, and custom fields", () => {
    expect(isShopifyBuyerAccountRecord({ json: { accountOrigin: SHOPIFY_BUYER_ACCOUNT_ORIGIN } })).toBe(
      true,
    );
    expect(
      isShopifyBuyerAccountRecord({ metaData: { accountOrigin: SHOPIFY_BUYER_ACCOUNT_ORIGIN } }),
    ).toBe(true);
    expect(
      isShopifyBuyerAccountRecord({ customFields: { "account-origin": SHOPIFY_BUYER_ACCOUNT_ORIGIN } }),
    ).toBe(true);
    expect(isShopifyBuyerAccountRecord({ json: { accountOrigin: "signup" } })).toBe(false);
  });

  it("skips the welcome path for a Shopify payload without a lookup", async () => {
    const getMember = vi.fn();
    const decision = await shopifyBuyerWelcomeDecision(
      { auth: { email: "buyer@example.com" }, json: { accountOrigin: SHOPIFY_BUYER_ACCOUNT_ORIGIN } },
      getMember,
    );
    expect(decision).toBe("skip");
    expect(getMember).not.toHaveBeenCalled();
  });

  it("skips when the stored member is a Shopify buyer", async () => {
    const decision = await shopifyBuyerWelcomeDecision(
      { auth: { email: "buyer@example.com" } },
      async () => ({ id: "mem_1", json: { accountOrigin: SHOPIFY_BUYER_ACCOUNT_ORIGIN } }),
    );
    expect(decision).toBe("skip");
  });

  it("continues for a normal signup and retries when the member cannot be confirmed", async () => {
    expect(
      await shopifyBuyerWelcomeDecision({ auth: { email: "member@example.com" } }, async () => ({
        id: "mem_2",
        json: {},
      })),
    ).toBe("continue");
    expect(
      await shopifyBuyerWelcomeDecision({ auth: { email: "member@example.com" } }, async () => null),
    ).toBe("retry");
    expect(
      await shopifyBuyerWelcomeDecision({ auth: { email: "member@example.com" } }, async () => {
        throw new Error("offline");
      }),
    ).toBe("retry");
    expect(
      await shopifyBuyerWelcomeDecision({ auth: { email: "member@example.com" } }, null),
    ).toBe("continue");
  });

  it("checks the Shopify guard before the signup contact sync and never subscribes", () => {
    const source = readFileSync(resolve("netlify/functions/memberstack-created.ts"), "utf8");
    expect(source).not.toContain("/api/3/contactLists");
    expect(source).toContain("subscribed: false");
    const guard = source.indexOf("shopifyBuyerWelcomeDecision");
    const sync = source.indexOf("/api/3/contact/sync");
    expect(guard).toBeGreaterThan(-1);
    expect(sync).toBeGreaterThan(guard);
  });
});
