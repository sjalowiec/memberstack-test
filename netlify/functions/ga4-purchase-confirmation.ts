/**
 * Confirm a Stripe Checkout Session before the browser sends a GA4 purchase.
 *
 * GET /.netlify/functions/ga4-purchase-confirmation?session_id=cs_...
 *
 * Returns the order id, amount, currency, and membership-or-pattern item.
 * Does not return email, name, or other customer details. Does not send GA4
 * itself — the page does that once, after this says the session is paid.
 */
import { readStripeMembershipConfig } from "../../src/config/stripeMembership";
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

export default async (req: Request): Promise<Response> => {
  if (req.method !== "GET") return json({ confirmed: false, reason: "method" }, 405);

  let sessionId = "";
  try {
    sessionId = new URL(req.url).searchParams.get("session_id")?.trim() ?? "";
  } catch {
    sessionId = "";
  }
  if (!isStripeCheckoutSessionId(sessionId)) {
    return json({ confirmed: false, reason: "invalid-session" }, 400);
  }

  const secret = (process.env.STRIPE_SECRET_KEY ?? "").trim();
  if (!secret) return json({ confirmed: false, reason: "unavailable" }, 503);

  let read: { ok: true; session: unknown } | { ok: false; reason: string };
  try {
    read = await fetchCheckoutSession(sessionId, secret);
  } catch {
    console.error("ga4-purchase-confirmation: Stripe retrieve failed");
    return json({ confirmed: false, reason: "unavailable" }, 502);
  }
  if (!read.ok) return json({ confirmed: false, reason: read.reason }, 200);
  const session = read.session;

  const config = readStripeMembershipConfig();
  const result = confirmStripeCheckoutSession(session, {
    monthlyPriceIds: [...config.monthlyPriceIds],
    annualPriceIds: [...config.annualPriceIds],
  });
  if (!result.confirmed) return json({ confirmed: false, reason: result.reason }, 200);
  if (result.transactionId !== sessionId) {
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
