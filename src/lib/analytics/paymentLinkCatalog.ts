/**
 * Ebook and printable PDF identities for a Stripe Payment Link purchase.
 *
 * Matching uses the Payment Link URL or the Stripe ids already stored for
 * shop printables. The amount charged is not an identity.
 */

import {
  getPaidDownloadByStripePaymentLinkId,
  getPaidDownloadByStripePriceId,
  getPaidDownloadByStripeProductId,
} from "../downloads/paidDownloadCatalog";
import ebooks from "../../data/ebooks.json";
import printables from "../../data/printables.json";
import type { PurchaseCatalogItem } from "./purchaseCatalog";

type EbookRow = {
  id?: number;
  title?: string;
  slug?: string;
  stripelink?: string;
};

type PrintableRow = {
  slug?: string;
  title?: string;
  stripeLink?: string;
};

function cleanUrl(value: string | null | undefined): string | null {
  if (!value) return null;
  try {
    const url = new URL(value.trim());
    return `${url.origin}${url.pathname}`.replace(/\/$/, "");
  } catch {
    return null;
  }
}

function item(input: {
  itemId: string;
  itemName: string;
  itemCategory: "ebook" | "pdf";
  itemVariant: string;
}): PurchaseCatalogItem | null {
  const itemId = input.itemId.trim();
  const itemName = input.itemName.trim();
  const itemVariant = input.itemVariant.trim();
  if (!itemId || itemId.length > 120) return null;
  if (!itemName || itemName.length > 120) return null;
  if (!itemVariant || itemVariant.length > 40) return null;
  return {
    item_id: itemId,
    item_name: itemName,
    item_category: input.itemCategory,
    item_variant: itemVariant,
  };
}

const BY_URL = new Map<string, PurchaseCatalogItem>();

for (const row of ebooks as EbookRow[]) {
  const url = cleanUrl(row.stripelink);
  const built = item({
    itemId: url ?? "",
    itemName: row.title ?? "",
    itemCategory: "ebook",
    itemVariant: row.id != null ? String(row.id) : (row.slug ?? ""),
  });
  if (url && built) BY_URL.set(url, built);
}

for (const row of printables as PrintableRow[]) {
  const url = cleanUrl(row.stripeLink);
  const built = item({
    itemId: url ?? "",
    itemName: row.title ?? "",
    itemCategory: "pdf",
    itemVariant: row.slug ?? "",
  });
  if (url && built && !BY_URL.has(url)) BY_URL.set(url, built);
}

export function catalogItemFromPaymentLinkUrl(
  paymentLinkUrl: string | null | undefined,
): PurchaseCatalogItem | null {
  const url = cleanUrl(paymentLinkUrl);
  if (!url) return null;
  return BY_URL.get(url) ?? null;
}

function withProductId(found: PurchaseCatalogItem, productId: string): PurchaseCatalogItem {
  return { ...found, item_id: productId };
}

/**
 * Shop printables store Stripe product, price, and Payment Link ids.
 * Ebooks are identified later from the Payment Link URL.
 */
export function catalogItemFromPaidDownloadIds(ids: {
  productId?: string | null;
  priceId?: string | null;
  paymentLinkId?: string | null;
}): PurchaseCatalogItem | null {
  const entry =
    getPaidDownloadByStripePaymentLinkId(ids.paymentLinkId) ??
    getPaidDownloadByStripePriceId(ids.priceId) ??
    getPaidDownloadByStripeProductId(ids.productId);
  if (!entry) return null;
  const fromUrl = catalogItemFromPaymentLinkUrl(entry.paymentLinkUrl);
  if (fromUrl) return withProductId(fromUrl, entry.stripeProductId);
  return item({
    itemId: entry.stripeProductId,
    itemName: entry.title,
    itemCategory: "pdf",
    itemVariant: entry.slug,
  });
}
