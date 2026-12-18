/**
 * Turn a paid Stripe Checkout Session into a GA4 purchase.
 *
 * The browser success URL is not proof of payment. Stripe's payment_status
 * is. The transaction id is the Checkout Session id. The value is the amount
 * Stripe collected, in major currency units.
 */

import {
  catalogItemFromPaidDownloadIds,
  catalogItemFromPaymentLinkUrl,
} from "./paymentLinkCatalog";
import {
  catalogItemFromMetadata,
  catalogItemFromStripeProduct,
  type PurchaseCatalogItem,
} from "./purchaseCatalog";

export type Ga4PurchaseItem = PurchaseCatalogItem & {
  price: number;
  quantity: number;
};

export type ConfirmedGa4Purchase = {
  confirmed: true;
  transactionId: string;
  value: number;
  currency: string;
  items: Ga4PurchaseItem[];
};

export type PurchaseConfirmation =
  | ConfirmedGa4Purchase
  | { confirmed: false; reason: string };

export type MembershipPriceHints = {
  monthlyPriceIds?: readonly string[];
  annualPriceIds?: readonly string[];
  /** Stripe Payment Link URL, used when the session has no stored product id. */
  paymentLinkUrl?: string | null;
};

const ZERO_DECIMAL = new Set([
  "bif",
  "clp",
  "djf",
  "gnf",
  "jpy",
  "kmf",
  "krw",
  "mga",
  "pyg",
  "rwf",
  "ugx",
  "vnd",
  "vuv",
  "xaf",
  "xof",
  "xpf",
]);

export function isStripeCheckoutSessionId(value: string | null | undefined): value is string {
  return typeof value === "string" && /^cs_(test|live)_[A-Za-z0-9]{8,}$/.test(value);
}

function asRecord(value: unknown): Record<string, unknown> | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  return value as Record<string, unknown>;
}

function stringValue(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  return trimmed || null;
}

function stringId(value: unknown): string | null {
  const direct = stringValue(value);
  if (direct) return direct;
  return stringValue(asRecord(value)?.id);
}

function majorAmount(minor: number, currency: string): number | null {
  if (!Number.isFinite(minor) || minor <= 0) return null;
  const major = ZERO_DECIMAL.has(currency.toLowerCase())
    ? minor
    : Number((minor / 100).toFixed(2));
  if (!Number.isFinite(major) || major <= 0) return null;
  return major;
}

function metadataRecord(session: Record<string, unknown>): Record<string, string> | null {
  const metadata = asRecord(session.metadata);
  if (!metadata) return null;
  const out: Record<string, string> = {};
  for (const [key, value] of Object.entries(metadata)) {
    const text = stringValue(value);
    if (text) out[key] = text;
  }
  return out;
}

function lineItems(session: Record<string, unknown>): Record<string, unknown>[] {
  const lines = asRecord(session.line_items);
  const data = Array.isArray(lines?.data) ? lines.data : [];
  return data.map(asRecord).filter((row): row is Record<string, unknown> => Boolean(row));
}

function itemFromCatalog(item: PurchaseCatalogItem, price: number, quantity: number): Ga4PurchaseItem {
  return { ...item, price, quantity };
}

function matchPriceHints(
  priceId: string | null,
  hints: MembershipPriceHints | undefined,
): PurchaseCatalogItem | null {
  if (!priceId || !hints) return null;
  if (hints.monthlyPriceIds?.includes(priceId)) {
    return {
      item_id: priceId,
      item_name: "Knit it Now Membership",
      item_category: "membership",
      item_variant: "monthly",
    };
  }
  if (hints.annualPriceIds?.includes(priceId)) {
    return {
      item_id: priceId,
      item_name: "Knit it Now Membership",
      item_category: "membership",
      item_variant: "annual",
    };
  }
  return null;
}

/**
 * Confirm one Checkout Session. Unpaid, zero, and unrecognized sessions
 * are not purchases. Customer email and name are never copied out.
 */
export function confirmStripeCheckoutSession(
  session: unknown,
  hints?: MembershipPriceHints,
): PurchaseConfirmation {
  const record = asRecord(session);
  if (!record) return { confirmed: false, reason: "invalid-session" };
  if (record.payment_status !== "paid") return { confirmed: false, reason: "unpaid" };

  const transactionId = stringValue(record.id);
  if (!isStripeCheckoutSessionId(transactionId)) {
    return { confirmed: false, reason: "missing-transaction-id" };
  }

  const currency = stringValue(record.currency)?.toUpperCase() ?? "";
  if (!/^[A-Z]{3}$/.test(currency)) return { confirmed: false, reason: "missing-currency" };

  const amountTotal = typeof record.amount_total === "number" ? record.amount_total : Number.NaN;
  const value = majorAmount(amountTotal, currency);
  if (value == null) return { confirmed: false, reason: "missing-amount" };

  const metadataItem = catalogItemFromMetadata(metadataRecord(record));
  const lines = lineItems(record);
  const first = lines[0];
  const price = asRecord(first?.price);
  const productId = stringId(price?.product) ?? stringId(first?.product);
  const priceId = stringId(price) ?? stringId(first?.price);
  const paymentLinkId = stringId(record.payment_link);
  const productItem = catalogItemFromStripeProduct(productId);
  const hinted = matchPriceHints(priceId, hints);
  const paidDownload = catalogItemFromPaidDownloadIds({ productId, priceId, paymentLinkId });
  const fromPaymentUrl = catalogItemFromPaymentLinkUrl(hints?.paymentLinkUrl);
  const linked = paidDownload ?? (fromPaymentUrl && productId?.startsWith("prod_")
    ? { ...fromPaymentUrl, item_id: productId }
    : fromPaymentUrl);
  const item = metadataItem ?? productItem ?? hinted ?? linked;
  if (!item) return { confirmed: false, reason: "unrecognized-product" };

  const rawQuantity = typeof first?.quantity === "number" ? first.quantity : 1;
  const quantity = Number.isInteger(rawQuantity) && rawQuantity > 0 ? rawQuantity : 1;
  const lineMinor = typeof first?.amount_total === "number" ? first.amount_total : amountTotal;
  const lineMajor = majorAmount(lineMinor, currency) ?? value;
  const unit = Number((lineMajor / quantity).toFixed(2));

  return {
    confirmed: true,
    transactionId,
    value,
    currency,
    items: [itemFromCatalog(item, unit > 0 ? unit : value, quantity)],
  };
}
