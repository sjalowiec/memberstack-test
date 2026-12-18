import { detectSiteEnvironment } from "../env/siteEnvironment";

const TEST_SECRET_PREFIX = /^(?:sk|rk)_test_/;

export function isStripeTestSecretKey(value: string | null | undefined): boolean {
  return TEST_SECRET_PREFIX.test((value ?? "").trim());
}

/**
 * DEV purchase confirmation reads STRIPE_TEST_SECRET_KEY only.
 * Production keeps reading STRIPE_SECRET_KEY. A live key in the test
 * setting is rejected and is not sent to Stripe.
 */
export function purchaseConfirmationStripeSecret(input: {
  hostname: string | null | undefined;
  secretKey?: string | null;
  testSecretKey?: string | null;
}): { ok: true; secret: string } | { ok: false; reason: "unavailable" | "test-key-missing" | "test-key-rejected" } {
  if (detectSiteEnvironment(input.hostname) === "production") {
    const secret = (input.secretKey ?? "").trim();
    if (!secret) return { ok: false, reason: "unavailable" };
    return { ok: true, secret };
  }

  const testSecret = (input.testSecretKey ?? "").trim();
  if (!testSecret) return { ok: false, reason: "test-key-missing" };
  if (!isStripeTestSecretKey(testSecret)) return { ok: false, reason: "test-key-rejected" };
  return { ok: true, secret: testSecret };
}
