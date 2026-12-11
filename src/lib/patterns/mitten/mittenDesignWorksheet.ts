/**
 * Printable mitten design worksheet.
 *
 * Portrait letter pages. The mitten stays on one sheet when each cell is still
 * large enough to mark with a pencil. A taller chart continues on the next
 * sheet at the same cell size, and the thumb is always the last sheet. Each
 * cell is one stitch by one row and stays in the entered gauge proportion.
 * The outline, thumb placement, and shaping come from the same stitch and row counts as the
 * written instructions. The grid inside the outline stays blank.
 */

import { formatRowCounterResetGarmentRcLabel, RESET_ROW_COUNTER_TEXT, STOP_ROW_COUNTER_TEXT } from "../rowCounterReset";
import { buildSingleShortRowShapingMap } from "../heelToeShapingMap";
import { sockHoldOrientation } from "../sock/sockInstructionModel";
import { buildSockShortRowInstructionSection } from "../sock/sockShortRowInstructions";
import type { GoreThumbPlan, MittenCalc } from "./mittenMath";
import { calculateMittenPattern, goredMarkerPlacement } from "./mittenMath";
import { MITTEN_INSTRUCTION_SIDES } from "./mittenInstructions";
import {
  draftFromSizingRow,
  mittenInputFromDraft,
  readMittenDraft,
  type MittenDraft,
} from "./mittenDraft";
import { mittenSizingRow } from "./mittenSizingChart";

export const MITTEN_WORKSHEET_PAGE = {
  widthIn: 8.5,
  heightIn: 11,
  marginIn: 0.3,
} as const;

/** Room kept inside each portrait page for the heading and the stitch numbers. */
export const MITTEN_WORKSHEET_LAYOUT = {
  headerH: 0.4,
  stitchLabelH: 0.34,
  bottomLabelH: 0.22,
  rowLabelW: 0.38,
  edgePad: 0.06,
} as const;

const SHEET_SLACK = 0.04;

export type MittenWorksheetMeta = {
  sizeLabel: string;
  measurementsEdited: boolean;
  stitchGaugePer4: string;
  rowGaugePer4: string;
  patternName: string;
};

export type WorksheetSegment = { start: number; end: number };

export type WorksheetRow = {
  segments: WorksheetSegment[];
  sectionId: string;
  sectionLabel: string;
  ref: string;
  /** Short gutter label. Empty when this row is not numbered. */
  tick: string;
};

export type WorksheetMark = {
  id: string;
  label: string;
  visible: string;
  row: number;
  rowEnd: number;
  stitchStart: number;
  stitchEnd: number;
  side: "bottom" | "top" | "left" | "right" | "span" | "both";
};

export type WorksheetGrid = {
  id: "mitten" | "thumb";
  title: string;
  columns: number;
  rows: WorksheetRow[];
  marks: WorksheetMark[];
  notes: string[];
  direction: string;
};

export type WorksheetPlacement = {
  gridId: "mitten" | "thumb";
  x: number;
  bottom: number;
};

/** Row boundaries [start, end] drawn on one mitten sheet. Row numbers stay absolute. */
export type WorksheetRowSpan = {
  start: number;
  end: number;
};

/**
 * Smallest cell kept on one sheet. About 2.3 mm, large enough for a pencil mark.
 * A chart that would print smaller continues on the next sheet instead.
 */
export const MITTEN_WORKSHEET_PENCIL_IN = 0.09;

export type MittenWorksheetModel = {
  cellWidthIn: number;
  cellHeightIn: number;
  pageWidthIn: number;
  pageHeightIn: number;
  sizeLabel: string;
  gaugeLabel: string;
  cellLabel: string;
  printLabel: string;
  patternName: string;
  mitten: WorksheetGrid;
  thumb: WorksheetGrid;
  mittenPlacement: WorksheetPlacement;
  thumbPlacement: WorksheetPlacement;
  mittenSpans: WorksheetRowSpan[];
  /** Gored charts name neither return side. The grid follows the builder schedule. */
  goreFirstReturnSide: "left" | null;
};

export function mittenWorksheetSheetSize(): { widthIn: number; heightIn: number } {
  return {
    widthIn: MITTEN_WORKSHEET_PAGE.widthIn - MITTEN_WORKSHEET_PAGE.marginIn * 2 - SHEET_SLACK,
    heightIn: MITTEN_WORKSHEET_PAGE.heightIn - MITTEN_WORKSHEET_PAGE.marginIn * 2 - SHEET_SLACK,
  };
}

/** Numbers shown along one axis: the first, the last, and every 10 that is not crowded by either end. */
export function worksheetAxisLabels(count: number): number[] {
  if (count < 1) return [];
  const keep = new Set<number>([1, count]);
  for (let n = 10; n < count; n += 10) keep.add(n);
  for (const n of keep) {
    if (n !== 1 && n !== count && (n - 1 < 5 || count - n < 5)) keep.delete(n);
  }
  return [...keep].sort((a, b) => a - b);
}

/** Axis numbers for one continued sheet. The first and last visible rows stay labeled. */
export function worksheetRangeLabels(first: number, last: number): number[] {
  if (last < first) return [];
  const keep = new Set<number>([first, last]);
  const startTen = Math.ceil(first / 10) * 10;
  for (let n = startTen; n < last; n += 10) keep.add(n);
  for (const n of keep) {
    if (n !== first && n !== last && (n - first < 5 || last - n < 5)) keep.delete(n);
  }
  return [...keep].sort((a, b) => a - b);
}

function gridBudget(pageWidthIn: number, pageHeightIn: number): {
  availH: number;
  availW: number;
  originX: number;
  bottom: number;
} {
  const { headerH, stitchLabelH, bottomLabelH, rowLabelW, edgePad } = MITTEN_WORKSHEET_LAYOUT;
  return {
    availH: Math.max(pageHeightIn - headerH - stitchLabelH - bottomLabelH - edgePad, 0.1),
    availW: Math.max(pageWidthIn - edgePad * 2 - rowLabelW, 0.1),
    originX: edgePad + rowLabelW,
    bottom: pageHeightIn - edgePad - bottomLabelH,
  };
}

