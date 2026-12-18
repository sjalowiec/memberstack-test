import { afterEach, describe, expect, it, vi } from "vitest";
import { PATTERN_BUILDER_UPGRADE_CONFIGS } from "../patterns/patternBuilderUpgradeConfig";
import { buildPatternBuilderLifetimeCheckoutReturnUrls } from "../patterns/patternBuilderLifetimeCheckout";
import {
  decorateCheckoutSuccessUrl,
  GA_CAMPAIGN_TTL_MS,
  rememberGaCampaign,
  type GaCampaignStorage,
} from "./gaCampaign";
import {
  checkoutReferenceFromReturn,
  createCheckoutReference,
  rememberCheckoutReference,
  sessionMatchingCheckoutReference,
} from "./checkoutReference";
import { membershipCheckoutMetadata, patternCheckoutMetadata } from "./purchaseCatalog";
import {
  reportConfirmedPurchase,
  resetPurchaseGaForTests,
  type PurchaseGaStorage,
} from "./purchaseGa";
import { reportPurchaseReturn, resetPurchaseReturnBootForTests } from "./purchaseReturnClient";
import { purchaseConfirmationStripeSecret } from "./purchaseStripeSecret";
import { confirmStripeCheckoutSession } from "./stripePurchaseConfirmation";
import { MEMBERSHIPS } from "../../config/memberships";
import { PATTERN_BUILDER_LIFETIME_PURCHASES } from "../../config/patternBuilderLifetime";

const MEMBERSHIP_SESSION = "cs_test_membership1234";
const PATTERN_SESSION = "cs_test_pattern123456";

function memoryStorage(): GaCampaignStorage & PurchaseGaStorage {
  const store = new Map<string, string>();
  return {
    getItem: (key) => store.get(key) ?? null,
    setItem: (key, value) => {
      store.set(key, value);
    },
    removeItem: (key) => {
      store.delete(key);
    },
  };
}

function paidSession(partial: Record<string, unknown>) {
  return {
    id: MEMBERSHIP_SESSION,
    payment_status: "paid",
    currency: "usd",
    amount_total: 1999,
    ...partial,
  };
}

describe("checkout campaign", () => {
  it("copies the landing source onto the Stripe success URL without encoding the session placeholder", () => {
    const storage = memoryStorage();
    const url = decorateCheckoutSuccessUrl(
      "https://kin-dev.netlify.app/signup/thank-you",
      "https://kin-dev.netlify.app/membership?utm_source=chatgpt.com&utm_medium=referral",
      storage,
      1_000,
    );

    expect(url).toBe(
      "https://kin-dev.netlify.app/signup/thank-you?utm_source=chatgpt.com&utm_medium=referral&session_id={CHECKOUT_SESSION_ID}",
    );
    expect(url).not.toContain("%7B");
  });

  it("keeps the landing campaign when checkout starts on a page that no longer has the utm params", () => {
    const storage = memoryStorage();
    rememberGaCampaign(
      "https://kin-dev.netlify.app/membership?utm_source=chatgpt.com&utm_medium=referral",
      storage,
      1_000,
    );
    const url = decorateCheckoutSuccessUrl(
      "https://kin-dev.netlify.app/patterns/sleeveless/builder?new=1&builderPurchase=success&builder=sleeveless",
      "https://kin-dev.netlify.app/patterns/sleeveless/builder?new=1",
      storage,
      5_000,
    );

    expect(url).toContain("utm_source=chatgpt.com");
    expect(url).toContain("utm_medium=referral");
    expect(url).toContain("session_id={CHECKOUT_SESSION_ID}");
    expect(url.indexOf("session_id=")).toBeGreaterThan(url.indexOf("utm_medium="));
  });

  it("drops a campaign that is older than the checkout window", () => {
    const storage = memoryStorage();
    rememberGaCampaign(
      "https://kin-dev.netlify.app/?utm_source=chatgpt.com&utm_medium=referral",
      storage,
      1_000,
    );
    const url = decorateCheckoutSuccessUrl(
      "https://kin-dev.netlify.app/signup/thank-you",
      "https://kin-dev.netlify.app/membership",
      storage,
      1_000 + GA_CAMPAIGN_TTL_MS + 1,
    );
    expect(url).not.toContain("utm_source=");
    expect(url).toContain("session_id={CHECKOUT_SESSION_ID}");
  });
});

