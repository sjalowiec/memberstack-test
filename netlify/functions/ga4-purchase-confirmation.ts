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

type StripeFailure = {
  reason: string;
  stripeStatus: number;
  stripeCode: string | null;
  stripeMessage: string | null;
};

function stripeErrorRecord(body: unknown): { code: string; message: string } {
  const error =
    body && typeof body === "object" && "error" in body
      ? (body as { error?: { code?: unknown; message?: unknown } }).error
      : undefined;
  return {
    code: typeof error?.code === "string" ? error.code : "",
    message: typeof error?.message === "string" ? error.message : "",
  };
}

function safeStripeMessage(message: string): string | null {
  const cleaned = message
    .replace(/\b(?:sk|rk)_(?:test|live)_[A-Za-z0-9]+/g, "[key]")
    .replace(/\bcs_(?:test|live)_[A-Za-z0-9]+/g, "[session]")
    .replace(/\bkin_[a-f0-9]{32}\b/g, "[ref]")
    .replace(/\bcus_[A-Za-z0-9]+/g, "[customer]")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 180);
  return cleaned || null;
}

function stripeReadFailure(status: number, body: unknown): StripeFailure {
  const { code, message } = stripeErrorRecord(body);
  const normalized = message.toLowerCase();
  let reason = "stripe-rejected";
  if (normalized.includes("test mode") || normalized.includes("live mode")) reason = "stripe-mode";
  else if (status === 401 || normalized.includes("invalid api key")) reason = "stripe-auth";
  else if (status === 403 || code === "more_permissions_required" || normalized.includes("permission")) {
    reason = "stripe-permissions";
  } else if (status === 404 || code === "resource_missing") reason = "stripe-not-found";
  return {
    reason,
    stripeStatus: status,
    stripeCode: code || null,
    stripeMessage: safeStripeMessage(message),
  };
}

// Stripe has no Checkout Session Search route. /search is read as a session id.
// List recent sessions and keep the one whose metadata reference matches exactly.
async function findCheckoutSessionByReference(
  reference: string,
  secret: string,
): Promise<{ ok: true; session: unknown } | { ok: false; reason: string } | ({ ok: false } & StripeFailure)> {
  let startingAfter = "";
  for (let page = 0; page < 5; page += 1) {
    const url = new URL("https://api.stripe.com/v1/checkout/sessions");
    url.searchParams.set("limit", "100");
    if (startingAfter) url.searchParams.set("starting_after", startingAfter);
    const response = await fetch(url, {
      headers: { Authorization: `Bearer ${secret}` },
    });
    let body: unknown = null;
    try {
      body = await response.json();
    } catch {
      body = null;
    }
    if (!response.ok) return { ok: false, ...stripeReadFailure(response.status, body) };
    const record = body && typeof body === "object" ? (body as { data?: unknown; has_more?: unknown }) : {};
    const sessions = Array.isArray(record.data) ? record.data : [];
    const matched = sessionMatchingCheckoutReference(sessions, reference);
    if (!matched.ok && matched.reason === "ambiguous") return { ok: false, reason: "ambiguous" };
    if (matched.ok) return { ok: true, session: matched.session };
    if (record.has_more !== true || sessions.length === 0) break;
    const last = sessions[sessions.length - 1];
    const lastId = last && typeof last === "object" ? (last as { id?: unknown }).id : null;
    if (typeof lastId !== "string" || !lastId) break;
    startingAfter = lastId;
  }
  return { ok: false, reason: "not-found" };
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
  if (!response.ok) return { ok: false, reason: stripeReadFailure(response.status, body).reason };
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
    const reason = stripeReadFailure(response.status, body).reason;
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
  let matchedSessionId = "";
  if (lookupByReference) {
    try {
      const found = await findCheckoutSessionByReference(checkoutRef, secret);
      if (!found.ok) {
        const failure = found as { reason: string } & Partial<StripeFailure>;
        return json(
          {
            confirmed: false,
            reason: failure.reason,
            ...(failure.stripeStatus
              ? {
                  stripeStatus: failure.stripeStatus,
                  stripeCode: failure.stripeCode ?? null,
                  stripeMessage: failure.stripeMessage ?? null,
                }
              : {}),
          },
          200,
        );
      }
      const matchedId =
        found.session && typeof found.session === "object"
          ? (found.session as { id?: unknown }).id
          : null;
      if (typeof matchedId !== "string" || !isStripeCheckoutSessionId(matchedId)) {
        return json({ confirmed: false, reason: "unconfirmed" }, 200);
      }
      const read = await fetchCheckoutSession(matchedId, secret);
      if (!read.ok) return json({ confirmed: false, reason: read.reason }, 200);
      matchedSessionId = matchedId;
      session = read.session;
    } catch {
      console.error("ga4-purchase-confirmation: Stripe reference search failed");
      return json({ confirmed: false, reason: "unavailable" }, 502);
    }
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
  const expectedId = lookupByReference ? matchedSessionId : sessionId;
  if (result.transactionId !== expectedId) {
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