function cellForRows(
  columns: number,
  rows: number,
  availW: number,
  availH: number,
  aspect: number,
): { cellWidthIn: number; cellHeightIn: number } {
  let cellH = availH / Math.max(rows, 1);
  let cellW = cellH * aspect;
  if (columns * cellW > availW) {
    cellW = availW / Math.max(columns, 1);
    cellH = cellW / aspect;
  }
  return { cellWidthIn: cellW, cellHeightIn: cellH };
}

/** Split on a row boundary, preferring a multiple of 5 so a heavy grid line is the join. */
export function splitWorksheetRows(totalRows: number, maxRowsPerSheet: number): WorksheetRowSpan[] {
  const total = Math.max(0, Math.floor(totalRows));
  const maxRows = Math.max(1, Math.floor(maxRowsPerSheet));
  if (total <= maxRows) return [{ start: 0, end: total }];
  const spans: WorksheetRowSpan[] = [];
  let start = 0;
  while (start < total) {
    let end = Math.min(total, start + maxRows);
    if (end < total) {
      const snapped = end - (end % 5);
      if (snapped > start) end = snapped;
    }
    if (end <= start) end = Math.min(total, start + maxRows);
    spans.push({ start, end });
    start = end;
  }
  return spans;
}

/**
 * Largest gauge-proportioned cell that stays pencil-markable.
 * One mitten sheet when that cell fits. Otherwise the same cell continues
 * across later sheets, split on a row boundary. The thumb uses that cell too.
 */
export function fitWorksheetCells(input: {
  mittenColumns: number;
  mittenRows: number;
  thumbColumns: number;
  thumbRows: number;
  stitchGaugePerInch: number;
  rowGaugePerInch: number;
  pageWidthIn: number;
  pageHeightIn: number;
}): {
  cellWidthIn: number;
  cellHeightIn: number;
  mittenX: number;
  thumbX: number;
  bottom: number;
  mittenSpans: WorksheetRowSpan[];
} {
  const aspect = input.rowGaugePerInch / input.stitchGaugePerInch;
  const budget = gridBudget(input.pageWidthIn, input.pageHeightIn);
  const columns = Math.max(input.mittenColumns, 1);
  const rows = Math.max(input.mittenRows, 1);
  const onePage = cellForRows(columns, rows, budget.availW, budget.availH, aspect);
  const oneSheet =
    onePage.cellWidthIn + 1e-9 >= MITTEN_WORKSHEET_PENCIL_IN &&
    onePage.cellHeightIn + 1e-9 >= MITTEN_WORKSHEET_PENCIL_IN;
  const fitted = oneSheet ? onePage : cellForRows(columns, 1, budget.availW, budget.availH, aspect);
  const maxRows = Math.max(1, Math.floor((budget.availH + 1e-9) / fitted.cellHeightIn));
  return {
    cellWidthIn: fitted.cellWidthIn,
    cellHeightIn: fitted.cellHeightIn,
    mittenX: budget.originX,
    thumbX: budget.originX,
    bottom: budget.bottom,
    mittenSpans: oneSheet ? [{ start: 0, end: rows }] : splitWorksheetRows(rows, maxRows),
  };
}

export function worksheetCellWindow(cellIn: number, viewIn: number): {
  cells: number;
  overlapCells: number;
  stepCells: number;
} {
  const cells = Math.max(1, Math.floor((viewIn + 1e-9) / cellIn));
  const overlapCells =
    cells <= 1 ? 0 : Math.min(cells - 1, Math.max(2, Math.ceil(0.5 / cellIn - 1e-9)));
  return { cells, overlapCells, stepCells: Math.max(1, cells - overlapCells) };
}

/** Tile origins in cells. The last tile includes the final cell and keeps an overlap. */
export function worksheetTileOrigins(totalCells: number, viewCells: number, stepCells: number): number[] {
  if (totalCells <= viewCells) return [0];
  const starts = [0];
  let cursor = 0;
  while (cursor + viewCells < totalCells) {
    let next = cursor + stepCells;
    if (next + viewCells >= totalCells) next = totalCells - viewCells;
    if (next <= cursor) break;
    starts.push(next);
    cursor = next;
    if (cursor + viewCells >= totalCells) break;
  }
  return starts;
}

export function traceRowOutline(rows: Array<{ start: number; end: number }>): Array<{ x: number; y: number }> {
  if (rows.length === 0) return [];
  const push = (pts: Array<{ x: number; y: number }>, x: number, y: number) => {
    const last = pts[pts.length - 1];
    if (last && last.x === x && last.y === y) return;
    pts.push({ x, y });
  };
  const right: Array<{ x: number; y: number }> = [];
  const left: Array<{ x: number; y: number }> = [];
  push(right, rows[0]!.end, 0);
  push(left, rows[0]!.start, 0);
  for (let i = 0; i < rows.length; i++) {
    const row = rows[i]!;
    push(right, row.end, i);
    push(right, row.end, i + 1);
    push(left, row.start, i);
    push(left, row.start, i + 1);
  }
  const points: Array<{ x: number; y: number }> = [];
  push(points, left[0]!.x, left[0]!.y);
  for (const point of right) push(points, point.x, point.y);
  for (let i = left.length - 1; i >= 1; i--) push(points, left[i]!.x, left[i]!.y);
  return points;
}

type GoreGridRow = { start: number; end: number; side: "center" | "left" | "right"; needles: number };

/**
 * One knitted row for the center needles, then one row per builder return.
 * The written steps alternate sides and do not name the first side.
 * The builder schedule brings needles back on the left first.
 */
export function goredThumbGridRows(gore: GoreThumbPlan): GoreGridRow[] {
  if (!(gore.heldEachSide > 0)) return [];
  let left = gore.heldEachSide;
  let right = gore.heldEachSide + gore.startWorkingNeedles;
  const rows: GoreGridRow[] = [
    { start: left, end: right, side: "center", needles: gore.startWorkingNeedles },
  ];
  let side: "left" | "right" = "left";
  let remainL = gore.heldEachSide;
  let remainR = gore.heldEachSide;
  for (const ret of gore.returns) {
    while ((side === "left" ? remainL : remainR) === 0) {
      side = side === "left" ? "right" : "left";
    }
    if (side === "left") {
      left -= ret.needles;
      remainL -= ret.needles;
    } else {
      right += ret.needles;
      remainR -= ret.needles;
    }
    rows.push({ start: left, end: right, side, needles: ret.needles });
    side = side === "left" ? "right" : "left";
  }
  return rows;
}

