/**
 * Generated Stitches & Rows SVG for Sleeveless Front.
 * Pullover: straight or A-line. Cardigan: straight or A-line left Front.
 *
 * Consumes {@link SleevelessFrontStsRowsDiagramModel} only — no pattern math,
 * no Japanese notation, no Illustrator geometry.
 */

import {
  placeCrossShoulderAboveNeck,
  placeSplitShoulderLabels,
  shoulderSpanCaption,
} from "./legoBlocks/crossShoulderMeasurement";
import type { MeasurementDisplayUnit } from "./patternMeasurementDisplayUnit";
import {
  castOnEdgeDiagramLabel,
  formatKnittedCountMeasurement,
  formatPatternDiagramMeasurement,
  parseStitchesRowsDiagramLabel,
  stitchesRowsDiagramLabel,
} from "./patternStitchesRowsDiagramLabel";
import {
  cardiganRoundNecklineCubic,
  cardiganRoundNecklineCubicD,
  cardiganRoundNecklineCurveD,
} from "./sleevelessFrontCardiganRoundNeckCurve";
import {
  buildSleevelessFrontGarmentFrame,
  isSleevelessFrontCardiganModel,
  SLEEVELESS_FRONT_GARMENT_VB_H,
  SLEEVELESS_FRONT_GARMENT_VB_W,
  sleevelessFrontArmholePoints,
  sleevelessFrontArmholeSilhouetteCommands,
  sleevelessFrontBodySidePoints,
  sleevelessFrontRightBodyOutlineXAtY,
  sleevelessFrontGarmentFmtNum,
  sleevelessFrontPolylineD,
  sleevelessFrontYAtRc,
  usesSleevelessFrontAlineBodySilhouette,
  SLEEVELESS_FRONT_STS_ROWS_VIEWBOX,
  SLEEVELESS_FRONT_STS_ROWS_VISUAL,
  type SleevelessFrontGarmentFrame,
  type SleevelessFrontGarmentPt,
  type SleevelessFrontGarmentYBand,
} from "./sleevelessFrontGarmentGeometry";
import {
  buildSleevelessFrontStsRowsDiagramModel,
  isSleevelessFrontStsRowsVNeckline,
  type SleevelessFrontStsRowsDiagramModel,
} from "./sleevelessFrontStsRowsDiagramModel";
import type { SleevelessBackPatternResult } from "./sleevelessPatternOutput";
import {
  expandViewBoxForLabelInk,
  placeVerticalMeasurementLabel,
  verticalArrowClearOfInk,
  type VerticalMeasurementLabelPlacement,
} from "./legoBlocks/verticalMeasurementLabel";
import {
  drawSetInOverviewHemBand,
  outlineXAtY,
} from "./setInSleeve/setInSleeveDiagramPresentation";

const VB_W = SLEEVELESS_FRONT_GARMENT_VB_W;
const VB_H = SLEEVELESS_FRONT_GARMENT_VB_H;

export { SLEEVELESS_FRONT_STS_ROWS_VIEWBOX, SLEEVELESS_FRONT_STS_ROWS_VISUAL };

const STROKE = "#1a1a1a";
const FILL = "#f4f6f1";
const MUTED = "#4b5563";
const ARROW = "#52682d";
const FONT = "Poppins, system-ui, Arial, sans-serif";
const FS_STITCH = 22;
const FS_SECONDARY = 18;
const LINE_GAP = 32;

type YBand = SleevelessFrontGarmentYBand;
type Pt = SleevelessFrontGarmentPt;
type Frame = SleevelessFrontGarmentFrame;

