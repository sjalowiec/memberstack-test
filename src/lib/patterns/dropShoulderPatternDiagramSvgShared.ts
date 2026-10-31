/**
 * Shared Drop Shoulder schematic SVG primitives (Stitches & Rows).
 * Back and Front renderers use these helpers; they do not compute pattern math.
 */

import {
  placeCrossShoulderAboveNeck,
  shoulderSpanCaption,
  sweaterCrossShoulderSpans,
} from "./legoBlocks/crossShoulderMeasurement";
import { stitchesRowsLabelMarkup } from "./legoBlocks/stitchesRowsDiagramLabel";
import type { MeasurementDisplayUnit } from "./patternMeasurementDisplayUnit";

export const DS_VB_W = 430;
export const DS_VB_H = 520;
/** Extra viewBox below the garment so the cast-on width line is not clipped. */
export const DS_CAST_ON_VIEWBOX_PAD = 40;
export const DS_STS_ROWS_VIEWBOX_H = DS_VB_H + DS_CAST_ON_VIEWBOX_PAD;
export const DS_FONT = "Poppins, system-ui, Arial, sans-serif";
export const DS_ARROW = "#52682d";
export const DS_STROKE = "#1a1a1a";
export const DS_FILL = "#f4f6f1";
export const DS_MUTED = "#4b5563";
export const DS_FS_TITLE = 13;
export const DS_FS_MEASURE = 14;
export const DS_FS_SMALL = 12;
export const DS_FW_TITLE = 600;

export const DS_PAD_LEFT = 108;
export const DS_PAD_RIGHT = 118;
export const DS_PAD_TOP = 70;
export const DS_PAD_BOTTOM = 72;
export const DS_BODY_MAX_W = DS_VB_W - DS_PAD_LEFT - DS_PAD_RIGHT;
export const DS_BODY_MAX_H = DS_VB_H - DS_PAD_TOP - DS_PAD_BOTTOM;
export const DS_MIN_SECTION = 22;

export type DropShoulderDiagramFrame = {
  left: number;
  right: number;
  hemLeft: number;
  hemRight: number;
  midX: number;
  top: number;
  neckBottomY: number;
  neckLeftX: number;
  neckRightX: number;
  armholeMarkerY: number;
  hemTopY: number;
  bottom: number;
};

export type DropShoulderDiagramSectionCounts = {
  hemRows: number;
  bodyRowsToArmhole: number;
  armholeRows: number;
  necklineRowsInsideArmhole: number;
  hemStitches: number;
  bodyWidthStitches: number;
  crossShoulderStitches: number;
  necklineStitches: number;
};