function rc(value: number): string {
  return formatRowCounterResetGarmentRcLabel(value);
}

function escapeXml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function fmt(n: number): string {
  return String(Math.round(n * 1e6) / 1e6);
}

function exactIn(n: number): string {
  return String(Math.round(n * 1e8) / 1e8);
}

function trimNum(value: number): string {
  return String(Math.round(value * 1000) / 1000);
}

function numberedTick(section: string, value: number, last: number): string {
  if (value === 1 || value === last || value % 5 === 0) return `${section} ${rc(value)}`;
  return "";
}

function fullRow(columns: number, sectionId: string, sectionLabel: string, ref: string, tick: string): WorksheetRow {
  return {
    segments: [{ start: 0, end: columns }],
    sectionId,
    sectionLabel,
    ref,
    tick,
  };
}

function segmentOf(row: WorksheetRow): WorksheetSegment {
  return row.segments[0] ?? { start: 0, end: 0 };
}

function mittenRows(calc: MittenCalc): { rows: WorksheetRow[]; stopRc: number; slotBoundary: number } {
  const rows: WorksheetRow[] = [];
  const inset = (calc.handSts - calc.cuffSts) / 2;
  const cuffLabel = `Cuff — ${RESET_ROW_COUNTER_TEXT}`;
  for (let i = 0; i < calc.cuffRows; i++) {
    const n = i + 1;
    rows.push({
      segments: [{ start: inset, end: inset + calc.cuffSts }],
      sectionId: "cuff",
      sectionLabel: cuffLabel,
      ref: `Cuff ${rc(n)}`,
      tick: numberedTick("Cuff", n, calc.cuffRows),
    });
  }

  const place = goredMarkerPlacement(calc);
  const handLabelBelow = `Hand below the thumb — ${RESET_ROW_COUNTER_TEXT}`;
  if (!place) {
    for (let i = 0; i < calc.hand1Rows; i++) {
      const n = i + 1;
      rows.push(
        fullRow(
          calc.handSts,
          "hand-below",
          handLabelBelow,
          `Hand below the thumb ${rc(n)}`,
          numberedTick("Hand below", n, calc.hand1Rows),
        ),
      );
    }
    const aboveLabel = `Hand above the thumb — ${RESET_ROW_COUNTER_TEXT}`;
    for (let i = 0; i < calc.straightRows; i++) {
      const n = i + 1;
      rows.push(
        fullRow(
          calc.handSts,
          "hand-above",
          aboveLabel,
          `Hand above the thumb ${rc(n)}`,
          numberedTick("Hand above", n, calc.straightRows),
        ),
      );
    }
  } else {
    for (let i = 0; i < calc.handEndRc; i++) {
      const n = i + 1;
      let sectionId = "hand-above";
      let sectionLabel = "Hand above the thumb — row counter continues";
      let short = "Hand above";
      let sectionStart = place.upperAt + 1;
      let sectionEnd = calc.handEndRc;
      if (place.lowerAt > 0 && n <= place.lowerAt) {
        sectionId = "hand-below";
        sectionLabel = handLabelBelow;
        short = "Hand below";
        sectionStart = 1;
        sectionEnd = place.lowerAt;
      } else if (n <= place.upperAt) {
        sectionId = "markers";
        sectionLabel = "Thumb markers — row counter continues";
        short = "Markers";
        sectionStart = place.lowerAt + 1;
        sectionEnd = place.upperAt;
      }
      const refName =
        sectionId === "markers"
          ? "Thumb markers"
          : sectionId === "hand-below"
            ? "Hand below the thumb"
            : "Hand above the thumb";
      const tick =
        n === sectionStart || n === sectionEnd || n % 5 === 0 ? `${short} ${rc(n)}` : "";
      rows.push(fullRow(calc.handSts, sectionId, sectionLabel, `${refName} ${rc(n)}`, tick));
    }
  }

  const stopRc = place ? calc.handEndRc : calc.straightRows;
  rows.push(
    fullRow(
      calc.handSts,
      "setup",
      "Fingertip setup — not on the row counter",
      "Fingertip setup row (not on the row counter)",
      "Setup row (not on RC)",
    ),
  );

  const side = MITTEN_INSTRUCTION_SIDES[0]!;
  const section = buildSockShortRowInstructionSection({
    part: "heel",
    shaping: calc.fingertip,
    orientation: sockHoldOrientation(side.sock, "heel"),
    tubeStitches: calc.handSts,
    constructionDirection: "cuff-to-toe",
    sock: side.sock,
    arriveRc: stopRc,
  });
  const mapped = buildSingleShortRowShapingMap(section, {
    title: "Mitten top",
    marker: "mitten-top",
  });
  if (!mapped.ok) {
    throw new Error(mapped.reasons.join(" "));
  }
  const held = calc.fingertip.heldStitches;
  const fingertipLabel = `Fingertips — ${STOP_ROW_COUNTER_TEXT} at ${rc(stopRc)}`;
  mapped.map.passes.forEach((pass, index) => {
    const start = held + pass.inWorkLeft;
    const end = held + pass.inWorkRight;
    const n = index + 1;
    const show = n === 1 || n === mapped.map.passes.length || n % 5 === 0;
    rows.push({
      segments: [{ start, end }],
      sectionId: "fingertips",
      sectionLabel: fingertipLabel,
      ref: `Fingertip pass ${n} (row counter stopped at ${rc(stopRc)})`,
      tick: show ? `Fingertip pass ${n}` : "",
    });
  });

  return { rows, stopRc, slotBoundary: calc.cuffRows + calc.hand1Rows };
}

