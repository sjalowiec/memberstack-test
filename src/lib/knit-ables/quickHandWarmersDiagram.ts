import { DS_FONT, DS_MUTED } from "../patterns/dropShoulderPatternDiagramSvgShared";
import { stitchesRowsLabelMarkup } from "../patterns/legoBlocks/stitchesRowsDiagramLabel";
import {
  formatHandWarmerRowCounter,
  type HandWarmerInstructions,
  type HandWarmerMeasurements,
} from "./quickHandWarmersMath";

/** Same red the mitten Stitches & Rows markers use. */
export const HAND_WARMER_MARKER_FILL = "#c62828";

const STROKE = "#1a1a1a";
const DIM = "#52682d";
const MARKER_R = 8;
const COUNT_SIZE = 18;
const MEASURE_SIZE = 15;

/** Stable canvas so chip positions are percentages of this box. */
export const HAND_WARMER_DIAGRAM_VIEW = { width: 560, height: 680 } as const;

const BODY_X = 214;
const BODY_Y = 48;
const BODY_W = 132;
const BODY_H = 440;

export type HandWarmerDiagramAnchorId =
  | "hand-circ"
  | "finger-edge"
  | "thumb-start"
  | "thumb-opening";

export type HandWarmerDiagramAnchor = {
  id: HandWarmerDiagramAnchorId;
  /** Percent of the diagram width. */
  x: number;
  /** Percent of the diagram height. */
  y: number;
};

export type HandWarmerDiagram = {
  svg: string;
  anchors: HandWarmerDiagramAnchor[];
};

function fmt(n: number): string {
  return String(Math.round(n * 100) / 100);
}

function percent(n: number, total: number): number {
  return Math.round((n / total) * 1000) / 10;
}

function endCap(x: number, y: number, vertical: boolean): string {
  const half = 5;
  if (vertical) {
    return `<line x1="${fmt(x - half)}" y1="${fmt(y)}" x2="${fmt(x + half)}" y2="${fmt(y)}" stroke="${DIM}" stroke-width="1.4"/>`;
  }
  return `<line x1="${fmt(x)}" y1="${fmt(y - half)}" x2="${fmt(x)}" y2="${fmt(y + half)}" stroke="${DIM}" stroke-width="1.4"/>`;
}

function dimensionLine(x1: number, y1: number, x2: number, y2: number): string {
  const vertical = x1 === x2;
  return (
    `<line x1="${fmt(x1)}" y1="${fmt(y1)}" x2="${fmt(x2)}" y2="${fmt(y2)}" stroke="${DIM}" stroke-width="1.4" fill="none"/>` +
    endCap(x1, y1, vertical) +
    endCap(x2, y2, vertical)
  );
}

/** Keep pair labels apart when the marker rows sit close together. Dots stay on the rows. */
function labelBaselines(lowerY: number, upperY: number): { lower: number; upper: number } {
  const minGap = 22;
  const lower = lowerY + 5;
  const upper = upperY + 5;
  if (lower - upper >= minGap) return { lower, upper };
  const mid = (lower + upper) / 2;
  return { lower: mid + minGap / 2, upper: mid - minGap / 2 };
}

function clamp(n: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, n));
}

/**
 * Marker height as a fraction up from the cast-on edge.
 * With instructions, the dots follow the rounded row counters.
 * Before gauge, they follow the finished measurements.
 */
export function handWarmerMarkerFractions(
  measurements: HandWarmerMeasurements,
  instructions: HandWarmerInstructions | null,
): { lower: number; upper: number } | null {
  if (instructions && instructions.totalRows > 0) {
    return {
      lower: instructions.lowerMarkerRow / instructions.totalRows,
      upper: instructions.upperMarkerRow / instructions.totalRows,
    };
  }
  const length = measurements.fingerEdgeInches;
  const start = measurements.thumbStartInches;
  const opening = measurements.thumbOpeningInches;
  if (!(length > 0) || !(start > 0) || !(opening > 0)) return null;
  return { lower: start / length, upper: (start + opening) / length };
}

function anchor(id: HandWarmerDiagramAnchorId, x: number, y: number): HandWarmerDiagramAnchor {
  return {
    id,
    x: percent(x, HAND_WARMER_DIAGRAM_VIEW.width),
    y: percent(y, HAND_WARMER_DIAGRAM_VIEW.height),
  };
}

/**
 * One flat hand-warmer rectangle. Cast-on is the bottom edge.
 * Measurement chips are HTML positioned from `anchors`. Stitch and row
 * counts appear only after the worksheet has instructions.
 */
