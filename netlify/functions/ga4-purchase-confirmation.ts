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

async function fetchCheckoutSession(sessionId: string, secret: string): Promise<unknown | null> {
  const url = new URL(`https://api.stripe.com/v1/checkout/sessions/${encodeURIComponent(sessionId)}`);
  url.searchParams.append("expand[]", "line_items");
  const response = await fetch(url, {
    headers: { Authorization: `Bearer ${secret}` },
  });
  if (!response.ok) return null;
  return response.json();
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

  let session: unknown = null;
  try {
    session = await fetchCheckoutSession(sessionId, secret);
  } catch {
    console.error("ga4-purchase-confirmation: Stripe retrieve failed");
    return json({ confirmed: false, reason: "unavailable" }, 502);
  }
  if (!session) return json({ confirmed: false, reason: "unconfirmed" }, 200);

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