describe("stripe purchase confirmation", () => {
  it("confirms a paid membership with the Stripe amount and membership item", () => {
    const result = confirmStripeCheckoutSession(
      paidSession({
        metadata: membershipCheckoutMetadata("monthly"),
      }),
    );
    expect(result).toEqual({
      confirmed: true,
      transactionId: MEMBERSHIP_SESSION,
      value: 19.99,
      currency: "USD",
      items: [
        {
          item_id: MEMBERSHIPS.membership.prices.monthly.memberstackPriceId,
          item_name: "Knit it Now Membership",
          item_category: "membership",
          item_variant: "monthly",
          price: 19.99,
          quantity: 1,
        },
      ],
    });
  });

  it("confirms a paid pattern builder from the Stripe product when metadata is missing", () => {
    const result = confirmStripeCheckoutSession(
      paidSession({
        id: PATTERN_SESSION,
        amount_total: 4999,
        line_items: {
          data: [
            {
              quantity: 1,
              amount_total: 4999,
              price: { id: "price_pattern", product: PATTERN_BUILDER_LIFETIME_PURCHASES.sleeveless.stripeProductId },
            },
          ],
        },
      }),
    );
    expect(result.confirmed).toBe(true);
    if (!result.confirmed) return;
    expect(result.value).toBe(49.99);
    expect(result.items[0]).toMatchObject({
      item_category: "pattern",
      item_variant: "sleeveless",
      item_name: PATTERN_BUILDER_LIFETIME_PURCHASES.sleeveless.name,
      item_id: PATTERN_BUILDER_LIFETIME_PURCHASES.sleeveless.stripeProductId,
    });
  });

  it("does not confirm an unpaid session, a zero charge, or an unrelated product", () => {
    expect(
      confirmStripeCheckoutSession(paidSession({ payment_status: "unpaid" })).confirmed,
    ).toBe(false);
    expect(confirmStripeCheckoutSession(paidSession({ amount_total: 0 })).confirmed).toBe(false);
    expect(
      confirmStripeCheckoutSession(
        paidSession({
          line_items: { data: [{ quantity: 1, amount_total: 1999, price: { product: "prod_machine" } }] },
        }),
      ).confirmed,
    ).toBe(false);
  });
});

