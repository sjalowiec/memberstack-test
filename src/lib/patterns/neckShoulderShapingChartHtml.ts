/**
 * Server/client-safe HTML for the neckline / shoulder chart section (yarn-gauge live refresh).
 * Class names must stay aligned with NeckShoulderShapingChart.astro.
 */

import type {
  NeckShoulderShapingChart,
  NeckShoulderShapingChartDisplayRow,
  NeckShoulderShapingChartRow,
} from "./neckShoulderShapingChart";
import {
  chartDisplayRowsOnePerRc,
  collapsePlainKnitChartRowsForDisplay,
  getNeckShoulderChartRowHighlightFromRow,
  isFullWidthVNeckFrontStyleChart,
  usesVNeckHeldSideChecklist,
  isSleevelessCardiganFrontNeckShoulderChart,
  NECK_SHOULDER_PRINT_KNIT_EVEN_LABEL,
  plainKnitSpanCarriageEdgeDisplay,
} from "./neckShoulderShapingChart";
import { chartCounterNoteHtml } from "./chartCounterHeader";
import { SHAPING_STEP_STITCH_COUNT_NOTE } from "./legoBlocks/shapingStepStitchCount";
import { PATTERN_PRINT_ESSENTIAL_DISCLOSURE_CLASS } from "./patternEssentialDisclosurePrint";
import {
  ACTIVE_SHOULDER_CHART_INTRO_SENTENCE,
  ACTIVE_SHOULDER_DIVIDE_SENTENCE,
  SET_IN_ROUND_NECK_SHOULDER_INTRO_SENTENCE,
  SET_IN_VNECK_SIDE_INTRO_SENTENCE,
  ACTIVE_SHOULDER_PARK_NONWORKING_SIDE_SENTENCE,
  ACTIVE_SHOULDER_REVERSE_SHAPING_EMPHASIS,
  ACTIVE_SHOULDER_REVERSE_NECKLINE_ONLY_EMPHASIS,
  activeShoulderChartIntroSentence,
  activeShoulderReverseShapingEmphasis,
  ACTIVE_VNECK_CENTER_DIVIDE_TAIL,
  activeShoulderCenterDivideIntroApplies,
  activeShoulderIntroIsCardiganFront,
  activeShoulderIntroUsesVNeckDivideCopy,
  CARDIGAN_FRONT_NECKLINE_START_TAIL,
  CARDIGAN_FRONT_VNECK_START_TAIL,
  CARDIGAN_FRONT_OPPOSITE_FRONT_SENTENCE,
  SET_IN_CARDIGAN_FRONT_OPPOSITE_FRONT_SENTENCE,
  CARDIGAN_FRONT_NECKLINE_ONLY_SENTENCE,
  CARDIGAN_FRONT_SHAPING_TOGETHER_SENTENCE,
  BIND_OFF_GLOSSARY_ID,
  SCRAP_OFF_GLOSSARY_ID,
} from "./neckShoulderActiveIntroCopy";
import {
  armholeLocalRcActiveShoulderChecklistStart,
  armholeLocalRcFirstActiveSideNecklineShapingAction,
  activeShoulderStartingStitchCount,
  buildActiveSideInstructionTableRows,
  buildHeldSideInstructionTableRows,
  buildSecondShoulderInstructionTableRows,
  isCenterNecklineSetupChecklistRow,
  shoulderStartingSetupLine,
  type ActiveSideInstructionTableRow,
} from "./neckShoulderActiveSideChecklist";
import {
  resolveFrontVNeckRowCounterDisplayPolicy,
  resolveFrontVNeckShapingTimingCase,
  timelineHasOverlappingArmholeDecreases,
  type FrontArmholeNecklineOverlap,
  type FrontVNeckShapingTimingCase,
} from "./frontArmholeNecklineComposition";
import { rowCounterResetBlockHtml } from "./rowCounterReset";

export {
  activeShoulderStartingStitchCount,
  armholeLocalRcActiveShoulderChecklistStart,
  armholeLocalRcFirstActiveSideNecklineShapingAction,
  buildActiveSideInstructionTableRows,
  buildSecondShoulderInstructionTableRows,
  shoulderStartingSetupLine,
  type ActiveSideInstructionTableRow,
} from "./neckShoulderActiveSideChecklist";
import { buildGlossaryTooltipPlaceholderHtml } from "../glossary/glossaryTooltipPrint";
import {
  carriagePositionHelpCardHtml,
  centerBindOffStitchesFromNeckShoulderChart,
  formatShoulderBindoffRemainingInstruction,
} from "./sleevelessPatternOutput";
import { isDropShoulderCardiganGarmentStyle } from "./dropShoulderBodyNotationSvg";

/** Registry key in `SLEEVELESS_HELP_VIDEOS` (Vimeo 252565241 — shallow round neck shaping). */
export const NECKLINE_SHAPING_HELP_VIDEO_KEY = "shallowBackNeck";

export {
  ACTIVE_SHOULDER_CHART_INTRO_SENTENCE,
  ACTIVE_SHOULDER_DIVIDE_SENTENCE,
  SCRAP_OFF_GLOSSARY_ID,
} from "./neckShoulderActiveIntroCopy";

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/** Glossary id for Free Pass (reposition the carriage without knitting a row). */
export const FREE_PASS_GLOSSARY_ID = 355;

function withFreePassGlossaryLink(html: string): string {
  const placeholder = buildGlossaryTooltipPlaceholderHtml(
    FREE_PASS_GLOSSARY_ID,
    "Free Pass",
    escapeHtml,
    escapeHtml,
  );
  return html.replace("Free Pass", placeholder);
}

/** Escape `text` for HTML, wrapping the first occurrence of `phrase` (if present) in `<strong>`. */
function escapeHtmlWithEmphasis(text: string, phrase: string): string {
  const idx = phrase ? text.indexOf(phrase) : -1;
  if (idx < 0) return escapeHtml(text);
  const before = text.slice(0, idx);
  const after = text.slice(idx + phrase.length);
  return `${escapeHtml(before)}<strong>${escapeHtml(phrase)}</strong>${escapeHtml(after)}`;
}

/**
 * Escaped intro sentence with the reverse-shaping phrase emphasized in `<strong>`.
 * The plain-text constant is unchanged for print/non-HTML consumers. Drop shoulder
 * (`shouldersShaped: false`) reverses only the neckline shaping (straight shoulders).
 */
function activeShoulderChartIntroSentenceHtml(
  shouldersShaped = true,
  identity: "default" | "first-second-shoulder" | "first-second-side" = "default",
): string {
  const sentence =
    identity === "first-second-shoulder"
      ? SET_IN_ROUND_NECK_SHOULDER_INTRO_SENTENCE
      : identity === "first-second-side"
        ? SET_IN_VNECK_SIDE_INTRO_SENTENCE
        : activeShoulderChartIntroSentence(shouldersShaped);
  const emphasis =
    identity === "default"
      ? activeShoulderReverseShapingEmphasis(shouldersShaped)
      : ACTIVE_SHOULDER_REVERSE_SHAPING_EMPHASIS;
  return escapeHtmlWithEmphasis(sentence, emphasis);
}

/**
 * Wrap-safe HTML for a checklist **Action** cell in the narrow print/online column.
 *
 * The Action column has no fixed width and wraps freely, so a bare `Decrease 1 st` /
 * `Bind off OR hold 3 sts` can break between the count and its unit — leaving a lone `1`
 * (which thin-glyph rendering and OCR misread as `Il`, or drop entirely → `Decrease  st`)
 * or a stranded `sts` on its own line. Gluing the count to its unit and keeping the
 * multi-word verb phrase intact with non-breaking spaces removes those artifacts. Natural
 * breaks are still allowed (e.g. before the count), so the column never forces the page wider.
 *
 * Display-only: the underlying {@link ActiveSideInstructionTableRow.action} keeps plain spaces
 * so row IDs, aria labels, and tests stay stable.
 */
export function formatActionCellHtml(action: string): string {
  const NBSP = "\u00A0";
  let html = escapeHtml(String(action ?? ""));
  // Glue the stitch count to its unit: "1 st" / "12 sts" → never split across lines.
  html = html.replace(/(\d+)[ \t]+(sts?)\b/g, `$1${NBSP}$2`);
  // Keep the multi-word verb phrases together so "OR hold"/"off" never strand.
  html = html.replace(/Bind off OR hold/g, `Bind${NBSP}off${NBSP}OR${NBSP}hold`);
  html = html.replace(/Bind off/g, `Bind${NBSP}off`);
  return html;
}

function chartProgressRcAttrFromActiveRow(r: ActiveSideInstructionTableRow): string {
  const start = Math.max(0, Math.floor(Number(r.rc)));
  const endRaw = r.rcEnd !== undefined ? Math.max(0, Math.floor(Number(r.rcEnd))) : start;
  return endRaw !== start ? `${start}-${endRaw}` : String(start);
}

function chartProgressRcAttrFromGarmentRow(r: NeckShoulderShapingChartRow): string {
  const lo = Math.max(0, Math.floor(Number(r.row)));
  const hi =
    r.chartRowSpanLast !== undefined && Number.isFinite(r.chartRowSpanLast)
      ? Math.max(0, Math.floor(Number(r.chartRowSpanLast)))
      : lo;
  return hi !== lo ? `${lo}-${hi}` : String(lo);
}

/** Stable checklist row identity for persistence (paired with [`data-chart-id`](/)). */
function buildActiveSideStableRowId(chartProgressId: string, r: ActiveSideInstructionTableRow): string {
  const start = Math.max(0, Math.floor(Number(r.rc)));
  const endRaw =
    r.rcEnd !== undefined && Number.isFinite(Number(r.rcEnd))
      ? Math.max(0, Math.floor(Number(r.rcEnd)))
      : start;
  return `${chartProgressId}|arc|${start}|${endRaw}|${Number(r.stitchesRemaining)}|${
    r.carriagePosition
  }|${r.action}|${r.edge}`;
}

function buildFullChartStableRowId(
  chartProgressId: string,
  displayRow: NeckShoulderShapingChartDisplayRow,
): string {
  const r = displayRow.sourceRow;
  const lo = Math.max(0, Math.floor(Number(r.row)));
  const hi =
    r.chartRowSpanLast !== undefined && Number.isFinite(r.chartRowSpanLast)
      ? Math.max(0, Math.floor(Number(r.chartRowSpanLast)))
      : lo;
  const center = String(r.centerNeck ?? "").trim();
  return `${chartProgressId}|full|${lo}|${hi}|${displayRow.rowLabel}|${displayRow.actionLabel}|${center}|${
    r.leftStitchCount
  }|${r.rightStitchCount}`;
}

function renderNsChartProgressToolbarHtml(): string {
  return `<div class="ns-shaping-chart__progress-toolbar no-print">
    <div class="ns-shaping-chart__progress-toolbar-main" role="toolbar" aria-label="Chart checklist tracking">
      <button type="button" role="switch" aria-checked="true" class="pattern-tips-switch ns-shaping-chart__progress-show-completed" data-chart-progress-show-completed>
        <span class="pattern-tips-switch__label">Show Completed Rows</span>
        <span class="pattern-tips-switch__track" aria-hidden="true"><span class="pattern-tips-switch__thumb"></span></span>
        <span class="pattern-tips-switch__state" data-chart-progress-show-state>Rows visible</span>
      </button>
      <button type="button" class="ns-shaping-chart__progress-btn ns-shaping-chart__progress-reset" data-chart-progress-reset>Reset Checklist</button>
    </div>
  </div>`;
}

/**
 * Standalone active-shoulder checklist (Done / RC / Action / Edge / Sts Remaining)
 * using the same markup, toolbar, and progress hooks as sweater pattern charts.
 */
export function renderActiveSideChecklistHtml(
  rows: readonly ActiveSideInstructionTableRow[],
  chartProgressId: string,
): string {
  const id = String(chartProgressId ?? "").trim() || "ns-shaping-chart-primary";
  const rowsHtml = renderActiveSideInstructionRowsTrHtml(rows, id);
  return `<div class="ns-shaping-chart">
  <div class="ns-shaping-chart__progress-section" data-chart-id="${escapeHtml(id)}">
    ${renderNsChartProgressToolbarHtml()}
    <div class="ns-shaping-chart__table-wrap">
    <div class="ns-shaping-chart__table-scroll">
    <table class="ns-shaping-chart__table ns-shaping-chart__table--checklist">
      <thead>
        <tr>
          <th scope="col" rowspan="1" class="ns-shaping-chart__th-complete" aria-label="Completion status">Done</th>
          <th scope="col" rowspan="1" class="ns-shaping-chart__th-row">RC <span class="ns-shaping-chart__row-counter-side">(carriage side)</span></th>
          <th scope="col" rowspan="1" class="ns-shaping-chart__th-action">Action</th>
          <th scope="col" rowspan="1" class="ns-shaping-chart__th-group">Edge</th>
          <th scope="col" rowspan="1" class="ns-shaping-chart__th-num">Sts Remaining</th>
        </tr>
      </thead>
      <tbody>
        ${rowsHtml}
      </tbody>
    </table>
    </div>
    </div>
  </div>
</div>`;
}