function escapeXml(text: string): string {
  return String(text ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

const fmtNum = sleevelessFrontGarmentFmtNum;
const polylineD = sleevelessFrontPolylineD;
const yAtRc = sleevelessFrontYAtRc;
const isCardiganFrontModel = isSleevelessFrontCardiganModel;

function textFont(size: number, weight?: number): string {
  const w = weight != null ? ` font-weight="${weight}"` : "";
  return `font-family="${FONT}" font-size="${size}"${w}`;
}

function isSupportedModel(model: SleevelessFrontStsRowsDiagramModel): boolean {
  if (model.piece !== "front") return false;
  if (model.neckline.style !== "v-neck" && model.neckline.style !== "round") return false;
  if (isCardiganFrontModel(model)) {
    if (model.bodyShape === "straight") return model.bodyShaping.direction === "straight";
    return model.bodyShape === "aline";
  }
  if (model.garmentStyle !== "pullover") return false;
  if (model.bodyShape === "straight") return model.bodyShaping.direction === "straight";
  return model.bodyShape === "aline";
}

const usesAlineBodySilhouette = usesSleevelessFrontAlineBodySilhouette;
const buildFrame = buildSleevelessFrontGarmentFrame;

function countLines(
  count: number,
  kind: "sts" | "rows",
  inches: number | undefined,
  unit: MeasurementDisplayUnit,
  extra: string,
): { text: string; extra?: string }[] {
  const label = stitchesRowsDiagramLabel(count, kind, formatPatternDiagramMeasurement(inches, unit));
  return [
    { text: label.count, extra },
    ...(label.measure ? [{ text: label.measure }] : []),
  ];
}

function knittedLines(
  count: number,
  kind: "sts" | "rows",
  perUnit: number | undefined,
  unit: MeasurementDisplayUnit,
  extra: string,
): { text: string; extra?: string }[] {
  const label = stitchesRowsDiagramLabel(count, kind, formatKnittedCountMeasurement(count, perUnit, unit));
  return [
    { text: label.count, extra },
    ...(label.measure ? [{ text: label.measure }] : []),
  ];
}

function castOnLines(stitches: number, stitchesPerInch: number, unit: MeasurementDisplayUnit, extra: string) {
  const label = parseStitchesRowsDiagramLabel(castOnEdgeDiagramLabel(stitches, stitchesPerInch, unit));
  return [
    { text: label.count, extra },
    ...(label.measure ? [{ text: label.measure }] : []),
  ];
}

/** Puts the stitch count and knitted width below the cast-on edge, inside the viewBox. */
function castOnPlacement(bottomY: number, lineCount: number): { arrowY: number; labelY: number } {
  const viewBottom = SLEEVELESS_FRONT_STS_ROWS_VIEWBOX.height;
  const arrowY = bottomY + 16;
  const half = labelBlockHalfHeight(lineCount);
  const preferred = arrowY + 14 + half;
  const maxY = viewBottom - 12 - half;
  return { arrowY, labelY: Math.min(maxY, preferred) };
}

function arrowHead(x: number, y: number, dir: "up" | "down" | "left" | "right"): string {
  const s = 4;
  if (dir === "up") {
    return `<polygon points="${fmtNum(x)},${fmtNum(y)} ${fmtNum(x - s)},${fmtNum(y + s * 1.6)} ${fmtNum(x + s)},${fmtNum(y + s * 1.6)}" fill="${ARROW}"/>`;
  }
  if (dir === "down") {
    return `<polygon points="${fmtNum(x)},${fmtNum(y)} ${fmtNum(x - s)},${fmtNum(y - s * 1.6)} ${fmtNum(x + s)},${fmtNum(y - s * 1.6)}" fill="${ARROW}"/>`;
  }
  if (dir === "left") {
    return `<polygon points="${fmtNum(x)},${fmtNum(y)} ${fmtNum(x + s * 1.6)},${fmtNum(y - s)} ${fmtNum(x + s * 1.6)},${fmtNum(y + s)}" fill="${ARROW}"/>`;
  }
  return `<polygon points="${fmtNum(x)},${fmtNum(y)} ${fmtNum(x - s * 1.6)},${fmtNum(y - s)} ${fmtNum(x - s * 1.6)},${fmtNum(y + s)}" fill="${ARROW}"/>`;
}

function measurementTexts(
  lines: readonly { text: string; extra?: string }[],
  x: number,
  y: number,
  role: string,
  measure: string,
  anchor: "middle" | "start" | "end",
  lineGap = LINE_GAP,
  labelSize?: number,
): string {
  return lines
    .map((line, i) => {
      const size = labelSize ?? (i === 0 ? FS_STITCH : FS_SECONDARY);
      const dy = (i - (lines.length - 1) / 2) * lineGap;
      return `<text data-role="${role}" data-measure="${measure}" x="${fmtNum(x)}" y="${fmtNum(y + dy)}" text-anchor="${anchor}" dominant-baseline="middle" fill="${MUTED}" ${textFont(size)}${line.extra ?? ""}>${escapeXml(line.text)}</text>`;
    })
    .join("");
}

function labelBlockHalfHeight(lineCount: number, lineGap = LINE_GAP): number {
  if (lineCount <= 0) return 0;
  return ((lineCount - 1) / 2) * lineGap + FS_STITCH / 2;
}

function verticalArrow(
  x: number,
  y1: number,
  y2: number,
  labelX: number,
  role: string,
  measure: string,
  lines: readonly { text: string; extra?: string }[],
  anchor: "middle" | "start" | "end" = "middle",
  options?: { lineGap?: number; labelY?: number },
): string {
  const top = Math.min(y1, y2);
  const bot = Math.max(y1, y2);
  const midY = options?.labelY ?? (top + bot) / 2;
  const lineGap = options?.lineGap ?? LINE_GAP;
  return [
    `<g data-role="${role}" data-measure="${measure}">`,
    `<line x1="${fmtNum(x)}" y1="${fmtNum(top)}" x2="${fmtNum(x)}" y2="${fmtNum(bot)}" stroke="${ARROW}" stroke-width="1.5" fill="none"/>`,
    arrowHead(x, top, "up"),
    arrowHead(x, bot, "down"),
    measurementTexts(lines, labelX, midY, role, measure, anchor, lineGap),
    `</g>`,
  ].join("");
}

function labelTextWidth(text: string, fontSize: number): number {
  return Math.max(fontSize, text.length * fontSize * 0.56);
}

/** Right edge of the front silhouette at a garment Y. */
function rightGarmentEdgeX(frame: Frame, y: number, tapered: boolean): number {
  if (y >= frame.armholeStartY - 0.5) return sleevelessFrontRightBodyOutlineXAtY(frame, y, tapered);
  if (y <= frame.shoulderY) {
    const span = frame.shoulderY - frame.neckCornerY;
    const t = span > 0 ? Math.max(0, Math.min(1, (frame.shoulderY - y) / span)) : 0;
    return frame.afterRight + t * (frame.neckRight - frame.afterRight);
  }
  const pts = sleevelessFrontArmholePoints(frame, "right");
  for (let i = 0; i < pts.length - 1; i += 1) {
    const a = pts[i]!;
    const b = pts[i + 1]!;
    const y1 = Math.min(a.y, b.y);
    const y2 = Math.max(a.y, b.y);
    if (y < y1 - 0.01 || y > y2 + 0.01) continue;
    const span = b.y - a.y;
    const t = span !== 0 ? (y - a.y) / span : 0;
    return a.x + t * (b.x - a.x);
  }
  return Math.max(frame.afterRight, frame.right);
}

function horizontalArrow(
  y: number,
  x1: number,
  x2: number,
  labelY: number,
  role: string,
  measure: string,
  lines: readonly { text: string; extra?: string }[],
  options?: {
    labelX?: number;
    labelAnchor?: "middle" | "start" | "end";
    labelSize?: number;
    lineGap?: number;
    endTicks?: boolean;
  },
): string {
  const left = Math.min(x1, x2);
  const right = Math.max(x1, x2);
  const midX = options?.labelX ?? (left + right) / 2;
  const anchor = options?.labelAnchor ?? "middle";
  const ends = options?.endTicks
    ? `<line x1="${fmtNum(left)}" y1="${fmtNum(y - 2)}" x2="${fmtNum(left)}" y2="${fmtNum(y + 2)}" stroke="${ARROW}" stroke-width="1.5"/><line x1="${fmtNum(right)}" y1="${fmtNum(y - 2)}" x2="${fmtNum(right)}" y2="${fmtNum(y + 2)}" stroke="${ARROW}" stroke-width="1.5"/>`
    : `${arrowHead(left, y, "left")}${arrowHead(right, y, "right")}`;
  return [
    `<g data-role="${role}" data-measure="${measure}">`,
    `<line x1="${fmtNum(left)}" y1="${fmtNum(y)}" x2="${fmtNum(right)}" y2="${fmtNum(y)}" stroke="${ARROW}" stroke-width="1.5" fill="none"/>`,
    ends,
    measurementTexts(lines, midX, labelY, role, measure, anchor, options?.lineGap ?? LINE_GAP, options?.labelSize),
    `</g>`,
  ].join("");
}

function roundNecklineCurveD(frame: Frame): string {
  return [
    `M ${fmtNum(frame.neckLeft)} ${fmtNum(frame.neckCornerY)}`,
    `C ${fmtNum(frame.neckLeft)} ${fmtNum(frame.neckStartY)} ${fmtNum(frame.cx)} ${fmtNum(frame.neckStartY)} ${fmtNum(frame.cx)} ${fmtNum(frame.neckStartY)}`,
    `C ${fmtNum(frame.cx)} ${fmtNum(frame.neckStartY)} ${fmtNum(frame.neckRight)} ${fmtNum(frame.neckStartY)} ${fmtNum(frame.neckRight)} ${fmtNum(frame.neckCornerY)}`,
  ].join(" ");
}

function cardiganRoundCubicD(frame: Frame): string {
  return cardiganRoundNecklineCubicD(cardiganRoundNecklineCubic(frame), fmtNum);
}

function cardiganRoundCurveD(frame: Frame): string {
  return cardiganRoundNecklineCurveD(frame, fmtNum);
}

const bodySidePoints = sleevelessFrontBodySidePoints;

function drawCardiganSilhouette(
  frame: Frame,
  neckStyle: "v-neck" | "round",
  tapered: boolean,
): string {
  const leftBody: Pt[] = [
    { x: frame.left, y: frame.bottomY },
    { x: frame.left, y: frame.neckStartY },
  ];
  const rightBody = bodySidePoints(frame, "right", tapered);
  const rightArmhole = sleevelessFrontArmholePoints(frame, "right");
  const rightShoulder: Pt[] = [
    { x: frame.afterRight, y: frame.shoulderY },
    { x: frame.neckRight, y: frame.neckCornerY },
  ];
  const vNeckline: Pt[] = [
    { x: frame.neckLeft, y: frame.neckStartY },
    { x: frame.neckRight, y: frame.neckCornerY },
  ];
  const necklineD = neckStyle === "round" ? cardiganRoundCurveD(frame) : polylineD(vNeckline);
  const neckOpening =
    neckStyle === "round"
      ? [cardiganRoundCubicD(frame)]
      : [`L ${fmtNum(frame.neckRight)} ${fmtNum(frame.neckCornerY)}`];
  const rightDown = [...rightBody].reverse();
  const rightClose =
    rightDown[0] &&
    Math.abs(rightDown[0].x - frame.right) < 0.05 &&
    Math.abs(rightDown[0].y - frame.armholeStartY) < 0.05
      ? rightDown.slice(1)
      : rightDown;
  const silhouette = [
    `M ${fmtNum(frame.left)} ${fmtNum(frame.bottomY)}`,
    `L ${fmtNum(frame.left)} ${fmtNum(frame.neckStartY)}`,
    ...neckOpening,
    ...sleevelessFrontArmholeSilhouetteCommands(frame, "right"),
    `L ${fmtNum(frame.right)} ${fmtNum(frame.armholeStartY)}`,
    ...rightClose.map((p) => `L ${fmtNum(p.x)} ${fmtNum(p.y)}`),
    "Z",
  ].join(" ");

  return [
    `<path data-role="body-outline" class="sleeveless-front-sts-rows__body" d="${silhouette}" fill="${FILL}" stroke="${STROKE}" stroke-width="1.6" stroke-linejoin="round"/>`,
    `<path data-role="center-front-edge" d="${polylineD(leftBody)}" fill="none" stroke="none"/>`,
    `<path data-role="left-body-path" d="${polylineD(leftBody)}" fill="none" stroke="none"/>`,
    `<path data-role="right-body-path" d="${polylineD(rightBody)}" fill="none" stroke="none"/>`,
    `<path data-role="armhole-outline" data-side="right" d="${polylineD(rightArmhole)}" fill="none" stroke="none"/>`,
    `<path data-role="neckline-outline"${neckStyle === "round" ? ' data-contour="one-sided-scoop"' : ""} d="${necklineD}" fill="none" stroke="none"/>`,
    `<path data-role="shoulder-outline" data-side="right" data-contour="slope" d="${polylineD(rightShoulder)}" fill="none" stroke="none"/>`,
  ].join("");
}

function drawSilhouette(frame: Frame, neckStyle: "v-neck" | "round", tapered: boolean): string {
  const leftBody = bodySidePoints(frame, "left", tapered);
  const rightBody = bodySidePoints(frame, "right", tapered);
  const leftShoulder: Pt[] = [
    { x: frame.afterLeft, y: frame.shoulderY },
    { x: frame.neckLeft, y: frame.neckCornerY },
  ];
  const rightShoulder: Pt[] = [
    { x: frame.afterRight, y: frame.shoulderY },
    { x: frame.neckRight, y: frame.neckCornerY },
  ];
  const leftArmhole = sleevelessFrontArmholePoints(frame, "left");
  const rightArmhole = sleevelessFrontArmholePoints(frame, "right");
  const vNeckline: Pt[] = [
    { x: frame.neckLeft, y: frame.neckCornerY },
    { x: frame.cx, y: frame.neckStartY },
    { x: frame.neckRight, y: frame.neckCornerY },
  ];
  const necklineD = neckStyle === "round" ? roundNecklineCurveD(frame) : polylineD(vNeckline);
  const neckOpening =
    neckStyle === "round"
      ? [
          `L ${fmtNum(frame.neckLeft)} ${fmtNum(frame.neckCornerY)}`,
          `C ${fmtNum(frame.neckLeft)} ${fmtNum(frame.neckStartY)} ${fmtNum(frame.cx)} ${fmtNum(frame.neckStartY)} ${fmtNum(frame.cx)} ${fmtNum(frame.neckStartY)}`,
          `C ${fmtNum(frame.cx)} ${fmtNum(frame.neckStartY)} ${fmtNum(frame.neckRight)} ${fmtNum(frame.neckStartY)} ${fmtNum(frame.neckRight)} ${fmtNum(frame.neckCornerY)}`,
        ]
      : [
          `L ${fmtNum(frame.neckLeft)} ${fmtNum(frame.neckCornerY)}`,
          `L ${fmtNum(frame.cx)} ${fmtNum(frame.neckStartY)}`,
          `L ${fmtNum(frame.neckRight)} ${fmtNum(frame.neckCornerY)}`,
        ];

  const upperBody = [
    ...sleevelessFrontArmholeSilhouetteCommands(frame, "left"),
    ...neckOpening,
    ...sleevelessFrontArmholeSilhouetteCommands(frame, "right"),
  ];
  const silhouette = tapered
    ? [
        polylineD(leftBody),
        ...upperBody,
        ...[...rightBody].reverse().map((p) => `L ${fmtNum(p.x)} ${fmtNum(p.y)}`),
        "Z",
      ].join(" ")
    : [
        `M ${fmtNum(frame.left)} ${fmtNum(frame.bottomY)}`,
        `L ${fmtNum(frame.left)} ${fmtNum(frame.armholeStartY)}`,
        ...upperBody,
        `L ${fmtNum(frame.right)} ${fmtNum(frame.armholeStartY)}`,
        `L ${fmtNum(frame.right)} ${fmtNum(frame.bottomY)}`,
        "Z",
      ].join(" ");

  return [
    `<path data-role="body-outline" class="sleeveless-front-sts-rows__body" d="${silhouette}" fill="${FILL}" stroke="${STROKE}" stroke-width="1.6" stroke-linejoin="round"/>`,
    `<path data-role="left-body-path" d="${polylineD(leftBody)}" fill="none" stroke="none"/>`,
    `<path data-role="right-body-path" d="${polylineD(rightBody)}" fill="none" stroke="none"/>`,
    `<path data-role="armhole-outline" data-side="left" d="${polylineD(leftArmhole)}" fill="none" stroke="none"/>`,
    `<path data-role="armhole-outline" data-side="right" d="${polylineD(rightArmhole)}" fill="none" stroke="none"/>`,
    `<path data-role="neckline-outline" d="${necklineD}" fill="none" stroke="none"/>`,
    `<path data-role="shoulder-outline" data-side="left" data-contour="slope" d="${polylineD(leftShoulder)}" fill="none" stroke="none"/>`,
    `<path data-role="shoulder-outline" data-side="right" data-contour="slope" d="${polylineD(rightShoulder)}" fill="none" stroke="none"/>`,
  ].join("");
}

function drawMeasurements(
  model: SleevelessFrontStsRowsDiagramModel,
  frame: Frame,
): { markup: string; labelInk: VerticalMeasurementLabelPlacement[] } {
  const unit = model.finished.unit;
  const finished = model.finished;
  // Arrow positions stay with this renderer. Labels sit one shared gap
  // from those arrows, on the side chosen here.
  const preferredTotalX = Math.max(40, frame.left - 24);
  const hemArrowX = Math.max(preferredTotalX + 12, frame.left - 10);
  const hemLineGap = 32;
  const canvasRight = SLEEVELESS_FRONT_STS_ROWS_VIEWBOX.width;
  const rightArrowX = Math.min(canvasRight - 124, frame.right + 18);
  const cardigan = isCardiganFrontModel(model);
  const cardiganV = cardigan && model.neckline.style === "v-neck";
  const cardiganRound = cardigan && model.neckline.style === "round";
  const neckDepthX = cardiganV
    ? Math.max(preferredTotalX + 12, frame.left - 14)
    : cardiganRound
      ? Math.max(preferredTotalX + 10, frame.left - 16)
      : Math.min(frame.cx - 22, frame.neckLeft - 12);
  const neckDepthLabelY = cardiganV
    ? Math.max(52, Math.min((frame.neckCornerY + frame.neckStartY) / 2, frame.shoulderTopY + 36))
    : cardiganRound
      ? (frame.neckCornerY + frame.neckStartY) / 2
      : undefined;
  const parts: string[] = [];
  const labelInk: VerticalMeasurementLabelPlacement[] = [];
  let leftInkMin = Number.POSITIVE_INFINITY;
  const besideArrow = (
    arrowX: number,
    side: "left" | "right",
    lines: readonly { text: string }[],
  ) => {
    const placed = placeVerticalMeasurementLabel({
      arrowX,
      side,
      fontSize: FS_STITCH,
      lines: lines.map((line, index) => ({
        text: line.text,
        fontSize: index === 0 ? FS_STITCH : FS_SECONDARY,
      })),
    });
    labelInk.push(placed);
    if (side === "left") leftInkMin = Math.min(leftInkMin, placed.minX);
    return placed;
  };

  const totalLengthLines = [
    ...countLines(model.rows.expectedGarmentRows, "rows", finished.garmentLengthInches, unit, ` data-rows="${fmtNum(model.rows.expectedGarmentRows)}"`),
  ];
  const hemLines = [
    ...countLines(model.rows.hemRows, "rows", finished.hemDepthInches, unit, ` data-rows="${fmtNum(model.rows.hemRows)}"`),
  ];
  const totalLabelY = (frame.shoulderTopY + frame.bottomY) / 2;
  const hemBandMidY = (frame.hemY + frame.bottomY) / 2;
  const minLabelSep = 10;
  const totalLabelBottom = totalLabelY + labelBlockHalfHeight(totalLengthLines.length);
  let hemLabelY = hemBandMidY;
  const hemLabelTop = hemLabelY - labelBlockHalfHeight(hemLines.length, hemLineGap);
  if (model.rows.hemRows > 0 && hemLabelTop < totalLabelBottom + minLabelSep) {
    hemLabelY = Math.min(
      VB_H - 16,
      totalLabelBottom + minLabelSep + labelBlockHalfHeight(hemLines.length, hemLineGap),
    );
  }

  const bodyLengthLines = knittedLines(
    model.rows.rowsFromCastOnToArmholeStart,
    "rows",
    model.rows.rowsPerInch,
    unit,
    ` data-rows="${fmtNum(model.rows.rowsFromCastOnToArmholeStart)}"`,
  );
  const bodyLengthLabel = besideArrow(rightArrowX, "right", bodyLengthLines);
  parts.push(
    verticalArrow(
      rightArrowX,
      frame.armholeStartY,
      frame.bottomY,
      bodyLengthLabel.labelX,
      "length-measurement",
      "body-length",
      bodyLengthLines,
      bodyLengthLabel.anchor,
    ),
  );

  if (model.rows.hemRows > 0) {
    const hemLabel = besideArrow(hemArrowX, "left", hemLines);
    parts.push(
      verticalArrow(
        hemArrowX,
        frame.hemY,
        frame.bottomY,
        hemLabel.labelX,
        "length-measurement",
        "hem",
        hemLines,
        hemLabel.anchor,
        { lineGap: hemLineGap, labelY: hemLabelY },
      ),
    );
  }

  const armholeMeasureLines = countLines(
    model.rows.armholeRows,
    "rows",
    finished.armholeDepthInches,
    unit,
    ` data-rows="${fmtNum(model.rows.armholeRows)}"`,
  );
  const armholeLabel = besideArrow(rightArrowX, "right", armholeMeasureLines);
  parts.push(
    verticalArrow(
      rightArrowX,
      model.setInPresentation === true ? frame.shoulderTopY : frame.shoulderY,
      frame.armholeStartY,
      armholeLabel.labelX,
      "length-measurement",
      "armhole",
      armholeMeasureLines,
      armholeLabel.anchor,
    ),
  );
  const armholeMeasureTextRight = armholeLabel.maxX;

  const neckDepthLines = [
    ...countLines(model.neckline.depthRows, "rows", finished.neckDepthInches, unit, ` data-rows="${fmtNum(model.neckline.depthRows)}"`),
    ...(model.setInPresentation === true ? [{ text: "neck depth" }] : []),
  ];
  const neckLabel = besideArrow(neckDepthX, "left", neckDepthLines);
  parts.push(
    verticalArrow(
      neckDepthX,
      frame.neckCornerY,
      frame.neckStartY,
      neckLabel.labelX,
      "length-measurement",
      "neck-depth",
      neckDepthLines,
      neckLabel.anchor,
      neckDepthLabelY != null ? { labelY: neckDepthLabelY } : undefined,
    ),
  );

  const totalArrowX = verticalArrowClearOfInk(preferredTotalX, leftInkMin);
  const totalLabel = besideArrow(totalArrowX, "left", totalLengthLines);
  parts.push(
    verticalArrow(
      totalArrowX,
      frame.shoulderTopY,
      frame.bottomY,
      totalLabel.labelX,
      "length-measurement",
      "garment-length",
      totalLengthLines,
      totalLabel.anchor,
    ),
  );

  const bustY = frame.hemY + (frame.armholeStartY - frame.hemY) * 0.42;
  parts.push(
    horizontalArrow(
      bustY,
      frame.left,
      frame.right,
      bustY - 20,
      "width-measurement",
      "bust",
      [
        ...knittedLines(
          model.widths.bustStitches,
          "sts",
          model.widths.stitchesPerInch,
          unit,
          ` data-sts="${fmtNum(model.widths.bustStitches)}"`,
        ),
      ],
    ),
  );

  const castOn = castOnLines(
    model.widths.hemStitches,
    model.widths.stitchesPerInch,
    unit,
    ` data-sts="${fmtNum(model.widths.hemStitches)}"`,
  );
  const castOnPlace = castOnPlacement(frame.bottomY, castOn.length);
  parts.push(
    horizontalArrow(
      castOnPlace.arrowY,
      frame.hemLeft,
      frame.hemRight,
      castOnPlace.labelY,
      "width-measurement",
      "cast-on",
      castOn,
    ),
  );

  let splitHalfLineY = 0;
  const neckArrowY = cardiganV
    ? frame.shoulderTopY - 12
    : cardiganRound
      ? frame.shoulderTopY - 10
      : Math.min(frame.neckCornerY + 14, frame.neckStartY - 24);
  const shoulderArrowY = frame.shoulderY + 16;
  const shoulderLabelY = shoulderArrowY + 26;
  let neckLabelY = cardiganV
    ? neckArrowY - 24
    : cardiganRound
      ? neckArrowY - 24
      : Math.min(frame.shoulderTopY - 26, neckArrowY - 30);
  const spanMidX = (frame.afterLeft + frame.afterRight) / 2;
  if (model.crossShoulder && model.halfPiece) {
    const placed = placeSplitShoulderLabels({
      neckLabelY,
      neckArrowY,
      shoulderLabelY,
      neckClearY: neckLabelY - LINE_GAP / 2 - FS_STITCH / 2,
    });
    neckLabelY = placed.neckLabelY;
    splitHalfLineY = placed.halfLineY;
    const crossCaption = shoulderSpanCaption(model.crossShoulder, unit);
    const halfCaption = shoulderSpanCaption(model.halfPiece, unit);
    parts.push(
      measurementTexts(
        [
          {
            text: crossCaption,
            extra: ` data-sts="${fmtNum(model.crossShoulder.stitches)}" data-inches="${fmtNum(model.crossShoulder.inches)}" data-span="full"`,
          },
        ],
        spanMidX,
        placed.captionY,
        "width-measurement",
        "cross-shoulder",
        "middle",
        LINE_GAP,
        15,
      ),
    );
    parts.push(
      horizontalArrow(
        placed.halfLineY,
        frame.afterLeft,
        frame.afterRight,
        placed.halfCaptionY,
        "width-measurement",
        "half-piece",
        [
          {
            text: halfCaption,
            extra: ` data-sts="${fmtNum(model.halfPiece.stitches)}" data-inches="${fmtNum(model.halfPiece.inches)}"`,
          },
        ],
        { labelSize: 15 },
      ),
    );
  } else if (model.crossShoulder) {
    const placed = placeCrossShoulderAboveNeck({
      neckLabelY,
      neckArrowY,
      shoulderLabelY,
      neckRise: LINE_GAP / 2 + FS_STITCH / 2,
    });
    neckLabelY = placed.neckLabelY;
    const neckTop = neckLabelY - LINE_GAP / 2 - FS_STITCH / 2;
    const tight = neckTop < 40;
    const caption = shoulderSpanCaption(model.crossShoulder, unit);
    const extra = ` data-sts="${fmtNum(model.crossShoulder.stitches)}" data-inches="${fmtNum(model.crossShoulder.inches)}" data-span="full"`;
    parts.push(
      tight
        ? measurementTexts(
            [{ text: caption, extra }],
            spanMidX,
            10,
            "width-measurement",
            "cross-shoulder",
            "middle",
            LINE_GAP,
            13,
          )
        : horizontalArrow(
            neckTop < placed.lineY + 12 ? 22 : placed.lineY,
            frame.afterLeft,
            frame.afterRight,
            neckTop < placed.lineY + 12 ? 8 : placed.captionY,
            "width-measurement",
            "cross-shoulder",
            [{ text: caption, extra }],
            { labelSize: 15, endTicks: neckTop < placed.lineY + 12 },
          ),
    );
  }
  const neckLines = knittedLines(
    model.widths.necklineStitches,
    "sts",
    model.widths.stitchesPerInch,
    unit,
    ` data-sts="${fmtNum(model.widths.necklineStitches)}"`,
  );
  if (splitHalfLineY > 0) {
    neckLabelY = Math.max(neckLabelY, splitHalfLineY + 28 + (neckLines.length - 1) * (LINE_GAP / 2));
  }
  parts.push(
    horizontalArrow(
      neckArrowY,
      frame.neckLeft,
      frame.neckRight,
      neckLabelY,
      "width-measurement",
      "neck",
      neckLines,
    ),
  );

  const shoulderMidX = (frame.afterRight + frame.neckRight) / 2;
  const shoulderLines = knittedLines(
    model.widths.shoulderStitchesPerSide,
    "sts",
    model.widths.stitchesPerInch,
    unit,
    ` data-sts="${fmtNum(model.widths.shoulderStitchesPerSide)}"`,
  );
  const shoulderCenterY =
    Math.max(shoulderLabelY, splitHalfLineY > 0 ? Math.max(splitHalfLineY + 52, neckLabelY + 84) : shoulderLabelY) +
    ((shoulderLines.length - 1) / 2) * LINE_GAP;
  const shoulderTapered = usesSleevelessFrontAlineBodySilhouette(model);
  const shoulderMid = (Math.min(frame.afterRight, frame.neckRight) + Math.max(frame.afterRight, frame.neckRight)) / 2;
  const shoulderOverlapsGarment = shoulderLines.some((line, index) => {
    const size = index === 0 ? FS_STITCH : FS_SECONDARY;
    const dy = (index - (shoulderLines.length - 1) / 2) * LINE_GAP;
    const y = shoulderCenterY + dy;
    const left = shoulderMid - labelTextWidth(line.text, size) / 2;
    return left < rightGarmentEdgeX(frame, y, shoulderTapered) - 4;
  });
  const shoulderGarmentEdge = Math.max(
    frame.right,
    ...shoulderLines.map((_, index) => {
      const dy = (index - (shoulderLines.length - 1) / 2) * LINE_GAP;
      return rightGarmentEdgeX(frame, shoulderCenterY + dy, shoulderTapered);
    }),
  );
  const shoulderTextWidth = Math.max(
    ...shoulderLines.map((line, index) => labelTextWidth(line.text, index === 0 ? FS_STITCH : FS_SECONDARY)),
  );
  const shoulderClearX = shoulderOverlapsGarment
    ? Math.min(
        SLEEVELESS_FRONT_STS_ROWS_VIEWBOX.width - shoulderTextWidth - 4,
        Math.max(shoulderGarmentEdge + 14, armholeMeasureTextRight + 12),
      )
    : undefined;
  parts.push(
    horizontalArrow(
      shoulderArrowY,
      frame.afterRight,
      frame.neckRight,
      shoulderCenterY,
      "width-measurement",
      "shoulder",
      shoulderLines,
      shoulderClearX !== undefined ? { labelX: shoulderClearX, labelAnchor: "start" } : undefined,
    ),
  );
  parts.push(
    `<g data-role="shoulder-width-anchor" data-x="${fmtNum(shoulderMidX)}" data-y="${fmtNum(shoulderArrowY)}"></g>`,
  );

  return { markup: parts.join(""), labelInk };
}

/**
 * Render a Stitches & Rows SVG from the canonical Front diagram model.
 * Callers must pass a supported model; use {@link tryBuildSleevelessFrontStsRowsDiagramSvg}
 * when the model may be null / out of scope.
 */
export function buildSleevelessFrontStsRowsDiagramSvg(
  model: SleevelessFrontStsRowsDiagramModel,
): string {
  const { frame, bands } = buildFrame(model);
  const bindOffEvent = model.armhole.events.find((ev) => ev.kind === "bindOff" && ev.side === "right");
  const decreaseEvents = model.armhole.events.filter((ev) => ev.kind === "decrease" && ev.side === "right");
  const firstDecreaseY =
    decreaseEvents.length > 0 ? yAtRc(decreaseEvents[0]!.garmentRc, bands) : frame.lastArmholeY;

  const cardigan = isCardiganFrontModel(model);
  const tapered = usesAlineBodySilhouette(model);
  const leftHemSide = cardigan
    ? [
        { x: frame.left, y: frame.bottomY },
        { x: frame.left, y: frame.armholeStartY },
      ]
    : bodySidePoints(frame, "left", tapered);
  const rightHemSide = bodySidePoints(frame, "right", tapered);
  const measured = drawMeasurements(model, frame);
  const viewBox = expandViewBoxForLabelInk(
    {
      x: 0,
      y: 0,
      width: SLEEVELESS_FRONT_STS_ROWS_VIEWBOX.width,
      height: SLEEVELESS_FRONT_STS_ROWS_VIEWBOX.height,
    },
    measured.labelInk,
  );
  const parts = [
    cardigan
      ? drawCardiganSilhouette(frame, model.neckline.style, tapered)
      : drawSilhouette(frame, model.neckline.style, tapered),
    model.setInPresentation === true
      ? drawSetInOverviewHemBand({
          hemRows: model.rows.hemRows,
          hemY: frame.hemY,
          bottomY: frame.bottomY,
          leftHemX: outlineXAtY(leftHemSide, frame.hemY),
          rightHemX: outlineXAtY(rightHemSide, frame.hemY),
          leftBottomX: outlineXAtY(leftHemSide, frame.bottomY),
          rightBottomX: outlineXAtY(rightHemSide, frame.bottomY),
          outlineStroke: STROKE,
        })
      : "",
    measured.markup,
  ];
  if (model.neckline.style === "v-neck") {
    const vX = cardigan ? frame.neckLeft : frame.cx;
    parts.push(
      `<g data-role="v-point" data-x="${fmtNum(vX)}" data-y="${fmtNum(frame.neckStartY)}"></g>`,
    );
  }
  const divideRc = isSleevelessFrontStsRowsVNeckline(model.neckline)
    ? model.neckline.divideGarmentRc
    : model.neckline.startGarmentRc;
  const neckDecreaseCount = isSleevelessFrontStsRowsVNeckline(model.neckline)
    ? model.neckline.innerDecreasePoints.length
    : 0;
  const roundAttrs =
    model.neckline.style === "round"
      ? ` data-round-strategy="${escapeXml(model.neckline.strategy)}" data-center-held="${model.neckline.centerHeld ? "true" : "false"}" data-center-bind-off-sts="${fmtNum(model.neckline.centerBindOffStitches)}"`
      : "";

  const safeBody = parts
    .join("")
    .replace(/\bNaN\b/g, "0")
    .replace(/\bInfinity\b/g, "0")
    .replace(/\bundefined\b/g, "");

  const title = cardigan
    ? model.neckline.style === "round"
      ? "Sleeveless cardigan round-neck left Front stitches and rows"
      : "Sleeveless cardigan V-neck left Front stitches and rows"
    : model.neckline.style === "round"
      ? "Sleeveless pullover round-neck Front stitches and rows"
      : "Sleeveless pullover V-neck Front stitches and rows";
  const desc = `${model.widths.hemStitches} sts cast on. ${model.rows.expectedGarmentRows} rows. Neck ${model.widths.necklineStitches} sts, ${model.neckline.depthRows} rows deep.`;
  const cardiganAttrs = cardigan
    ? ` data-front-piece="leftFront" data-front-band-included="false" data-front-band-treatment="${escapeXml(model.frontBand?.treatment ?? "")}" data-cf-x="${fmtNum(frame.left)}" data-neckline-construction="${escapeXml(model.neckline.construction)}" data-shaping-edge="${model.bodyShaping.edgeScope === "sideSeamOnly" ? "side-seam" : "both-sides"}"`
    : ` data-front-piece="fullFront" data-neckline-construction="${escapeXml(model.neckline.construction)}"`;

  return [
    `<svg xmlns="http://www.w3.org/2000/svg" class="sleeveless-front-sts-rows-svg" viewBox="${fmtNum(viewBox.x)} 0 ${fmtNum(viewBox.width)} ${fmtNum(viewBox.height)}" width="100%" height="auto" preserveAspectRatio="xMidYMid meet" role="img" aria-labelledby="sleeveless-front-sts-rows-title" data-sleeveless-front-sts-rows-generated="true" data-supported="true" data-piece="${escapeXml(model.piece)}" data-garment-style="${escapeXml(model.garmentStyle)}"${cardiganAttrs} data-body-shape="${escapeXml(model.bodyShape)}" data-neckline-style="${escapeXml(model.neckline.style)}" data-hem-sts="${fmtNum(model.widths.hemStitches)}" data-bust-sts="${fmtNum(model.widths.bustStitches)}" data-after-armhole-sts="${fmtNum(model.widths.stitchesAfterArmhole)}" data-neck-sts="${fmtNum(model.widths.necklineStitches)}" data-shoulder-sts="${fmtNum(model.widths.shoulderStitchesPerSide)}" data-hem-width="${fmtNum(frame.hemWidth)}" data-bust-width="${fmtNum(frame.bodyWidth)}" data-after-armhole-width="${fmtNum(frame.afterWidth)}" data-true-after-width="${fmtNum(frame.trueAfterWidth)}" data-upper-scale="${fmtNum(frame.upperScale)}" data-neck-width="${fmtNum(frame.neckWidth)}" data-shoulder-side-width="${fmtNum(frame.shoulderSideWidth)}" data-px-per-stitch="${fmtNum(frame.pxPerStitch)}" data-cx="${fmtNum(frame.cx)}" data-hem-left="${fmtNum(frame.hemLeft)}" data-hem-right="${fmtNum(frame.hemRight)}" data-bust-left="${fmtNum(frame.left)}" data-bust-right="${fmtNum(frame.right)}" data-after-left="${fmtNum(frame.afterLeft)}" data-after-right="${fmtNum(frame.afterRight)}" data-bo-left="${fmtNum(frame.boLeft)}" data-bo-right="${fmtNum(frame.boRight)}" data-neck-left="${fmtNum(frame.neckLeft)}" data-neck-right="${fmtNum(frame.neckRight)}" data-bottom-y="${fmtNum(frame.bottomY)}" data-hem-y="${fmtNum(frame.hemY)}" data-shape-start-y="${fmtNum(frame.shapeStartY)}" data-shape-end-y="${fmtNum(frame.shapeEndY)}" data-shape-start-rc="${fmtNum(model.bodyShaping.startRc)}" data-shape-end-rc="${fmtNum(model.bodyShaping.endRc)}" data-body-shaping-direction="${escapeXml(model.bodyShaping.direction)}" data-armhole-start-y="${fmtNum(frame.armholeStartY)}" data-last-armhole-y="${fmtNum(frame.lastArmholeY)}" data-first-decrease-y="${fmtNum(firstDecreaseY)}" data-neck-start-y="${fmtNum(frame.neckStartY)}" data-shoulder-y="${fmtNum(frame.shoulderY)}" data-neck-corner-y="${fmtNum(frame.neckCornerY)}" data-shoulder-top-y="${fmtNum(frame.shoulderTopY)}" data-visual-hem-h="${fmtNum(frame.visualHemH)}" data-visual-body-h="${fmtNum(frame.visualBodyH)}" data-visual-armhole-h="${fmtNum(frame.visualArmholeH)}" data-visual-shoulder-h="${fmtNum(frame.visualShoulderH)}" data-visual-neck-h="${fmtNum(frame.visualNeckH)}" data-visual-garment-h="${fmtNum(frame.visualGarmentH)}" data-armhole-start-rc="${fmtNum(model.armhole.startGarmentRc)}" data-last-armhole-rc="${fmtNum(model.armhole.lastGarmentRc)}" data-neck-start-rc="${fmtNum(model.neckline.startGarmentRc)}" data-divide-rc="${fmtNum(divideRc)}" data-shoulder-start-rc="${fmtNum(model.shoulder.startGarmentRc)}" data-hem-rows="${fmtNum(model.rows.hemRows)}" data-body-length-rows="${fmtNum(model.rows.rowsFromCastOnToArmholeStart)}" data-side-seam-rows="${fmtNum(model.rows.sideSeamRowsAboveHem)}" data-armhole-rows="${fmtNum(model.rows.armholeRows)}" data-neck-depth-rows="${fmtNum(model.neckline.depthRows)}" data-total-rows="${fmtNum(model.rows.expectedGarmentRows)}" data-bind-off-sts="${fmtNum(model.armhole.bindOffStsEachSide)}" data-decrease-sts="${fmtNum(model.armhole.decreaseStsEachSide)}" data-shoulder-contour="slope" data-shoulder-point-count="${model.shoulder.points.length}" data-neck-decrease-count="${neckDecreaseCount}" data-bind-off-rc="${fmtNum(bindOffEvent?.garmentRc ?? model.armhole.startGarmentRc)}"${roundAttrs}>`,
    `<title id="sleeveless-front-sts-rows-title">${title}</title>`,
    `<desc>${escapeXml(desc)}</desc>`,
    `<style type="text/css"><![CDATA[text{font-family:${FONT}}]]></style>`,
    `<rect x="${fmtNum(viewBox.x)}" y="0" width="${fmtNum(viewBox.width)}" height="${fmtNum(viewBox.height)}" fill="#fff"/>`,
    safeBody,
    `</svg>`,
  ].join("");
}

/** Supported markup, or `null` so hydration can keep the Illustrator SVG. */
export function tryBuildSleevelessFrontStsRowsDiagramSvg(
  model: SleevelessFrontStsRowsDiagramModel | null | undefined,
): string | null {
  if (!model || !isSupportedModel(model)) return null;
  const svg = buildSleevelessFrontStsRowsDiagramSvg(model);
  if (!svg.includes('data-sleeveless-front-sts-rows-generated="true"')) return null;
  if (!svg.includes('data-supported="true"')) return null;
  return svg;
}

/**
 * Live Stitches & Rows cutover: pullover (straight or A-line) and cardigan
 * (straight or A-line) Front. Builds the model and attempts
 * {@link tryBuildSleevelessFrontStsRowsDiagramSvg}. Returns `null` so
 * screen/print hydration keep the Illustrator SVG.
 */
export type CenterSeamDiagramLabel = {
  /** Visible name, such as "LEFT BACK" or "RIGHT FRONT". */
  pieceLabel: string;
  /**
   * Side of the drawing where the center seam sits.
   * A left half hangs the center edge on the right of the needle bed.
   */
  centerEdge: "left" | "right";
};

function reflectPathData(d: string, width: number, originX = 0): string {
  const flip = (n: number) => Math.round((originX + originX + width - n) * 100) / 100;
  return d.replace(/([MLC])([^MLCZ]*)/g, (_match, command: string, rest: string) => {
    const nums = rest
      .trim()
      .split(/[\s,]+/)
      .filter((part) => part.length > 0)
      .map(Number);
    const reflected: number[] = [];
    const step = command === "C" ? 6 : 2;
    for (let i = 0; i < nums.length; i += step) {
      reflected.push(flip(nums[i] ?? 0), nums[i + 1] ?? 0);
      if (step === 6) {
        reflected.push(flip(nums[i + 2] ?? 0), nums[i + 3] ?? 0, flip(nums[i + 4] ?? 0), nums[i + 5] ?? 0);
      }
    }
    return `${command} ${reflected.join(" ")} `;
  }).replace(/\s+/g, " ").trim();
}

/** Flip a finished schematic so the center edge and armhole edge trade sides. Text stays readable. */
export function mirrorStsRowsDiagramHorizontally(svg: string, width = VB_W, originX = 0): string {
  const flip = (raw: string) => {
    const value = Number(raw);
    if (!Number.isFinite(value)) return raw;
    return String(Math.round((originX + originX + width - value) * 100) / 100);
  };
  const rects: string[] = [];
  let out = svg.replace(/<rect\b[^>]*\/?>/g, (rect) => {
    rects.push(rect);
    return `__RECT_${rects.length - 1}__`;
  });
  out = out.replace(/\bd="([^"]*)"/g, (_match, d: string) => `d="${reflectPathData(d, width, originX)}"`);
  out = out.replace(/\bpoints="([^"]*)"/g, (_match, points: string) => {
    const flipped = points.replace(/(-?\d+(?:\.\d+)?)(?=,)/g, (n: string) => flip(n));
    return `points="${flipped}"`;
  });
  out = out.replace(
    /\b(x|x1|x2|data-x)="(-?\d+(?:\.\d+)?)"/g,
    (_match, name: string, n: string) => `${name}="${flip(n)}"`,
  );
  out = out.replace(/__RECT_(\d+)__/g, (_match, index: string) => rects[Number(index)] ?? "");
  out = out
    .replace(/text-anchor="start"/g, 'text-anchor="__END__"')
    .replace(/text-anchor="end"/g, 'text-anchor="start"')
    .replace(/text-anchor="__END__"/g, 'text-anchor="end"');
  out = out
    .replace(/data-side="left"/g, 'data-side="__RIGHT__"')
    .replace(/data-side="right"/g, 'data-side="left"')
    .replace(/data-side="__RIGHT__"/g, 'data-side="right"');
  return out;
}