function mittenMarks(calc: MittenCalc, rows: WorksheetRow[], stopRc: number, slotBoundary: number): WorksheetMark[] {
  const marks: WorksheetMark[] = [];
  const inset = (calc.handSts - calc.cuffSts) / 2;
  const setupTop = calc.cuffRows + calc.handEndRc + 1;
  marks.push({
    id: "cast-on",
    visible: `Cast on ${calc.cuffSts}`,
    label: `Cast on ${calc.cuffSts} stitches`,
    row: 0,
    rowEnd: 0,
    stitchStart: inset,
    stitchEnd: inset + calc.cuffSts,
    side: "bottom",
  });
  const increase =
    calc.increaseSts > 0
      ? `Increase evenly ${calc.increaseSts} stitches to ${calc.handSts} stitches.`
      : `Cuff and hand stitch counts match. Continue on ${calc.handSts} stitches.`;
  marks.push({
    id: "cuff-boundary",
    visible: "Cuff boundary",
    label: `Cuff boundary — ${rc(calc.cuffRows)}. ${RESET_ROW_COUNTER_TEXT} for Hand below the thumb. ${increase}`,
    row: calc.cuffRows,
    rowEnd: calc.cuffRows,
    stitchStart: 0,
    stitchEnd: calc.handSts,
    side: "span",
  });
  marks.push({
    id: "top-shaping",
    visible: "Start of top shaping",
    label: `Start of top shaping — ${STOP_ROW_COUNTER_TEXT} at ${rc(stopRc)}. Fingertip setup row is not on the row counter. Passes start at 1.`,
    row: calc.cuffRows + calc.handEndRc,
    rowEnd: calc.cuffRows + calc.handEndRc,
    stitchStart: 0,
    stitchEnd: calc.handSts,
    side: "span",
  });
  marks.push({
    id: "held-half",
    visible: `Left half held (${calc.fingertip.heldStitches})`,
    label: `Left half held (${calc.fingertip.heldStitches} stitches). The right half is shaped.`,
    row: setupTop,
    rowEnd: setupTop,
    stitchStart: 0,
    stitchEnd: calc.fingertip.heldStitches,
    side: "top",
  });
  marks.push({
    id: "shaped-half",
    visible: `Right half shaped (${calc.fingertip.workingStitches})`,
    label: `Right half shaped (${calc.fingertip.workingStitches} stitches).`,
    row: setupTop,
    rowEnd: setupTop,
    stitchStart: calc.fingertip.heldStitches,
    stitchEnd: calc.handSts,
    side: "top",
  });

  const place = goredMarkerPlacement(calc);
  if (!place) {
    marks.push({
      id: "thumb",
      visible: `Thumb slot ${calc.slotSts}`,
      label: `Thumb slot: ${calc.slotSts} stitches on the right edge at Hand below the thumb ${rc(calc.hand1Rows)}. These hand-worked rows do not count on the row counter.`,
      row: slotBoundary,
      rowEnd: slotBoundary,
      stitchStart: calc.handSts - calc.slotSts,
      stitchEnd: calc.handSts,
      side: "right",
    });
    marks.push(seam("seam-left", 0, setupTop, "left", calc.handSts));
    marks.push(seam("seam-right-below", 0, slotBoundary, "right", calc.handSts));
    marks.push(seam("seam-right-above", slotBoundary, rows.length, "right", calc.handSts));
  } else {
    const lower = calc.cuffRows + place.lowerAt;
    const upper = calc.cuffRows + place.upperAt;
    marks.push({
      id: "thumb",
      visible: "Thumb markers",
      label: `Lower thumb marker at ${rc(place.lowerAt)} and upper thumb marker at ${rc(place.upperAt)} on each edge. ${place.markerRows} rows apart, half the thumb circumference.`,
      row: lower,
      rowEnd: upper,
      stitchStart: 0,
      stitchEnd: calc.handSts,
      side: "both",
    });
    marks.push(seam("seam-below", 0, lower, "both", calc.handSts));
    marks.push(seam("seam-above", upper, rows.length, "both", calc.handSts));
  }
  return marks;
}

function seam(id: string, row: number, rowEnd: number, side: WorksheetMark["side"], columns: number): WorksheetMark {
  return {
    id,
    visible: "Seam",
    label: "Seam edge",
    row,
    rowEnd,
    stitchStart: side === "left" ? 0 : side === "right" ? columns : 0,
    stitchEnd: side === "left" ? 0 : side === "right" ? columns : columns,
    side,
  };
}

