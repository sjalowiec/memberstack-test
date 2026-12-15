/**
 * Ordering Information bullet for knitting machines, ribbers, and bundles.
 * Update this string to change the wording everywhere it appears.
 */
export const MACHINE_FINAL_SALE_NOTICE =
  "All machine and ribber sales are final. No returns or exchanges.";

const RIBBER_OR_BUNDLE_RE = /\b(ribber|bundle)\b/i;

function finalSaleLiPattern(): RegExp {
  return /<li>\s*All (?:knitting )?machine(?: and ribber)? sales are final\.[\s\S]*?<\/li>/gi;
}

/**
 * Machines use product type "machine", which also covers machine-and-ribber bundles.
 * A ribber or bundle saved as an accessory still qualifies when its name says so.
 * Other accessories do not.
 */
export function showsMachineFinalSaleNotice(product: {
  productType?: string | null;
  label?: string | null;
}): boolean {
  if (RIBBER_OR_BUNDLE_RE.test(product.label ?? "")) return true;
  return product.productType !== "accessory";
}

export function finalSaleBulletItem(): string {
  return `<li>${MACHINE_FINAL_SALE_NOTICE}</li>`;
}

/** Replace an older final-sale bullet, or add one, inside Ordering Information. */
export function orderingInfoWithFinalSaleBullet(
  html: string | null | undefined,
  includeBullet: boolean
): string | null {
  const source = (html ?? "").trim();
  const withoutBullet = source
    .replace(finalSaleLiPattern(), "")
    .replace(/<ul>\s*<\/ul>/gi, "")
    .trim();
  if (!includeBullet) return withoutBullet || null;

  const item = finalSaleBulletItem();
  if (finalSaleLiPattern().test(source)) {
    return source.replace(finalSaleLiPattern(), item);
  }
  if (!source) return `<ul>\n  ${item}\n</ul>`;
  if (/<\/ul>/i.test(source)) return source.replace(/<\/ul>/i, `  ${item}\n</ul>`);
  return `${source}\n<ul>\n  ${item}\n</ul>`;
}