describe("GA4 purchase send", () => {
  afterEach(() => {
    resetPurchaseGaForTests();
    resetPurchaseReturnBootForTests();
  });

  function purchaseCalls() {
    const calls: Array<Record<string, unknown>> = [];
    const gtag = vi.fn((_command: "event", _name: string, params: Record<string, unknown>) => {
      calls.push(params);
    });
    return { calls, gtag };
  }

  const membership = confirmStripeCheckoutSession(
    paidSession({ metadata: membershipCheckoutMetadata("monthly") }),
  );
  const pattern = confirmStripeCheckoutSession(
    paidSession({
      id: PATTERN_SESSION,
      amount_total: 4999,
      metadata: patternCheckoutMetadata("sleeveless"),
    }),
  );

  it("sends one production purchase and blocks a reload of the same order", () => {
    if (!membership.confirmed) throw new Error("fixture");
    const storage = memoryStorage();
    const { calls, gtag } = purchaseCalls();
    const context = {
      hostname: "knititnow.com",
      isViteDev: false,
      measurementId: "G-WK4VG3CNQM",
      gtag,
      storage,
      now: 10_000,
    };
    expect(reportConfirmedPurchase(membership, context).sent).toBe(true);
    expect(reportConfirmedPurchase(membership, { ...context, now: 11_000 }).sent).toBe(false);
    expect(calls).toHaveLength(1);
    expect(calls[0]).toMatchObject({
      transaction_id: MEMBERSHIP_SESSION,
      value: 19.99,
      currency: "USD",
    });
    expect(calls[0]?.debug_mode).toBeUndefined();
    expect(calls[0]?.items).toEqual([
      expect.objectContaining({ item_category: "membership", item_variant: "monthly" }),
    ]);
  });

  it("marks a DEV purchase as debug and still sends a later different order once", () => {
    if (!membership.confirmed || !pattern.confirmed) throw new Error("fixture");
    const { calls, gtag } = purchaseCalls();
    const storage = memoryStorage();
    expect(
      reportConfirmedPurchase(membership, {
        hostname: "kin-dev.netlify.app",
        isViteDev: false,
        measurementId: "G-WK4VG3CNQM",
        gtag,
        storage,
      }).sent,
    ).toBe(true);
    expect(
      reportConfirmedPurchase(pattern, {
        hostname: "kin-dev.netlify.app",
        isViteDev: false,
        measurementId: "G-WK4VG3CNQM",
        gtag,
        storage,
      }).sent,
    ).toBe(true);
    expect(calls.map((call) => call.debug_mode)).toEqual([true, true]);
    expect(calls[1]?.items).toEqual([
      expect.objectContaining({ item_category: "pattern", item_variant: "sleeveless", price: 49.99 }),
    ]);
  });

  it("does not send from localhost", () => {
    if (!membership.confirmed) throw new Error("fixture");
    const { calls, gtag } = purchaseCalls();
    expect(
      reportConfirmedPurchase(membership, {
        hostname: "localhost",
        isViteDev: true,
        measurementId: "G-WK4VG3CNQM",
        gtag,
      }).sent,
    ).toBe(false);
    expect(calls).toHaveLength(0);
  });

  it("sends from the confirmed return payload only, and only once", async () => {
    const { calls, gtag } = purchaseCalls();
    const storage = memoryStorage();
    const body = confirmStripeCheckoutSession(
      paidSession({ metadata: membershipCheckoutMetadata("annual"), amount_total: 22800 }),
    );
    const fetchSession = vi.fn().mockResolvedValue(body);
    const deps = {
      href: `https://kin-dev.netlify.app/signup/thank-you?session_id=${MEMBERSHIP_SESSION}&utm_source=chatgpt.com&utm_medium=referral`,
      hostname: "kin-dev.netlify.app",
      isViteDev: false,
      publicSiteEnv: "dev",
      measurementId: "G-WK4VG3CNQM",
      storage,
      gtag,
      fetchSession,
      now: 20_000,
    };
    expect(await reportPurchaseReturn(deps)).toBe(true);
    expect(await reportPurchaseReturn(deps)).toBe(false);
    expect(fetchSession).toHaveBeenCalledTimes(2);
    expect(calls).toHaveLength(1);
    expect(calls[0]).toMatchObject({
      transaction_id: MEMBERSHIP_SESSION,
      value: 228,
      currency: "USD",
      debug_mode: true,
    });
    expect(calls[0]?.items).toEqual([
      expect.objectContaining({ item_category: "membership", item_variant: "annual" }),
    ]);
  });

  it("does not send a DEV purchase when the test measurement id is not configured", () => {
    if (!membership.confirmed) throw new Error("fixture");
    const { calls, gtag } = purchaseCalls();
    expect(
      reportConfirmedPurchase(membership, {
        hostname: "kin-dev.netlify.app",
        isViteDev: false,
        measurementId: "",
        gtag,
        storage: memoryStorage(),
      }).sent,
    ).toBe(false);
    expect(calls).toHaveLength(0);
  });

  it("does not send when Stripe has not confirmed payment", async () => {
    const { calls, gtag } = purchaseCalls();
    expect(
      await reportPurchaseReturn({
        href: `https://knititnow.com/signup/thank-you?session_id=${MEMBERSHIP_SESSION}`,
        hostname: "knititnow.com",
        isViteDev: false,
        measurementId: "G-WK4VG3CNQM",
        gtag,
        storage: memoryStorage(),
        fetchSession: vi.fn().mockResolvedValue({ confirmed: false, reason: "unpaid" }),
      }),
    ).toBe(false);
    expect(calls).toHaveLength(0);
  });
});