function thumbGrid(calc: MittenCalc): { grid: WorksheetGrid; goreFirstReturnSide: "left" | null } {
  const gore = calc.gore;
  if (!gore) {
    const rows: WorksheetRow[] = [];
    for (let i = 0; i < calc.thumbRows; i++) {
      const n = i + 1;
      rows.push(
        fullRow(
          calc.thumbSts,
          "thumb",
          `Thumb — ${RESET_ROW_COUNTER_TEXT}`,
          `Thumb ${rc(n)}`,
          numberedTick("Thumb", n, calc.thumbRows),
        ),
      );
    }
    const center = calc.slotSts;
    return {
      goreFirstReturnSide: null,
      grid: {
        id: "thumb",
        title: "Thumb",
        columns: calc.thumbSts,
        rows,
        direction: "Rehang at the bottom. Knit upward.",
        notes: [
          `Thumb for the right-edge slot: ${calc.slotSts} stitches at the right edge, Hand below the thumb ${rc(calc.hand1Rows)}. Rehang with the center stitch between the two sides (${calc.thumbSts} stitches).`,
        ],
        marks: [
          {
            id: "rehang",
            visible: "Rehang",
            label: `Rehang the slot stitches. ${calc.slotSts} stitches sit on each side of the center stitch.`,
            row: 0,
            rowEnd: 0,
            stitchStart: 0,
            stitchEnd: calc.thumbSts,
            side: "bottom",
          },
          {
            id: "center",
            visible: "Center stitch",
            label: `Center stitch. The rehang leaves ${calc.slotSts} stitches on each side of this needle.`,
            row: 0,
            rowEnd: rows.length,
            stitchStart: center,
            stitchEnd: center + 1,
            side: "span",
          },
          {
            id: "gather",
            visible: "Gather",
            label: `Gather the remaining ${calc.thumbSts} stitches.`,
            row: rows.length,
            rowEnd: rows.length,
            stitchStart: 0,
            stitchEnd: calc.thumbSts,
            side: "top",
          },
          seam("seam-left", 0, rows.length, "left", calc.thumbSts),
          seam("seam-right", 0, rows.length, "right", calc.thumbSts),
        ],
      },
    };
  }

  const goreRows = goredThumbGridRows(gore);
  const rows: WorksheetRow[] = goreRows.map((goreRow, index) => {
    const n = index + 1;
    const action =
      goreRow.side === "center"
        ? `center ${goreRow.needles}`
        : `return ${goreRow.needles} on the ${goreRow.side}`;
    return {
      segments: [{ start: goreRow.start, end: goreRow.end }],
      sectionId: "gore",
      sectionLabel: "Shape the thumb gore — before the counted thumb rows",
      ref: `Gore row ${n} (${action})`,
      tick: n === 1 || n === goreRows.length || n % 5 === 0 ? `Gore row ${n}` : "",
    };
  });
  const thumbLabel = `Knit the thumb — written reading ends at ${rc(calc.thumbRows)}`;
  for (let i = 0; i < calc.thumbRows; i++) {
    const n = i + 1;
    rows.push(
      fullRow(
        gore.pickupNeedles,
        "thumb-knit",
        thumbLabel,
        `Thumb ${rc(n)}`,
        numberedTick("Thumb", n, calc.thumbRows),
      ),
    );
  }
  const place = goredMarkerPlacement(calc);
  const markerNote = place
    ? `Rehang between the markers, Hand ${rc(place.lowerAt)} to ${rc(place.upperAt)}. ${gore.firstEdgeStitches} stitches from one edge and ${gore.otherEdgeStitches} from the other. 2 stitches share the center needle (${gore.pickupNeedles} needles).`
    : `Rehang ${gore.pickupNeedles} needles. 2 stitches share the center needle.`;
  const notes = [markerNote];
  if (gore.heldEachSide > 0) {
    notes.push(
      "Gore rows alternate sides. The written steps do not name the first side. This chart returns the left side of the chart first.",
    );
  }
  return {
    goreFirstReturnSide: gore.heldEachSide > 0 ? "left" : null,
    grid: {
      id: "thumb",
      title: "Thumb",
      columns: gore.pickupNeedles,
      rows,
      direction: "Rehang at the bottom. Knit upward.",
      notes,
      marks: [
        {
          id: "rehang",
          visible: "Rehang",
          label: markerNote,
          row: 0,
          rowEnd: 0,
          stitchStart: 0,
          stitchEnd: gore.pickupNeedles,
          side: "bottom",
        },
        {
          id: "center",
          visible: "Center needle",
          label: "Center needle. The rehang puts 2 stitches on this needle.",
          row: 0,
          rowEnd: goreRows.length,
          stitchStart: Math.floor((gore.pickupNeedles - 1) / 2),
          stitchEnd: Math.ceil((gore.pickupNeedles + 1) / 2),
          side: "span",
        },
        {
          id: "gather",
          visible: "Gather",
          label: "Close the thumb: transfer every other stitch, knit 1 row, and gather.",
          row: rows.length,
          rowEnd: rows.length,
          stitchStart: 0,
          stitchEnd: gore.pickupNeedles,
          side: "top",
        },
        seam("seam-left", goreRows.length, rows.length, "left", gore.pickupNeedles),
        seam("seam-right", goreRows.length, rows.length, "right", gore.pickupNeedles),
      ],
    },
  };
}

function measurementText(value: number): string {
  return String(Math.round(value * 100) / 100);
}

export function mittenWorksheetMetaFromDraft(draft: MittenDraft): MittenWorksheetMeta {
  const row = mittenSizingRow(draft.sizeId);
  const sizeLabel = row?.label ?? "Custom size";
  let measurementsEdited = !row;
  if (row) {
    const expected = draftFromSizingRow(row, {
      stitchGaugePer4: draft.stitchGaugePer4,
      rowGaugePer4: draft.rowGaugePer4,
      thumbStyle: draft.thumbStyle,
    });
    const fields = [
      "cuffCircumference",
      "cuffLength",
      "handCircumference",
      "handLength",
      "hand2Length",
      "thumbLength",
      "thumbCircumference",
    ] as const;
    measurementsEdited = fields.some((field) => expected[field] !== draft[field].trim());
    void measurementText;
  }
  return {
    sizeLabel,
    measurementsEdited,
    stitchGaugePer4: draft.stitchGaugePer4.trim(),
    rowGaugePer4: draft.rowGaugePer4.trim(),
    patternName: draft.patternProject?.title?.trim() ?? "",
  };
}

export function buildMittenWorksheetModel(calc: MittenCalc, meta: MittenWorksheetMeta): MittenWorksheetModel {
  const built = mittenRows(calc);
  const place = goredMarkerPlacement(calc);
  const inset = (calc.handSts - calc.cuffSts) / 2;
  const mittenNotes = [
    place
      ? "Right-edge mitten. Thumb markers are on each edge. The left-edge mitten shapes the fingertip half on the opposite side."
      : "Right-edge mitten. The left-edge mitten mirrors the thumb and the shaped half.",
    `Cuff is centered, stitches ${inset + 1}–${inset + calc.cuffSts}.`,
  ];
  const mitten: WorksheetGrid = {
    id: "mitten",
    title: place ? "Right-edge thumb" : "Right-edge slot",
    columns: calc.handSts,
    rows: built.rows,
    marks: mittenMarks(calc, built.rows, built.stopRc, built.slotBoundary),
    notes: mittenNotes,
    direction: "Cast-on at the bottom. Knit upward.",
  };
  const thumbBuilt = thumbGrid(calc);
  const per4 =
    meta.stitchGaugePer4 && meta.rowGaugePer4
      ? `${meta.stitchGaugePer4} sts / ${meta.rowGaugePer4} rows per 4 in`
      : `${trimNum(calc.stitchGaugePerInch)} sts / ${trimNum(calc.rowGaugePerInch)} rows per inch`;
  const gaugeLabel = `${per4} (${trimNum(calc.stitchGaugePerInch)} sts and ${trimNum(calc.rowGaugePerInch)} rows per inch).`;
  const cellLabel = `Each cell is one stitch by one row, in the gauge proportion (${trimNum(calc.stitchGaugePerInch)} sts and ${trimNum(calc.rowGaugePerInch)} rows per inch).`;
  const page = mittenWorksheetSheetSize();
  const fit = fitWorksheetCells({
    mittenColumns: mitten.columns,
    mittenRows: mitten.rows.length,
    thumbColumns: thumbBuilt.grid.columns,
    thumbRows: thumbBuilt.grid.rows.length,
    stitchGaugePerInch: calc.stitchGaugePerInch,
    rowGaugePerInch: calc.rowGaugePerInch,
    pageWidthIn: page.widthIn,
    pageHeightIn: page.heightIn,
  });
  return {
    cellWidthIn: fit.cellWidthIn,
    cellHeightIn: fit.cellHeightIn,
    pageWidthIn: page.widthIn,
    pageHeightIn: page.heightIn,
    sizeLabel: meta.measurementsEdited ? `${meta.sizeLabel} (measurements edited)` : meta.sizeLabel,
    gaugeLabel,
    cellLabel,
    printLabel:
      fit.mittenSpans.length > 1
        ? "Portrait letter pages. The mitten continues on the next sheet at the same cell size. The thumb is the last sheet."
        : "Portrait letter pages. The mitten fits on one sheet. The thumb is the last sheet.",
    patternName: meta.patternName,
    mitten,
    thumb: thumbBuilt.grid,
    mittenPlacement: { gridId: "mitten", x: fit.mittenX, bottom: fit.bottom },
    thumbPlacement: { gridId: "thumb", x: fit.thumbX, bottom: fit.bottom },
    mittenSpans: fit.mittenSpans,
    goreFirstReturnSide: thumbBuilt.goreFirstReturnSide,
  };
}

