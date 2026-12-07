import { DS_FONT, DS_MUTED } from "../patterns/dropShoulderPatternDiagramSvgShared";
import { stitchesRowsLabelMarkup } from "../patterns/legoBlocks/stitchesRowsDiagramLabel";
import {
  formatHandWarmerRowCounter,
  handWarmerTotalLengthInches,
  sumHandWarmerInches,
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

/**
 * Longest side of the flat piece, in the same units as the viewBox.
 * Width and length share this scale, so equal measurements draw equal lengths.
 */
const PIECE_LONGEST = 300;
/** Room for the overlaid chips beside the piece. */
const OVERLAY_GUTTER = 214;
/** Room for the dimension lines when the chips are stacked under the drawing. */
const COMPACT_GUTTER = 78;
const TOP_PAD = 52;

export type HandWarmerDiagramAnchorId =
  | "hand-circ"
  | "total-length"
  | "thumb-start"
  | "thumb-opening"
  | "finger-top";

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
 * The dots follow the finished measurements so they share the drawing scale.
 * Row-counter labels are added separately once instructions exist.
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
  const length = handWarmerTotalLengthInches(measurements);
  const start = measurements.thumbStartInches;
  const throughOpening = sumHandWarmerInches([start, measurements.thumbOpeningInches]);
  if (!(length > 0) || !(start > 0) || !(measurements.thumbOpeningInches > 0) || !(measurements.fingerTopInches > 0)) {
    return null;
  }
  return { lower: start / length, upper: throughOpening / length };
}

function anchor(
  id: HandWarmerDiagramAnchorId,
  x: number,
  y: number,
  viewW: number,
  viewH: number,
): HandWarmerDiagramAnchor {
  return { id, x: percent(x, viewW), y: percent(y, viewH) };
}

function positiveLength(value: number, other: number): number {
  if (value > 0) return value;
  if (other > 0) return other;
  return 7;
}

/**
 * One flat hand-warmer rectangle. Cast-on is the bottom edge.
 * Width and length use one scale, taken from the finished measurements,
 * before and after gauge is entered. Measurement chips are HTML positioned
 * from `anchors`. Stitch and row counts appear only after instructions exist.
 */
