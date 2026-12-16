/**
 * Shared sweater body-hem choices.
 *
 * Bottom-up bodies (set-in, drop shoulder, sleeveless) count the finished hem
 * in the row-counter schedule. A 12-row hem is still 12 rows of finished length
 * when the knitter works 24 rows and folds them. After a folded hem, reset the
 * counter to that finished reading. After hand-knit ribbing, set it there,
 * because those rows were not knitted on the machine. Regular ribbing lands on
 * the reading by itself.
 *
 * Sideways sweaters are different. The hem is the lower edge, and the row
 * counter runs across the body. Those instructions keep the existing turning
 * needle and do not reset the counter.
 */

import { buildGlossaryTooltipPlaceholderHtml } from "../glossary/glossaryTooltipPrint";
import { buildPatternQuickTipInnerHtml } from "./patternQuickTip";
import {
  SIDEWAYS_HUNG_HEM_GLOSSARY_ID,
  SIDEWAYS_MOCK_RIB_GLOSSARY_ID,
} from "./sidewaysCardiganSleeveCuffCopy";
import {
  formatSidewaysFinishingInches,
  sidewaysCardiganFinishingProportions,
  sidewaysFoldedHemCastOnSentence,
} from "./sidewaysCardiganFinishing";

export type BodyHemChoiceOptions = {
  /**
   * Prepended to every hem line. Set-In Sleeve plain-text instructions use
   * `RC: 000`. Screen blocks leave this unset and show the counter as the block heading.
   */
  rcPrefix?: string;
  /** Strip glossary markup for plain-text instruction documents. */
  plainText?: boolean;
  /** Finished hem depth already calculated for this pattern, such as `2.00 in`. */
  finishedDepthLabel?: string;
};

/** One shared hem-method tip. Front and back keep their own calculated rows. */
export const SWEATER_BODY_HEM_TECHNIQUE_TIP_ID = "sweater-body-hem-methods";

/** Matches `formatRcColon` so later body headings stay on the same reading. */
export function finishedHemRowCounterLabel(hemRows: number): string {
  const n = Math.max(0, Math.floor(hemRows));
  return `RC: ${String(n).padStart(3, "0")}`;
}

export const SIDEWAYS_BODY_HEM_ROW_COUNTER_NOTE =
  "Keep the row counter running through the body. Do not reset it for the hem.";