function withCenterSeamDiagramLabel(svg: string, label: CenterSeamDiagramLabel): string {
  const armholeEdge = label.centerEdge === "right" ? "left" : "right";
  const title = `${label.pieceLabel}. Center edge on the ${label.centerEdge}. Armhole edge on the ${armholeEdge}.`;
  const labeled = svg.replace(
    /<title[^>]*>[\s\S]*?<\/title>/,
    `<title id="sleeveless-front-sts-rows-title">${escapeXml(title)}</title>`,
  );
  const viewBoxMatch = /viewBox="(-?\d+(?:\.\d+)?) (?:-?\d+(?:\.\d+)?) (-?\d+(?:\.\d+)?) /.exec(labeled);
  const originX = viewBoxMatch ? Number(viewBoxMatch[1]) : 0;
  const canvasWidth = viewBoxMatch && Number(viewBoxMatch[2]) > 0 ? Number(viewBoxMatch[2]) : VB_W;
  const name = `<text data-role="piece-label" data-center-edge="${label.centerEdge}" x="${fmtNum(originX + canvasWidth / 2)}" y="${fmtNum(VB_H / 2)}" text-anchor="middle" fill="#243126" font-size="18" font-weight="700">${escapeXml(label.pieceLabel)}</text>`;
  const withName = labeled.replace("</svg>", `${name}</svg>`);
  if (label.centerEdge !== "right") return withName;
  return mirrorStsRowsDiagramHorizontally(withName, canvasWidth, originX);
}

export function tryBuildLiveSleevelessFrontStsRowsDiagramSvg(
  result: SleevelessBackPatternResult,
  patternData?: unknown,
  unit?: MeasurementDisplayUnit,
  centerSeam?: CenterSeamDiagramLabel,
): string | null {
  const model = buildSleevelessFrontStsRowsDiagramModel(result, patternData);
  if (model && unit === "cm") {
    model.finished = { ...model.finished, unit: "cm" };
  }
  const svg = tryBuildSleevelessFrontStsRowsDiagramSvg(model);
  if (!svg || !centerSeam) return svg;
  return withCenterSeamDiagramLabel(svg, centerSeam);
}
