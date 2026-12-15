import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { defaultOrderingInfoHtml } from "./machineAdminFields";
import {
  MACHINE_FINAL_SALE_NOTICE,
  orderingInfoWithFinalSaleBullet,
  showsMachineFinalSaleNotice,
} from "./machineFinalSaleNotice";

const NOTICE = "All machine and ribber sales are final. No returns or exchanges.";
const OLD_NOTICE =
  "All knitting machine sales are final. We do not accept returns or exchanges on knitting machines.";

function readSource(relativePath: string): string {
  return readFileSync(path.join(process.cwd(), relativePath), "utf8");
}

describe("machine final sale notice", () => {
  it("keeps the Ordering Information wording in one place", () => {
    expect(MACHINE_FINAL_SALE_NOTICE).toBe(NOTICE);
    expect(defaultOrderingInfoHtml("Silver Reed")).toContain(`<li>${NOTICE}</li>`);
    expect(defaultOrderingInfoHtml("Silver Reed")).not.toContain(OLD_NOTICE);
  });

  it("covers machines, ribbers, and bundles, and skips other accessories", () => {
    expect(
      showsMachineFinalSaleNotice({
        productType: "machine",
        label: "Taitexma TH860 Punchcard Knitting Machine",
      })
    ).toBe(true);
    expect(
      showsMachineFinalSaleNotice({
        productType: "machine",
        label: "Taitexma Mid-Gauge TH/TR 160 Bundle",
      })
    ).toBe(true);
    expect(
      showsMachineFinalSaleNotice({
        productType: "accessory",
        label: "Taitexma TR260 Ribber",
      })
    ).toBe(true);
    expect(
      showsMachineFinalSaleNotice({
        productType: "accessory",
        label: "Taitexma TA-8200 Intarsia Carriage",
      })
    ).toBe(false);
  });

  it("replaces the older Ordering Information bullet and adds one when missing", () => {
    const stored = `<ul>\n  <li>Ships via UPS Ground.</li>\n  <li>${OLD_NOTICE}</li>\n</ul>`;
    expect(orderingInfoWithFinalSaleBullet(stored, true)).toContain(`<li>${NOTICE}</li>`);
    expect(orderingInfoWithFinalSaleBullet(stored, true)).not.toContain(OLD_NOTICE);
    expect(orderingInfoWithFinalSaleBullet("<p>In stock.</p>", true)).toContain(
      `<ul>\n  <li>${NOTICE}</li>\n</ul>`
    );
    expect(orderingInfoWithFinalSaleBullet(stored, false)).not.toContain(NOTICE);
    expect(orderingInfoWithFinalSaleBullet(stored, false)).not.toContain(OLD_NOTICE);
  });

  it("uses the bullet in product Ordering Information and not under Buy Now", () => {
    const page = readSource("src/pages/shop/machines/[slug].astro");
    const shop = readSource("src/pages/shop/machines.astro");
    expect(page).toContain("orderingInfoWithFinalSaleBullet");
    expect(page).toContain("includeFinalSaleBullet");
    expect(page).toContain("<li>{MACHINE_FINAL_SALE_NOTICE}</li>");
    expect(page).not.toContain("<MachineFinalSaleNotice");
    expect(shop).not.toContain("MachineFinalSaleNotice");
    expect(shop).not.toContain(NOTICE);
  });
});