function escapeHtml(s: string): string {
  return String(s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function glossary(id: number, label: string, ariaLabel: string): string {
  return buildGlossaryTooltipPlaceholderHtml(id, label, escapeHtml, escapeHtml, {
    ariaLabel,
  });
}

function rowPhrase(rows: number): string {
  const n = Math.max(0, Math.floor(rows));
  return n === 1 ? "1 row" : `${n} rows`;
}

function stripMarkup(line: string): string {
  return line.replace(/<[^>]+>/g, "");
}

function presentLines(lines: string[], options?: BodyHemChoiceOptions): string[] {
  const text = options?.plainText ? lines.map(stripMarkup) : lines;
  const prefix = options?.rcPrefix?.trim();
  if (!prefix) return text;
  return text.map((line) => `${prefix} ${line}`);
}

type BottomUpHemParts = {
  summary: string;
  rcLine: string;
  /** Lead-in plus the four method lines, with this piece's calculated values. */
  methods: string[];
};

function bottomUpHemParts(
  hemStitches: number,
  hemRows: number,
  options?: BodyHemChoiceOptions,
): BottomUpHemParts {
  const hungHem = glossary(SIDEWAYS_HUNG_HEM_GLOSSARY_ID, "hung hem", "Learn about hung hems");
  const mockRib = glossary(
    SIDEWAYS_MOCK_RIB_GLOSSARY_ID,
    "mock ribbing",
    "Learn about mock ribbing",
  );
  const rows = rowPhrase(hemRows);
  const folded = rowPhrase(Math.max(0, hemRows) * 2);
  const finishedRc = finishedHemRowCounterLabel(hemRows);
  const depth = options?.finishedDepthLabel ? ` (${options.finishedDepthLabel})` : "";
  const width = hemStitches > 0 ? `${hemStitches} stitches and ` : "";
  return {
    summary: `The finished hem is ${width}${rows} deep${depth}.`,
    rcLine: `When the hem is complete, the row counter shows ${finishedRc}.`,
    methods: [
      "Choose one way to work it:",
      `1. Work ${rows} of ribbing. When the hem is complete, the row counter shows ${finishedRc}.`,
      `2. Knit a ${hungHem} for ${folded}. Reset the row counter to ${finishedRc}.`,
      `3. Knit ${mockRib} for ${folded}. Reset the row counter to ${finishedRc}.`,
      `4. Hand knit ribbing to the finished hem depth and hang its stitches on the machine. Set the row counter to ${finishedRc}.`,
    ],
  };
}

/**
 * The four hem methods, with this piece's calculated rows.
 * Shown in the back Hem methods tip. The wording matches the instruction lines.
 */
export function sweaterBodyHemTechniqueTipBodyHtml(hemStitches: number, hemRows: number): string {
  return bottomUpHemParts(hemStitches, hemRows)
    .methods.map((line) => `<p>${line}</p>`)
    .join("");
}

export function sweaterBodyHemTechniqueTipFields(
  hemStitches: number,
  hemRows: number,
): {
  tipHtml: string;
  tipHtmlIsFull: true;
  tipPresentation: "quick-tip";
  tipId: string;
} {
  return {
    tipHtml: buildPatternQuickTipInnerHtml({
      summaryLabel: "Hem methods",
      bodyHtml: sweaterBodyHemTechniqueTipBodyHtml(hemStitches, hemRows),
    }),
    tipHtmlIsFull: true,
    tipPresentation: "quick-tip",
    tipId: SWEATER_BODY_HEM_TECHNIQUE_TIP_ID,
  };
}

/** Drop the shared hem tip from a copied piece so the explanation appears once. */
export function omitSweaterBodyHemTechniqueTip<T extends { kind?: string; tipId?: string }>(
  rows: readonly T[],
): T[] {
  return rows.map((row) => {
    if (row.tipId !== SWEATER_BODY_HEM_TECHNIQUE_TIP_ID) return row;
    const { tipHtml: _tipHtml, tipHtmlIsFull: _full, tipPresentation: _presentation, tipId: _id, tipWrapperClass: _wrapper, ...rest } =
      row as T & {
        tipHtml?: string;
        tipHtmlIsFull?: boolean;
        tipPresentation?: string;
        tipId?: string;
        tipWrapperClass?: string;
      };
    return rest as T;
  });
}

/**
 * Back hem that stays outside the tip: stitch count, depth, and the finished reading.
 * The four methods live in the Hem methods tip.
 */
export function sweaterBodyHemVisibleLines(
  hemStitches: number,
  hemRows: number,
  options?: BodyHemChoiceOptions,
): string[] {
  const { summary, rcLine } = bottomUpHemParts(hemStitches, hemRows, options);
  return presentLines([summary, rcLine], options);
}

/** Front hem. The methods are on the back. The finished reading stays on this piece. */
export function sweaterBodyHemFrontLines(
  hemStitches: number,
  hemRows: number,
  options?: BodyHemChoiceOptions,
): string[] {
  const { rcLine } = bottomUpHemParts(hemStitches, hemRows, options);
  return presentLines(["Finish your hem to match the back.", rcLine], options);
}

/**
 * Bottom-up hem choices for a plain-text document that has no Pattern Tip.
 * Calculations keep using `hemRows` as the finished allowance.
 */
export function sweaterBodyHemChoiceLines(
  hemStitches: number,
  hemRows: number,
  options?: BodyHemChoiceOptions,
): string[] {
  const { summary, methods } = bottomUpHemParts(hemStitches, hemRows, options);
  const [choose, ...numbered] = methods;
  return presentLines([`${summary} ${choose}`, ...numbered], options);
}

function countPhrase(count: number, singular: string, plural: string): string {
  const n = Math.max(0, Math.floor(count));
  return n === 1 ? `1 ${singular}` : `${n} ${plural}`;
}

/**
 * Set-in back hem only. The main instructions name the method, the finished
 * size, and one row-counter setting. Folded mock ribbing stays in the tip.
 */
export function setInBackHemMainLines(hemStitches: number, hemRows: number): string[] {
  const finished = Math.max(0, Math.floor(hemRows));
  const stitches = countPhrase(hemStitches, "stitch", "stitches");
  const rows = countPhrase(finished, "row", "rows");
  return [
    "Work the hem using your preferred hem or ribbing method.",
    `The finished hem is ${stitches} wide and ${rows} deep.`,
    `When the hem is complete, set the row counter to ${finishedHemRowCounterLabel(finished)} before starting the body.`,
  ];
}

/** Folded mock ribbing row count for the Set-In Sleeve Hem methods tip. */
export function setInBackHemFoldedMockRibbingLine(hemRows: number): string {
  const finished = Math.max(0, Math.floor(hemRows));
  const knitted = finished * 2;
  return `If you're using folded mock ribbing, knit ${countPhrase(knitted, "row", "rows")} for a finished depth of ${countPhrase(finished, "row", "rows")}.`;
}

/** Put the folded mock-ribbing sentence at the start of the existing tip body. */
export function withSetInBackHemFoldedMockRibbingTip(tipHtml: string, hemRows: number): string {
  const sentence = setInBackHemFoldedMockRibbingLine(hemRows);
  if (tipHtml.includes(sentence)) return tipHtml;
  const paragraph = `<p>${sentence}</p>`;
  const marker = '<div class="pattern-quick-tip__body">';
  if (tipHtml.includes(marker)) return tipHtml.replace(marker, `${marker}${paragraph}`);
  return `${tipHtml}${paragraph}`;
}

export function sweaterBodyHemChoiceDisplay(
  hemStitches: number,
  hemRows: number,
): { paragraphs: string[]; trustedParagraphs: string[] } {
  return {
    paragraphs: sweaterBodyHemVisibleLines(hemStitches, hemRows, { plainText: true }),
    trustedParagraphs: sweaterBodyHemVisibleLines(hemStitches, hemRows),
  };
}

export function sweaterBodyHemFrontDisplay(
  hemStitches: number,
  hemRows: number,
): { paragraphs: string[]; trustedParagraphs: string[] } {
  return {
    paragraphs: sweaterBodyHemFrontLines(hemStitches, hemRows, { plainText: true }),
    trustedParagraphs: sweaterBodyHemFrontLines(hemStitches, hemRows),
  };
}

/**
 * Sideways hem choices. The row counter measures the body width, so none of
 * these finishes reset it. The hung-hem choice keeps the turning-needle sentence.
 */
export function sidewaysBodyHemChoiceLines(
  turningNeedle: number,
  chartAudience?: unknown,
  options?: BodyHemChoiceOptions,
): string[] {
  const depth = formatSidewaysFinishingInches(
    sidewaysCardiganFinishingProportions(chartAudience).foldedHemOffsetInches,
  );
  const hungHem = glossary(SIDEWAYS_HUNG_HEM_GLOSSARY_ID, "hung hem", "Learn about hung hems");
  const mockRib = glossary(
    SIDEWAYS_MOCK_RIB_GLOSSARY_ID,
    "mock ribbing",
    "Learn about mock ribbing",
  );
  const folded = sidewaysFoldedHemCastOnSentence(turningNeedle, chartAudience);
  const lines = [
    `The finished hem is about ${depth}. This sweater is knitted sideways, so the hem is the lower edge. ${SIDEWAYS_BODY_HEM_ROW_COUNTER_NOTE} Choose one way to finish the hem edge:`,
    `1. Work ribbing for about ${depth} along the hem edge.`,
    `2. Knit a ${hungHem}. ${folded}`,
    `3. Work ${mockRib} along the hem edge for twice the finished hem depth so the hem can be folded.`,
    `4. Hand knit ribbing to the desired finished hem depth and sew it to the hem edge.`,
  ];
  return presentLines(lines, options);
}
