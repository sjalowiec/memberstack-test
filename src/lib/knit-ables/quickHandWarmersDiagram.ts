import { DS_FONT, DS_MUTED } from "../patterns/dropShoulderPatternDiagramSvgShared";
import { stitchesRowsLabelMarkup } from "../patterns/legoBlocks/stitchesRowsDiagramLabel";
import { MITTEN_STITCH_MARKER_FILL } from "../patterns/mitten/mittenDiagramSvg";
import {
  formatHandWarmerRowCounter,
  type HandWarmerInstructions,
} from "./quickHandWarmersMath";

const STROKE = "#1a1a1a";
const DIM = "#52682d";
const MARKER_R = 8;
const COUNT_SIZE = 18;
const MEASURE_SIZE = 15;

const BODY_X = 96;
const BODY_Y = 48;
const BODY_WIDTH = 168;
const BODY_HEIGHT = 268;

function fmt(n: number): string {
  return String(Math.round(n * 100) / 100);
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
  const lower = lowerY + 6;
  const upper = upperY + 6;
  if (lower - upper >= minGap) return { lower, upper };
  const mid = (lower + upper) / 2;
  return { lower: mid + minGap / 2, upper: mid - minGap / 2 };
}

/**
 * One flat hand-warmer rectangle in the mitten Stitches & Rows style.
 * Cast-on is the bottom edge. Marker dots sit on the side edges at
 * lowerMarkerRow / totalRows and upperMarkerRow / totalRows up from that edge.
 */
export function handWarmerStitchesRowsSvg(instructions: HandWarmerInstructions): string {
  const total = Math.max(instructions.totalRows, 1);
  const yTop = BODY_Y;
  const yBottom = BODY_Y + BODY_HEIGHT;
  const xLeft = BODY_X;
  const xRight = BODY_X + BODY_WIDTH;
  const midX = xLeft + BODY_WIDTH / 2;
  const yForRow = (row: number) => yBottom - (row / total) * BODY_HEIGHT;
  const yLower = yForRow(instructions.lowerMarkerRow);
  const yUpper = yForRow(instructions.upperMarkerRow);
  const bandTop = Math.min(yLower, yUpper);
  const bandHeight = Math.abs(yLower - yUpper);
  const labels = labelBaselines(yLower, yUpper);
  const lowerReading = formatHandWarmerRowCounter(instructions.lowerMarkerRow);
  const upperReading = formatHandWarmerRowCounter(instructions.upperMarkerRow);
  const openingMid = (yLower + yUpper) / 2;
  const labelInside = bandHeight >= 28;
  const viewWidth = labelInside ? 320 : 460;

  const castOnLabel = stitchesRowsLabelMarkup({
    label: `${instructions.castOnStitches} sts`,
    x: midX,
    y: yBottom + 42,
    fill: DS_MUTED,
    countSize: COUNT_SIZE,
    measureSize: MEASURE_SIZE,
    fontFamily: DS_FONT,
    extra: ` data-cast-on-stitches="${instructions.castOnStitches}"`,
  });
  const totalRowsLabel = stitchesRowsLabelMarkup({
    label: `${instructions.totalRows} rows`,
    x: midX,
    y: 22,
    fill: DS_MUTED,
    countSize: COUNT_SIZE,
    measureSize: MEASURE_SIZE,
    fontFamily: DS_FONT,
    extra: ` data-total-rows="${instructions.totalRows}"`,
  });

  const marker = (id: string, x: number, y: number, row: number) =>
    `<circle data-marker="${id}" data-row="${row}" cx="${fmt(x)}" cy="${fmt(y)}" r="${MARKER_R}" fill="${MITTEN_STITCH_MARKER_FILL}"/>`;

  const reading = (id: string, y: number, text: string) =>
    `<text data-marker-label="${id}" x="82" y="${fmt(y)}" text-anchor="end" fill="${DS_MUTED}" font-family="${DS_FONT}" font-size="17">${text}</text>`;

  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${viewWidth} 400" role="img" aria-labelledby="hand-warmer-diagram-title hand-warmer-diagram-desc">` +
    `<title id="hand-warmer-diagram-title">Stitches and Rows</title>` +
    `<desc id="hand-warmer-diagram-desc">One rectangle. Cast on ${instructions.castOnStitches} stitches. Markers at ${lowerReading} and ${upperReading}. ${instructions.totalRows} knitted rows. Thumb opening between the markers.</desc>` +
    `<g data-dimension="total-rows">${dimensionLine(xLeft, yTop - 14, xRight, yTop - 14)}${totalRowsLabel}</g>` +
    `<rect data-warmer-body="true" x="${BODY_X}" y="${BODY_Y}" width="${BODY_WIDTH}" height="${BODY_HEIGHT}" fill="#fffdf8" stroke="${STROKE}" stroke-width="1.75"/>` +
    `<rect data-thumb-opening-band="true" x="${BODY_X}" y="${fmt(bandTop)}" width="${BODY_WIDTH}" height="${fmt(bandHeight)}" fill="${DIM}" fill-opacity="0.12"/>` +
    `<g data-thumb-markers="true">` +
    marker("lower-left", xLeft, yLower, instructions.lowerMarkerRow) +
    marker("lower-right", xRight, yLower, instructions.lowerMarkerRow) +
    marker("upper-left", xLeft, yUpper, instructions.upperMarkerRow) +
    marker("upper-right", xRight, yUpper, instructions.upperMarkerRow) +
    `</g>` +
    reading("lower", labels.lower, lowerReading) +
    reading("upper", labels.upper, upperReading) +
    `<g data-thumb-opening="true">` +
    dimensionLine(xRight + 16, yLower, xRight + 16, yUpper) +
    `<text data-thumb-opening-label="true" x="${labelInside ? midX : xRight + 28}" y="${fmt(openingMid + 6)}" text-anchor="${labelInside ? "middle" : "start"}" fill="${DS_MUTED}" font-family="${DS_FONT}" font-size="17">Thumb opening</text>` +
    `</g>` +
    `<g data-dimension="cast-on">${dimensionLine(xLeft, yBottom + 16, xRight, yBottom + 16)}${castOnLabel}</g>` +
    `</svg>`
  );
}