describe("payment link purchases", () => {
  it("confirms a printable PDF from its Payment Link id and the amount Stripe collected", () => {
    const result = confirmStripeCheckoutSession(
      paidSession({
        id: "cs_test_pdforder12345",
        amount_total: 1499,
        payment_link: "plink_1TC5zXCW7QxJHpQOsDbz1Wrp",
        line_items: {
          data: [
            {
              quantity: 1,
              amount_total: 1499,
              price: { id: "price_1TC5zUCW7QxJHpQOFGijR9sD", product: "prod_UAQrHwZdhtys66" },
            },
          ],
        },
      }),
    );
    expect(result).toMatchObject({
      confirmed: true,
      transactionId: "cs_test_pdforder12345",
      value: 14.99,
      currency: "USD",
      items: [
        expect.objectContaining({
          item_category: "pdf",
          item_id: "prod_UAQrHwZdhtys66",
          item_variant: "charting-rulers",
        }),
      ],
    });
  });

  it("confirms an ebook from the Payment Link URL after Stripe says it is paid", () => {
    const result = confirmStripeCheckoutSession(
      paidSession({
        id: "cs_test_ebookorder123",
        amount_total: 2495,
        line_items: {
          data: [{ quantity: 1, amount_total: 2495, price: { product: "prod_U8maiMA6G6uD16" } }],
        },
      }),
      { paymentLinkUrl: "https://buy.stripe.com/6oU5kC25E1Y76Lk1hU0oM0d" },
    );
    expect(result).toMatchObject({
      confirmed: true,
      value: 24.95,
      items: [
        expect.objectContaining({
          item_category: "ebook",
          item_id: "prod_U8maiMA6G6uD16",
          item_name: "Add a Hood to Any Knitting Pattern",
          item_variant: "728",
        }),
      ],
    });
  });

});

describe("pattern checkout return url", () => {
  it("adds the session placeholder to the success URL and leaves cancel alone", () => {
    const loc = {
      href: "https://kin-dev.netlify.app/patterns/drop-shoulder/builder?new=1&utm_source=chatgpt.com&utm_medium=referral",
    } as Location;
    const { successUrl, cancelUrl } = buildPatternBuilderLifetimeCheckoutReturnUrls(
      PATTERN_BUILDER_UPGRADE_CONFIGS["drop-shoulder"],
      loc,
    );
    expect(successUrl).toContain("builderPurchase=success");
    expect(successUrl).toContain("utm_source=chatgpt.com");
    expect(successUrl).toContain("utm_medium=referral");
    expect(successUrl).toContain("session_id={CHECKOUT_SESSION_ID}");
    expect(successUrl).not.toContain("%7B");
    expect(cancelUrl).not.toContain("session_id=");
    expect(cancelUrl).toContain("builderPurchase=canceled");
  });
});

describe("purchase confirmation stripe key", () => {
  const liveKey = "rk_live_existing";
  const testKey = "rk_test_separate";

  it("uses the separate test key on kin-dev and ignores the existing secret", () => {
    const result = purchaseConfirmationStripeSecret({
      hostname: "kin-dev.netlify.app",
      secretKey: liveKey,
      testSecretKey: testKey,
    });
    expect(result).toEqual({ ok: true, secret: testKey });
  });

  it("does not fall back to the existing secret when the test key is missing", () => {
    const result = purchaseConfirmationStripeSecret({
      hostname: "kin-dev.netlify.app",
      secretKey: liveKey,
      testSecretKey: "",
    });
    expect(result).toEqual({ ok: false, reason: "test-key-missing" });
  });

  it("rejects a live key placed in the test setting", () => {
    const result = purchaseConfirmationStripeSecret({
      hostname: "kin-dev.netlify.app",
      secretKey: liveKey,
      testSecretKey: liveKey,
    });
    expect(result).toEqual({ ok: false, reason: "test-key-rejected" });
  });

  it("keeps the existing secret on production", () => {
    const result = purchaseConfirmationStripeSecret({
      hostname: "knititnow.com",
      secretKey: liveKey,
      testSecretKey: testKey,
    });
    expect(result).toEqual({ ok: true, secret: liveKey });
  });
});

