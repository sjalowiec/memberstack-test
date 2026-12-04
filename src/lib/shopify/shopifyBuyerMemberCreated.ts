/**
 * Memberstack member.created guard for Shopify buyer accounts.
 *
 * Creating a free account fires the existing member-created webhook. That
 * webhook syncs an ActiveCampaign contact and applies the Knit it Now signup
 * tag, which starts the member welcome series. A Shopify buyer must not take
 * that path. Marketing consent is decided later by the buyer provision step.
 */

export const SHOPIFY_BUYER_ACCOUNT_ORIGIN = "shopify-buyer";

export type ShopifyBuyerWelcomeDecision = "skip" | "retry" | "continue";

function originFromBag(bag: unknown): boolean {
  if (!bag || typeof bag !== "object" || Array.isArray(bag)) return false;
  const record = bag as Record<string, unknown>;
  const origin = record.accountOrigin ?? record["account-origin"];
  return origin === SHOPIFY_BUYER_ACCOUNT_ORIGIN;
}

/** True when a Memberstack member or webhook payload was created for a Shopify buyer. */
export function isShopifyBuyerAccountRecord(record: unknown): boolean {
  if (!record || typeof record !== "object") return false;
  const obj = record as Record<string, unknown>;
  if (originFromBag(obj)) return true;
  return (
    originFromBag(obj.json) ||
    originFromBag(obj.metaData) ||
    originFromBag(obj.metadata) ||
    originFromBag(obj.customFields)
  );
}

function payloadEmail(payload: unknown): string | null {
  if (!payload || typeof payload !== "object") return null;
  const auth = (payload as { auth?: { email?: unknown } }).auth;
  const email = typeof auth?.email === "string" ? auth.email.trim() : "";
  return email || null;
}

/**
 * Decide whether member.created may apply the signup tag and contact sync.
 * Skip only when the member is positively a Shopify buyer.
 * Retry when a configured lookup cannot confirm the member yet, so the
 * webhook is not tagged on a guess.
 * Continue when no admin client is available, or the member is a normal signup.
 */
export async function shopifyBuyerWelcomeDecision(
  payload: unknown,
  getMember: ((email: string) => Promise<unknown | null>) | null,
): Promise<ShopifyBuyerWelcomeDecision> {
  if (isShopifyBuyerAccountRecord(payload)) return "skip";
  if (!getMember) return "continue";

  const email = payloadEmail(payload);
  if (!email) return "continue";

  try {
    const member = await getMember(email);
    if (!member) return "retry";
    if (isShopifyBuyerAccountRecord(member)) return "skip";
    return "continue";
  } catch {
    return "retry";
  }
}
