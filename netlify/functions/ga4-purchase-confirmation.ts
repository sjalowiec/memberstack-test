/**
 * Confirm a Stripe Checkout Session before the browser sends a GA4 purchase.
 *
 * GET /.netlify/functions/ga4-purchase-confirmation?session_id=cs_...
 *
 * Returns the order id, amount, currency, and the membership, pattern,
 * ebook, or PDF item. A Payment Link is identified from its Stripe URL when
 * the session does not already match a stored product id.
 * Does not return email, name, or other customer details. Does not send GA4
 * itself — the page does that once, after this says the session is paid.
 *
 * kin-dev reads STRIPE_TEST_SECRET_KEY. Production still reads STRIPE_SECRET_KEY.
 */
import { readStripeMembershipConfig } from "../../src/config/stripeMembership";
import {
  isCheckoutReference,
  sessionMatchingCheckoutReference,
} from "../../src/lib/analytics/checkoutReference";
import { purchaseConfirmationStripeSecret } from "../../src/lib/analytics/purchaseStripeSecret";
import {
  confirmStripeCheckoutSession,
  isStripeCheckoutSessionId,
} from "../../src/lib/analytics/stripePurchaseConfirmation";

function json(body: Record<string, unknown>, status: number): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
    },
  });
}

function stripeReadFailureReason(status: number, body: unknown): string {
  const error =
    body && typeof body === "object" && "error" in body
      ? (body as { error?: { code?: unknown; message?: unknown } }).error
      : undefined;
  const code = typeof error?.code === "string" ? error.code : "";
  const message = typeof error?.message === "string" ? error.message.toLowerCase() : "";
  if (message.includes("test mode") || message.includes("live mode")) return "stripe-mode";
  if (status === 401 || message.includes("invalid api key")) return "stripe-auth";
  if (status === 403 || code === "more_permissions_required" || message.includes("permission")) {
    return "stripe-permissions";
  }
  if (status === 404 || code === "resource_missing") return "stripe-not-found";
  return "stripe-rejected";
}

async function fetchCheckoutSessionsByReference(
  reference: string,
  secret: string,
): Promise<{ ok: true; sessions: unknown[]; hasMore: boolean } | { ok: false; reason: string }> {
  const url = new URL("https://api.stripe.com/v1/checkout/sessions/search");
  url.searchParams.set("query", `metadata['kin_checkout_ref']:'${reference}'`);
  url.searchParams.set("limit", "2");
  url.searchParams.append("expand[]", "data.line_items");
  const response = await fetch(url, {
    headers: { Authorization: `Bearer ${secret}` },
  });
  let body: unknown = null;
  try {
    body = await response.json();
  } catch {
    body = null;
  }
  if (!response.ok) return { ok: false, reason: stripeReadFailureReason(response.status, body) };
  const record = body && typeof body === "object" ? (body as { data?: unknown; has_more?: unknown }) : {};
  return {
    ok: true,
    sessions: Array.isArray(record.data) ? record.data : [],
    hasMore: record.has_more === true,
  };
}

async function fetchCheckoutSession(
  sessionId: string,
  secret: string,
): Promise<{ ok: true; session: unknown } | { ok: false; reason: string }> {
  const url = new URL(`https://api.stripe.com/v1/checkout/sessions/${encodeURIComponent(sessionId)}`);
  url.searchParams.append("expand[]", "line_items");
  const response = await fetch(url, {
    headers: { Authorization: `Bearer ${secret}` },
  });
  let body: unknown = null;
  try {
    body = await response.json();
  } catch {
    body = null;
  }
  if (!response.ok) return { ok: false, reason: stripeReadFailureReason(response.status, body) };
  return { ok: true, session: body };
}

function paymentLinkId(session: unknown): string | null {
  if (!session || typeof session !== "object") return null;
  const value = (session as { payment_link?: unknown }).payment_link;
  if (typeof value === "string" && value.startsWith("plink_")) return value;
  if (value && typeof value === "object" && "id" in value) {
    const id = (value as { id?: unknown }).id;
    if (typeof id === "string" && id.startsWith("plink_")) return id;
  }
  return null;
}