export function escapeXml(text: string): string {
  return String(text ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

export function fmtNum(n: number): string {
  if (!Number.isFinite(n)) return "0";
  const r = Math.round(n * 100) / 100;
  return String(r);
}

export function textFont(size: number, weight?: number): string {
  const w = weight != null ? ` font-weight="${weight}"` : "";
  return `font-family="${DS_FONT}" font-size="${size}"${w}`;
}

const DS_LABEL_COUNT = 17;
const DS_LABEL_MEASURE = 14;

function countMeasureText(
  label: string,
  x: number,
  y: number,
  anchor: "start" | "middle" | "end",
  extra = "",
  transform?: string,
): string {
  return stitchesRowsLabelMarkup({
    label,
    x,
    y,
    anchor,
    fill: DS_MUTED,
    countSize: DS_LABEL_COUNT,
    measureSize: DS_LABEL_MEASURE,
    fontFamily: DS_FONT,
    extra,
    transform,
    fmt: fmtNum,
  });
}

export function endCap(x: number, y: number, vertical: boolean): string {
  if (vertical) {
    return `<rect x="${fmtNum(x - 3.5)}" y="${fmtNum(y - 0.7)}" width="7" height="1.4" fill="${DS_ARROW}"/>`;
  }
  return `<rect x="${fmtNum(x - 0.7)}" y="${fmtNum(y - 3.5)}" width="1.4" height="7" fill="${DS_ARROW}"/>`;
}

/** Short hash across the side seam — not a dimension arrow. */
function armholeSideTick(x: number, y: number, side: "left" | "right"): string {
  const outward = side === "left" ? -6 : 6;
  const inward = side === "left" ? 5 : -5;
  return (
    `<line data-armhole-marker-tick="${side}" x1="${fmtNum(x + outward)}" y1="${fmtNum(y)}"` +
    ` x2="${fmtNum(x + inward)}" y2="${fmtNum(y)}" stroke="${DS_ARROW}" stroke-width="2.2" fill="none"/>`
  );
}

/** Hem / body-to-marker / armhole vertical bands. Neck height is applied by the piece frame. */
export function scaleDropShoulderLengthBands(model: DropShoulderDiagramSectionCounts): {
  hemH: number;
  bodyH: number;
  armholeH: number;
} {
  const hem = Math.max(0, model.hemRows);
  const body = Math.max(0, model.bodyRowsToArmhole);
  const armhole = Math.max(1, model.armholeRows);
  const total = hem + body + armhole;
  const raw = (rows: number) => (rows / total) * DS_BODY_MAX_H;
  let hemH = Math.max(hem > 0 ? DS_MIN_SECTION : 0, raw(hem));
  let bodyH = Math.max(body > 0 ? DS_MIN_SECTION : 0, raw(body));
  let armholeH = Math.max(DS_MIN_SECTION * 1.4, raw(armhole));
  const sum = hemH + bodyH + armholeH;
  if (sum > DS_BODY_MAX_H && sum > 0) {
    const k = DS_BODY_MAX_H / sum;
    hemH *= k;
    bodyH *= k;
    armholeH *= k;
  }
  return { hemH, bodyH, armholeH };
}

export function scaleDiagramSections(
  model: DropShoulderDiagramSectionCounts,
  maxNeckRatio = 0.85,
): {
  hemH: number;
  bodyH: number;
  armholeH: number;
  neckH: number;
} {
  const { hemH, bodyH, armholeH } = scaleDropShoulderLengthBands(model);
  const neckRatio = model.armholeRows > 0 ? model.necklineRowsInsideArmhole / model.armholeRows : 0;
  const neckH = Math.min(
    armholeH * maxNeckRatio,
    Math.max(model.necklineRowsInsideArmhole > 0 ? 14 : 0, armholeH * neckRatio),
  );
  return { hemH, bodyH, armholeH, neckH };
}

/**
 * Canvas Y for a garment RC on the shared hem / body / armhole bands.
 * RC 0 is the cast-on (bottom); RC = hem+body+armhole is the shoulder (top).
 */
export function dropShoulderYAtGarmentRc(
  rc: number,
  bands: {
    hemRows: number;
    bodyRowsToArmhole: number;
    armholeRows: number;
    top: number;
    armholeMarkerY: number;
    hemTopY: number;
    bottom: number;
  },
): number {
  const hem = Math.max(0, bands.hemRows);
  const body = Math.max(0, bands.bodyRowsToArmhole);
  const armhole = Math.max(1, bands.armholeRows);
  const markerRc = hem + body;
  const totalRc = markerRc + armhole;
  const n = Math.max(0, rc);
  if (n >= totalRc) return bands.top;
  if (n <= 0) return bands.bottom;
  if (n >= markerRc) {
    const t = (n - markerRc) / armhole;
    return bands.armholeMarkerY + t * (bands.top - bands.armholeMarkerY);
  }
  if (n >= hem) {
    const t = body > 0 ? (n - hem) / body : 1;
    return bands.hemTopY + t * (bands.armholeMarkerY - bands.hemTopY);
  }
  const t = hem > 0 ? n / hem : 1;
  return bands.bottom + t * (bands.hemTopY - bands.bottom);
}

export function buildFullWidthFrame(
  model: DropShoulderDiagramSectionCounts,
  maxNeckRatio = 0.85,
): DropShoulderDiagramFrame {
  const { hemH, bodyH, armholeH, neckH } = scaleDiagramSections(model, maxNeckRatio);
  const maxSts = Math.max(
    model.hemStitches,
    model.bodyWidthStitches,
    model.crossShoulderStitches,
    1,
  );
  /** Marker and shoulder share bust/body width — Drop Shoulder does not narrow above the marker. */
  const bodyW = (Math.max(1, model.bodyWidthStitches) / maxSts) * DS_BODY_MAX_W;
  const hemW = (model.hemStitches / maxSts) * DS_BODY_MAX_W;
  const midX = DS_PAD_LEFT + DS_BODY_MAX_W / 2;
  const left = midX - bodyW / 2;
  const right = midX + bodyW / 2;
  const hemLeft = midX - hemW / 2;
  const hemRight = midX + hemW / 2;
  const top = DS_PAD_TOP;
  const armholeMarkerY = top + armholeH;
  const hemTopY = armholeMarkerY + bodyH;
  const bottom = hemTopY + hemH;
  const neckW = Math.min(
    right - left - 24,
    Math.max(18, (model.necklineStitches / maxSts) * DS_BODY_MAX_W),
  );
  const neckLeftX = midX - neckW / 2;
  const neckRightX = midX + neckW / 2;
  const neckBottomY = top + neckH;
  return {
    left,
    right,
    hemLeft,
    hemRight,
    midX,
    top,
    neckBottomY,
    neckLeftX,
    neckRightX,
    armholeMarkerY,
    hemTopY,
    bottom,
  };
}

function clampPositive(n: number, fallback: number): number {
  return Number.isFinite(n) && n > 0 ? n : fallback;
}

/**
 * Edit-preview adapter: the same {@link buildFullWidthFrame} band/width rules,
 * driven by finished inches instead of generated stitch/row counts.
 * Presentation only — does not compute pattern math.
 */
export type DropShoulderMeasurementBodyInput = {
  bustInches: number;
  hipInches: number;
  garmentLengthInches: number;
  armholeDepthInches: number;
  neckOpeningInches: number;
  neckDepthInches: number;
  hemDepthInches: number;
};

export function buildDropShoulderMeasurementBodyFrame(
  input: DropShoulderMeasurementBodyInput,
): DropShoulderDiagramFrame {
  const length = Math.max(6, clampPositive(input.garmentLengthInches, 22));
  const hem = Math.min(Math.max(0, clampPositive(input.hemDepthInches, 2)), length * 0.32);
  const armhole = Math.min(Math.max(1, clampPositive(input.armholeDepthInches, 8)), length * 0.5);
  const body = Math.max(1.5, length - hem - armhole);
  const neck = Math.min(Math.max(0.25, clampPositive(input.neckDepthInches, 3)), armhole * 0.95);
  const bust = clampPositive(input.bustInches, 40);
  const hip = clampPositive(input.hipInches, bust);
  const neckOpening = Math.min(clampPositive(input.neckOpeningInches, 7), bust);
  const frame = buildFullWidthFrame({
    hemRows: hem,
    bodyRowsToArmhole: body,
    armholeRows: armhole,
    necklineRowsInsideArmhole: neck,
    hemStitches: hip,
    bodyWidthStitches: bust,
    crossShoulderStitches: bust,
    necklineStitches: neckOpening,
  });
  const refFrontInches = 20;
  const pxPerInch = (DS_BODY_MAX_W * 0.88) / refFrontInches;
  const bodyW = Math.max(28, (bust / 2) * pxPerInch);
  const hemW = Math.max(22, (hip / 2) * pxPerInch);
  const neckW = Math.min(bodyW - 24, Math.max(16, neckOpening * pxPerInch));
  const midX = frame.midX;
  return {
    ...frame,
    left: midX - bodyW / 2,
    right: midX + bodyW / 2,
    hemLeft: midX - hemW / 2,
    hemRight: midX + hemW / 2,
    neckLeftX: midX - neckW / 2,
    neckRightX: midX + neckW / 2,
  };
}

export function offsetDropShoulderDiagramFrame(
  frame: DropShoulderDiagramFrame,
  dx: number,
  dy: number,
): DropShoulderDiagramFrame {
  return {
    left: frame.left + dx,
    right: frame.right + dx,
    hemLeft: frame.hemLeft + dx,
    hemRight: frame.hemRight + dx,
    midX: frame.midX + dx,
    top: frame.top + dy,
    neckBottomY: frame.neckBottomY + dy,
    neckLeftX: frame.neckLeftX + dx,
    neckRightX: frame.neckRightX + dx,
    armholeMarkerY: frame.armholeMarkerY + dy,
    hemTopY: frame.hemTopY + dy,
    bottom: frame.bottom + dy,
  };
}

/**
 * Left-front cardigan panel: side/armhole on the left, center-front on the right.
 * Neck opening sits on the CF edge (not centered).
 */
export function buildCardiganLeftFrame(
  model: DropShoulderDiagramSectionCounts,
  shoulderStitches: number,
  maxNeckRatio = 0.92,
): DropShoulderDiagramFrame {
  const { hemH, bodyH, armholeH, neckH } = scaleDiagramSections(model, maxNeckRatio);
  const maxSts = Math.max(
    model.hemStitches,
    model.bodyWidthStitches,
    model.crossShoulderStitches,
    1,
  );
  const bodyW = (Math.max(1, model.bodyWidthStitches) / maxSts) * DS_BODY_MAX_W;
  const hemW = (model.hemStitches / maxSts) * DS_BODY_MAX_W;
  const midX = DS_PAD_LEFT + DS_BODY_MAX_W / 2;
  const left = midX - bodyW / 2;
  const right = midX + bodyW / 2;
  const hemLeft = midX - hemW / 2;
  const hemRight = midX + hemW / 2;
  const top = DS_PAD_TOP;
  const armholeMarkerY = top + armholeH;
  const hemTopY = armholeMarkerY + bodyH;
  const bottom = hemTopY + hemH;
  const topSpan = Math.max(1, right - left);
  const shoulderRatio = Math.min(
    0.82,
    Math.max(0.18, shoulderStitches > 0 ? shoulderStitches / Math.max(model.crossShoulderStitches, 1) : 0.45),
  );
  const neckLeftX = left + topSpan * shoulderRatio;
  const neckRightX = right;
  const neckBottomY = top + neckH;
  return {
    left,
    right,
    hemLeft,
    hemRight,
    midX: (left + right) / 2,
    top,
    neckBottomY,
    neckLeftX,
    neckRightX,
    armholeMarkerY,
    hemTopY,
    bottom,
  };
}

export type DropShoulderFrontDiagramSectionCounts = DropShoulderDiagramSectionCounts & {
  /** Requested/knitted Front neck depth in rows — may exceed {@link DropShoulderDiagramSectionCounts.armholeRows}. */
  frontNeckDepthRows: number;
};

function frontNeckBottomY(
  model: DropShoulderFrontDiagramSectionCounts,
  bands: { top: number; armholeMarkerY: number; hemTopY: number; bottom: number },
): number {
  const totalRows = model.hemRows + model.bodyRowsToArmhole + model.armholeRows;
  const neckStartRc = Math.max(0, totalRows - Math.max(0, model.frontNeckDepthRows));
  return dropShoulderYAtGarmentRc(neckStartRc, {
    hemRows: model.hemRows,
    bodyRowsToArmhole: model.bodyRowsToArmhole,
    armholeRows: model.armholeRows,
    ...bands,
  });
}

/**
 * Pullover Front frame: same hem / marker / shoulder bands as Stitches & Rows,
 * but neck depth is placed from garment rows (may extend below the armhole marker).
 */
export function buildDropShoulderFrontFullWidthFrame(
  model: DropShoulderFrontDiagramSectionCounts,
): DropShoulderDiagramFrame {
  const base = buildFullWidthFrame(model, 0.85);
  return {
    ...base,
    neckBottomY: frontNeckBottomY(model, base),
  };
}

/**
 * Cardigan left-front frame with Front neck depth from garment rows.
 */
export function buildDropShoulderFrontCardiganLeftFrame(
  model: DropShoulderFrontDiagramSectionCounts,
  shoulderStitches: number,
): DropShoulderDiagramFrame {
  const base = buildCardiganLeftFrame(model, shoulderStitches, 0.92);
  return {
    ...base,
    neckBottomY: frontNeckBottomY(model, base),
  };
}

/** Control Y for the Back pullover round-neck quadratic (legacy 1.15 scoop). */
export function dropShoulderPulloverRoundNeckControlY(frame: DropShoulderDiagramFrame): number {
  return frame.top + (frame.neckBottomY - frame.top) * 1.15;
}

/**
 * Front pullover round Q control so the curve's deepest point (t = 0.5)
 * is exactly the row-scaled {@link DropShoulderDiagramFrame.neckBottomY}.
 */
export function dropShoulderFrontPulloverRoundNeckControlY(frame: DropShoulderDiagramFrame): number {
  return 2 * frame.neckBottomY - frame.top;
}

/** Deepest Y of a pullover round Q-curve (t = 0.5). */
export function dropShoulderPulloverRoundNeckDeepestY(
  frame: DropShoulderDiagramFrame,
  controlY: number = dropShoulderPulloverRoundNeckControlY(frame),
): number {
  return (frame.top + controlY) / 2;
}

/**
 * Deepest Y of the Front body path neckline — same source the SVG path uses.
 * Pullover round: Q-curve midpoint (equals neckBottomY). V and cardigan CF: neckBottomY.
 */
export function dropShoulderFrontNecklineDeepestY(
  frame: DropShoulderDiagramFrame,
  garment: "pullover" | "cardigan",
  neckline: "round" | "v",
): number {
  if (garment === "pullover" && neckline === "round") {
    return dropShoulderPulloverRoundNeckDeepestY(
      frame,
      dropShoulderFrontPulloverRoundNeckControlY(frame),
    );
  }
  return frame.neckBottomY;
}

function pulloverRoundBodyPathWithControlY(
  frame: DropShoulderDiagramFrame,
  neckCtrlY: number,
): string {
  return [
    `M ${fmtNum(frame.hemLeft)} ${fmtNum(frame.bottom)}`,
    `L ${fmtNum(frame.left)} ${fmtNum(frame.armholeMarkerY)}`,
    `L ${fmtNum(frame.left)} ${fmtNum(frame.top)}`,
    `L ${fmtNum(frame.neckLeftX)} ${fmtNum(frame.top)}`,
    `Q ${fmtNum(frame.midX)} ${fmtNum(neckCtrlY)} ${fmtNum(frame.neckRightX)} ${fmtNum(frame.top)}`,
    `L ${fmtNum(frame.right)} ${fmtNum(frame.top)}`,
    `L ${fmtNum(frame.right)} ${fmtNum(frame.armholeMarkerY)}`,
    `L ${fmtNum(frame.hemRight)} ${fmtNum(frame.bottom)}`,
    "Z",
  ].join(" ");
}

/** Pullover round Back silhouette — legacy scoop; do not use for Front. */
export function dropShoulderPulloverRoundBodyPath(frame: DropShoulderDiagramFrame): string {
  return pulloverRoundBodyPathWithControlY(frame, dropShoulderPulloverRoundNeckControlY(frame));
}

/** Pullover round Front silhouette — scoop reaches row-scaled neckBottomY. */
export function dropShoulderFrontPulloverRoundBodyPath(frame: DropShoulderDiagramFrame): string {
  return pulloverRoundBodyPathWithControlY(
    frame,
    dropShoulderFrontPulloverRoundNeckControlY(frame),
  );
}

export function dropShoulderPulloverVBodyPath(frame: DropShoulderDiagramFrame): string {
  return [
    `M ${fmtNum(frame.hemLeft)} ${fmtNum(frame.bottom)}`,
    `L ${fmtNum(frame.left)} ${fmtNum(frame.armholeMarkerY)}`,
    `L ${fmtNum(frame.left)} ${fmtNum(frame.top)}`,
    `L ${fmtNum(frame.neckLeftX)} ${fmtNum(frame.top)}`,
    `L ${fmtNum(frame.midX)} ${fmtNum(frame.neckBottomY)}`,
    `L ${fmtNum(frame.neckRightX)} ${fmtNum(frame.top)}`,
    `L ${fmtNum(frame.right)} ${fmtNum(frame.top)}`,
    `L ${fmtNum(frame.right)} ${fmtNum(frame.armholeMarkerY)}`,
    `L ${fmtNum(frame.hemRight)} ${fmtNum(frame.bottom)}`,
    "Z",
  ].join(" ");
}

export function dropShoulderCardiganRoundBodyPath(frame: DropShoulderDiagramFrame): string {
  const neckCtrlX = frame.neckLeftX + (frame.neckRightX - frame.neckLeftX) * 0.55;
  const neckCtrlY = frame.top + (frame.neckBottomY - frame.top) * 1.05;
  const afterNeck =
    frame.neckBottomY < frame.armholeMarkerY - 0.5
      ? [`L ${fmtNum(frame.right)} ${fmtNum(frame.armholeMarkerY)}`]
      : [];
  return [
    `M ${fmtNum(frame.hemLeft)} ${fmtNum(frame.bottom)}`,
    `L ${fmtNum(frame.left)} ${fmtNum(frame.armholeMarkerY)}`,
    `L ${fmtNum(frame.left)} ${fmtNum(frame.top)}`,
    `L ${fmtNum(frame.neckLeftX)} ${fmtNum(frame.top)}`,
    `Q ${fmtNum(neckCtrlX)} ${fmtNum(neckCtrlY)} ${fmtNum(frame.right)} ${fmtNum(frame.neckBottomY)}`,
    ...afterNeck,
    `L ${fmtNum(frame.hemRight)} ${fmtNum(frame.bottom)}`,
    "Z",
  ].join(" ");
}

export function dropShoulderCardiganVBodyPath(frame: DropShoulderDiagramFrame): string {
  const afterNeck =
    frame.neckBottomY < frame.armholeMarkerY - 0.5
      ? [`L ${fmtNum(frame.right)} ${fmtNum(frame.armholeMarkerY)}`]
      : [];
  return [
    `M ${fmtNum(frame.hemLeft)} ${fmtNum(frame.bottom)}`,
    `L ${fmtNum(frame.left)} ${fmtNum(frame.armholeMarkerY)}`,
    `L ${fmtNum(frame.left)} ${fmtNum(frame.top)}`,
    `L ${fmtNum(frame.neckLeftX)} ${fmtNum(frame.top)}`,
    `L ${fmtNum(frame.right)} ${fmtNum(frame.neckBottomY)}`,
    ...afterNeck,
    `L ${fmtNum(frame.hemRight)} ${fmtNum(frame.bottom)}`,
    "Z",
  ].join(" ");
}

export function dropShoulderFrontBodyPath(
  frame: DropShoulderDiagramFrame,
  garment: "pullover" | "cardigan",
  neckline: "round" | "v",
): string {
  if (garment === "cardigan") {
    return neckline === "v" ? dropShoulderCardiganVBodyPath(frame) : dropShoulderCardiganRoundBodyPath(frame);
  }
  return neckline === "v" ? dropShoulderPulloverVBodyPath(frame) : dropShoulderFrontPulloverRoundBodyPath(frame);
}

function quadraticPoint(
  p0x: number,
  p0y: number,
  p1x: number,
  p1y: number,
  p2x: number,
  p2y: number,
  t: number,
): { x: number; y: number } {
  const u = 1 - t;
  return {
    x: u * u * p0x + 2 * u * t * p1x + t * t * p2x,
    y: u * u * p0y + 2 * u * t * p1y + t * t * p2y,
  };
}

/**
 * Gap from the Front neckline stroke to the notation cluster, into the opening.
 * Keeps labels associated with the neck edge without sitting on the path.
 */
export const DS_FRONT_NECK_NOTATION_CLEARANCE = 16;

function offsetHorizontallyToward(
  from: { x: number; y: number },
  towardX: number,
  distance: number,
): { x: number; y: number } {
  const dx = towardX - from.x;
  const len = Math.abs(dx);
  if (len < 0.5) return { x: from.x, y: from.y };
  const step = Math.min(distance, len);
  return { x: from.x + Math.sign(dx) * step, y: from.y };
}

/**
 * Point on the drawn Front neckline used as the notation path anchor
 * (before opening clearance).
 */
export function dropShoulderFrontNecklineStrokePoint(
  frame: DropShoulderDiagramFrame,
  garment: "pullover" | "cardigan",
  neckline: "round" | "v",
): { x: number; y: number } {
  const deepestY = dropShoulderFrontNecklineDeepestY(frame, garment, neckline);
  if (garment === "cardigan") {
    if (neckline === "v") {
      const t = 0.4;
      return {
        x: frame.neckLeftX + (frame.right - frame.neckLeftX) * t,
        y: frame.top + (deepestY - frame.top) * t,
      };
    }
    const t = 0.42;
    const ctrlX = frame.neckLeftX + (frame.neckRightX - frame.neckLeftX) * 0.55;
    const ctrlY = frame.top + (frame.neckBottomY - frame.top) * 1.05;
    return quadraticPoint(
      frame.neckLeftX,
      frame.top,
      ctrlX,
      ctrlY,
      frame.right,
      frame.neckBottomY,
      t,
    );
  }
  if (neckline === "v") {
    const t = 0.38;
    return {
      x: frame.neckRightX + (frame.midX - frame.neckRightX) * t,
      y: frame.top + (deepestY - frame.top) * t,
    };
  }
  const t = 0.88;
  return quadraticPoint(
    frame.neckLeftX,
    frame.top,
    frame.midX,
    dropShoulderFrontPulloverRoundNeckControlY(frame),
    frame.neckRightX,
    frame.top,
    t,
  );
}

/**
 * Front Shaping Notation label anchor: on the neckline geometry, then a small
 * consistent offset into the opening (not mid-body, not on the stroke).
 */
export function dropShoulderFrontNeckNotationAnchor(
  frame: DropShoulderDiagramFrame,
  garment: "pullover" | "cardigan",
  neckline: "round" | "v",
): { x: number; y: number } {
  const path = dropShoulderFrontNecklineStrokePoint(frame, garment, neckline);
  const towardX = garment === "cardigan" ? frame.right : frame.midX;
  return offsetHorizontallyToward(path, towardX, DS_FRONT_NECK_NOTATION_CLEARANCE);
}

/** Deepest Y of the Back pullover-round path (legacy 1.15 scoop or row-scaled neck). */
export function dropShoulderBackNecklineDeepestY(frame: DropShoulderDiagramFrame): number {
  return Math.max(
    dropShoulderPulloverRoundNeckDeepestY(frame),
    frame.neckBottomY,
  );
}

/**
 * Back Shaping Notation label anchor at the neckline (not mid-body).
 * Uses Back geometry only — not Front's deep-scoop / CF / V-neck anchors.
 */
export function dropShoulderBackNeckNotationAnchor(
  frame: DropShoulderDiagramFrame,
): { x: number; y: number } {
  const deepestY = dropShoulderBackNecklineDeepestY(frame);
  const span = Math.max(12, deepestY - frame.top);
  return {
    x: frame.midX,
    y: frame.top + span * 0.48,
  };
}

export function bodyWidthXAt(
  frame: DropShoulderDiagramFrame,
  y: number,
): { left: number; right: number } {
  // Above the marker (toward the shoulder): full body width, vertical sides.
  if (y <= frame.armholeMarkerY) {
    return { left: frame.left, right: frame.right };
  }
  if (y >= frame.bottom) {
    return { left: frame.hemLeft, right: frame.hemRight };
  }
  const span = frame.bottom - frame.armholeMarkerY;
  const t = span > 0 ? (y - frame.armholeMarkerY) / span : 1;
  const clamped = Math.max(0, Math.min(1, t));
  return {
    left: frame.left + (frame.hemLeft - frame.left) * clamped,
    right: frame.right + (frame.hemRight - frame.right) * clamped,
  };
}

export function drawArmholeDepth(
  frame: DropShoulderDiagramFrame,
  armholeDepthLabel: string,
  side: "left" | "right" = "right",
): string {
  const x = side === "right" ? frame.right + 20 : frame.left - 20;
  const y1 = frame.top;
  const y2 = frame.armholeMarkerY;
  const midY = (y1 + y2) / 2;
  const title = escapeXml("Armhole depth");
  const value = escapeXml(armholeDepthLabel);
  const garmentX = side === "right" ? frame.right : frame.left;
  const labelDir = side === "right" ? 1 : -1;
  return [
    `<g class="ds-diagram__armhole-depth" data-armhole-depth="true">`,
    `<line x1="${fmtNum(garmentX)}" y1="${fmtNum(y1)}" x2="${fmtNum(x)}" y2="${fmtNum(y1)}" stroke="${DS_ARROW}" stroke-width="1" opacity="0.7" fill="none"/>`,
    `<line x1="${fmtNum(garmentX)}" y1="${fmtNum(y2)}" x2="${fmtNum(x)}" y2="${fmtNum(y2)}" stroke="${DS_ARROW}" stroke-width="1" opacity="0.7" fill="none"/>`,
    `<line x1="${fmtNum(x)}" y1="${fmtNum(y1)}" x2="${fmtNum(x)}" y2="${fmtNum(y2)}" stroke="${DS_ARROW}" stroke-width="1.6" fill="none"/>`,
    endCap(x, y1, true),
    endCap(x, y2, true),
    `<text transform="translate(${fmtNum(x + 12 * labelDir)} ${fmtNum(midY)}) rotate(-90)" text-anchor="middle" fill="${DS_STROKE}" ${textFont(DS_FS_TITLE, DS_FW_TITLE)}>${title}</text>`,
    `<text transform="translate(${fmtNum(x + 28 * labelDir)} ${fmtNum(midY)}) rotate(-90)" text-anchor="middle" fill="${DS_MUTED}" ${textFont(DS_FS_MEASURE)}>${value}</text>`,
    `</g>`,
  ].join("");
}

export function drawBodyLength(
  frame: DropShoulderDiagramFrame,
  bodyLengthLabel: string,
  side: "left" | "right" = "left",
): string {
  if (!bodyLengthLabel) return "";
  const x = side === "left" ? frame.left - 18 : frame.right + 18;
  const y1 = frame.armholeMarkerY;
  const y2 = frame.hemTopY;
  const midY = (y1 + y2) / 2;
  const labelX = side === "left" ? x - 12 : x + 12;
  return [
    `<g class="ds-diagram__body-length">`,
    `<line x1="${fmtNum(x)}" y1="${fmtNum(y1)}" x2="${fmtNum(x)}" y2="${fmtNum(y2)}" stroke="${DS_ARROW}" stroke-width="1.4" fill="none"/>`,
    endCap(x, y1, true),
    endCap(x, y2, true),
    `<text transform="translate(${fmtNum(labelX)} ${fmtNum(midY)}) rotate(-90)" text-anchor="middle" fill="${DS_MUTED}" ${textFont(DS_FS_SMALL)}>${escapeXml(bodyLengthLabel)}</text>`,
    `</g>`,
  ].join("");
}

export function drawHemDepth(frame: DropShoulderDiagramFrame, hemDepthLabel: string): string {
  if (!hemDepthLabel) return "";
  const x = frame.hemRight + 18;
  const y1 = frame.hemTopY;
  const y2 = frame.bottom;
  const midY = (y1 + y2) / 2;
  return [
    `<g class="ds-diagram__hem-depth">`,
    `<line x1="${fmtNum(x)}" y1="${fmtNum(y1)}" x2="${fmtNum(x)}" y2="${fmtNum(y2)}" stroke="${DS_ARROW}" stroke-width="1.4" fill="none"/>`,
    endCap(x, y1, true),
    endCap(x, y2, true),
    `<text x="${fmtNum(x + 8)}" y="${fmtNum(midY + 4)}" fill="${DS_MUTED}" ${textFont(DS_FS_SMALL)}>${escapeXml(hemDepthLabel)}</text>`,
    `</g>`,
  ].join("");
}

/**
 * Finished width from one outer shoulder point to the other, including the neck.
 * The line uses the shoulder span. The caption sits above the neck width label.
 */
export function drawCrossShoulderWidth(
  frame: DropShoulderDiagramFrame,
  stitches: number,
  stitchesPerInch: number,
  unit: MeasurementDisplayUnit,
): string {
  const span = sweaterCrossShoulderSpans({
    stitchesPerInch,
    spansBothShoulders: true,
    fullShoulderStitches: stitches,
  }).crossShoulder;
  if (!span) return "";
  const neckArrowY = frame.top - 14;
  const placed = placeCrossShoulderAboveNeck({
    neckLabelY: neckArrowY - 8,
    neckArrowY,
    shoulderLabelY: frame.top + 16,
    top: 14,
    gap: 22,
  });
  const caption = shoulderSpanCaption(span, unit);
  const midX = (frame.left + frame.right) / 2;
  return [
    `<g data-cross-shoulder="true" data-sts="${fmtNum(span.stitches)}" data-inches="${fmtNum(span.inches)}">`,
    `<line x1="${fmtNum(frame.left)}" y1="${fmtNum(placed.lineY)}" x2="${fmtNum(frame.right)}" y2="${fmtNum(placed.lineY)}" stroke="${DS_ARROW}" stroke-width="1.4" fill="none"/>`,
    endCap(frame.left, placed.lineY, false),
    endCap(frame.right, placed.lineY, false),
    `<text data-role="width-measurement" data-measure="cross-shoulder" data-span="full" x="${fmtNum(midX)}" y="${fmtNum(placed.captionY)}" text-anchor="middle" dominant-baseline="middle" fill="${DS_MUTED}" ${textFont(DS_FS_MEASURE)}>${escapeXml(caption)}</text>`,
    `</g>`,
  ].join("");
}

export function drawBodyWidth(
  frame: DropShoulderDiagramFrame,
  bodyWidthLabel: string,
): string {
  if (!bodyWidthLabel) return "";
  const y = frame.armholeMarkerY + (frame.hemTopY - frame.armholeMarkerY) * 0.32;
  const { left, right } = bodyWidthXAt(frame, y);
  const labelX = (left + right) / 2;
  return [
    `<g class="ds-diagram__body-width" data-body-width="true">`,
    `<line x1="${fmtNum(left)}" y1="${fmtNum(y)}" x2="${fmtNum(right)}" y2="${fmtNum(y)}" stroke="${DS_ARROW}" stroke-width="1.4" fill="none"/>`,
    endCap(left, y, false),
    endCap(right, y, false),
    countMeasureText(bodyWidthLabel, labelX, y - 8, "middle"),
    `</g>`,
  ].join("");
}

export function drawHemWidth(
  frame: DropShoulderDiagramFrame,
  hemStitchesLabel: string,
): string {
  if (!hemStitchesLabel) return "";
  const y = frame.bottom + 22;
  return [
    `<g class="ds-diagram__hem-width" data-cast-on-width="true" data-cast-on-y="${fmtNum(y)}">`,
    `<line x1="${fmtNum(frame.hemLeft)}" y1="${fmtNum(y)}" x2="${fmtNum(frame.hemRight)}" y2="${fmtNum(y)}" stroke="${DS_ARROW}" stroke-width="1.4" fill="none"/>`,
    endCap(frame.hemLeft, y, false),
    endCap(frame.hemRight, y, false),
    countMeasureText(hemStitchesLabel, (frame.hemLeft + frame.hemRight) / 2, y + 16, "middle", ` data-cast-on-width-label="true"`),
    `</g>`,
  ].join("");
}

export function drawNecklineWidthDim(
  frame: DropShoulderDiagramFrame,
  necklineWidthLabel: string,
): string {
  if (!necklineWidthLabel) return "";
  const y = frame.top - 14;
  const x1 = frame.neckLeftX;
  const x2 = frame.neckRightX;
  return [
    `<g data-neckline-width-dim="true">`,
    `<line x1="${fmtNum(x1)}" y1="${fmtNum(y)}" x2="${fmtNum(x2)}" y2="${fmtNum(y)}" stroke="${DS_ARROW}" stroke-width="1.4" fill="none"/>`,
    endCap(x1, y, false),
    endCap(x2, y, false),
    countMeasureText(necklineWidthLabel, (x1 + x2) / 2, y - 8, "middle", ` data-measure="neck"`),
    `</g>`,
  ].join("");
}

export function drawNecklineDepthDim(
  frame: DropShoulderDiagramFrame,
  necklineDepthLabel: string,
  x = frame.neckLeftX + 10,
  options?: {
    deepestY?: number;
    labelPlacement?: "below-center" | "along-line";
  },
): string {
  if (!necklineDepthLabel) return "";
  const y1 = frame.top;
  const y2 = options?.deepestY ?? frame.neckBottomY;
  const placement = options?.labelPlacement ?? "below-center";
  const midY = (y1 + y2) / 2;
  const towardCenter = frame.midX >= x ? 1 : -1;
  const label =
    placement === "along-line"
      ? `<text data-neckline-depth-label="true" transform="translate(${fmtNum(x + 12 * towardCenter)} ${fmtNum(midY)}) rotate(-90)" text-anchor="middle" fill="${DS_MUTED}" ${textFont(DS_FS_SMALL)}>${escapeXml(necklineDepthLabel)}</text>`
      : `<text data-neckline-depth-label="true" x="${fmtNum((frame.neckLeftX + frame.neckRightX) / 2)}" y="${fmtNum(y2 + 14)}" text-anchor="middle" fill="${DS_MUTED}" ${textFont(DS_FS_SMALL)}>${escapeXml(necklineDepthLabel)}</text>`;
  return [
    `<g data-neckline-depth-dim="true" data-neck-depth-top-y="${fmtNum(y1)}" data-neck-depth-bottom-y="${fmtNum(y2)}">`,
    `<line x1="${fmtNum(x)}" y1="${fmtNum(y1)}" x2="${fmtNum(x)}" y2="${fmtNum(y2)}" stroke="${DS_ARROW}" stroke-width="1.3" fill="none"/>`,
    endCap(x, y1, true),
    endCap(x, y2, true),
    label,
    `</g>`,
  ].join("");
}

export function drawArmholeMarker(
  frame: DropShoulderDiagramFrame,
  sides: "both" | "left" | "right" = "both",
): string {
  const y = frame.armholeMarkerY;
  const ticks: string[] = [];
  if (sides === "both" || sides === "left") ticks.push(armholeSideTick(frame.left, y, "left"));
  if (sides === "both" || sides === "right") ticks.push(armholeSideTick(frame.right, y, "right"));
  return [
    `<g class="ds-diagram__armhole-marker" data-armhole-marker="true">`,
    ...ticks,
    `</g>`,
    `<line x1="${fmtNum(frame.hemLeft)}" y1="${fmtNum(frame.hemTopY)}" x2="${fmtNum(frame.hemRight)}" y2="${fmtNum(frame.hemTopY)}" stroke="${DS_STROKE}" stroke-width="1.1" fill="none"/>`,
  ].join("");
}

export function wrapGeneratedDiagramSvg(attrs: {
  ariaLabel: string;
  className: string;
  dataAttrs: Record<string, string | number>;
  title: string;
  body: string;
  /** Defaults to the Drop Shoulder canvas. Set-in sleeve grows both axes around the laid-open sleeve. */
  viewBoxWidth?: number;
  viewBoxHeight?: number;
  /** Inline style. Wins over a parent aspect-ratio so the viewBox is not stretched. */
  style?: string;
}): string {
  const width = attrs.viewBoxWidth && attrs.viewBoxWidth > 0 ? attrs.viewBoxWidth : DS_VB_W;
  const height = attrs.viewBoxHeight && attrs.viewBoxHeight > 0 ? attrs.viewBoxHeight : DS_VB_H;
  const data = Object.entries(attrs.dataAttrs)
    .map(([k, v]) => ` ${k}="${escapeXml(String(v))}"`)
    .join("");
  const style = attrs.style ? ` style="${escapeXml(attrs.style)}"` : "";
  const safeBody = attrs.body.replace(/\bNaN\b/g, "0").replace(/\bInfinity\b/g, "0");
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${fmtNum(width)} ${fmtNum(height)}"` +
    ` width="100%" height="auto" preserveAspectRatio="xMidYMid meet" role="img"` +
    ` aria-label="${escapeXml(attrs.ariaLabel)}"` +
    ` class="${escapeXml(attrs.className)}"` +
    style +
    data +
    `>` +
    `<title>${escapeXml(attrs.title)}</title>` +
    `<rect x="0" y="0" width="${fmtNum(width)}" height="${fmtNum(height)}" fill="#fff"/>` +
    safeBody +
    `</svg>`
  );
}