export function handWarmerMeasurementDiagram(input: {
  measurements: HandWarmerMeasurements;
  instructions: HandWarmerInstructions | null;
}): HandWarmerDiagram {
  const { width: viewW, height: viewH } = HAND_WARMER_DIAGRAM_VIEW;
  const yTop = BODY_Y;
  const yBottom = BODY_Y + BODY_H;
  const xLeft = BODY_X;
  const xRight = BODY_X + BODY_W;
  const midX = xLeft + BODY_W / 2;
  const fractions = handWarmerMarkerFractions(input.measurements, input.instructions);
  const yForFraction = (fraction: number) => yBottom - clamp(fraction, 0.03, 0.97) * BODY_H;

  let yLower = yForFraction(0.48);
  let yUpper = yForFraction(0.7);
  if (fractions) {
    yLower = yForFraction(fractions.lower);
    yUpper = yForFraction(fractions.upper);
    if (yLower - yUpper < 16) {
      const mid = (yLower + yUpper) / 2;
      yLower = mid + 8;
      yUpper = mid - 8;
    }
  }

  const lengthChipX = 96;
  let lengthChipY = (yTop + yBottom) / 2;
  let startChipY = (yBottom + yLower) / 2;
  const chipGap = 96;
  if (startChipY - lengthChipY < chipGap) {
    const mid = (lengthChipY + startChipY) / 2;
    lengthChipY = mid - chipGap / 2;
    startChipY = mid + chipGap / 2;
  }
  lengthChipY = clamp(lengthChipY, 72, viewH - 120);
  startChipY = clamp(startChipY, lengthChipY + chipGap, viewH - 88);

  const openingMid = (yLower + yUpper) / 2;
  const anchors: HandWarmerDiagramAnchor[] = [
    anchor("hand-circ", midX, yBottom + 102),
    anchor("finger-edge", lengthChipX, lengthChipY),
    anchor("thumb-start", lengthChipX, startChipY),
    anchor("thumb-opening", xRight + 112, openingMid),
  ];

  const instructions = input.instructions;
  const lowerReading = instructions ? formatHandWarmerRowCounter(instructions.lowerMarkerRow) : "";
  const upperReading = instructions ? formatHandWarmerRowCounter(instructions.upperMarkerRow) : "";
  const desc = instructions
    ? `One rectangle. Cast on ${instructions.castOnStitches} stitches. Thumb opening between markers at ${lowerReading} and ${upperReading}. ${instructions.totalRows} knitted rows.`
    : "One rectangle. Cast-on is the bottom edge. The finger edge is the top. Thumb markers show the opening.";

  const marker = (id: string, x: number, y: number) => {
    const row =
      instructions && (id.startsWith("lower") ? instructions.lowerMarkerRow : instructions.upperMarkerRow);
    const rowAttr = row ? ` data-row="${row}"` : "";
    return `<circle data-marker="${id}"${rowAttr} cx="${fmt(x)}" cy="${fmt(y)}" r="${MARKER_R}" fill="${HAND_WARMER_MARKER_FILL}"/>`;
  };

  const labels = labelBaselines(yLower, yUpper);
  const readings =
    instructions
      ? `<text data-marker-label="lower" x="${fmt(xLeft + 16)}" y="${fmt(labels.lower)}" text-anchor="start" fill="${DS_MUTED}" font-family="${DS_FONT}" font-size="15">${lowerReading}</text>` +
        `<text data-marker-label="upper" x="${fmt(xLeft + 16)}" y="${fmt(labels.upper)}" text-anchor="start" fill="${DS_MUTED}" font-family="${DS_FONT}" font-size="15">${upperReading}</text>`
      : "";

  const counts = instructions
    ? `<g data-dimension="total-rows">${stitchesRowsLabelMarkup({
        label: `${instructions.totalRows} rows`,
        x: midX,
        y: 26,
        fill: DS_MUTED,
        countSize: COUNT_SIZE,
        measureSize: MEASURE_SIZE,
        fontFamily: DS_FONT,
        extra: ` data-total-rows="${instructions.totalRows}"`,
      })}</g>` +
      `<g data-dimension="cast-on">${stitchesRowsLabelMarkup({
        label: `${instructions.castOnStitches} sts`,
        x: midX,
        y: yBottom + 40,
        fill: DS_MUTED,
        countSize: COUNT_SIZE,
        measureSize: MEASURE_SIZE,
        fontFamily: DS_FONT,
        extra: ` data-cast-on-stitches="${instructions.castOnStitches}"`,
      })}</g>`
    : "";

  const markers = fractions
    ? `<rect data-thumb-opening-band="true" x="${BODY_X}" y="${fmt(Math.min(yLower, yUpper))}" width="${BODY_W}" height="${fmt(Math.abs(yLower - yUpper))}" fill="${DIM}" fill-opacity="0.12"/>` +
      `<g data-thumb-markers="true">` +
      marker("lower-left", xLeft, yLower) +
      marker("lower-right", xRight, yLower) +
      marker("upper-left", xLeft, yUpper) +
      marker("upper-right", xRight, yUpper) +
      `</g>` +
      readings +
      `<g data-thumb-start="true">${dimensionLine(xLeft - 52, yBottom, xLeft - 52, yLower)}</g>` +
      `<g data-thumb-opening="true" data-mid-y="${fmt(openingMid)}">${dimensionLine(xRight + 22, yLower, xRight + 22, yUpper)}</g>`
    : "";

  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${viewW} ${viewH}" role="img" aria-labelledby="hand-warmer-diagram-title hand-warmer-diagram-desc">` +
    `<title id="hand-warmer-diagram-title">Hand warmer</title>` +
    `<desc id="hand-warmer-diagram-desc">${desc}</desc>` +
    counts +
    `<g data-dimension="finger-edge">${dimensionLine(xLeft - 24, yTop, xLeft - 24, yBottom)}</g>` +
    `<rect data-warmer-body="true" x="${BODY_X}" y="${BODY_Y}" width="${BODY_W}" height="${BODY_H}" fill="#fffdf8" stroke="${STROKE}" stroke-width="1.75"/>` +
    markers +
    `<g data-dimension="hand-circumference">${dimensionLine(xLeft, yBottom + 16, xRight, yBottom + 16)}</g>` +
    `</svg>`;

  return { svg, anchors };
}
