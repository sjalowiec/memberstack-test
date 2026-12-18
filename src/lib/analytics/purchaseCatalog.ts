/**
 * Catalog identities for GA4 purchase items.
 *
 * Membership and pattern purchases are different products. `item_category`
 * is the distinction GA4 reports use. Ids are the checkout ids already in
 * the app, not a price guess.
 */

import { MEMBERSHIPS } from "../../config/memberships";
import { CHECKOUT_REFERENCE_METADATA_KEY, isCheckoutReference } from "./checkoutReference";
import {
  PATTERN_BUILDER_LIFETIME_PURCHASES,
  type PatternBuilderKey,
} from "../../config/patternBuilderLifetime";

export const PURCHASE_ITEM_CATEGORIES = ["membership", "pattern", "ebook", "pdf"] as const;

export type PurchaseItemCategory = (typeof PURCHASE_ITEM_CATEGORIES)[number];

export type PurchaseCatalogItem = {
  item_id: string;
  item_name: string;
  item_category: PurchaseItemCategory;
  item_variant: string;
};

const MEMBERSHIP_NAME = "Knit it Now Membership";

export function membershipCatalogItem(variant: "monthly" | "annual"): PurchaseCatalogItem {
  return {
    item_id: MEMBERSHIPS.membership.prices[variant].memberstackPriceId,
    item_name: MEMBERSHIP_NAME,
    item_category: "membership",
    item_variant: variant,
  };
}

export function patternCatalogItem(variant: PatternBuilderKey): PurchaseCatalogItem {
  const product = PATTERN_BUILDER_LIFETIME_PURCHASES[variant];
  return {
    item_id: product.stripeProductId,
    item_name: product.name,
    item_category: "pattern",
    item_variant: variant,
  };
}

function withCheckoutReference(
  metadata: Record<string, string>,
  checkoutReference?: string | null,
): Record<string, string> {
  if (!isCheckoutReference(checkoutReference)) return metadata;
  return { ...metadata, [CHECKOUT_REFERENCE_METADATA_KEY]: checkoutReference };
}

export function membershipCheckoutMetadata(
  variant: "monthly" | "annual",
  checkoutReference?: string | null,
): Record<string, string> {
  const item = membershipCatalogItem(variant);
  return withCheckoutReference(
    {
      kin_item_category: item.item_category,
      kin_item_variant: item.item_variant,
      kin_item_id: item.item_id,
      kin_item_name: item.item_name,
    },
    checkoutReference,
  );
}

export function patternCheckoutMetadata(
  variant: PatternBuilderKey,
  checkoutReference?: string | null,
): Record<string, string> {
  const item = patternCatalogItem(variant);
  return withCheckoutReference(
    {
      kin_item_category: item.item_category,
      kin_item_variant: item.item_variant,
      kin_item_id: item.item_id,
      kin_item_name: item.item_name,
    },
    checkoutReference,
  );
}

export function catalogItemFromMetadata(metadata: {
  kin_item_category?: string;
  kin_item_variant?: string;
  kin_item_id?: string;
  kin_item_name?: string;
} | null): PurchaseCatalogItem | null {
  if (!metadata) return null;
  const category = metadata.kin_item_category;
  const variant = metadata.kin_item_variant;
  if (category === "membership" && (variant === "monthly" || variant === "annual")) {
    const expected = membershipCatalogItem(variant);
    if (metadata.kin_item_id !== expected.item_id) return null;
    if (metadata.kin_item_name !== expected.item_name) return null;
    return expected;
  }
  if (category === "pattern" && (variant === "sleeveless" || variant === "dropShoulder")) {
    const expected = patternCatalogItem(variant);
    if (metadata.kin_item_id !== expected.item_id) return null;
    if (metadata.kin_item_name !== expected.item_name) return null;
    return expected;
  }
  return null;
}

export function catalogItemFromStripeProduct(productId: string | null | undefined): PurchaseCatalogItem | null {
  if (!productId) return null;
  if (productId === PATTERN_BUILDER_LIFETIME_PURCHASES.sleeveless.stripeProductId) {
    return patternCatalogItem("sleeveless");
  }
  if (productId === PATTERN_BUILDER_LIFETIME_PURCHASES.dropShoulder.stripeProductId) {
    return patternCatalogItem("dropShoulder");
  }
  return null;
}