function rowClassFromHighlight(hi: ReturnType<typeof getNeckShoulderChartRowHighlightFromRow>): string {
  if (hi === "neckBothSides") return "ns-shaping-chart__tr ns-shaping-chart__tr--neck-both";
  if (hi === "shoulderAndNeck") return "ns-shaping-chart__tr ns-shaping-chart__tr--shoulder-neck";
  if (hi === "shoulderBothSides") return "ns-shaping-chart__tr ns-shaping-chart__tr--shoulder-both";
  return "ns-shaping-chart__tr";
}

function parseDecreaseCell(cell: string): number {
  const text = String(cell ?? "").trim();
  if (!text || text === "-") return 0;
  const normalized = text.replace(/[^\d-]/g, "");
  const n = Number(normalized);
  if (!Number.isFinite(n)) return 0;
  return Math.abs(Math.trunc(n));
}


function sideColumnLabelFromAction(actionLabel: string): "Armhole" | "Shoulder" {
  return /shoulder/i.test(String(actionLabel ?? "")) ? "Shoulder" : "Armhole";
}

function buildLeftShapingText(r: NeckShoulderShapingChart["rows"][number], actionLabel: string): string {
  const sideValue = parseDecreaseCell(r.leftSide);
  const neckValue = parseDecreaseCell(r.leftNeck);
  const sideLabel = sideColumnLabelFromAction(actionLabel) === "Shoulder" ? "Shoulder" : "Armhole";
  const parts: string[] = [];
  if (sideValue > 0) parts.push(`${sideLabel} -${sideValue}`);
  if (neckValue > 0) parts.push(`Neck -${neckValue}`);
  return parts.join(", ") || "—";
}

function buildRightShapingText(r: NeckShoulderShapingChart["rows"][number], actionLabel: string): string {
  const sideValue = parseDecreaseCell(r.rightSide);
  const neckValue = parseDecreaseCell(r.rightNeck);
  const sideLabel = sideColumnLabelFromAction(actionLabel) === "Shoulder" ? "Shoulder" : "Armhole";
  const parts: string[] = [];
  if (neckValue > 0) parts.push(`Neck -${neckValue}`);
  if (sideValue > 0) parts.push(`${sideLabel} -${sideValue}`);
  return parts.join(", ") || "—";
}

function centerBindOffCompact(centerCell: string): string {
  const value = parseDecreaseCell(centerCell);
  return value > 0 ? `Center BO ${value}` : "";
}

function stitchRemainingCompact(left: number, right: number): string {
  if (left === right) return `${left} each`;
  return `L ${left} / R ${right}`;
}

const SECOND_SIDE_INSTRUCTION_SUFFIX =
  `Work the second shoulder, ${ACTIVE_SHOULDER_REVERSE_SHAPING_EMPHASIS} so that neckline shaping remains on the neck edge and shoulder shaping remains on the shoulder edge.`;
/** Drop-shoulder variant (straight shoulders): reverse only the neckline shaping. */
const SECOND_SIDE_INSTRUCTION_SUFFIX_NECKLINE_ONLY =
  `Work the second shoulder, ${ACTIVE_SHOULDER_REVERSE_NECKLINE_ONLY_EMPHASIS} so it remains on the neck edge.`;
const SECOND_SIDE_CHECKLIST_INSTRUCTION_SUFFIX = "Follow the second shoulder checklist below.";

export type ActiveShoulderChartIntroLayout = "compact" | "labeled";

export type ActiveShoulderChartIntroOptions = {
  /** Armhole RC at center bind-off (same value as pattern debug `*NecklineStartLocalRC`), e.g. `RC:117`. */
  localStartRcLabel?: string | undefined;
  /** Whole-stitch center bind-off count from chart row 0; omit tail when unknown. */
  centerBindOffStitches?: number | undefined;
  /** When set, V-neck front charts use divide-at-center copy instead of round-neck center scrap-off. */
  chart?: NeckShoulderShapingChart | undefined;
  /**
   * Debug overlap from {@link generateSleevelessBackPattern}. Used when the chart object is missing
   * `frontVNeckArmholeComposition` so the live page/print intro still sees Case 4 continuous RC.
   */
  frontArmholeNecklineOverlap?: FrontArmholeNecklineOverlap | null;
  /**
   * Generator timing from debug `frontVNeckShapingTimingCase`. Case 4 (`before-armhole`) uses
   * garment RC wording even if the overlap object was omitted.
   */
  frontVNeckShapingTimingCase?: FrontVNeckShapingTimingCase;
  /** When true (or chart flag), intro uses cardigan front wording instead of pullover divide language. */
  isCardiganFront?: boolean | undefined;
  /**
   * Center-seam halves say “center edge”. An open cardigan front keeps “center-front edge”.
   */
  necklineEdgePhrase?: string | undefined;
  /**
   * When false, the shoulders are worked straight (drop shoulder) so the reverse-shaping copy
   * mentions only the neckline shaping. Defaults to true (sleeveless: neckline + shoulder shaping).
   */
  shouldersShaped?: boolean | undefined;
  /** Host-specific wrapper class (`print-chart-intro` vs `pattern-shaping-intro`). */
  wrapperClass: string;
  /** Reserved for callers (online vs print); intro wording is the same for both layouts. */
  layout: ActiveShoulderChartIntroLayout;
  /**
   * Online only. When true (round-neck center scrap-off charts), the intro presents the
   * construction workflow as labeled "Before Shaping" and "Divide the Neckline" step lists
   * instead of the compact "Center Neckline" / "Divide" paragraphs. Print and the default
   * rendering are unchanged (no calculations, row/stitch counts, or table behavior change).
   */
  includeWorkflowSteps?: boolean;
  /**
   * Set-in sleeve only. The written neckline setup already names which needles are held
   * and which shoulder is worked first, so the checklist intro does not repeat those holds
   * or the Stage 1 / Stage 2 / Stage 3 list. Round neck uses First Shoulder and Second Shoulder.
   * V-neck keeps First Side and Second Side. Sleeveless leaves this unset.
   */
  omitRepeatedNecklineSetup?: boolean;
  /**
   * Online front/back chart only. When set to `"front"` or `"back"`, a quiet "Japanese Notation
   * Quick Reference" preview card is placed beside the intro instructions. Clicking it opens that
   * piece's existing Shaping Notation diagram modal (handled in the page script). Off by default so
   * print/PDF are unchanged.
   */
  notationPreview?: NotationPreviewPiece;
  /** Which garment construction's static preview assets to use. Defaults to sleeveless. */
  notationPreviewConstruction?: NotationPreviewConstruction;
};

export type NotationPreviewPiece = "front" | "back";

export type NotationPreviewConstruction = "sleeveless" | "drop-shoulder";

/** Static, token-free cropped teaser — sleeveless shaping notation (decorative preview only). */
export const SLEEVELESS_JP_NOTATION_QUICK_REFERENCE_PREVIEW_SRC = {
  front: "/images/patterns/sleeveless/diagrams/diagram-jp-front-preview.svg",
  back: "/images/patterns/sleeveless/diagrams/diagram-jp-back-preview.svg",
} as const;

/** Static, token-free cropped teaser — drop-shoulder body shaping notation. */
export const DROP_SHOULDER_JP_NOTATION_QUICK_REFERENCE_PREVIEW_SRC = {
  front: "/images/patterns/drop-shoulder/jp-drop-body-front-preview.svg",
  back: "/images/patterns/drop-shoulder/jp-drop-body-back-preview.svg",
} as const;

/** Cardigan front teaser — uses pullover preview until a dedicated cardigan crop exists. */
export const DROP_SHOULDER_JP_NOTATION_CARDIGAN_QUICK_REFERENCE_PREVIEW_SRC =
  "/images/patterns/drop-shoulder/jp-drop-body-front-preview.svg";

/** @deprecated Use {@link SLEEVELESS_JP_NOTATION_QUICK_REFERENCE_PREVIEW_SRC} or {@link resolveJapaneseNotationQuickReferencePreviewSrc}. */
export const JP_NOTATION_QUICK_REFERENCE_PREVIEW_SRC = SLEEVELESS_JP_NOTATION_QUICK_REFERENCE_PREVIEW_SRC;

export function resolveJapaneseNotationQuickReferencePreviewSrc(
  piece: NotationPreviewPiece,
  construction: NotationPreviewConstruction = "sleeveless",
  patternData?: unknown,
): string {
  if (construction === "drop-shoulder") {
    if (piece === "front" && isDropShoulderCardiganGarmentStyle(patternData)) {
      return DROP_SHOULDER_JP_NOTATION_CARDIGAN_QUICK_REFERENCE_PREVIEW_SRC;
    }
    return DROP_SHOULDER_JP_NOTATION_QUICK_REFERENCE_PREVIEW_SRC[piece];
  }
  return SLEEVELESS_JP_NOTATION_QUICK_REFERENCE_PREVIEW_SRC[piece];
}

/**
 * Quiet, keyboard-accessible preview card. Carries `data-neckline-notation-preview-trigger="<piece>"`
 * so the page script opens that piece's existing Shaping Notation diagram modal (no second modal
 * system).
 */
function necklineNotationPreviewCardHtml(
  piece: NotationPreviewPiece,
  construction: NotationPreviewConstruction = "sleeveless",
  patternData?: unknown,
): string {
  const previewSrc = resolveJapaneseNotationQuickReferencePreviewSrc(
    piece,
    construction,
    patternData,
  );
  return `<aside class="ns-jp-preview no-print">
  <button type="button" class="ns-jp-preview__btn" data-neckline-notation-preview-trigger="${escapeHtml(piece)}" aria-label="Open Japanese notation quick reference">
    <span class="ns-jp-preview__title">Japanese Notation Quick Reference</span>
    <span class="ns-jp-preview__crop">
      <img class="ns-jp-preview__img" src="${escapeHtml(previewSrc)}" alt="" loading="lazy" aria-hidden="true" />
      <span class="ns-jp-preview__zoom" aria-hidden="true"><i class="fa-solid fa-magnifying-glass"></i></span>
    </span>
    <span class="ns-jp-preview__caption">Click to enlarge</span>
  </button>
</aside>`;
}

/** Wraps the intro content, adding the right-side notation preview for the given piece when set. */
function wrapActiveShoulderChartIntroHtml(
  wrappedClass: string,
  innerHtml: string,
  notationPreview: NotationPreviewPiece | undefined,
  notationPreviewConstruction: NotationPreviewConstruction = "sleeveless",
  notationPreviewPatternData?: unknown,
): string {
  if (notationPreview === "front" || notationPreview === "back") {
    return `<div class="${escapeHtml(wrappedClass)} ns-shaping-intro--with-preview">
  <div class="ns-shaping-intro__main">
  ${innerHtml}
  </div>
  ${necklineNotationPreviewCardHtml(
    notationPreview,
    notationPreviewConstruction,
    notationPreviewPatternData,
  )}
</div>`;
  }
  return `<div class="${escapeHtml(wrappedClass)}">
  ${innerHtml}
</div>`;
}

/**
 * Drop-shoulder neckline sections: instructions in the left column, preview card in the right
 * sidebar column (same grid shell as the garment diagram split — not inside the intro flex wrapper).
 */
export function renderNecklineInstructionsWithNotationPreviewHtml(
  innerHtml: string,
  piece: NotationPreviewPiece,
  construction: NotationPreviewConstruction = "drop-shoulder",
  patternData?: unknown,
): string {
  const previewAside = necklineNotationPreviewCardHtml(piece, construction, patternData);
  return `<div class="pattern-layout pattern-layout--garment-columns sleeveless-neckline-preview-split">
  <div class="pattern-layout__content">
    <div class="sleeveless-pattern-instructions">
  ${innerHtml}
    </div>
  </div>
  <aside class="pattern-layout__sidebar sleeveless-neckline-preview-split__aside" aria-label="Japanese notation quick reference">
  ${previewAside}
  </aside>
</div>`;
}

