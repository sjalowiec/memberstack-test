import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

function readWorkspaceFile(relativePath: string): string {
  return readFileSync(join(process.cwd(), relativePath), "utf8");
}

function printBlock(css: string): string {
  const match = css.match(/@media print\s*\{[\s\S]*/);
  return match?.[0] ?? "";
}

describe("ns-shaping-chart print layout regression", () => {
  const nsShapingChartCss = readWorkspaceFile("src/styles/ns-shaping-chart.css");
  const sleevelessSharedCss = readWorkspaceFile("src/styles/patterns/sleeveless-pattern-shared.css");
  const sharedPrintCss = printBlock(sleevelessSharedCss);

  it("removes interactive overflow containers from chart wrappers in print", () => {
    const printCss = printBlock(nsShapingChartCss);
    expect(printCss).toMatch(/\.ns-shaping-chart__table-wrap[\s\S]*overflow:\s*visible\s*!important/);
    expect(printCss).toMatch(/\.ns-shaping-chart__table-wrap[\s\S]*overflow-x:\s*visible\s*!important/);
    expect(printCss).toMatch(/\.ns-shaping-chart__table-scroll[\s\S]*overflow:\s*visible\s*!important/);
    expect(printCss).toMatch(/\.ns-shaping-chart__table-scroll[\s\S]*max-height:\s*none\s*!important/);
  });

  it("lets chart tables size naturally in print instead of a fixed layout", () => {
    const printCss = printBlock(nsShapingChartCss);
    expect(printCss).toMatch(/\.ns-shaping-chart__table[\s\S]*table-layout:\s*auto\s*!important/);
    expect(printCss).toMatch(/\.ns-shaping-chart__table[\s\S]*width:\s*100%\s*!important/);
  });

  it("prints the two diagrams for a piece side by side and keeps charts full width", () => {
    expect(sharedPrintCss).toMatch(/--garment-print-diagram-track:\s*0in/);
    expect(sharedPrintCss).toMatch(
      /\.sleeveless-pattern-diagram-tabs \{[\s\S]*grid-template-columns:\s*minmax\(0,\s*1fr\)\s*minmax\(0,\s*1fr\)/,
    );
    expect(sharedPrintCss).not.toMatch(/max-width:\s*2\.6in/);
    expect(sharedPrintCss).toMatch(
      /\.sleeveless-piece-split__diagram svg[\s\S]*max-width:\s*100%\s*!important/,
    );
    expect(sharedPrintCss).not.toMatch(/max-width:\s*2\.6in/);
    expect(sharedPrintCss).toMatch(
      /#front-neckline-shoulder-chart-print-area[\s\S]*max-width:\s*none\s*!important/,
    );
  });

  it("does not leave pattern-page chart wrappers width-constrained in print", () => {
    expect(sharedPrintCss).toMatch(
      /\.ns-shaping-chart__table-wrap[\s\S]*overflow-x:\s*visible\s*!important/,
    );
    expect(sharedPrintCss).toMatch(/\.ns-shaping-chart__table[\s\S]*table-layout:\s*auto\s*!important/);
  });

  it("allows long shoulder checklists to paginate instead of forcing one page", () => {
    const printCss = printBlock(nsShapingChartCss);
    expect(printCss).toMatch(/\.ns-shaping-chart \{\s*[\s\S]*break-inside:\s*auto/);
    expect(printCss).toMatch(
      /\.ns-shaping-chart__table-wrap[\s\S]*break-inside:\s*auto/,
    );
    expect(sharedPrintCss).toMatch(
      /\.sleeveless-piece-chart-fullwidth \.ns-shaping-chart,\s*[\s\S]*break-inside:\s*auto\s*!important/,
    );
  });

  it("keeps collapsible checklist headings with the table start via print-lead markup and CSS", () => {
    const printCss = printBlock(nsShapingChartCss);
    expect(printCss).toMatch(
      /\.ns-shaping-chart--collapsible > \.ns-shaping-chart__disclosure-header[\s\S]*display:\s*none\s*!important/,
    );
    expect(printCss).toMatch(/\.ns-shaping-chart__print-lead-heading[\s\S]*display:\s*block/);
    expect(printCss).toMatch(
      /\.ns-shaping-chart__print-lead \.ns-shaping-chart__table thead[\s\S]*break-after:\s*avoid/,
    );
    expect(printCss).toMatch(
      /\.ns-shaping-chart__print-lead \.ns-shaping-chart__table tbody tr:first-child[\s\S]*break-before:\s*avoid/,
    );
    expect(sharedPrintCss).toMatch(/\.ns-shaping-chart__print-lead-heading[\s\S]*break-after:\s*avoid\s*!important/);
  });

  it("prints collapsible checklist bodies even when the accordion is collapsed on screen", () => {
    const printCss = printBlock(nsShapingChartCss);
    expect(printCss).toMatch(
      /\.ns-shaping-chart--collapsible::details-content[\s\S]*content-visibility:\s*visible\s*!important/,
    );
    expect(printCss).toMatch(
      /\.ns-shaping-chart--collapsible > \.ns-shaping-chart__disclosure-body[\s\S]*display:\s*block\s*!important/,
    );
    expect(printCss).toMatch(/\.ns-shaping-chart--collapsible \{\s*[\s\S]*overflow:\s*visible\s*!important/);
  });

  it("prints both First/Second Side tab panels even when the second tab is hidden on screen", () => {
    const printCss = printBlock(nsShapingChartCss);
    expect(printCss).toMatch(/\.ns-shaping-chart__tablist[\s\S]*display:\s*none\s*!important/);
    expect(printCss).toMatch(/\.ns-shaping-chart__tabpanel\[hidden\][\s\S]*display:\s*block\s*!important/);
  });

  it("prints an empty checkbox in each shaping-checklist Done cell", () => {
    const printCss = printBlock(readWorkspaceFile("src/styles/print.css"));
    expect(printCss).toMatch(
      /input\.ns-shaping-chart__row-check\[type="checkbox"\][\s\S]*display:\s*inline-block\s*!important/,
    );
    expect(printCss).toMatch(
      /input\.ns-shaping-chart__row-check\[type="checkbox"\][\s\S]*border:\s*1px solid #111\s*!important/,
    );
  });

  it("keeps screen accordion disclosure headers visible outside print", () => {
    const screenCss = nsShapingChartCss.replace(printBlock(nsShapingChartCss), "");
    expect(screenCss).toMatch(/\.ns-shaping-chart__disclosure-header[\s\S]*cursor:\s*pointer/);
    expect(screenCss).toMatch(/\.ns-shaping-chart__print-lead-heading[\s\S]*display:\s*none/);
    expect(screenCss).not.toMatch(/::details-content[\s\S]*content-visibility:\s*visible/);
  });
});