function landmarkName(mark: WorksheetMark): string {
  if (mark.id === "cuff-boundary") return "Cuff";
  if (mark.id === "thumb") return "Thumb";
  if (mark.id === "top-shaping") return "Fingertips";
  return "";
}

function labelText(x: number, y: number, text: string, anchor: "start" | "middle" | "end"): string {
  return `<text class="mitten-ws-mark" x="${fmt(x)}" y="${fmt(y)}" font-size="0.09" text-anchor="${anchor}" fill="#000000">${escapeXml(text)}</text>`;
}

function alignmentMark(x: number, y: number, row: number, place: "start" | "end"): string {
  const arm = 0.045;
  return (
    `<g class="mitten-ws-align" data-align="${place}" data-align-row="${row}">` +
    `<line x1="${fmt(x - arm)}" y1="${fmt(y)}" x2="${fmt(x + arm)}" y2="${fmt(y)}" stroke="#000000" stroke-width="0.012"/>` +
    `<line x1="${fmt(x)}" y1="${fmt(y - arm)}" x2="${fmt(x)}" y2="${fmt(y + arm)}" stroke="#000000" stroke-width="0.012"/>` +
    `</g>`
  );
}

function renderGrid(
  model: MittenWorksheetModel,
  grid: WorksheetGrid,
  originX: number,
  bottom: number,
  rowStart = 0,
  rowEnd = grid.rows.length,
  clipSuffix = grid.id,
): string {
  const cellW = model.cellWidthIn;
  const cellH = model.cellHeightIn;
  const outline = traceRowOutline(grid.rows.map(segmentOf));
  const xOf = (stitch: number) => originX + stitch * cellW;
  const yOf = (boundary: number) => bottom - (boundary - rowStart) * cellH;
  const clipId = `ws-${clipSuffix}`;
  const outlinePoints = outline.map((point) => `${fmt(xOf(point.x))},${fmt(yOf(point.y))}`).join(" ");
  const parts: string[] = [];
  const top = yOf(rowEnd);
  parts.push(
    `<text class="mitten-ws-grid-title" x="${fmt(originX)}" y="${fmt(top - 0.22)}" font-size="0.11">${escapeXml(grid.title)}</text>`,
  );
  for (const stitch of worksheetAxisLabels(grid.columns)) {
    const x = (xOf(stitch - 1) + xOf(stitch)) / 2;
    const endpoint = stitch === 1 || stitch === grid.columns ? "true" : "false";
    parts.push(
      `<text class="mitten-ws-stitch" data-axis="stitch" data-stitch="${stitch}" data-endpoint="${endpoint}" data-place="top" x="${fmt(x)}" y="${fmt(top - 0.06)}" font-size="0.1" text-anchor="middle">${stitch}</text>`,
    );
  }
  if (grid.id === "mitten") {
    const sheetBottom = yOf(rowStart);
    for (const stitch of worksheetAxisLabels(grid.columns)) {
      const x = (xOf(stitch - 1) + xOf(stitch)) / 2;
      const endpoint = stitch === 1 || stitch === grid.columns ? "true" : "false";
      parts.push(
        `<text class="mitten-ws-stitch" data-axis="stitch" data-stitch="${stitch}" data-endpoint="${endpoint}" data-place="bottom" x="${fmt(x)}" y="${fmt(sheetBottom + 0.16)}" font-size="0.1" text-anchor="middle">${stitch}</text>`,
      );
    }
  }
  for (const rowNumber of worksheetRangeLabels(rowStart + 1, rowEnd)) {
    const y = (yOf(rowNumber - 1) + yOf(rowNumber)) / 2;
    const endpoint = rowNumber === rowStart + 1 || rowNumber === rowEnd ? "true" : "false";
    parts.push(
      `<text class="mitten-ws-row" data-axis="row" data-row="${rowNumber}" data-endpoint="${endpoint}" x="${fmt(originX - 0.05)}" y="${fmt(y + 0.03)}" font-size="0.1" text-anchor="end">${rowNumber}</text>`,
    );
  }

  const minor: string[] = [];
  const major: string[] = [];
  for (let stitch = 0; stitch <= grid.columns; stitch++) {
    const line = `<line data-stitch-line="${stitch}" x1="${fmt(xOf(stitch))}" y1="${fmt(yOf(rowStart))}" x2="${fmt(xOf(stitch))}" y2="${fmt(yOf(rowEnd))}"/>`;
    (stitch % 5 === 0 ? major : minor).push(line);
  }
  for (let boundary = rowStart; boundary <= rowEnd; boundary++) {
    const line = `<line data-row-line="${boundary}" x1="${fmt(xOf(0))}" y1="${fmt(yOf(boundary))}" x2="${fmt(xOf(grid.columns))}" y2="${fmt(yOf(boundary))}"/>`;
    (boundary % 5 === 0 ? major : minor).push(line);
  }
  parts.push(`<clipPath id="${clipId}-outline"><polygon points="${outlinePoints}"/></clipPath>`);
  parts.push(
    `<clipPath id="${clipId}-window"><rect x="0" y="${fmt(top)}" width="${fmt(model.pageWidthIn)}" height="${fmt(Math.max(rowEnd - rowStart, 0) * cellH)}"/></clipPath>`,
  );
  parts.push(
    `<g clip-path="url(#${clipId}-window)">` +
      `<g clip-path="url(#${clipId}-outline)">` +
      `<g class="mitten-ws-grid-minor" stroke="#c8c8c8" stroke-width="0.004">${minor.join("")}</g>` +
      `<g class="mitten-ws-grid-major" stroke="#333333" stroke-width="0.012">${major.join("")}</g>` +
      `</g>` +
      `<polygon class="mitten-ws-outline" points="${outlinePoints}" fill="none" stroke="#000000" stroke-width="0.02"/>` +
      `</g>`,
  );

  for (const mark of grid.marks) {
    const drawn = renderMark(mark, xOf, yOf, grid.columns, grid.rows.length, rowStart, rowEnd);
    if (drawn) parts.push(drawn);
  }
  const right = Math.min(xOf(grid.columns) + 0.08, model.pageWidthIn - 0.03);
  parts.push(alignmentMark(right, yOf(rowStart), rowStart, "start"));
  parts.push(alignmentMark(right, yOf(rowEnd), rowEnd, "end"));
  if (grid.notes.length > 0) {
    parts.push(`<desc>${escapeXml(grid.notes.join(" "))}</desc>`);
  }
  return (
    `<g data-grid="${grid.id}" data-columns="${grid.columns}" data-rows="${grid.rows.length}" ` +
    `data-row-start="${rowStart}" data-row-end="${rowEnd}" ` +
    `data-cell-width-in="${exactIn(cellW)}" data-cell-height-in="${exactIn(cellH)}">` +
    parts.join("") +
    `</g>`
  );
}