describe("checkout reference", () => {
  const reference = createCheckoutReference(new Uint8Array(16).fill(7));
  const olderReference = createCheckoutReference(new Uint8Array(16).fill(8));

  it("puts a unique reference on checkout metadata and keeps it for the return", () => {
    const storage = memoryStorage();
    rememberCheckoutReference(reference, storage);
    expect(membershipCheckoutMetadata("monthly", reference)).toMatchObject({
      kin_checkout_ref: reference,
      kin_item_variant: "monthly",
    });
    expect(membershipCheckoutMetadata("monthly", "customer-and-price")).not.toHaveProperty("kin_checkout_ref");
    expect(
      checkoutReferenceFromReturn(
        "https://kin-dev.netlify.app/signup/thank-you?fromCheckout=true",
        storage,
      ),
    ).toBe(reference);
    expect(
      checkoutReferenceFromReturn("https://kin-dev.netlify.app/signup/thank-you", storage),
    ).toBeNull();
  });

  it("matches only the session whose metadata reference is this checkout", () => {
    const older = paidSession({
      id: "cs_test_olderpurchase1",
      metadata: membershipCheckoutMetadata("monthly", olderReference),
    });
    const current = paidSession({
      id: MEMBERSHIP_SESSION,
      metadata: membershipCheckoutMetadata("monthly", reference),
    });
    expect(sessionMatchingCheckoutReference([older, current], reference)).toEqual({
      ok: true,
      session: current,
    });
    expect(sessionMatchingCheckoutReference([older, current, { ...current }], reference)).toEqual({
      ok: false,
      reason: "ambiguous",
    });
    expect(sessionMatchingCheckoutReference([older], reference)).toEqual({
      ok: false,
      reason: "not-found",
    });
  });

  it("sends the Stripe session id once after the reference matches, and ignores a thank-you visit", async () => {
    resetPurchaseGaForTests();
    const calls: Array<Record<string, unknown>> = [];
    const gtag = vi.fn((_command: "event", _name: string, params: Record<string, unknown>) => {
      calls.push(params);
    });
    const storage = memoryStorage();
    const body = confirmStripeCheckoutSession(
      paidSession({ metadata: membershipCheckoutMetadata("monthly", reference) }),
    );
    const fetchCheckoutReference = vi.fn().mockResolvedValue(body);
    const deps = {
      href: "https://kin-dev.netlify.app/signup/thank-you?forceRefetch=true&fromCheckout=true",
      hostname: "kin-dev.netlify.app",
      isViteDev: false,
      publicSiteEnv: "dev",
      measurementId: "G-DEVTEST",
      storage,
      referenceStorage: storage,
      gtag,
      fetchCheckoutReference,
      now: 30_000,
    };
    rememberCheckoutReference(reference, storage);
    expect(await reportPurchaseReturn(deps)).toBe(true);
    expect(await reportPurchaseReturn(deps)).toBe(false);
    expect(fetchCheckoutReference).toHaveBeenCalledWith(reference);
    expect(calls).toHaveLength(1);
    expect(calls[0]).toMatchObject({
      transaction_id: MEMBERSHIP_SESSION,
      value: 19.99,
      currency: "USD",
    });

    expect(
      await reportPurchaseReturn({
        ...deps,
        href: "https://kin-dev.netlify.app/signup/thank-you",
        now: 40_000,
        storage: memoryStorage(),
      }),
    ).toBe(false);
  });
});