async function fetchPaymentLinkUrl(
  paymentLinkId: string,
  secret: string,
): Promise<{ url: string } | { reason: string }> {
  const response = await fetch(
    `https://api.stripe.com/v1/payment_links/${encodeURIComponent(paymentLinkId)}`,
    { headers: { Authorization: `Bearer ${secret}` } },
  );
  let body: unknown = null;
  try {
    body = await response.json();
  } catch {
    body = null;
  }
  if (!response.ok) {
    const reason = stripeReadFailureReason(response.status, body);
    if (reason === "stripe-permissions" || reason === "stripe-auth" || reason === "stripe-mode") {
      return { reason };
    }
    return { reason: "unrecognized-product" };
  }
  const url = body && typeof body === "object" ? (body as { url?: unknown }).url : null;
  if (typeof url !== "string" || !url.trim()) return { reason: "unrecognized-product" };
  return { url };
}

export default async (req: Request): Promise<Response> => {
  if (req.method !== "GET") return json({ confirmed: false, reason: "method" }, 405);

  let sessionId = "";
  let checkoutRef = "";
  try {
    const params = new URL(req.url).searchParams;
    sessionId = params.get("session_id")?.trim() ?? "";
    checkoutRef = params.get("checkout_ref")?.trim() ?? "";
  } catch {
    sessionId = "";
    checkoutRef = "";
  }
  const lookupByReference = !isStripeCheckoutSessionId(sessionId);
  if (lookupByReference && !isCheckoutReference(checkoutRef)) {
    return json({ confirmed: false, reason: sessionId ? "invalid-session" : "invalid-reference" }, 400);
  }

  let hostname: string | null = null;
  try {
    hostname = new URL(req.url).hostname;
  } catch {
    hostname = null;
  }
  const selected = purchaseConfirmationStripeSecret({
    hostname,
    secretKey: process.env.STRIPE_SECRET_KEY,
    testSecretKey: process.env.STRIPE_TEST_SECRET_KEY,
  });
  if (!selected.ok) return json({ confirmed: false, reason: selected.reason }, 503);
  const secret = selected.secret;

  let session: unknown;
  if (lookupByReference) {
    let found: { ok: true; sessions: unknown[]; hasMore: boolean } | { ok: false; reason: string };
    try {
      found = await fetchCheckoutSessionsByReference(checkoutRef, secret);
    } catch {
      console.error("ga4-purchase-confirmation: Stripe reference search failed");
      return json({ confirmed: false, reason: "unavailable" }, 502);
    }
    if (!found.ok) return json({ confirmed: false, reason: found.reason }, 200);
    if (found.hasMore) return json({ confirmed: false, reason: "ambiguous" }, 200);
    const matched = sessionMatchingCheckoutReference(found.sessions, checkoutRef);
    if (!matched.ok) return json({ confirmed: false, reason: matched.reason }, 200);
    session = matched.session;
  } else {
    let read: { ok: true; session: unknown } | { ok: false; reason: string };
    try {
      read = await fetchCheckoutSession(sessionId, secret);
    } catch {
      console.error("ga4-purchase-confirmation: Stripe retrieve failed");
      return json({ confirmed: false, reason: "unavailable" }, 502);
    }
    if (!read.ok) return json({ confirmed: false, reason: read.reason }, 200);
    session = read.session;
  }

  const config = readStripeMembershipConfig();
  const hints = {
    monthlyPriceIds: [...config.monthlyPriceIds],
    annualPriceIds: [...config.annualPriceIds],
  };
  let result = confirmStripeCheckoutSession(session, hints);
  if (!result.confirmed && result.reason === "unrecognized-product") {
    const linkId = paymentLinkId(session);
    if (linkId) {
      let link: { url: string } | { reason: string };
      try {
        link = await fetchPaymentLinkUrl(linkId, secret);
      } catch {
        console.error("ga4-purchase-confirmation: Payment Link lookup failed");
        return json({ confirmed: false, reason: "unavailable" }, 502);
      }
      if ("reason" in link && link.reason !== "unrecognized-product") {
        return json({ confirmed: false, reason: link.reason }, 200);
      }
      if ("url" in link) {
        result = confirmStripeCheckoutSession(session, { ...hints, paymentLinkUrl: link.url });
      }
    }
  }
  if (!result.confirmed) return json({ confirmed: false, reason: result.reason }, 200);
  if (!lookupByReference && result.transactionId !== sessionId) {
    return json({ confirmed: false, reason: "unconfirmed" }, 200);
  }

  return json(
    {
      confirmed: true,
      transactionId: result.transactionId,
      value: result.value,
      currency: result.currency,
      items: result.items,
    },
    200,
  );
};