function clampBoundary(boundary: number, rowStart: number, rowEnd: number): number {
  return Math.min(rowEnd, Math.max(rowStart, boundary));
}

function renderMark(
  mark: WorksheetMark,
  xOf: (stitch: number) => number,
  yOf: (boundary: number) => number,
  columns: number,
  rowCount: number,
  rowStart: number,
  rowEnd: number,
): string {
  const name = landmarkName(mark);
  const open =
    `<g class="${name ? "mitten-ws-landmark" : "mitten-ws-mark-line"}" data-mark="${escapeXml(mark.id)}" data-label="${escapeXml(mark.label)}">` +
    `<title>${escapeXml(mark.label)}</title>`;
  const close = `</g>`;
  const markTop = Math.max(mark.row, mark.rowEnd);
  const markBottom = Math.min(mark.row, mark.rowEnd);
  if (markTop < rowStart || markBottom > rowEnd) return "";
  const yTop = yOf(clampBoundary(markTop, rowStart, rowEnd));
  const yBottom = yOf(clampBoundary(markBottom, rowStart, rowEnd));
  if (mark.side === "both") {
    const lines = [
      `<line x1="${fmt(xOf(0) - 0.03)}" y1="${fmt(yTop)}" x2="${fmt(xOf(0) - 0.03)}" y2="${fmt(yBottom)}" stroke="#000000" stroke-width="0.016"/>`,
      `<line x1="${fmt(xOf(columns) + 0.03)}" y1="${fmt(yTop)}" x2="${fmt(xOf(columns) + 0.03)}" y2="${fmt(yBottom)}" stroke="#000000" stroke-width="0.016"/>`,
    ];
    if (name) lines.push(labelText(xOf(columns) - 0.06, (yTop + yBottom) / 2, name, "end"));
    return open + lines.join("") + close;
  }
  if (mark.id === "center") {
    const x = (xOf(mark.stitchStart) + xOf(mark.stitchEnd)) / 2;
    return (
      open +
      `<line x1="${fmt(x)}" y1="${fmt(yTop)}" x2="${fmt(x)}" y2="${fmt(yBottom)}" stroke="#000000" stroke-width="0.012" stroke-dasharray="0.05 0.035"/>` +
      close
    );
  }
  if ((mark.side === "left" || mark.side === "right") && mark.row !== mark.rowEnd) {
    const edge = mark.side === "left" ? 0 : columns;
    const x = mark.side === "left" ? xOf(edge) - 0.03 : xOf(edge) + 0.03;
    return (
      open +
      `<line x1="${fmt(x)}" y1="${fmt(yTop)}" x2="${fmt(x)}" y2="${fmt(yBottom)}" stroke="#000000" stroke-width="0.01"/>` +
      close
    );
  }
  const boundary = mark.row;
  if (boundary < rowStart || boundary > rowEnd || boundary < 0 || boundary > rowCount) return "";
  const y = yOf(boundary);
  const x1 = xOf(Math.max(0, Math.min(mark.stitchStart, columns)));
  const x2 = xOf(Math.max(0, Math.min(mark.stitchEnd, columns)));
  const dashed = mark.id === "cuff-boundary" || mark.id === "top-shaping" || mark.id === "center";
  const dash = dashed ? ` stroke-dasharray="0.06 0.04"` : "";
  const weight = name ? "0.02" : "0.01";
  const label = name
    ? labelText(mark.id === "thumb" ? (x1 + x2) / 2 : x1 + 0.28, y - 0.1, name, mark.id === "thumb" ? "middle" : "start")
    : "";
  return (
    open +
    `<line x1="${fmt(x1)}" y1="${fmt(y)}" x2="${fmt(x2)}" y2="${fmt(y)}" stroke="#000000" stroke-width="${weight}"${dash}/>` +
    label +
    close
  );
}