export function handWarmerMeasurementDiagram(input: {
  measurements: HandWarmerMeasurements;
  instructions: HandWarmerInstructions | null;
  /** When false, the chips are stacked under the drawing, so the piece can fill the width. */
  chipRoom?: boolean;
}): HandWarmerDiagram {
  const chipRoom = input.chipRoom !== false;
  const sideGutter = chipRoom ? OVERLAY_GUTTER : COMPACT_GUTTER;
  const totalInches = handWarmerTotalLengthInches(input.measurements);
  const widthIn = positiveLength(input.measurements.handCircumferenceInches, totalInches);
  const lengthIn = positiveLength(totalInches, input.measurements.handCircumferenceInches);
  const scale = PIECE_LONGEST / Math.max(widthIn, lengthIn);
  const bodyW = widthIn * scale;
  const bodyH = lengthIn * scale;
  const xLeft = sideGutter;
  const yTop = TOP_PAD;
  const xRight = xLeft + bodyW;
  const yBottom = yTop + bodyH;
  const midX = xLeft + bodyW / 2;
  const fractions = handWarmerMarkerFractions(input.measurements, null);
  const yForFraction = (fraction: number) => yBottom - clamp(fraction, 0, 1) * bodyH;
  const yLower = fractions ? yForFraction(fractions.lower) : yForFraction(0.48);
  const yUpper = fractions ? yForFraction(fractions.upper) : yForFraction(0.7);

  const loopRy = clamp(Math.min(22, bodyH * 0.22, bodyW * 0.18), 12, 22);
  const loopRx = bodyW / 2 + 18;
  const widthLineY = yBottom + loopRy + 16;
  const lengthChipX = chipRoom ? 96 : sideGutter / 2;
  let lengthChipY = (yTop + yBottom) / 2;
  let startChipY = (yBottom + yLower) / 2;
  const chipGap = 92;
  if (Math.abs(startChipY - lengthChipY) < chipGap) {
    const mid = (lengthChipY + startChipY) / 2;
    lengthChipY = mid - chipGap / 2;
    startChipY = mid + chipGap / 2;
  }
  const openingMid = (yLower + yUpper) / 2;
  let topChipY = (yTop + yUpper) / 2;
  let openingChipY = openingMid;
  if (Math.abs(openingChipY - topChipY) < chipGap) {
    const mid = (topChipY + openingChipY) / 2;
    if (topChipY <= openingChipY) {
      topChipY = mid - chipGap / 2;
      openingChipY = mid + chipGap / 2;
    } else {
      openingChipY = mid - chipGap / 2;
      topChipY = mid + chipGap / 2;
    }
  }
  const openingChipX = chipRoom ? xRight + 118 : xRight + 46;
  const fingerTopLineX = xRight + (chipRoom ? 58 : 48);
  const circChipY = chipRoom ? widthLineY + 72 : widthLineY + 8;
  const viewW = Math.max(openingChipX + (chipRoom ? 108 : 36), fingerTopLineX + 16, xRight + sideGutter);
  const viewH = chipRoom ? circChipY + 58 : widthLineY + 36;
  lengthChipY = clamp(lengthChipY, 70, viewH - 150);
  startChipY = clamp(startChipY, lengthChipY + chipGap, viewH - 90);
  topChipY = clamp(topChipY, 36, viewH - 80);
  openingChipY = clamp(openingChipY, topChipY + 48, viewH - 36);

  const anchors: HandWarmerDiagramAnchor[] = [
    anchor("hand-circ", midX, circChipY, viewW, viewH),
    anchor("total-length", lengthChipX, lengthChipY, viewW, viewH),
    anchor("thumb-start", lengthChipX, startChipY, viewW, viewH),
    anchor("thumb-opening", openingChipX, openingChipY, viewW, viewH),
    anchor("finger-top", openingChipX, topChipY, viewW, viewH),
  ];

  const instructions = input.instructions;
  const lowerReading = instructions ? formatHandWarmerRowCounter(instructions.lowerMarkerRow) : "";
  const upperReading = instructions ? formatHandWarmerRowCounter(instructions.upperMarkerRow) : "";
  const desc = instructions
    ? `One rectangle drawn to the finished measurements. The loop around the cast-on edge is the finished hand circumference. Cast on ${instructions.castOnStitches} stitches. Thumb opening between markers at ${lowerReading} and ${upperReading}. ${instructions.totalRows} knitted rows.`
    : "One rectangle drawn to the finished measurements. The loop around the cast-on edge is the finished hand circumference, the full measurement around the hand. Thumb markers show the opening.";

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
        y: widthLineY + 28,
        fill: DS_MUTED,
        countSize: COUNT_SIZE,
        measureSize: MEASURE_SIZE,
        fontFamily: DS_FONT,
        extra: ` data-cast-on-stitches="${instructions.castOnStitches}"`,
      })}</g>`
    : "";

  const markers = fractions
    ? `<rect data-thumb-opening-band="true" x="${fmt(xLeft)}" y="${fmt(Math.min(yLower, yUpper))}" width="${fmt(bodyW)}" height="${fmt(Math.abs(yLower - yUpper))}" fill="${DIM}" fill-opacity="0.12"/>` +
      `<g data-thumb-markers="true">` +
      marker("lower-left", xLeft, yLower) +
      marker("lower-right", xRight, yLower) +
      marker("upper-left", xLeft, yUpper) +
      marker("upper-right", xRight, yUpper) +
      `</g>` +
      readings +
      `<g data-thumb-start="true">${dimensionLine(xLeft - 58, yBottom, xLeft - 58, yLower)}</g>` +
      `<g data-thumb-opening="true" data-mid-y="${fmt(openingMid)}">${dimensionLine(xRight + 28, yLower, xRight + 28, yUpper)}</g>` +
      `<g data-finger-top="true">${dimensionLine(fingerTopLineX, yTop, fingerTopLineX, yUpper)}</g>`
    : "";

  const cuffLoop =
    `<ellipse data-cuff-loop="true" cx="${fmt(midX)}" cy="${fmt(yBottom)}" rx="${fmt(loopRx)}" ry="${fmt(loopRy)}" fill="none" stroke="${DIM}" stroke-width="1.75"/>`;

  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${fmt(viewW)} ${fmt(viewH)}" preserveAspectRatio="xMidYMid meet" role="img" aria-labelledby="hand-warmer-diagram-title hand-warmer-diagram-desc">` +
    `<title id="hand-warmer-diagram-title">Hand warmer</title>` +
    `<desc id="hand-warmer-diagram-desc">${desc}</desc>` +
    counts +
    `<g data-dimension="total-length">${dimensionLine(xLeft - 28, yTop, xLeft - 28, yBottom)}</g>` +
    `<rect data-warmer-body="true" x="${fmt(xLeft)}" y="${fmt(yTop)}" width="${fmt(bodyW)}" height="${fmt(bodyH)}" fill="#fffdf8" stroke="${STROKE}" stroke-width="1.75"/>` +
    `<g data-dimension="hand-circumference">${cuffLoop}${dimensionLine(xLeft, widthLineY, xRight, widthLineY)}</g>` +
    markers +
    `</svg>`;

  return { svg, anchors };
}