function scrapOffGlossaryPlaceholderHtml(): string {
  return buildGlossaryTooltipPlaceholderHtml(
    SCRAP_OFF_GLOSSARY_ID,
    "Scrap off",
    (s) => s.replace(/"/g, "&quot;"),
    (s) => s,
  );
}

function bindOffGlossaryPlaceholderHtml(): string {
  return buildGlossaryTooltipPlaceholderHtml(
    BIND_OFF_GLOSSARY_ID,
    "bind off",
    (s) => s.replace(/"/g, "&quot;"),
    (s) => s,
  );
}

/**
 * Padded Armhole RC number from a `RC:NNN` label (e.g. `RC:050` → `050`). Empty when the label is
 * not in that form. Pure display formatting — no shaping math or row-counter values are derived here.
 */
function divideRcDisplayLabel(localStartRcLabel?: string | undefined): string {
  const localStartLabel = String(localStartRcLabel ?? "").trim();
  const rcColon = localStartLabel.match(/^RC:(\d{1,4})$/i);
  if (rcColon) {
    return String(Math.max(0, parseInt(rcColon[1], 10))).padStart(3, "0");
  }
  return localStartLabel;
}

/** Set-in written instructions: `RC: 039`. Checklist cells stay a bare three-digit number. */
function setInWrittenRcLabel(raw: string | undefined): string {
  const label = String(raw ?? "").trim();
  const match = label.match(/^(?:RC:\s*)?(\d{1,4})$/i);
  if (!match) return "";
  return `RC: ${String(Math.max(0, parseInt(match[1], 10))).padStart(3, "0")}`;
}

export const SET_IN_HELD_NECKLINE_FINISH_SENTENCE =
  "Scrap off or bind off all remaining held neckline stitches.";

/**
 * Held neckline stitches from the generated timeline: center hold plus the inner
 * holds at each neck edge. Returns null when the two edges are not both present
 * and equal, so a half piece keeps the uncounted sentence.
 */
export function setInHeldNecklineFinishCounts(
  chart: NeckShoulderShapingChart | null | undefined,
): { total: number; center: number; eachEdge: number } | null {
  const timeline = chart?.timeline;
  if (!timeline?.length) return null;
  let center = 0;
  let left = 0;
  let right = 0;
  for (const entry of timeline) {
    for (const event of entry.events) {
      if (event.kind !== "hold" || event.amount <= 0) continue;
      if (event.side === "center" && event.edge === "center") center += event.amount;
      else if (event.edge === "inner" && event.side === "left") left += event.amount;
      else if (event.edge === "inner" && event.side === "right") right += event.amount;
    }
  }
  if (center <= 0 || left <= 0 || right <= 0 || left !== right) return null;
  return { total: center + left + right, center, eachEdge: left };
}

/** After the second shoulder, name every stitch still in hold on the neckline. */
export function setInHeldNecklineFinishSentence(
  chart: NeckShoulderShapingChart | null | undefined,
): string {
  const counts = setInHeldNecklineFinishCounts(chart);
  if (!counts) return SET_IN_HELD_NECKLINE_FINISH_SENTENCE;
  const centerWord = counts.center === 1 ? "stitch" : "stitches";
  return `Scrap off or bind off all ${counts.total} held neckline stitches (${counts.center} center ${centerWord} and ${counts.eachEdge} at each neck edge).`;
}

export const SET_IN_SHOULDER_HOLD_FINISH_SENTENCE =
  "If you held the shoulder stitches, bind off those held shoulder stitches.";

export const SET_IN_SHORT_ROW_SHOULDER_FINISH =
  "Move the carriage to the shoulder edge without knitting a row. Bind off the held stitches of this shoulder from the shoulder edge. Knit each wrap together with its stitch. This bind-off does not add a knitted row. Leave the center neckline stitches in hold.";

export const SET_IN_SHORT_ROW_SECOND_SHOULDER_FINISH =
  "Move the carriage to the shoulder edge without knitting a row. Bind off the held stitches of the second shoulder from the shoulder edge. Knit each wrap together with its stitch. This bind-off does not add a knitted row.";

/**
 * The last hold empties the shoulder. Nothing is left to knit, so this step
 * must not add a row.
 */
export const FINAL_SHOULDER_HOLD_NO_KNIT_SENTENCE = "Do not knit a row.";

function finalShoulderHoldOmitsKnittedRow(
  row: ActiveSideInstructionTableRow,
  isLast: boolean,
): boolean {
  return isLast && row.stitchesRemaining <= 0 && /^Hold\b/.test(row.action.trim());
}

function formatChecklistActionHtml(row: ActiveSideInstructionTableRow, isLast: boolean): string {
  const base = formatActionCellHtml(row.action);
  const sequence = row.holdSequence?.trim();
  if (sequence) return `${base}. ${escapeHtml(sequence)}`;
  if (!finalShoulderHoldOmitsKnittedRow(row, isLast)) return base;
  return `${base}. ${escapeHtml(FINAL_SHOULDER_HOLD_NO_KNIT_SENTENCE)}`;
}

export function checklistHoldFinishLines(rows: readonly { action: string }[]): string[] {
  const lines: string[] = [];
  if (rows.some((row) => /^Hold\b/.test(row.action))) lines.push(SET_IN_HELD_NECKLINE_FINISH_SENTENCE);
  if (rows.some((row) => /^Bind off OR hold\b/.test(row.action))) lines.push(SET_IN_SHOULDER_HOLD_FINISH_SENTENCE);
  return lines;
}

function heldNecklineFinishHtml(enabled: boolean, chart: NeckShoulderShapingChart): string {
  if (!enabled) return "";
  return `<p class="ns-shaping-chart__held-neckline-finish" data-held-neckline-finish>${escapeHtml(setInHeldNecklineFinishSentence(chart))}</p>`;
}

/** HTML shallow back hold divide at the neckline row (three-stage workflow setup). */
function formatActiveShoulderShallowHoldBackCenterNecklineHtml(args: {
  localStartRcLabel?: string | undefined;
  centerHoldStitches?: number | undefined;
  atRcPrefix?: boolean | undefined;
}): string {
  const localStartLabel = String(args.localStartRcLabel ?? "").trim();
  const centerCount = Number(args.centerHoldStitches);
  const centerCountLabel =
    Number.isFinite(centerCount) && centerCount > 0 ? String(Math.round(centerCount)) : "";
  const centerPhrase = centerCountLabel
    ? `place the center ${escapeHtml(centerCountLabel)} neckline stitches in hold`
    : "place the center neckline stitches in hold";
  const tail = `${centerPhrase}. Place the opposite shoulder stitches in hold. Place the opposite neckline stitches in hold. Work the right shoulder and right neck edge first.`;
  const rcColon = localStartLabel.match(/^RC:(\d{1,4})$/i);
  if (rcColon) {
    const n = String(Math.max(0, parseInt(rcColon[1], 10))).padStart(3, "0");
    if (args.atRcPrefix) {
      return `At RC ${escapeHtml(n)}, ${tail}`;
    }
    return `When Armhole RC reaches ${escapeHtml(n)}, ${tail}.`;
  }
  if (localStartLabel) {
    return `At ${escapeHtml(localStartLabel)}, ${tail}.`;
  }
  return `${tail.charAt(0).toUpperCase()}${tail.slice(1)}.`;
}

function chartTimelineUsesHoldCenter(chart?: NeckShoulderShapingChart): boolean {
  const first = chart?.timeline?.[0];
  if (!first) return false;
  return first.events.some(
    (e) => e.kind === "hold" && e.side === "center" && e.edge === "center" && e.amount > 0,
  );
}

/** HTML center-neckline divide line with glossary on “Scrap off” and “bind off” (plain-text twin in intro copy module). */
function formatActiveShoulderCenterNecklineHtml(args: {
  localStartRcLabel?: string | undefined;
  centerBindOffStitches?: number | undefined;
  /** When true, the milestone reads “At RC NNN, …” (online workflow steps) instead of “When Armhole RC reaches NNN, …”. */
  atRcPrefix?: boolean | undefined;
}): string {
  const localStartLabel = String(args.localStartRcLabel ?? "").trim();
  const centerCount = Number(args.centerBindOffStitches);
  const centerCountLabel =
    Number.isFinite(centerCount) && centerCount > 0 ? String(Math.round(centerCount)) : "";
  const scrapOff = scrapOffGlossaryPlaceholderHtml();
  const bindOff = bindOffGlossaryPlaceholderHtml();
  const divideTail = centerCountLabel
    ? `divide the neckline by removing the center ${escapeHtml(centerCountLabel)} neckline stitches from work. ${scrapOff}, ${bindOff}, or place these stitches on hold according to your preferred method`
    : `divide the neckline by removing the center neckline stitches from work. ${scrapOff}, ${bindOff}, or place these stitches on hold according to your preferred method`;
  const rcColon = localStartLabel.match(/^RC:(\d{1,4})$/i);
  if (rcColon) {
    const n = String(Math.max(0, parseInt(rcColon[1], 10))).padStart(3, "0");
    if (args.atRcPrefix) {
      return `At RC ${escapeHtml(n)}, ${divideTail}.`;
    }
    return `When Armhole RC reaches ${escapeHtml(n)}, ${divideTail}.`;
  }
  if (localStartLabel) {
    return `At ${escapeHtml(localStartLabel)}, ${divideTail}.`;
  }
  return `${divideTail.charAt(0).toUpperCase()}${divideTail.slice(1)}.`;
}

/** HTML V-neck center divide line (no scrap-off / bind-off wording). */
function formatActiveShoulderVNeckCenterNecklineHtml(args: {
  localStartRcLabel?: string | undefined;
  /** When true, the milestone reads “At RC NNN, …” (online workflow steps) instead of “When Armhole RC reaches NNN, …”. */
  atRcPrefix?: boolean | undefined;
  /** Set-in written form: `RC: 039` instead of `RC 039`. */
  writtenRcColon?: boolean | undefined;
}): string {
  const localStartLabel = String(args.localStartRcLabel ?? "").trim();
  const tail = escapeHtml(ACTIVE_VNECK_CENTER_DIVIDE_TAIL);
  const rcColon = localStartLabel.match(/^RC:\s*(\d{1,4})$/i);
  if (rcColon) {
    const n = String(Math.max(0, parseInt(rcColon[1], 10))).padStart(3, "0");
    if (args.atRcPrefix) {
      const label = args.writtenRcColon ? `RC: ${n}` : `RC ${n}`;
      return `At ${escapeHtml(label)}, ${tail}.`;
    }
    if (args.writtenRcColon) {
      return `Knit until the armhole row counter reads RC: ${escapeHtml(n)}. ${tail}.`;
    }
    return `When Armhole RC reaches ${escapeHtml(n)}, ${tail}.`;
  }
  if (localStartLabel) {
    return `At ${escapeHtml(localStartLabel)}, ${tail}.`;
  }
  return `${tail.charAt(0).toUpperCase()}${tail.slice(1)}.`;
}

/** HTML cardigan front neckline start line (center-front edge — no scrap-off / divide language). */
function formatActiveShoulderCardiganFrontNecklineHtml(args: {
  localStartRcLabel?: string | undefined;
  atRcPrefix?: boolean | undefined;
  vNeckStart?: boolean | undefined;
  edgePhrase?: string | undefined;
}): string {
  const localStartLabel = String(args.localStartRcLabel ?? "").trim();
  const edgePhrase = String(args.edgePhrase ?? "").trim();
  const tail = escapeHtml(
    edgePhrase
      ? args.vNeckStart === true
        ? `begin V-neck shaping at the ${edgePhrase}`
        : `begin neckline shaping at the ${edgePhrase}`
      : args.vNeckStart === true
        ? CARDIGAN_FRONT_VNECK_START_TAIL
        : CARDIGAN_FRONT_NECKLINE_START_TAIL,
  );
  const rcColon = localStartLabel.match(/^RC:\s*(\d{1,4})$/i);
  if (rcColon) {
    const n = String(Math.max(0, parseInt(rcColon[1], 10))).padStart(3, "0");
    if (args.atRcPrefix) {
      return `At RC ${escapeHtml(n)}, ${tail}.`;
    }
    return `When Armhole RC reaches ${escapeHtml(n)}, ${tail}.`;
  }
  if (localStartLabel) {
    return `At ${escapeHtml(localStartLabel)}, ${tail}.`;
  }
  return `${tail.charAt(0).toUpperCase()}${tail.slice(1)}.`;
}

/**
 * Shared HTML intro placed above the active-shoulder shaping checklist (online pattern tab + print/PDF).
 * Round-neck center scrap-off copy is omitted when {@link centerBindOffStitches} is 0; V-neck front
 * charts use divide-at-center copy via {@link activeShoulderIntroUsesVNeckDivideCopy}.
 */
export function renderActiveShoulderChartIntroHtml(options: ActiveShoulderChartIntroOptions): string {
  const wrappedClass = String(options.wrapperClass ?? "").trim() || "active-shoulder-chart-intro";
  const isCardiganFront = activeShoulderIntroIsCardiganFront(options);

  if (isCardiganFront) {
    const continuousGarmentRc =
      options.frontVNeckShapingTimingCase === "before-armhole" ||
      resolveFrontVNeckRowCounterDisplayPolicy(
        options.chart?.frontVNeckArmholeComposition ?? options.frontArmholeNecklineOverlap,
      ) === "continuous-garment-rc";
    const edgePhrase = String(options.necklineEdgePhrase ?? "").trim();
    const edgeTitle = edgePhrase
      ? `${edgePhrase.charAt(0).toUpperCase()}${edgePhrase.slice(1)}`
      : "Center-front edge";
    const innerParts: string[] = [];
    if (activeShoulderCenterDivideIntroApplies(options.centerBindOffStitches, options.chart)) {
      innerParts.push(
        `<p><strong>${escapeHtml(edgeTitle)}:</strong><br>${formatActiveShoulderCardiganFrontNecklineHtml({
          localStartRcLabel: options.localStartRcLabel,
          atRcPrefix: continuousGarmentRc,
          vNeckStart: continuousGarmentRc,
          edgePhrase,
        })}</p>`,
      );
    }
    innerParts.push(
      `<p>${escapeHtml(options.shouldersShaped === false ? CARDIGAN_FRONT_NECKLINE_ONLY_SENTENCE : CARDIGAN_FRONT_SHAPING_TOGETHER_SENTENCE)}</p>`,
    );
    return wrapActiveShoulderChartIntroHtml(
      wrappedClass,
      innerParts.join("\n  "),
      options.notationPreview,
      options.notationPreviewConstruction,
    );
  }

  const vNeckDivide = activeShoulderIntroUsesVNeckDivideCopy(options.chart);
  const vNeckTiming = resolveFrontVNeckShapingTimingCase(
    options.chart?.frontVNeckArmholeComposition,
  );
  const vNeckBeforeArmhole = vNeckTiming === "before-armhole";
  const vNeckDivideLabel =
    vNeckBeforeArmhole && options.chart?.frontVNeckArmholeComposition
      ? `RC ${options.chart.frontVNeckArmholeComposition.divideGarmentRc}`
      : options.localStartRcLabel;
  const roundCenterDivide =
    !vNeckDivide &&
    activeShoulderCenterDivideIntroApplies(options.centerBindOffStitches, options.chart);
  const shallowHoldBackDivide = roundCenterDivide && chartTimelineUsesHoldCenter(options.chart);
  const showCenterDivide = vNeckDivide || roundCenterDivide;
  // Online workflow steps anchor the divide milestone as “At RC NNN, …”; print/default keep
  // “When Armhole RC reaches NNN, …”. Only the prefix wording changes — the calculated RC is the same.
  const useAtRcPrefix = options.includeWorkflowSteps === true || vNeckDivide;
  const centerHtml = vNeckDivide
    ? formatActiveShoulderVNeckCenterNecklineHtml({
        localStartRcLabel: vNeckDivideLabel,
        atRcPrefix: useAtRcPrefix,
        writtenRcColon: options.omitRepeatedNecklineSetup === true,
      })
    : shallowHoldBackDivide
      ? formatActiveShoulderShallowHoldBackCenterNecklineHtml({
          localStartRcLabel: options.localStartRcLabel,
          centerHoldStitches: options.centerBindOffStitches,
          atRcPrefix: useAtRcPrefix,
        })
      : roundCenterDivide
        ? formatActiveShoulderCenterNecklineHtml({
            localStartRcLabel: options.localStartRcLabel,
            centerBindOffStitches: options.centerBindOffStitches,
            atRcPrefix: useAtRcPrefix,
          })
        : "";
  const omitRepeatedSetup = options.omitRepeatedNecklineSetup === true;
  const introIdentity = omitRepeatedSetup
    ? vNeckDivide
      ? "first-second-side"
      : "first-second-shoulder"
    : "default";
  const innerParts: string[] = [];
  if (omitRepeatedSetup && !vNeckDivide) {
    const divideRc = setInWrittenRcLabel(divideRcDisplayLabel(options.localStartRcLabel));
    const knitUntil = divideRc
      ? `Knit until the armhole row counter reads ${escapeHtml(divideRc)}.`
      : "";
    if (knitUntil) {
      if (options.includeWorkflowSteps === true) {
        innerParts.push(
          `<p class="pattern-shaping-step-title"><strong>Before Shaping</strong></p>`,
          `<ul class="pattern-shaping-step-list"><li>${knitUntil}</li></ul>`,
        );
      } else {
        innerParts.push(`<p>${knitUntil}</p>`);
      }
    }
  } else if (options.includeWorkflowSteps === true && showCenterDivide && centerHtml) {
    const divideRc = divideRcDisplayLabel(vNeckDivide ? vNeckDivideLabel : options.localStartRcLabel);
    const knitUntilBullet =
      vNeckDivide || vNeckBeforeArmhole
        ? ""
        : divideRc
          ? `Knit until Armhole RC reaches ${escapeHtml(divideRc)}.`
          : `Knit to the neckline shaping row.`;
    const afterDivideBullets = shallowHoldBackDivide
      ? `<li>Stage 1 — work the right shoulder and right neck edge (checklist below). Stage 2 — return held stitches and mirror for the left side.</li><li>Stage 3 — scrap off or bind off all held neckline stitches when both sides are complete.</li>`
      : omitRepeatedSetup
        ? ""
        : `<li>${escapeHtml(ACTIVE_SHOULDER_PARK_NONWORKING_SIDE_SENTENCE)}</li><li>Work one shoulder at a time.</li>`;
    if (knitUntilBullet) {
      innerParts.push(
        `<p class="pattern-shaping-step-title"><strong>Before Shaping</strong></p>`,
        `<ul class="pattern-shaping-step-list"><li>${knitUntilBullet}</li></ul>`,
      );
    }
    innerParts.push(
      `<p class="pattern-shaping-step-title"><strong>Divide the Neckline</strong></p>`,
      `<ul class="pattern-shaping-step-list"><li>${centerHtml}</li>${afterDivideBullets}</ul>`,
    );
  } else if (showCenterDivide && centerHtml) {
    if (shallowHoldBackDivide) {
      innerParts.push(`<p><strong>Back neck (three stages):</strong><br>${centerHtml}</p>`);
      innerParts.push(
        `<p>Stage 1 — right shoulder and right neck edge. Stage 2 — left side (mirror). Stage 3 — scrap or bind off held neckline stitches.</p>`,
      );
    } else if (omitRepeatedSetup && vNeckDivide) {
      innerParts.push(`<p><strong>Center Neckline:</strong><br>${centerHtml}</p>`);
    } else {
      innerParts.push(`<p><strong>Center Neckline:</strong><br>${centerHtml}</p>`);
      innerParts.push(
        `<p><strong>Divide:</strong><br>${escapeHtml(ACTIVE_SHOULDER_DIVIDE_SENTENCE)}</p>`,
      );
    }
  }
  innerParts.push(
    `<p class="pattern-print-checklist-pointer">${activeShoulderChartIntroSentenceHtml(options.shouldersShaped !== false, introIdentity)}</p>`,
  );
  const inner = innerParts.join("\n  ");

  return wrapActiveShoulderChartIntroHtml(
    wrappedClass,
    inner,
    options.notationPreview,
    options.notationPreviewConstruction,
  );
}

/**
 * True when the optional neckline shaping video helper should appear (division and/or shaping chart).
 * Omits empty charts and plain sections with no shaping rows.
 */
export function activeShoulderNecklineShapingHelpApplies(
  chart: NeckShoulderShapingChart | undefined,
  centerBindOffStitches?: number | undefined,
): boolean {
  if (!chart?.rows?.length) return false;
  const center =
    centerBindOffStitches !== undefined
      ? centerBindOffStitches
      : centerBindOffStitchesFromNeckShoulderChart(chart);
  if (activeShoulderCenterDivideIntroApplies(center, chart)) return true;
  if (isFullWidthVNeckFrontStyleChart(chart)) return true;
  return chart.rows.length > 1;
}

/** Compact “New to shaping necklines?” helper — online only; uses existing sleeveless video modal. */
export function renderActiveShoulderNecklineShapingHelpHtml(): string {
  return `<aside class="sleeveless-neck-shoulder-help sleeveless-neck-shoulder-help--compact no-print" aria-label="Neckline shaping video help">
  <p class="sleeveless-neck-shoulder-help__text"><strong>New to shaping necklines?</strong> This video walks through the process of dividing and shaping a neckline on the knitting machine. <span class="pattern-help-link"><button type="button" class="pattern-help-link__button" data-sleeveless-help-video="${NECKLINE_SHAPING_HELP_VIDEO_KEY}" aria-haspopup="dialog"><i class="fa-solid fa-play" aria-hidden="true"></i> Shallow round neck shaping</button></span></p>
</aside>`;
}

/**
 * Optional shaping help (when applicable) + chart intro copy. Help renders immediately before intro.
 */
export function renderNeckShoulderChartIntroBlockHtml(
  options: ActiveShoulderChartIntroOptions & { chart?: NeckShoulderShapingChart | undefined },
): string {
  const center =
    options.centerBindOffStitches !== undefined
      ? options.centerBindOffStitches
      : centerBindOffStitchesFromNeckShoulderChart(options.chart);
  const introOpts: ActiveShoulderChartIntroOptions = {
    ...options,
    chart: options.chart,
    centerBindOffStitches: center,
  };
  const help =
    options.chart && activeShoulderNecklineShapingHelpApplies(options.chart, center)
      ? renderActiveShoulderNecklineShapingHelpHtml()
      : "";
  return `${help}${renderActiveShoulderChartIntroHtml(introOpts)}`;
}

function secondShoulderRowCounterSentence(startRc: number, checklist: "shoulder" | "side"): string {
  const name = checklist === "side" ? "Second Side" : "Second Shoulder";
  return `Free Pass the carriage to the side with the working yarn. This does not add a knitted row. Set the row counter to RC: ${formatActiveSideRc(startRc)} before beginning the ${name}.`;
}

function instructionWithHeldStitches(
  heldShoulderStitches: number,
  showChecklist: boolean,
  isCardiganFront: boolean,
  shouldersShaped = true,
  secondShoulderStartRc?: number,
  setInOppositeFront = false,
): string {
  if (isCardiganFront) {
    return setInOppositeFront
      ? SET_IN_CARDIGAN_FRONT_OPPOSITE_FRONT_SENTENCE
      : CARDIGAN_FRONT_OPPOSITE_FRONT_SENTENCE;
  }
  const held = Math.max(0, Math.floor(heldShoulderStitches));
  const edgeSuffix = shouldersShaped
    ? SECOND_SIDE_INSTRUCTION_SUFFIX
    : SECOND_SIDE_INSTRUCTION_SUFFIX_NECKLINE_ONLY;
  const cutPhrase = shouldersShaped ? "cut yarn" : "cut the yarn";
  const setup = `Once this side is complete, ${cutPhrase} and return the ${held} held stitches for the second shoulder to working position.`;
  if (secondShoulderStartRc === undefined) {
    const suffix = showChecklist ? SECOND_SIDE_CHECKLIST_INSTRUCTION_SUFFIX : edgeSuffix;
    return `${setup} ${suffix}`;
  }
  const follow = showChecklist ? ` ${SECOND_SIDE_CHECKLIST_INSTRUCTION_SUFFIX}` : "";
  return `${setup} ${secondShoulderRowCounterSentence(secondShoulderStartRc, "shoulder")} ${edgeSuffix}${follow}`;
}

/** V-neck First Side → Second Side. The checklist rows already mirror the schedule. */
function secondSideRowCounterTransition(startRc: number, shouldersShaped: boolean): string {
  const edge = shouldersShaped
    ? "Neckline shaping remains at the neck edge and shoulder shaping remains at the shoulder edge."
    : "Neckline shaping remains at the neck edge.";
  return `${secondShoulderRowCounterSentence(startRc, "side")} ${edge}`;
}

/**
 * HTML form of {@link instructionWithHeldStitches}: escaped, with the reverse-shaping phrase
 * emphasized in `<strong>` when the second-shoulder (non-checklist) suffix is used. Cardigan and
 * checklist variants contain no emphasis phrase, so they escape unchanged. Drop shoulder
 * (`shouldersShaped: false`) emphasizes the neckline-only reverse-shaping phrase.
 */
function instructionWithHeldStitchesHtml(
  heldShoulderStitches: number,
  showChecklist: boolean,
  isCardiganFront: boolean,
  shouldersShaped = true,
  secondShoulderStartRc?: number,
  setInOppositeFront = false,
): string {
  return withFreePassGlossaryLink(
    escapeHtmlWithEmphasis(
      instructionWithHeldStitches(
        heldShoulderStitches,
        showChecklist,
        isCardiganFront,
        shouldersShaped,
        secondShoulderStartRc,
        setInOppositeFront,
      ),
      activeShoulderReverseShapingEmphasis(shouldersShaped),
    ),
  );
}

/**
 * Final shoulder bind-off paragraph rendered IMMEDIATELY after the one-shoulder checklist table
 * and BEFORE any second-shoulder prompt/toggle/copy. Stitch count is read from the last rendered
 * checklist row (`stitchesRemaining`) so the line stays aligned with the visible final RC and
 * Sts Remaining cell. Returns an empty string when no row is present or no stitches remain.
 */
function renderActiveSideBindoffRemainingHtml(
  rows: readonly { stitchesRemaining: number }[],
  className = "ns-shaping-chart__active-side-bindoff",
): string {
  const last = rows.length > 0 ? rows[rows.length - 1] : undefined;
  const remaining = last ? Math.max(0, Math.floor(Number(last.stitchesRemaining ?? 0))) : 0;
  const sentence = formatShoulderBindoffRemainingInstruction(remaining);
  if (!sentence) return "";
  return `<p class="${escapeHtml(className)}" data-active-side-bindoff>${escapeHtml(sentence)}</p>`;
}

function formatActiveSideRc(rc: number): string {
  return String(Math.max(0, Math.floor(rc))).padStart(3, "0");
}

function activeSideStsRemainingHeader(chart?: NeckShoulderShapingChart): string {
  if (chart?.shapingCountsAtStart) return "Sts at Start";
  if (
    chart &&
    isFullWidthVNeckFrontStyleChart(chart) &&
    timelineHasOverlappingArmholeDecreases(chart.timeline ?? [])
  ) {
    return "Sts Remaining (active side)";
  }
  return "Sts Remaining";
}

function activeSideStsCountNote(chart?: NeckShoulderShapingChart): string {
  if (chart?.shapingCountsAtStart) return SHAPING_STEP_STITCH_COUNT_NOTE;
  if (activeSideStsRemainingHeader(chart) === "Sts Remaining (active side)") {
    return "Sts Remaining is for the active side after the divide.";
  }
  return "Sts Remaining is for this side only.";
}

/**
 * Sts Remaining cell text for a checklist row — uses the optional divide/transition display string
 * (e.g. `37 needles in work`) when present, otherwise the numeric active-shoulder count.
 */
function activeSideStsRemainingCellHtml(r: ActiveSideInstructionTableRow): string {
  const override =
    typeof r.stitchesRemainingDisplay === "string" ? r.stitchesRemainingDisplay.trim() : "";
  if (override) return escapeHtml(override);
  if (typeof r.stitchesAtStart === "number") return String(Math.max(0, Math.floor(r.stitchesAtStart)));
  return String(r.stitchesRemaining);
}

/**
 * Merge consecutive “Knit in pattern” active-shoulder checklist rows when stitch counts stay the same and RCs are consecutive.
 * Used for on-screen pattern (`activeSideOnly`) and print mini-table except sleeveless-style V-neck charts (see {@link isFullWidthVNeckFrontStyleChart}).
 * Uses `plainKnitSpanCarriageEdgeDisplay` for alternating Side / Section labels.
 */
export function compactActiveSideInstructionRowsForPrint(
  rows: readonly ActiveSideInstructionTableRow[],
  options?: { invertCarriageParity?: boolean },
): ActiveSideInstructionTableRow[] {
  const out: ActiveSideInstructionTableRow[] = [];
  let i = 0;
  while (i < rows.length) {
    const row = rows[i]!;
    if (row.action !== NECK_SHOULDER_PRINT_KNIT_EVEN_LABEL) {
      out.push(row);
      i += 1;
      continue;
    }
    let j = i;
    while (
      j + 1 < rows.length &&
      rows[j + 1]!.action === NECK_SHOULDER_PRINT_KNIT_EVEN_LABEL &&
      rows[j + 1]!.stitchesRemaining === row.stitchesRemaining &&
      rows[j + 1]!.rc === rows[j]!.rc + 1
    ) {
      j += 1;
    }
    const firstRc = row.rc;
    const lastRc = rows[j]!.rc;
    const { carriage, edge } = plainKnitSpanCarriageEdgeDisplay(firstRc, lastRc, {
      invertCarriageParity: options?.invertCarriageParity === true,
    });
    if (j > i) {
      out.push({
        rc: firstRc,
        rcEnd: lastRc,
        carriagePosition: carriage,
        action: NECK_SHOULDER_PRINT_KNIT_EVEN_LABEL,
        edge,
        stitchesRemaining: row.stitchesRemaining,
        ...(row.stitchesAtStart !== undefined ? { stitchesAtStart: row.stitchesAtStart } : {}),
      });
    } else {
      out.push({
        ...row,
        carriagePosition: carriage,
        edge,
      });
    }
    i = j + 1;
  }
  return out;
}

function formatActiveSideRcDisplay(r: ActiveSideInstructionTableRow): string {
  if (r.rcEnd !== undefined && r.rcEnd !== r.rc) {
    return `${formatActiveSideRc(r.rc)}\u2013${formatActiveSideRc(r.rcEnd)}`;
  }
  return formatActiveSideRc(r.rc);
}

function shoulderStartingSetupRowHtml(
  chart: NeckShoulderShapingChart,
  side: "left" | "right",
  rows: readonly ActiveSideInstructionTableRow[],
): string {
  const stitches = activeShoulderStartingStitchCount(chart, side);
  const first = rows.find((row) => !row.rowCounterReset);
  if (stitches <= 0 || first === undefined) return "";
  return `<tr class="ns-shaping-chart__tr ns-shaping-chart__tr--start"><td class="ns-shaping-chart__td-start" colspan="5">${escapeHtml(shoulderStartingSetupLine(first.rc, stitches))}</td></tr>`;
}

function secondShoulderHeldStitchCount(chart: NeckShoulderShapingChart): number {
  const starting = activeShoulderStartingStitchCount(chart, "left");
  if (starting > 0) return starting;
  return Math.max(0, Math.floor(Number(chart.rows[0]?.leftStitchCount ?? 0)));
}

function renderActiveSideInstructionRowsTrHtml(
  rows: readonly ActiveSideInstructionTableRow[],
  chartProgressId: string,
): string {
  return rows
    .map((r, index) => {
      const isLast = index === rows.length - 1;
      if (r.rowCounterReset) {
        const rowId = buildActiveSideStableRowId(chartProgressId, r);
        const rcAttr = chartProgressRcAttrFromActiveRow(r);
        return `<tr class="ns-shaping-chart__tr ns-shaping-chart__tr--reset" data-row-id="${escapeHtml(rowId)}" data-rc="${escapeHtml(rcAttr)}"><td class="ns-shaping-chart__td-reset" colspan="5">${rowCounterResetBlockHtml(r.rowCounterResetGarmentRc ?? 0)}<p class="sleeveless-pattern-line">${escapeHtml(r.action)}</p></td></tr>`;
      }
      const rcDisp = formatActiveSideRcDisplay(r);
      const rowId = buildActiveSideStableRowId(chartProgressId, r);
      const rcAttr = chartProgressRcAttrFromActiveRow(r);
      const doneCell = `<td class="ns-shaping-chart__td-complete"><label class="ns-shaping-chart__row-check-label"><input type="checkbox" class="ns-shaping-chart__row-check" aria-label="Mark chart row RC ${escapeHtml(
        rcDisp
      )} complete" /></label></td>`;
      const carriage = String(r.carriagePosition ?? "").trim();
      // Row counter number stays prominent; the carriage side is rendered as a smaller, muted
      // parenthetical (styled in ns-shaping-chart.css). Full words only — never abbreviated to L/R.
      const rcNumberHtml = `<span class="ns-shaping-chart__row-counter-number">${escapeHtml(rcDisp)}</span>`;
      const rcSideHtml = carriage
        ? ` <span class="ns-shaping-chart__row-counter-side">(${escapeHtml(carriage)})</span>`
        : "";
      const passNote = String(r.passNote ?? "").trim();
      const actionHtml = passNote
        ? `${formatChecklistActionHtml(r, isLast)}<div class="ns-shaping-chart__pass-note">${escapeHtml(passNote)}</div>`
        : formatChecklistActionHtml(r, isLast);
      return `<tr class="ns-shaping-chart__tr" data-row-id="${escapeHtml(rowId)}" data-rc="${escapeHtml(rcAttr)}">${doneCell}<td class="ns-shaping-chart__td-rc">${rcNumberHtml}${rcSideHtml}</td><td>${actionHtml}</td><td>${escapeHtml(
        r.edge
      )}</td><td class="ns-shaping-chart__td-num">${activeSideStsRemainingCellHtml(r)}</td></tr>`;
    })
    .join("");
}

function renderFullChartActionCellHtml(displayRow: NeckShoulderShapingChartDisplayRow): string {
  const action = escapeHtml(String(displayRow.actionLabel ?? ""));
  if (!displayRow.plainKnitCarriageLabel || !displayRow.plainKnitEdgeLabel) {
    return action;
  }
  return `${action}<div class="ns-shaping-chart__plain-knit-meta"><span class="ns-shaping-chart__plain-knit-side">${escapeHtml(
    displayRow.plainKnitCarriageLabel,
  )}</span><span class="ns-shaping-chart__plain-knit-meta-sep"> · </span><span class="ns-shaping-chart__plain-knit-section">${escapeHtml(
    displayRow.plainKnitEdgeLabel,
  )}</span></div>`;
}

export type NeckShoulderChartRenderOptions = {
  includeDoneColumn?: boolean;
  tableClassName?: string;
  activeSideOnly?: boolean;
  activeSideRcStart?: number;
  /**
   * Full grid chart: plain “Knit in pattern” spans are always condensed when safe (same shared logic as print).
   * When true, row labels use `RC:` prefixes and merged spans show “stitch count unchanged” in stitch columns.
   */
  compactPlainKnitSpansForPrint?: boolean;
  /**
   * When true (e.g. temporary QA), logs to the browser console if active-side plain-knit compaction merged rows.
   */
  debugLogActiveSideCompaction?: boolean;
  /**
   * When false, sleeveless-style V-neck charts keep plain-knit RC span merging (full grid + active checklist).
   * Default: one row per RC for those charts (no en-dash RC labels).
   */
  fullWidthChartOneRowPerRc?: boolean;
  /** When true (or chart flag), completion copy uses cardigan front wording and hides second-shoulder UI. */
  isCardiganFront?: boolean;
  /** Mirror carriage labels for a center-seam piece whose center edge is on the right. */
  invertCarriageParity?: boolean;
  /**
   * Center-seam Set-In halves explain the second piece in a reverse-shaping note.
   * Omit the cardigan line that says to work the opposite front.
   */
  omitOppositePieceNote?: boolean;
  /**
   * Set-in cardigan front: name the swapped carriage sides for the opposite front.
   * Other cardigans keep {@link CARDIGAN_FRONT_OPPOSITE_FRONT_SENTENCE}.
   */
  setInOppositeFront?: boolean;
  /**
   * When false, shoulders are worked straight (drop shoulder), so the second-shoulder completion
   * copy reverses only the neckline shaping. Defaults to true (sleeveless: neckline + shoulder shaping).
   */
  shouldersShaped?: boolean;
  /** Back neckline only: prepend center divide/setup row at the timeline center-bind-off RC. */
  includeCenterNecklineSetupRow?: boolean;
  /**
   * Online only. When true, the center neckline divide/setup row is dropped from the rendered
   * checklist (it is shown instead in the "Divide the Neckline" intro section), so the table
   * begins with the first actual shaping/knit row. The row is still built with
   * {@link includeCenterNecklineSetupRow} so every other row keeps its exact RC / carriage /
   * stitch count — only the display is filtered, never the shaping math.
   */
  hideCenterNecklineSetupRow?: boolean;
  /**
   * Set-in back: one setup line above the first action in each shoulder checklist.
   * Names the stitches in work before either edge is shaped. Does not change the action rows.
   */
  shoulderStartingSetup?: boolean;
  /** Heading text for the chart section (online uses "First Shoulder Checklist"). */
  tableHeading?: string;
  /**
   * When true, the whole checklist renders as a collapsible `<details>` disclosure: a full-width
   * clickable `<summary>` header bar (chevron on the left, {@link tableHeading} as the label, and a
   * `[data-chart-print-slot]` on the right for the print button) with the intro, controls, and table
   * beneath it. Collapsed shows only the header; expanded shows everything. Defaults to collapsible
   * for active-shoulder {@link tableHeading} values that include “Shoulder Checklist”; pass
   * `collapsible: false` to keep a plain `<section>` with a standalone `<h2>` heading.
   */
  collapsible?: boolean;
  /** When {@link collapsible} is true, render the disclosure initially expanded. Defaults to collapsed. */
  collapsibleDefaultOpen?: boolean;
  /**
   * Optional extra HTML inserted at the TOP of the Second Shoulder Checklist block (just under its
   * heading). Used to place the second-shoulder Shaping Map (opposite orientation from the first
   * shoulder) inside its own disclosure, so the two maps never silently swap a shared element.
   * Caller-built, already-escaped/trusted markup.
   */
  secondShoulderExtraHtml?: string;
  /**
   * When true, the collapsible Carriage Position pattern tip is NOT emitted inside the chart
   * section. Used by the sleeveless front, where that tip is relocated with the other written
   * instructions above the Visual Guides block (the carriage-position help still renders once —
   * just outside this table). Never affects the chart rows or shaping math.
   */
  suppressCarriagePositionTip?: boolean;
  /**
   * Pattern Lego: First/Second Side peer tabs (both tables stay in the DOM).
   * First Side is selected and visible by default. No accordion and no
   * “Show second shoulder checklist” toggle. Cardigan half-fronts never tab
   * even when this is set — they knit one neck edge per piece.
   */
  shoulderTabs?: boolean;
  /**
   * Set-in sleeve only. Tell the knitter to set the row counter to the first RC of the
   * second shoulder or second side checklist. That number is read from the checklist
   * schedule already being rendered. Sleeveless and drop shoulder leave this unset.
   */
  resetRowCounterForSecondShoulder?: boolean;
  /**
   * Set-in sleeve round neck only. The center neckline stays in hold while both
   * shoulders are worked, so this sentence follows the Second Shoulder checklist.
   */
  finishHeldNecklineAfterSecondShoulder?: boolean;
  /**
   * Names the row counter this checklist uses. Shown on the chart and copied into
   * the repeated print header. Does not change row numbers or shaping.
   */
  counterNote?: string;
  /** Sentences after the checklist, such as the hold-option bind-off. */
  closingParagraphs?: readonly string[];
  /**
   * Drop-shoulder front: garment RC where the armhole marker and a neckline
   * action share a row. The first-shoulder checklist states both.
   */
  armholeMarkerWithNecklineRc?: number;
};

const SECOND_SHOULDER_CHECKLIST_HEADING = "Second Shoulder Checklist";
const FIRST_SIDE_TAB_LABEL = "First Side";
const SECOND_SIDE_TAB_LABEL = "Second Side";
const FIRST_SIDE_PRINT_HEADING = "FIRST SIDE";
const SECOND_SIDE_PRINT_HEADING = "SECOND SIDE";
const FIRST_SHOULDER_PRINT_HEADING = "FIRST SHOULDER";
const SECOND_SHOULDER_PRINT_HEADING = "SECOND SHOULDER";

export const NS_SHOULDER_TABS_ROOT_ATTR = "data-ns-shoulder-tabs";
export const NS_SHOULDER_PANEL_ATTR = "data-ns-shoulder-panel";

/**
 * Pattern Lego: present separate left/right neckline shaping in one tabbed container.
 * Presentation only — callers supply chart rows, RC, carriage, actions, and stitch counts.
 * Use for any sweater construction that works two neckline sides (Sleeveless, Drop Shoulder,
 * future Set-In / Raglan). Do not enable for cardigan half-fronts.
 */
export function necklineShapingTwoSideTabPresentation(): Pick<
  NeckShoulderChartRenderOptions,
  "shoulderTabs" | "collapsible" | "tableHeading"
> {
  return {
    shoulderTabs: true,
    collapsible: false,
    tableHeading: "First Side Checklist",
  };
}

/** Sleeveless pullover V-neck Front — adapter that enables the shared two-side tab Lego. */
export function isSleevelessPulloverVNeckFrontChart(chart?: NeckShoulderShapingChart): boolean {
  return (
    chart !== undefined &&
    isFullWidthVNeckFrontStyleChart(chart) &&
    !isSleevelessCardiganFrontNeckShoulderChart(chart)
  );
}

function isShoulderChecklistHeading(heading: string): boolean {
  return /shoulder checklist/i.test(heading.trim());
}

/** Centered readable column inside a full-width collapsible checklist body. */
function checklistInnerOpenHtml(): string {
  return `<div class="ns-shaping-chart__checklist-inner">`;
}

function checklistInnerCloseHtml(): string {
  return `</div>`;
}

/**
 * Print-only anchor: in-flow checklist heading immediately before table content. The on-screen
 * `<summary>` header stays for accordion behavior; print CSS hides it and shows this heading
 * inside the disclosure body so pagination cannot orphan the title from the table start.
 */
function wrapChecklistPrintLeadHtml(
  title: string,
  headingId: string,
  innerHtml: string,
): string {
  const printHeadingId = `${headingId}-print`;
  return `<div class="ns-shaping-chart__print-lead" data-checklist-print-lead aria-labelledby="${escapeHtml(printHeadingId)}">
    <h4 id="${escapeHtml(printHeadingId)}" class="ns-shaping-chart__print-lead-heading">${escapeHtml(title)}</h4>
    ${innerHtml}
  </div>`;
}

function collapsibleChecklistShellHtml(
  sectionClass: string,
  headingId: string,
  title: string,
  options?: {
    open?: boolean;
    hidden?: boolean;
    includePrintSlot?: boolean;
    extraClass?: string;
    dataSecondShoulderContent?: boolean;
    counterNote?: string;
  },
): { open: string; close: string } {
  const extraClass = options?.extraClass ? ` ${options.extraClass}` : "";
  const hiddenAttr = options?.hidden ? " hidden" : "";
  const openAttr = options?.open ? " open" : "";
  const dataAttr = options?.dataSecondShoulderContent ? " data-second-shoulder-content" : "";
  const printSlot = options?.includePrintSlot !== false
    ? `<span class="ns-shaping-chart__disclosure-actions" data-chart-print-slot></span>`
    : "";
  const summaryNote = chartCounterNoteHtml(options?.counterNote, "summary");
  const printNote = chartCounterNoteHtml(options?.counterNote, "print");
  return {
    open: `<details class="${escapeHtml(`${sectionClass} ns-shaping-chart--collapsible ${PATTERN_PRINT_ESSENTIAL_DISCLOSURE_CLASS}${extraClass}`)}"${dataAttr}${hiddenAttr}${openAttr}>
  <summary class="ns-shaping-chart__disclosure-header">
    <span class="ns-shaping-chart__disclosure-chevron" aria-hidden="true"><i class="fas fa-chevron-right"></i></span>
    <span id="${escapeHtml(headingId)}" class="ns-shaping-chart__title ns-shaping-chart__disclosure-title">${escapeHtml(title)}</span>
    ${printSlot}
    ${summaryNote}
  </summary>
  <div class="ns-shaping-chart__disclosure-body">
  ${checklistInnerOpenHtml()}
  ${printNote}`,
    close: `${checklistInnerCloseHtml()}
</div>
</details>`,
  };
}

type NeckShoulderTabLike = {
  setAttribute(name: string, value: string): void;
  getAttribute(name: string): string | null;
  tabIndex: number;
};

type NeckShoulderTabPanelLike = {
  id: string;
  hidden: boolean;
  setAttribute(name: string, value: string): void;
  removeAttribute(name: string): void;
};

/** Show/hide already-mounted First/Second Shoulder panels. Does not rebuild table HTML. */
export function applyNeckShoulderShoulderTabSelection(
  tabs: readonly NeckShoulderTabLike[],
  panels: readonly NeckShoulderTabPanelLike[],
  next: NeckShoulderTabLike,
): void {
  const controls = next.getAttribute("aria-controls");
  for (const tab of tabs) {
    const selected = tab === next;
    tab.setAttribute("aria-selected", selected ? "true" : "false");
    tab.tabIndex = selected ? 0 : -1;
  }
  for (const panel of panels) {
    const show = Boolean(controls) && panel.id === controls;
    panel.hidden = !show;
    if (show) panel.removeAttribute("aria-hidden");
    else panel.setAttribute("aria-hidden", "true");
  }
}

/** Wire First/Second Shoulder tablists under `root`. Safe to call after each pattern remount. */
export function bindNeckShoulderShoulderTabs(root: ParentNode): void {
  root.querySelectorAll<HTMLElement>(`[${NS_SHOULDER_TABS_ROOT_ATTR}]`).forEach((scope) => {
    if (scope.dataset.nsShoulderTabsBound === "true") return;
    const tablist = scope.querySelector<HTMLElement>('[role="tablist"]');
    if (!tablist) return;
    scope.dataset.nsShoulderTabsBound = "true";
    const tabs = [...tablist.querySelectorAll<HTMLButtonElement>('[role="tab"]')];
    const panels = tabs
      .map((tab) => {
        const id = tab.getAttribute("aria-controls");
        return id ? scope.querySelector<HTMLElement>(`#${id}`) : null;
      })
      .filter((panel): panel is HTMLElement => panel instanceof HTMLElement);

    const select = (next: HTMLButtonElement) => {
      applyNeckShoulderShoulderTabSelection(tabs, panels, next);
    };
    const initial = tabs.find((tab) => tab.getAttribute("aria-selected") === "true") ?? tabs[0];
    if (initial) select(initial);

    tablist.addEventListener("click", (event) => {
      const tab = (event.target as HTMLElement | null)?.closest<HTMLButtonElement>('[role="tab"]');
      if (!tab || !tabs.includes(tab)) return;
      select(tab);
    });
    tablist.addEventListener("keydown", (event) => {
      const current = document.activeElement;
      if (!(current instanceof HTMLButtonElement) || !tabs.includes(current)) return;
      const index = tabs.indexOf(current);
      let nextIndex = -1;
      if (event.key === "ArrowRight" || event.key === "ArrowLeft") {
        const delta = event.key === "ArrowRight" ? 1 : -1;
        nextIndex = (index + delta + tabs.length) % tabs.length;
      } else if (event.key === "Home") {
        nextIndex = 0;
      } else if (event.key === "End") {
        nextIndex = tabs.length - 1;
      }
      if (nextIndex < 0) return;
      const next = tabs[nextIndex];
      if (!next) return;
      event.preventDefault();
      next.focus();
      select(next);
    });
  });
}

function renderShoulderTabsHtml(args: {
  sectionClass: string;
  idPrefix: string;
  intro: string;
  primaryTableHtml: string;
  firstBindoffHtml: string;
  secondExtraHtml: string;
  secondTableHtml: string;
  counterNoteHtml?: string;
  finishHtml?: string;
}): string {
  const firstTabId = `${args.idPrefix}-tab-first`;
  const secondTabId = `${args.idPrefix}-tab-second`;
  const firstPanelId = `${args.idPrefix}-panel-first`;
  const secondPanelId = `${args.idPrefix}-panel-second`;
  return `<section class="${escapeHtml(`${args.sectionClass} ns-shaping-chart--shoulder-tabs`)}" ${NS_SHOULDER_TABS_ROOT_ATTR} aria-label="Front neckline and shoulders">
  <div class="ns-shaping-chart__tabs-toolbar">
    <div class="ns-shaping-chart__tablist no-print" role="tablist" aria-label="Side">
      <button type="button" class="ns-shaping-chart__tab" role="tab" id="${escapeHtml(firstTabId)}" aria-controls="${escapeHtml(firstPanelId)}" aria-selected="true" tabindex="0">${FIRST_SIDE_TAB_LABEL}</button>
      <button type="button" class="ns-shaping-chart__tab" role="tab" id="${escapeHtml(secondTabId)}" aria-controls="${escapeHtml(secondPanelId)}" aria-selected="false" tabindex="-1">${SECOND_SIDE_TAB_LABEL}</button>
    </div>
    <span class="ns-shaping-chart__disclosure-actions no-print" data-chart-print-slot></span>
  </div>
  ${checklistInnerOpenHtml()}
  ${args.counterNoteHtml ?? ""}
  ${args.intro}
  <div class="ns-shaping-chart__tabpanel" role="tabpanel" id="${escapeHtml(firstPanelId)}" aria-labelledby="${escapeHtml(firstTabId)}" ${NS_SHOULDER_PANEL_ATTR}="first">
    ${wrapChecklistPrintLeadHtml(
      FIRST_SIDE_PRINT_HEADING,
      `${args.idPrefix}-first-heading`,
      `${args.primaryTableHtml}${args.firstBindoffHtml}`,
    )}
  </div>
  <div class="ns-shaping-chart__tabpanel" role="tabpanel" id="${escapeHtml(secondPanelId)}" aria-labelledby="${escapeHtml(secondTabId)}" hidden aria-hidden="true" ${NS_SHOULDER_PANEL_ATTR}="second">
    ${wrapChecklistPrintLeadHtml(
      SECOND_SIDE_PRINT_HEADING,
      `${args.idPrefix}-second-heading`,
      `${args.secondExtraHtml}${args.secondTableHtml}`,
    )}
  </div>
  ${args.finishHtml ?? ""}
  ${checklistInnerCloseHtml()}
</section>`;
}

function activeShoulderChecklistOptions(
  options?: NeckShoulderChartRenderOptions,
): {
  includeCenterNecklineSetupRow?: boolean;
  invertCarriageParity?: boolean;
  armholeMarkerWithNecklineRc?: number;
} | undefined {
  const includeCenter = options?.includeCenterNecklineSetupRow === true;
  const invertCarriage = options?.invertCarriageParity === true;
  const markerRc = options?.armholeMarkerWithNecklineRc;
  const hasMarker = typeof markerRc === "number" && Number.isFinite(markerRc);
  if (!includeCenter && !invertCarriage && !hasMarker) return undefined;
  return {
    ...(includeCenter ? { includeCenterNecklineSetupRow: true } : {}),
    ...(invertCarriage ? { invertCarriageParity: true } : {}),
    ...(hasMarker ? { armholeMarkerWithNecklineRc: Math.max(0, Math.floor(markerRc)) } : {}),
  };
}

function activeSideChecklistBuildOptions(
  chart: NeckShoulderShapingChart,
  options?: NeckShoulderChartRenderOptions,
): {
  includeCenterNecklineSetupRow?: boolean;
  invertCarriageParity?: boolean;
  armholeMarkerWithNecklineRc?: number;
  countsAtStart?: boolean;
} | undefined {
  const base = activeShoulderChecklistOptions(options);
  if (!chart.shapingCountsAtStart) return base;
  return { ...(base ?? {}), countsAtStart: true };
}

function chartBodyRowsHtml(
  chart: NeckShoulderShapingChart,
  chartProgressId: string,
  options?: NeckShoulderChartRenderOptions,
): string {
  const activeSideOnly = options?.activeSideOnly === true;
  const activeSideRcStart = Math.max(0, Math.floor(Number(options?.activeSideRcStart ?? 0)));
  const includeDoneColumn = activeSideOnly ? true : options?.includeDoneColumn !== false;
  const compactPrint = options?.compactPlainKnitSpansForPrint === true;
  const rowLabelStyle = compactPrint ? "print" : "online";
  const vNeckStyleOneRowPerRc =
    isFullWidthVNeckFrontStyleChart(chart) && options?.fullWidthChartOneRowPerRc !== false;
  if (activeSideOnly) {
    let activeRows = buildActiveSideInstructionTableRows(
      chart,
      activeSideRcStart,
      activeSideChecklistBuildOptions(chart, options),
    );
    if (options?.hideCenterNecklineSetupRow === true) {
      activeRows = activeRows.filter((r) => !isCenterNecklineSetupChecklistRow(r));
    }
    const activeRowsBeforeCompact = activeRows.length;
    /** Plain-knit merge matches full-chart rules except sleeveless V-neck (one RC per row). */
    if (!vNeckStyleOneRowPerRc) {
      activeRows = compactActiveSideInstructionRowsForPrint(activeRows, {
        invertCarriageParity: options?.invertCarriageParity === true,
      });
    }
    if (
      import.meta.env.DEV &&
      options?.debugLogActiveSideCompaction === true &&
      activeRowsBeforeCompact > activeRows.length
    ) {
      console.debug("[kbm neck-shoulder] Active-side plain-knit compaction applied", {
        rowsBefore: activeRowsBeforeCompact,
        rowsAfter: activeRows.length,
      });
    }
    const setup =
      options?.shoulderStartingSetup === true
        ? shoulderStartingSetupRowHtml(chart, "right", activeRows)
        : "";
    return setup + renderActiveSideInstructionRowsTrHtml(activeRows, chartProgressId);
  }
  const displayRows = vNeckStyleOneRowPerRc
    ? chartDisplayRowsOnePerRc(chart.rows, { rowLabelStyle })
    : collapsePlainKnitChartRowsForDisplay(chart.rows, { rowLabelStyle });
  return displayRows
    .map((displayRow) => {
      const r = displayRow.sourceRow;
      const hi = getNeckShoulderChartRowHighlightFromRow(r);
      const trClass = rowClassFromHighlight(hi);
      const rowNum = Math.max(0, Math.floor(r.row));
      const rowStableId = buildFullChartStableRowId(chartProgressId, displayRow);
      const rcAttr = chartProgressRcAttrFromGarmentRow(r);
      const doneCell = includeDoneColumn
        ? `<td class="ns-shaping-chart__td-complete"><label class="ns-shaping-chart__row-check-label"><input type="checkbox" class="ns-shaping-chart__row-check" aria-label="Mark chart row ${rowNum} complete" /></label></td>`
        : "";
      const mergedPlainSpan =
        compactPrint &&
        displayRow.actionLabel === NECK_SHOULDER_PRINT_KNIT_EVEN_LABEL &&
        displayRow.rowLabel.includes("\u2013");
      const stitchLeft = mergedPlainSpan ? "stitch count unchanged" : String(r.leftStitchCount);
      const stitchRight = mergedPlainSpan ? "stitch count unchanged" : String(r.rightStitchCount);
      const dataAttrs = ` data-row-id="${escapeHtml(rowStableId)}" data-rc="${escapeHtml(rcAttr)}"`;
      return `<tr class="${trClass}"${dataAttrs}>${doneCell}<td class="ns-shaping-chart__td-num">${escapeHtml(displayRow.rowLabel)}</td><td>${renderFullChartActionCellHtml(
        displayRow,
      )}</td><td class="ns-shaping-chart__td-center">${escapeHtml(r.leftSide)}</td><td class="ns-shaping-chart__td-center">${escapeHtml(
        r.leftNeck
      )}</td><td class="ns-shaping-chart__td-center">${escapeHtml(r.centerNeck)}</td><td class="ns-shaping-chart__td-center">${escapeHtml(
        r.rightNeck
      )}</td><td class="ns-shaping-chart__td-center">${escapeHtml(r.rightSide)}</td><td class="ns-shaping-chart__td-num">${escapeHtml(
        stitchLeft
      )}</td><td class="ns-shaping-chart__td-num">${escapeHtml(stitchRight)}</td></tr>`;
    })
    .join("");
}

/** True when the rendered chart table includes a dedicated Carriage Position column. */
export function neckShoulderChartHasCarriagePositionColumn(
  options?: NeckShoulderChartRenderOptions,
): boolean {
  return options?.activeSideOnly === true;
}

/** Collapsible Pattern Tip for the Carriage Position column; empty when the column is absent. */
export function renderCarriagePositionPatternTipHtml(options?: NeckShoulderChartRenderOptions): string {
  return neckShoulderChartHasCarriagePositionColumn(options) ? carriagePositionHelpCardHtml() : "";
}

/** Chart title and table only (no neckline/shoulder diagram block). */
export function renderNeckShoulderShapingChartTableOnlyHtml(
  chart: NeckShoulderShapingChart,
  idPrefix = "ns-shaping-chart",
  introHtml?: string,
  options?: NeckShoulderChartRenderOptions
): string {
  const headingId = `${idPrefix}-heading`;
  const introParts = [
    chart.shapingCountsAtStart
      ? `<p class="ns-shaping-chart__active-side-note" data-shaping-count-note>${escapeHtml(SHAPING_STEP_STITCH_COUNT_NOTE)}</p>`
      : "",
    typeof introHtml === "string" && introHtml.trim() ? introHtml : "",
    options?.suppressCarriagePositionTip === true ? "" : renderCarriagePositionPatternTipHtml(options),
  ].filter((part) => part.trim());
  const intro = introParts.join("\n");
  const includeDoneColumnOption = options?.includeDoneColumn !== false;
  const activeSideOnly = options?.activeSideOnly === true;
  const progressChartIdPrimary = activeSideOnly ? `${idPrefix}-primary` : idPrefix;
  const progressChartIdSecondary = `${idPrefix}-secondary`;
  const rowsHtml = chartBodyRowsHtml(chart, progressChartIdPrimary, options);

  const activeSideRcStart = Math.max(0, Math.floor(Number(options?.activeSideRcStart ?? 0)));
  const vNeckStyleOneRowPerRc =
    isFullWidthVNeckFrontStyleChart(chart) && options?.fullWidthChartOneRowPerRc !== false;
  const activeRowsBuilt = activeSideOnly
    ? buildActiveSideInstructionTableRows(chart, activeSideRcStart, activeSideChecklistBuildOptions(chart, options))
    : [];
  const activeRowsRaw =
    options?.hideCenterNecklineSetupRow === true
      ? activeRowsBuilt.filter((r) => !isCenterNecklineSetupChecklistRow(r))
      : activeRowsBuilt;
  const heldSideOpposite = usesVNeckHeldSideChecklist(chart);
  const oppositeRowsPrepRaw = heldSideOpposite
    ? buildHeldSideInstructionTableRows(
        chart,
        activeSideRcStart,
        activeShoulderChecklistOptions(options),
      )
    : buildSecondShoulderInstructionTableRows(activeRowsRaw);
  const oppositeRowsPrep =
    options?.hideCenterNecklineSetupRow === true
      ? oppositeRowsPrepRaw.filter((r) => !isCenterNecklineSetupChecklistRow(r))
      : oppositeRowsPrepRaw;
  const secondChecklistStartRc =
    options?.resetRowCounterForSecondShoulder === true ? oppositeRowsPrep[0]?.rc : undefined;
  const oppositeDisplayRows = vNeckStyleOneRowPerRc
    ? oppositeRowsPrep
    : compactActiveSideInstructionRowsForPrint(oppositeRowsPrep, {
        invertCarriageParity: !heldSideOpposite,
      });
  const oppositeRowsHtml = activeSideOnly
    ? `${
        options?.shoulderStartingSetup === true
          ? shoulderStartingSetupRowHtml(chart, "left", oppositeDisplayRows)
          : ""
      }${renderActiveSideInstructionRowsTrHtml(oppositeDisplayRows, progressChartIdSecondary)}`
    : "";
  const heldFromComposition = heldSideOpposite
    ? chart.frontVNeckArmholeComposition?.heldAfterDivideRow
    : undefined;
  const heldShoulderStitches = Math.max(
    0,
    Math.floor(
      Number(heldFromComposition !== undefined ? heldFromComposition : secondShoulderHeldStitchCount(chart)),
    ),
  );
  const isCardiganFront = activeShoulderIntroIsCardiganFront({
    chart,
    isCardiganFront: options?.isCardiganFront,
  });
  const shouldersShaped = options?.shouldersShaped !== false;
  const showDoneColumn = activeSideOnly ? true : includeDoneColumnOption;
  const tableClassName = String(options?.tableClassName ?? "").trim();
  const sectionClass = tableClassName ? `ns-shaping-chart ${tableClassName}` : "ns-shaping-chart";
  // Online First/Second Shoulder checklists get zebra striping + checklist-specific column
  // alignment (see ns-shaping-chart.css). The full-grid chart keeps its own row highlight colors.
  const tableElementClass = activeSideOnly
    ? "ns-shaping-chart__table ns-shaping-chart__table--checklist"
    : "ns-shaping-chart__table";
  const doneHeaderFullGrid = `<th scope="col" rowspan="2" class="ns-shaping-chart__th-complete" aria-label="Completion status">
            Done
          </th>`;
  const doneHeaderActiveSide = `<th scope="col" rowspan="1" class="ns-shaping-chart__th-complete" aria-label="Completion status">Done</th>`;
  /** Active-shoulder neckline checklist only — not used on body/sleeve shaping charts. */
  const activeSideRcHeader = `<th scope="col" rowspan="1" class="ns-shaping-chart__th-row">RC <span class="ns-shaping-chart__row-counter-side">(carriage side)</span></th>`;
  const doneLeadingCell = activeSideOnly
    ? showDoneColumn
      ? doneHeaderActiveSide
      : ""
    : showDoneColumn
      ? doneHeaderFullGrid
      : "";

  const progressToolbarHtml = renderNsChartProgressToolbarHtml();

  const tableHeading =
    typeof options?.tableHeading === "string" && options.tableHeading.trim()
      ? options.tableHeading.trim()
      : "Neckline / Shoulder Shaping Chart";
  const shoulderChecklist = activeSideOnly && isShoulderChecklistHeading(tableHeading);
  const useShoulderTabs = options?.shoulderTabs === true && activeSideOnly && !isCardiganFront;
  const collapsible =
    !useShoulderTabs &&
    (options?.collapsible === true ||
      (options?.collapsible !== false && shoulderChecklist));
  const collapsibleOpen = options?.collapsibleDefaultOpen === true;

  const primaryTableHtml = `<div class="ns-shaping-chart__progress-section" data-chart-id="${escapeHtml(progressChartIdPrimary)}">
    ${progressToolbarHtml}
    <div class="ns-shaping-chart__table-wrap">
    <div class="ns-shaping-chart__table-scroll">
    <table class="${tableElementClass}">
      <thead>
        <tr>
          ${doneLeadingCell}
          ${
            activeSideOnly
              ? `${activeSideRcHeader}
          <th scope="col" rowspan="1" class="ns-shaping-chart__th-action">Action</th>
          <th scope="col" rowspan="1" class="ns-shaping-chart__th-group">Edge</th>
          <th scope="col" rowspan="1" class="ns-shaping-chart__th-num">${escapeHtml(activeSideStsRemainingHeader(chart))}</th>`
              : `<th scope="col" rowspan="2" class="ns-shaping-chart__th-row">Row</th>
          <th scope="col" rowspan="2" class="ns-shaping-chart__th-action">Action</th>
          <th scope="colgroup" colspan="2" class="ns-shaping-chart__th-group">Left</th>
          <th scope="colgroup" colspan="1" class="ns-shaping-chart__th-group">Center</th>
          <th scope="colgroup" colspan="2" class="ns-shaping-chart__th-group">Right</th>
          <th scope="colgroup" colspan="2" class="ns-shaping-chart__th-group">Stitch count</th>`
          }
        </tr>
        ${
          activeSideOnly
            ? ""
            : `<tr>
          <th scope="col" class="ns-shaping-chart__th-sub">Armhole</th>
          <th scope="col" class="ns-shaping-chart__th-sub">Neck</th>
          <th scope="col" class="ns-shaping-chart__th-sub">Neck center</th>
          <th scope="col" class="ns-shaping-chart__th-sub">Neck</th>
          <th scope="col" class="ns-shaping-chart__th-sub">Armhole</th>
          <th scope="col" class="ns-shaping-chart__th-sub">Left</th>
          <th scope="col" class="ns-shaping-chart__th-sub">Right</th>
        </tr>`
        }
      </thead>
      <tbody>${rowsHtml}</tbody>
    </table>
    </div>
    </div>
  </div>`;

  const secondShoulderTableHtml = `<div class="ns-shaping-chart__progress-section" data-chart-id="${escapeHtml(progressChartIdSecondary)}">
    ${progressToolbarHtml}
    <div class="ns-shaping-chart__table-wrap">
    <div class="ns-shaping-chart__table-scroll">
    <table class="${tableElementClass}">
      <thead>
        <tr>
          ${doneHeaderActiveSide}
          ${activeSideRcHeader}
          <th scope="col" rowspan="1" class="ns-shaping-chart__th-action">Action</th>
          <th scope="col" rowspan="1" class="ns-shaping-chart__th-group">Edge</th>
          <th scope="col" rowspan="1" class="ns-shaping-chart__th-num">${escapeHtml(activeSideStsRemainingHeader(chart))}</th>
        </tr>
      </thead>
      <tbody>${oppositeRowsHtml}</tbody>
    </table>
    </div>
    </div>
  </div>`;

  const secondShoulderToggleHtml = `<p class="ns-shaping-chart__active-side-note ns-shaping-chart__active-side-note--collapsed" data-second-shoulder-default-instruction>${instructionWithHeldStitchesHtml(
    heldShoulderStitches,
    false,
    false,
    shouldersShaped,
    secondChecklistStartRc,
  )}</p>
<p class="ns-shaping-chart__active-side-note ns-shaping-chart__active-side-note--expanded" data-second-shoulder-checked-instruction hidden>${instructionWithHeldStitchesHtml(
    heldShoulderStitches,
    true,
    false,
    shouldersShaped,
    secondChecklistStartRc,
  )}</p>
<div class="ns-shaping-chart__second-shoulder-toggle no-print">
  <p class="ns-shaping-chart__second-shoulder-toggle-copy">Want less mental reversing? Show a ready-made checklist for the second shoulder.</p>
  <label class="ns-shaping-chart__second-shoulder-label">
    <input type="checkbox" class="ns-shaping-chart__second-shoulder-input" data-second-shoulder-toggle />
    Show second shoulder checklist
  </label>
</div>`;

  const secondShoulderHeadingId = `${idPrefix}-second-heading`;
  const secondShoulderExtra =
    typeof options?.secondShoulderExtraHtml === "string" ? options.secondShoulderExtraHtml : "";
  const finishSecondShoulderHeldStitches =
    options?.finishHeldNecklineAfterSecondShoulder === true && !useShoulderTabs;
  const shortRowShoulderFinish =
    chart.shortRowShoulderAndNeck === true && finishSecondShoulderHeldStitches
      ? `<p class="ns-shaping-chart__held-neckline-finish" data-held-neckline-finish>${escapeHtml(SET_IN_SHORT_ROW_SECOND_SHOULDER_FINISH)}</p>`
      : "";
  const heldNecklineFinish = `${shortRowShoulderFinish}${heldNecklineFinishHtml(finishSecondShoulderHeldStitches, chart)}`;

  const secondShoulderCollapsibleHtml = collapsible
    ? (() => {
        const shell = collapsibleChecklistShellHtml(
          sectionClass,
          secondShoulderHeadingId,
          SECOND_SHOULDER_CHECKLIST_HEADING,
          {
            open: true,
            hidden: true,
            includePrintSlot: false,
            extraClass: "ns-shaping-chart--second-shoulder",
            dataSecondShoulderContent: true,
            counterNote: options?.counterNote,
          },
        );
        return `${shell.open}
  ${wrapChecklistPrintLeadHtml(
    SECOND_SHOULDER_CHECKLIST_HEADING,
    secondShoulderHeadingId,
    `${secondShoulderExtra}
  ${secondShoulderTableHtml}
  ${heldNecklineFinish}`,
  )}
${shell.close}`;
      })()
    : "";

  const secondShoulderLegacyHtml = !collapsible
    ? `<div class="ns-shaping-chart__second-shoulder-block" data-second-shoulder-content hidden>
  <h3 class="ns-shaping-chart__preview-title">${SECOND_SHOULDER_CHECKLIST_HEADING}</h3>
  ${secondShoulderExtra}
  ${secondShoulderTableHtml}
  ${heldNecklineFinish}
</div>`
    : "";

  const activeSideTailHtml =
    activeSideOnly && !isCardiganFront
      ? `${secondShoulderToggleHtml}
${collapsible ? secondShoulderCollapsibleHtml : secondShoulderLegacyHtml}`
      : activeSideOnly && isCardiganFront && options?.omitOppositePieceNote !== true
        ? `<p class="ns-shaping-chart__active-side-note">${instructionWithHeldStitchesHtml(
            heldShoulderStitches,
            false,
            true,
            shouldersShaped,
            undefined,
            options?.setInOppositeFront === true,
          )}</p>`
        : "";

  const firstBindoffHtml = activeSideOnly ? renderActiveSideBindoffRemainingHtml(activeRowsRaw) : "";
  const providedFinish = new Set((options?.closingParagraphs ?? []).map((line) => line.trim()));
  const shortRow = chart.shortRowShoulderAndNeck === true;
  const secondShoulderFollows = activeSideOnly && !isCardiganFront && !useShoulderTabs;
  let autoFinishLines = checklistHoldFinishLines([...activeRowsRaw, ...oppositeRowsPrep]).filter(
    (line) => !providedFinish.has(line),
  );
  if (shortRow) {
    autoFinishLines = autoFinishLines.filter(
      (line) =>
        line !== SET_IN_HELD_NECKLINE_FINISH_SENTENCE && line !== SET_IN_SHOULDER_HOLD_FINISH_SENTENCE,
    );
    if (!autoFinishLines.includes(SET_IN_SHORT_ROW_SHOULDER_FINISH)) {
      autoFinishLines.unshift(SET_IN_SHORT_ROW_SHOULDER_FINISH);
    }
    const necklineFinishSentence = setInHeldNecklineFinishSentence(chart);
    if (!secondShoulderFollows && !autoFinishLines.includes(necklineFinishSentence)) {
      autoFinishLines.push(necklineFinishSentence);
    }
    if (useShoulderTabs && !autoFinishLines.includes(SET_IN_SHORT_ROW_SECOND_SHOULDER_FINISH)) {
      autoFinishLines.push(SET_IN_SHORT_ROW_SECOND_SHOULDER_FINISH);
    }
  }
  const finishLines = [...(options?.closingParagraphs ?? []).map((line) => line.trim()).filter((line) => line.length > 0), ...autoFinishLines];
  const closingHtml = finishLines
    .map(
      (line) =>
        `<p class="ns-shaping-chart__held-neckline-finish" data-held-neckline-finish>${escapeHtml(line)}</p>`,
    )
    .join("");

  if (useShoulderTabs) {
    const secondSideLeadHtml =
      secondChecklistStartRc !== undefined
        ? `<p class="ns-shaping-chart__active-side-note" data-second-side-row-counter>${withFreePassGlossaryLink(escapeHtml(
            secondSideRowCounterTransition(secondChecklistStartRc, shouldersShaped),
          ))}</p>`
        : "";
    return renderShoulderTabsHtml({
      sectionClass,
      idPrefix,
      intro,
      primaryTableHtml,
      firstBindoffHtml,
      secondExtraHtml: secondShoulderExtra,
      secondTableHtml: `${secondSideLeadHtml}${secondShoulderTableHtml}`,
      counterNoteHtml: chartCounterNoteHtml(options?.counterNote, "visible"),
      finishHtml: closingHtml,
    });
  }

  const primaryTableForBody = collapsible
    ? wrapChecklistPrintLeadHtml(tableHeading, headingId, primaryTableHtml)
    : primaryTableHtml;

  const checklistBodyHtml = `${collapsible ? "" : chartCounterNoteHtml(options?.counterNote, "visible")}
  ${intro}
  ${primaryTableForBody}
  ${firstBindoffHtml}
  ${closingHtml}
  ${activeSideTailHtml}`;

  if (collapsible) {
    const shell = collapsibleChecklistShellHtml(sectionClass, headingId, tableHeading, {
      open: collapsibleOpen,
      includePrintSlot: true,
      counterNote: options?.counterNote,
    });
    return `${shell.open}
  ${checklistBodyHtml}
${shell.close}`;
  }

  const innerWrap = shoulderChecklist
    ? { open: checklistInnerOpenHtml(), close: checklistInnerCloseHtml() }
    : { open: "", close: "" };

  return `<section class="${escapeHtml(sectionClass)}" aria-labelledby="${escapeHtml(headingId)}">
  <h2 id="${escapeHtml(headingId)}" class="ns-shaping-chart__title">${escapeHtml(tableHeading)}</h2>
  ${innerWrap.open}
  ${checklistBodyHtml}
  ${innerWrap.close}
</section>`;
}

/**
 * Print-only compact written shaping rows for ink-efficient printouts.
 * Pass `options.activeSideRcStart` as the Armhole RC at the first checklist row (continuous with
 * the armhole counter after the sole armhole RC reset). Defaults to 0 when unknown.
 */
export function renderNeckShoulderShapingPrintInstructionTableHtml(
  chart: NeckShoulderShapingChart,
  idPrefix = "ns-shaping-chart-print",
  introHtml?: string,
  options?: {
    showSecondShoulderChecklist?: boolean;
    /** When true with the second checklist, print sequential First/Second headings. */
    sequentialShoulderHeadings?: boolean;
    activeSideRcStart?: number;
    fullWidthChartOneRowPerRc?: boolean;
    isCardiganFront?: boolean;
    setInOppositeFront?: boolean;
    includeCenterNecklineSetupRow?: boolean;
    armholeMarkerWithNecklineRc?: number;
  },
): string {
  const headingId = `${idPrefix}-heading`;
  const intro = typeof introHtml === "string" && introHtml.trim() ? introHtml : "";
  const activeSideRcStart = Math.max(0, Math.floor(Number(options?.activeSideRcStart ?? 0)));
  const isCardiganFront = activeShoulderIntroIsCardiganFront({
    chart,
    isCardiganFront: options?.isCardiganFront,
  });
  const printRowsRaw = buildActiveSideInstructionTableRows(
    chart,
    activeSideRcStart,
    activeSideChecklistBuildOptions(chart, options),
  );
  const vNeckStyleOneRowPerRc =
    isFullWidthVNeckFrontStyleChart(chart) && options?.fullWidthChartOneRowPerRc !== false;
  const printRows = vNeckStyleOneRowPerRc
    ? printRowsRaw
    : compactActiveSideInstructionRowsForPrint(printRowsRaw, {
        invertCarriageParity: options?.invertCarriageParity === true,
      });
  const showSecondShoulderChecklist =
    !isCardiganFront && options?.showSecondShoulderChecklist === true;
  const sequentialShoulderHeadings =
    showSecondShoulderChecklist && options?.sequentialShoulderHeadings === true;
  const useSideHeadings =
    sequentialShoulderHeadings && isSleevelessPulloverVNeckFrontChart(chart);
  const firstPrintHeading = sequentialShoulderHeadings
    ? useSideHeadings
      ? FIRST_SIDE_PRINT_HEADING
      : FIRST_SHOULDER_PRINT_HEADING
    : "Neckline / Shoulder Shaping";
  const secondPrintHeading = sequentialShoulderHeadings
    ? useSideHeadings
      ? SECOND_SIDE_PRINT_HEADING
      : SECOND_SHOULDER_PRINT_HEADING
    : "Second Shoulder Checklist";
  const heldSideOpposite = usesVNeckHeldSideChecklist(chart);
  const oppositePrintRowsRaw = heldSideOpposite
    ? buildHeldSideInstructionTableRows(
        chart,
        activeSideRcStart,
        options?.includeCenterNecklineSetupRow === true
          ? { includeCenterNecklineSetupRow: true }
          : undefined,
      )
    : buildSecondShoulderInstructionTableRows(printRowsRaw);
  const oppositePrintRows = vNeckStyleOneRowPerRc
    ? oppositePrintRowsRaw
    : compactActiveSideInstructionRowsForPrint(oppositePrintRowsRaw, {
        invertCarriageParity: !heldSideOpposite,
      });
  const heldFromComposition = heldSideOpposite
    ? chart.frontVNeckArmholeComposition?.heldAfterDivideRow
    : undefined;
  const heldShoulderStitches = Math.max(
    0,
    Math.floor(
      Number(heldFromComposition !== undefined ? heldFromComposition : secondShoulderHeldStitchCount(chart)),
    ),
  );
  const rowsHtml = printRows
    .map((r, index) => {
      const rcDisp = formatActiveSideRcDisplay(r);
      return `<tr class="ns-shaping-mini__row"><td class="ns-shaping-mini__rc">${escapeHtml(
        rcDisp
      )}</td><td>${escapeHtml(r.carriagePosition)}</td><td>${formatChecklistActionHtml(r, index === printRows.length - 1)}</td><td>${escapeHtml(
        r.edge
      )}</td><td class="ns-shaping-mini__sts">${activeSideStsRemainingCellHtml(r)}</td></tr>`;
    })
    .join("");
  const oppositeRowsHtml = oppositePrintRows
    .map((r, index) => {
      const rcDisp = formatActiveSideRcDisplay(r);
      return `<tr class="ns-shaping-mini__row"><td class="ns-shaping-mini__rc">${escapeHtml(
        rcDisp
      )}</td><td>${escapeHtml(r.carriagePosition)}</td><td>${formatChecklistActionHtml(r, index === oppositePrintRows.length - 1)}</td><td>${escapeHtml(
        r.edge
      )}</td><td class="ns-shaping-mini__sts">${activeSideStsRemainingCellHtml(r)}</td></tr>`;
    })
    .join("");
  return `<section class="ns-shaping-mini" aria-labelledby="${escapeHtml(headingId)}">
  <h2 id="${escapeHtml(headingId)}" class="ns-shaping-mini__title">${escapeHtml(firstPrintHeading)}</h2>
  ${intro}
  <div class="ns-shaping-mini__wrap">
    <table class="ns-shaping-mini__table">
      <thead>
        <tr>
          <th scope="col">RC</th>
          <th scope="col">Carriage Position</th>
          <th scope="col">Action</th>
          <th scope="col">Edge</th>
          <th scope="col">${escapeHtml(activeSideStsRemainingHeader(chart))}</th>
        </tr>
      </thead>
      <tbody>${rowsHtml}</tbody>
    </table>
  </div>
  ${renderActiveSideBindoffRemainingHtml(printRowsRaw, "ns-shaping-mini__bindoff-remaining")}
  <p class="ns-shaping-mini__sts-note">${escapeHtml(activeSideStsCountNote(chart))}</p>
  ${
    sequentialShoulderHeadings
      ? ""
      : `<p class="ns-shaping-mini__sts-note">${instructionWithHeldStitchesHtml(heldShoulderStitches, false, isCardiganFront, true, undefined, options?.setInOppositeFront === true)}</p>`
  }
  ${
    showSecondShoulderChecklist
      ? `<section class="ns-shaping-mini__second-shoulder">
    <h3 class="ns-shaping-mini__title">${escapeHtml(secondPrintHeading)}</h3>
    <div class="ns-shaping-mini__wrap">
      <table class="ns-shaping-mini__table">
        <thead>
          <tr>
            <th scope="col">RC</th>
            <th scope="col">Carriage Position</th>
            <th scope="col">Action</th>
            <th scope="col">Edge</th>
            <th scope="col">${escapeHtml(activeSideStsRemainingHeader(chart))}</th>
          </tr>
        </thead>
        <tbody>${oppositeRowsHtml}</tbody>
      </table>
    </div>
    ${
      sequentialShoulderHeadings
        ? ""
        : `<p class="ns-shaping-mini__sts-note">${instructionWithHeldStitchesHtml(heldShoulderStitches, true, isCardiganFront, true, undefined, options?.setInOppositeFront === true)}</p>`
    }
  </section>`
      : ""
  }
</section>`;
}