function worksheetPageSvg(
  model: MittenWorksheetModel,
  grid: WorksheetGrid,
  originX: number,
  bottom: number,
  pageNumber: number,
  pageCount: number,
  rowStart = 0,
  rowEnd = grid.rows.length,
): string {
  const thumbWord = model.thumb.rows.some((row) => row.sectionId === "gore") ? "Gored thumb" : "Slotted thumb";
  const title = model.patternName ? `Design Worksheet — ${model.patternName}` : "Design Worksheet";
  const sheetName = grid.id === "thumb" ? "Thumb" : model.mittenSpans.length > 1 ? `Mitten ${pageNumber} of ${model.mittenSpans.length}` : "Mitten";
  const continuation =
    grid.id === "mitten" && rowStart > 0
      ? `Rows ${rowStart + 1}–${rowEnd}, continued. Align row ${rowStart} with the previous sheet.`
      : grid.id === "mitten" && rowEnd < grid.rows.length
        ? `Rows 1–${rowEnd}. Align row ${rowEnd} with the next sheet.`
        : grid.id === "thumb"
          ? "Thumb sheet. Skip this page to print the mitten only."
          : `Rows 1–${rowEnd}.`;
  const header = [
    `${title} · ${model.sizeLabel} · ${thumbWord} · ${sheetName} · Page ${pageNumber} of ${pageCount}`,
    `${model.gaugeLabel} Each cell is one stitch by one row. ${continuation}`,
  ];
  const headerText = header
    .map(
      (line, index) =>
        `<text class="mitten-ws-header" x="0.06" y="${fmt(0.16 + index * 0.16)}" font-size="0.12">${escapeXml(line)}</text>`,
    )
    .join("");
  return (
    `<svg class="mitten-worksheet-svg" width="${fmt(model.pageWidthIn)}in" height="${fmt(model.pageHeightIn)}in" ` +
    `viewBox="0 0 ${fmt(model.pageWidthIn)} ${fmt(model.pageHeightIn)}" ` +
    `data-page="${pageNumber}" data-page-count="${pageCount}" data-orientation="portrait" ` +
    `data-row-start="${rowStart}" data-row-end="${rowEnd}" ` +
    `data-cell-width-in="${exactIn(model.cellWidthIn)}" data-cell-height-in="${exactIn(model.cellHeightIn)}" ` +
    `font-family="Arial, Helvetica, sans-serif" role="img" aria-label="${escapeXml(`${grid.title} design worksheet page ${pageNumber}`)}">` +
    `<rect class="mitten-ws-paper" x="0" y="0" width="${fmt(model.pageWidthIn)}" height="${fmt(model.pageHeightIn)}" fill="#ffffff" stroke="none"/>` +
    headerText +
    renderGrid(model, grid, originX, bottom, rowStart, rowEnd, `${grid.id}-${pageNumber}`) +
    `</svg>`
  );
}

export function buildMittenDesignWorksheetHtml(calc: MittenCalc, meta: MittenWorksheetMeta): string {
  const model = buildMittenWorksheetModel(calc, meta);
  const pageCount = model.mittenSpans.length + 1;
  const pages = [
    ...model.mittenSpans.map((span, index) =>
      worksheetPageSvg(
        model,
        model.mitten,
        model.mittenPlacement.x,
        model.mittenPlacement.bottom,
        index + 1,
        pageCount,
        span.start,
        span.end,
      ),
    ),
    worksheetPageSvg(
      model,
      model.thumb,
      model.thumbPlacement.x,
      model.thumbPlacement.bottom,
      pageCount,
      pageCount,
    ),
  ];
  return (
    `<div class="mitten-design-worksheet__pages" data-design-worksheet data-thumb-style="${calc.thumbStyle}" ` +
    `data-cell-width-in="${exactIn(model.cellWidthIn)}" data-cell-height-in="${exactIn(model.cellHeightIn)}" ` +
    `style="--mitten-ws-w:${fmt(model.pageWidthIn)}in;--mitten-ws-h:${fmt(model.pageHeightIn)}in">` +
    pages.map((svg, index) => `<section class="mitten-worksheet-page" data-worksheet-page="${index + 1}">${svg}</section>`).join("") +
    `</div>`
  );
}

export function printMittenDesignWorksheet(calc: MittenCalc, meta: MittenWorksheetMeta): void {
  const html = buildMittenDesignWorksheetHtml(calc, meta);
  const view = mittenWorksheetSheetSize();
  let root = document.getElementById("mitten-design-worksheet");
  if (!root) {
    root = document.createElement("div");
    root.id = "mitten-design-worksheet";
    root.className = "mitten-design-worksheet";
    document.body.appendChild(root);
  }
  root.style.setProperty("--mitten-ws-w", `${view.widthIn}in`);
  root.style.setProperty("--mitten-ws-h", `${view.heightIn}in`);
  root.innerHTML = html;
  const previousTitle = document.title;
  document.title = meta.patternName ? `${meta.patternName} Design Worksheet` : "Mitten Design Worksheet";
  document.body.classList.add("mitten-worksheet-print");
  const restore = () => {
    document.body.classList.remove("mitten-worksheet-print");
    document.title = previousTitle;
    window.removeEventListener("afterprint", restore);
  };
  window.addEventListener("afterprint", restore);
  window.print();
}

export function mountMittenDesignWorksheetButton(host: ParentNode | null, enabled: boolean): HTMLButtonElement | null {
  if (!(host instanceof HTMLElement)) return null;
  let button = host.querySelector("#mitten-print-worksheet-btn");
  if (!(button instanceof HTMLButtonElement)) {
    button = document.createElement("button");
    button.type = "button";
    button.id = "mitten-print-worksheet-btn";
    button.className = "sleeveless-pattern-print-action no-print";
    button.dataset.testid = "button-print-design-worksheet";
    button.setAttribute("data-testid", "button-print-design-worksheet");
    button.setAttribute("aria-label", "Print Design Worksheet");
    button.innerHTML = `<i class="fas fa-print" aria-hidden="true"></i> Print Design Worksheet`;
    const printBtn = host.querySelector("#print-btn");
    if (printBtn) host.insertBefore(button, printBtn);
    else host.appendChild(button);
  }
  button.disabled = !enabled;
  button.hidden = !enabled;
  button.setAttribute("aria-disabled", enabled ? "false" : "true");
  if (button.dataset.worksheetBound !== "true") {
    button.dataset.worksheetBound = "true";
    button.addEventListener("click", () => {
      const draft = readMittenDraft();
      if (!draft) return;
      const result = calculateMittenPattern(mittenInputFromDraft(draft));
      if (!result.ok) return;
      printMittenDesignWorksheet(result.calc, mittenWorksheetMetaFromDraft(draft));
    });
  }
  return button;
}
