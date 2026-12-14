import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { PATTERN_SIZING_LOCK_NOTE } from "./patternSizingReference";

const NOTE = "To start with a different standard size, create a new pattern.";

function source(path: string): string {
  return readFileSync(resolve(path), "utf8");
}

describe("sizing category and standard size stay locked after generation", () => {
  it("uses the approved sentence", () => {
    expect(PATTERN_SIZING_LOCK_NOTE).toBe(NOTE);
    expect(source("src/components/patterns/PatternSizingReference.astro")).toContain(NOTE);
  });

  it("shows read-only sizing on sweater Summary/Edit and does not offer a size list", () => {
    for (const path of [
      "src/pages/patterns/sleeveless/pattern/index.astro",
      "src/pages/patterns/drop-shoulder/pattern/index.astro",
      "src/pages/patterns/set-in-sleeve/pattern/index.astro",
      "src/pages/patterns/sideways-cardigan/summary/index.astro",
    ]) {
      const page = source(path);
      expect(page).toContain("PatternSizingReference");
      expect(page).not.toContain("data-sl-edit-size");
      expect(page).not.toContain("data-sideways-edit-size");
      expect(page).not.toContain("Changing the size updates the pattern measurements automatically.");
    }
  });

  it("keeps the stored sweater size when Summary/Edit is saved", () => {
    const drawer = source("src/scripts/sleevelessPatternEditDrawerPrototype.ts");
    expect(drawer).toContain("let size = storedExpressSelectedSize()");
    expect(drawer).not.toContain("handleSleevelessQuickEditSizeChanged");
    expect(drawer).not.toContain("handleDropShoulderQuickEditSizeChanged");
    expect(drawer).not.toContain('sizeSelect.addEventListener("change"');
  });

  it("shows read-only sizing for hat, socks, stocking, and mittens, and does not refill the chart", () => {
    expect(source("src/pages/patterns/hat/summary/index.astro")).toContain("PatternSizingReference");
    expect(source("src/pages/patterns/hat/summary/index.astro")).not.toContain("data-hat-edit-size");
    const hat = source("src/scripts/hat-pattern-summary-page.ts");
    expect(hat).toContain("lockedSize");
    expect(hat).not.toContain('sizeSelect.value = "custom"');

    const socksWorkspace = source("src/components/patterns/SocksPatternEditWorkspace.astro");
    expect(socksWorkspace).toContain("PatternSizingReference");
    expect(socksWorkspace).not.toContain("data-socks-edit-size");
    expect(socksWorkspace).toContain("const sockSizingJson");
    expect(socksWorkspace).toContain('id="socks-sizing-chart"');
    expect(socksWorkspace).toContain('import { readFileSync } from "node:fs"');
    expect(socksWorkspace).toContain('import { resolve } from "node:path"');
    expect(source("src/scripts/socks-edit-page.ts")).not.toContain("applySizeChartDefaults");

    const stockingWorkspace = source(
      "src/components/patterns/ChristmasStockingPatternEditWorkspace.astro",
    );
    expect(stockingWorkspace).toContain("PatternSizingReference");
    expect(stockingWorkspace).not.toContain("data-christmas-stocking-edit-size");
    expect(stockingWorkspace).toContain("const sockSizingJson");
    expect(stockingWorkspace).toContain('id="christmas-stocking-sizing-chart"');
    expect(stockingWorkspace).toContain('import { readFileSync } from "node:fs"');
    expect(stockingWorkspace).toContain('import { resolve } from "node:path"');
    expect(source("src/scripts/christmas-stocking-edit-page.ts")).not.toContain("applySizeChartDefaults");

    const mittenSummary = source("src/pages/patterns/mittens/summary/index.astro");
    expect(mittenSummary).toContain("PatternSizingReference");
    expect(mittenSummary).not.toContain('id="mitten-size"');
    expect(mittenSummary).not.toContain("Custom measurements");
    const mittenSummaryScript = source("src/scripts/mitten-pattern-page.ts");
    expect(mittenSummaryScript).toContain("paintPatternSizingReference");
    expect(mittenSummaryScript).toContain("sizeId: draft.sizeId");
    expect(mittenSummaryScript).not.toContain("draftForBuilderSize");
  });

  it("hides triangle scarf quick sizes on Summary/Edit and keeps them while creating", () => {
    const fields = source("src/components/patterns/TriangleScarfSetupFields.astro");
    expect(fields).toContain('part === "size"');
    expect(fields).toContain('part === "all"');
    expect(fields).toContain(NOTE);
    expect(source("src/pages/patterns/triangle-scarf/summary/index.astro")).toContain('part="all"');
    expect(source("src/pages/patterns/triangle-scarf/builder.astro")).toContain('part="size"');
  });

  it("blocks a new category or size when a generated pattern reopens the builder", () => {
    const express = source("src/scripts/sleeveless-express-page.ts");
    expect(express).toContain("function generatedPatternSizingIsLocked()");
    expect(express).toContain("if (generatedPatternSizingIsLocked()) return false");
    expect(express).not.toContain("if (editChoicesReopen && openStep === 1 && values.who) return true");
    expect(express).toContain("PATTERN_SIZING_LOCK_NOTE");

    const sideways = source("src/scripts/sideways-cardigan-builder-page.ts");
    expect(sideways).toContain("const sizingLocked");
    expect(sideways).toContain("if (sizingLocked) return");
    expect(sideways).toContain("PATTERN_SIZING_LOCK_NOTE");

    for (const path of [
      "src/scripts/hat-builder-page.ts",
      "src/scripts/socks-builder-page.ts",
      "src/scripts/christmas-stocking-builder-page.ts",
      "src/scripts/mitten-builder-page.ts",
    ]) {
      const builder = source(path);
      expect(builder).toContain("setBuilderSizeControlLocked");
      expect(builder).toContain("startedFresh");
    }
  });
});
