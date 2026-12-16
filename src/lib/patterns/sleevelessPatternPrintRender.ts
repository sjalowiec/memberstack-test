/**
 * Print-only HTML from {@link SleevelessPatternDisplayRow} rows — no interactive chrome.
 * Pattern math lives in {@link generateSleevelessBackPattern}; this is presentation only.
 */

import { patternTipWrapperHtml, type SleevelessPatternDisplayRow } from "./sleevelessPatternOutput";
import { rowCounterResetBlockHtml } from "./rowCounterReset";
import { parseInlineMarkedLine } from "./inlineRcHeading";
import { renderSleevelessBodyShapingChartHtml } from "./sleevelessBodyShapingChartHtml";
import { renderDropShoulderSleeveShapingChartHtml } from "./dropShoulderSleeveShapingChart";
import { renderBustDartCustomizationPrintHtml } from "./bustDartFrontSlotHtml";
import {
  instructionParagraphClass,
  patternPrintSummaryLineClass,
  printWrittenShapingBlockHtml,
} from "./patternPrintWrittenShaping";

function escapeHtml(s: string): string {
  return String(s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

/** Empty square for hand-marking printouts — styled in print route CSS. */
function printHeadingCheckboxMarkup(): string {
  return `<span class="print-heading-checkbox" aria-hidden="true"></span>`;
}

/** Plain text from trusted pattern HTML — for identifying tip-prefixed paragraphs in print. */
function stripTrustedPatternHtmlToPlain(html: string): string {
  return String(html)
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/** Skips legacy tip-prefixed instruction paragraphs; structured `tipHtml` on blocks is rendered in {@link renderPrintBlockRow}. */
function isOmittedTipParagraph(text: string): boolean {
  const plain = stripTrustedPatternHtmlToPlain(String(text));
  return /^tips?\s*:/i.test(plain);
}

/** Print: show `<details>` body without requiring an extra click in the PDF/print dialog. */
function detailsOpenForPrint(html: string): string {
  return String(html).replace(/<details\b/i, "<details open ");
}

function renderPrintBlockRow(
  row: Extract<SleevelessPatternDisplayRow, { kind: "block" }>,
  pieceKey = "print",
  keepWithNext = false,
): string {
  const showStitch = row.stitchCount !== undefined;

  const leftBits: string[] = [];
  if (row.rowCounterReset) {
    leftBits.push(rowCounterResetBlockHtml(row.rowCounterResetGarmentRc ?? 0));
  }
  if (row.rc) {
    leftBits.push(`<p class="print-rc">${escapeHtml(row.rc)}</p>`);
  }
  const hasWrittenShaping = (row.printInstructionParagraphs?.length ?? 0) > 0;
  const trusted = row.trustedParagraphs;
  if (trusted && trusted.length > 0) {
    for (const p of trusted) {
      const t = String(p).trim();
      if (!t) continue;
      const marked = parseInlineMarkedLine(t);
      if (marked) {
        const cls = marked.kind === "rc-heading" ? "print-rc" : "print-subhead";
        leftBits.push(`<p class="${cls}">${escapeHtml(marked.text)}</p>`);
        continue;
      }
      const plain = stripTrustedPatternHtmlToPlain(t);
      if (isOmittedTipParagraph(plain)) continue;
      if (/^<(ol|ul|div)\b/i.test(t)) {
        leftBits.push(t);
        continue;
      }
      leftBits.push(
        `<p class="${instructionParagraphClass(p, "print-line")}${patternPrintSummaryLineClass(p, hasWrittenShaping)}">${p}</p>`,
      );
    }
  } else {
    for (const p of row.paragraphs) {
      const raw = String(p);
      if (isOmittedTipParagraph(raw)) continue;
      const t = String(p).trim();
      if (t) {
        leftBits.push(
          `<p class="${instructionParagraphClass(t, "print-line")}${patternPrintSummaryLineClass(t, hasWrittenShaping)}">${escapeHtml(t)}</p>`,
        );
      }
    }
  }
  if (hasWrittenShaping) {
    leftBits.push(
      printWrittenShapingBlockHtml(row.printInstructionParagraphs, escapeHtml, "print-line", {
        omitHidden: true,
      }),
    );
  }
  if (row.bodyShapingChartRows && row.bodyShapingChartRows.length > 0) {
    leftBits.push(
      renderSleevelessBodyShapingChartHtml(row.bodyShapingChartRows, {
        chartId: row.bodyShapingChartId || `sleeveless-body-shaping-chart-${pieceKey}`,
        ...(row.bodyShapingChartTitle ? { title: row.bodyShapingChartTitle } : {}),
        counterNote: row.chartCounterNote,
        ...(row.shapingCountColumnLabel ? { countColumnLabel: row.shapingCountColumnLabel } : {}),
      }),
    );
  }
  if (row.sleeveShapingChartRows && row.sleeveShapingChartRows.length > 0) {
    leftBits.push(
      renderDropShoulderSleeveShapingChartHtml(row.sleeveShapingChartRows, {
        chartId: row.sleeveShapingChartId
          ? `${row.sleeveShapingChartId}-${pieceKey}`
          : `drop-shoulder-sleeve-shaping-chart-${pieceKey}`,
        showTitle: false,
        counterNote: row.chartCounterNote,
        ...(row.shapingCountColumnLabel ? { countColumnLabel: row.shapingCountColumnLabel } : {}),
      }),
    );
  }
  if (row.tipHtml) {
    leftBits.push(detailsOpenForPrint(patternTipWrapperHtml(row)));
  }

  const leftHtml =
    leftBits.length > 0 ? `<div class="print-inst-left">${leftBits.join("")}</div>` : "";
  const rightHtml =
    showStitch && row.stitchCount !== undefined
      ? `<div class="print-inst-sts">${row.stitchCount} sts</div>`
      : "";

  if (!leftHtml && !rightHtml) {
    return "";
  }
  const keepClass = keepWithNext ? " print-inst-row--keep-with-next" : "";
  if (!leftHtml && rightHtml) {
    return `<div class="print-inst-row print-inst-row--full print-inst-row--sts-only${keepClass}">${rightHtml}</div>`;
  }

  const rowClass = rightHtml ? "print-inst-row" : "print-inst-row print-inst-row--full";
  return `<div class="${rowClass}${keepClass}">${leftHtml}${rightHtml}</div>`;
}

/**
 * Renders one piece’s instruction rows (BACK or FRONT array). Injects `neckChartHtml` at chart mount points.
 */
export function renderSleevelessPrintPieceHtml(
  rows: readonly SleevelessPatternDisplayRow[],
  neckChartHtml: string,
  pieceKey = "print",
): string {
  const list = Array.isArray(rows) ? rows : [];
  const chunks: string[] = [];

  for (let idx = 0; idx < list.length; idx++) {
    const row = list[idx]!;
    if (row.kind === "piece") {
      chunks.push(
        `<h2 class="print-piece-title print-heading-with-checkbox">${printHeadingCheckboxMarkup()}<span class="print-heading-label">${escapeHtml(row.title)}</span></h2>`,
      );
      continue;
    }
    if (row.kind === "section") {
      chunks.push(
        `<h3 class="print-section-title print-heading-with-checkbox">${printHeadingCheckboxMarkup()}<span class="print-heading-label">${escapeHtml(row.title)}</span></h3>`,
      );
      continue;
    }
    if (row.kind === "neckShoulderChartTableMount") {
      chunks.push(`<div class="print-chart-wrap">${neckChartHtml}</div>`);
      continue;
    }
    if (row.kind === "bustDartCustomization") {
      chunks.push(renderBustDartCustomizationPrintHtml(row));
      continue;
    }
    if (row.kind === "block") {
      // Glue a setup instruction that sits directly above the shaping chart to the chart
      // header so the heading/intro never strand alone at a page foot (the chart body flows).
      const keepWithNext = list[idx + 1]?.kind === "neckShoulderChartTableMount";
      chunks.push(renderPrintBlockRow(row, pieceKey, keepWithNext));
    }
  }

  return `<div class="print-piece-body">${chunks.join("")}</div>`;
}

/**
 * Splits display rows so prelude fits page-one layout; continuation begins at the
 * neckline/shoulder setup section that immediately precedes the chart mount.
 *
 * The setup section heading (e.g. "BACK NECKLINE & SHOULDERS") and its summary block
 * travel with the chart into the continuation so the setup instruction renders directly
 * above its chart on the same page, instead of being orphaned on a near-empty page before
 * the chart's continuation section.
 */
export function splitRowsBeforeNeckShoulderChartMount(
  rows: readonly SleevelessPatternDisplayRow[],
): {
  preludeRows: SleevelessPatternDisplayRow[];
  continuationRows: SleevelessPatternDisplayRow[];
} {
  const list = Array.isArray(rows) ? rows : [];
  const mountIdx = list.findIndex((r) => r.kind === "neckShoulderChartTableMount");
  if (mountIdx < 0) {
    return { preludeRows: [...list], continuationRows: [] };
  }
  // Keep the closest section heading before the mount (the neckline/shoulder setup
  // instruction) grouped with the chart so they share one page.
  let splitIdx = mountIdx;
  for (let i = mountIdx - 1; i >= 0; i--) {
    if (list[i]?.kind === "section") {
      splitIdx = i;
      break;
    }
  }
  return {
    preludeRows: list.slice(0, splitIdx),
    continuationRows: list.slice(splitIdx),
  };
}
