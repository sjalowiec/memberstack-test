/**
 * Generated Shaping Notation SVG for Sleeveless Cardigan LEFT FRONT / Round
 * Neck (straight or A-line).
 *
 * Garment geometry is the approved Cardigan Round Stitches & Rows LEFT FRONT
 * silhouette (same model + shared Front garment frame + the shared one-sided
 * scoop). Japanese notation is an annotation layer — not a second drawing
 * model and not a clipped pullover Round neckline. A-line tapers the
 * right/side-seam edge only (`armholeEdgeOnly`).
 */

import { cardiganFrontInitialNeckBindOffStitches } from "./roundNeckNotation";
import {
  armholeTopBaseline,
  dropStackKeepingGaps,
  notationBoxHitsSegment,
  notationElbowLeader,
  notationBoxesOverlap,
  notationLabelBox,
  placeUpwardStackClearOfCeiling,
  rcBaselineGap,
  separateBaseline,
} from "./shapingNotationCrowdLayout";
import { formatRcNotation } from "./sleevelessBackJapaneseNotation";
import { shoulderShapingNotationLinesFromTimeline } from "./shoulderShapingNotation";
import { isSleevelessShapedBodyShape } from "./sleevelessAlineShaping";
import {
  isSleevelessCardiganGarmentStyle,
  isSleevelessVNeckChoice,
} from "./sleevelessFrontDiagramSrc";
import { buildFrontJapaneseNotationReplacements } from "./sleevelessFrontJapaneseNotation";
import {
  buildSleevelessFrontGarmentFrame,
  sleevelessFrontBodySidePoints,
  sleevelessFrontCardiganCenterFrontPoints,
  sleevelessFrontPolylineD,
  sleevelessFrontRightBodyOutlineXAtY,
  sleevelessFrontYAtRc,
  usesSleevelessFrontAlineBodySilhouette,
  type SleevelessFrontGarmentFrame,
  type SleevelessFrontGarmentPt,
} from "./sleevelessFrontGarmentGeometry";
import {
  cardiganRoundNecklineCubic,
  cardiganRoundNecklineCubicD,
  cardiganRoundNecklineCurveD,
  cardiganRoundScoopXAtY,
} from "./sleevelessFrontCardiganRoundNeckCurve";
import { collectRoundFrontInnerNeckShapingPoints } from "./sleevelessFrontRoundShapingNotationDiagramSvg";
import { setInCenterSeamHalfNotation } from "./setInSleeve/setInCenterSeamHalfNotation";
import {
  buildSleevelessFrontStsRowsDiagramModel,
  isSleevelessFrontStsRowsRoundNeckline,
  type SleevelessFrontStsRowsDiagramModel,
} from "./sleevelessFrontStsRowsDiagramModel";
import type { SleevelessBackPatternResult } from "./sleevelessPatternOutput";
import {
  SET_IN_FRONT_SHOULDER_CLEARANCE,
  SET_IN_FRONT_SHOULDER_RAISE,
  drawSetInPatternHemBand,
  drawSetInShoulderNotation,
  isSetInSleeveDiagramPattern,
} from "./setInSleeve/setInSleeveDiagramPresentation";

const VB_W = 400;
const VB_H = 480;

const STROKE = "#1a1a1a";
const FILL = "#f4f6f1";
const MUTED = "#4b5563";
const GUIDE = "#bdbec0";
const FONT = "Poppins, system-ui, Arial, sans-serif";
const FS_NOTATION = 17;
const FS_RC = 14;
const NOTATION_GAP = 24;
const NECK_NOTATION_GAP = 24;
const RC_RESET_GAP = Math.round(FS_RC * 1.75);
const SHOULDER_SLOPE_T = 0.3;
const SHOULDER_OUT_RIGHT = 14;
const SHOULDER_OUT_UP = 6;
const SHOULDER_OUTLINE_CLEARANCE = 12;
const ARMHOLE_LABEL_CLEARANCE = 14;
const ARMHOLE_LABEL_SAFE_MAX_X = VB_W - 16;
/** Gap from the scoop edge into the garment interior. */
const SCOOP_EDGE_GAP = 10;
/** Minimum space between RC-gutter anchor (right edge of RC text) and neck-block left edge. */
const RC_GUTTER_MIN_CLEARANCE = 24;
const BODY_NOTATION_GAP = 24;
const BODY_LABEL_OUTLINE_CLEARANCE = 18;

type Pt = SleevelessFrontGarmentPt;
type Frame = SleevelessFrontGarmentFrame;

type NotationLabels = {
  castOn: string;
  armholeBo: string;
  armholeShaping: string;
  neckBo: string;
  neckShaping: string;
  shoulderShaping: string;
  bodyShaping: string;
  rcCastOn: string;
  rcHem: string;
  rcArmholeBo: string;
  rcReset: string;
  rcNeckStart: string;
  rcShoulderStart: string;
};

function escapeXml(text: string): string {
  return String(text ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function fmtNum(n: number): string {
  if (!Number.isFinite(n)) return "0";
  return String(Math.round(n * 100) / 100);
}

function clamp(n: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, n));
}

function textFont(size: number, weight?: number): string {
  const w = weight != null ? ` font-weight="${weight}"` : "";
  return `font-family="${FONT}" font-size="${size}"${w}`;
}

const polylineD = sleevelessFrontPolylineD;
const yAtRc = sleevelessFrontYAtRc;
const buildCardiganRoundFrame = buildSleevelessFrontGarmentFrame;

function drawSilhouette(frame: Frame, tapered: boolean): string {
  const leftBody = sleevelessFrontCardiganCenterFrontPoints(frame);
  const rightBody = sleevelessFrontBodySidePoints(frame, "right", tapered);
  const rightArmhole: Pt[] = [
    { x: frame.right, y: frame.armholeStartY },
    { x: frame.boRight, y: frame.armholeStartY },
    { x: frame.afterRight, y: frame.lastArmholeY },
    { x: frame.afterRight, y: frame.shoulderY },
  ];
  const rightShoulder: Pt[] = [
    { x: frame.afterRight, y: frame.shoulderY },
    { x: frame.neckRight, y: frame.neckCornerY },
  ];
  const cubic = cardiganRoundNecklineCubic(frame);
  const necklineD = cardiganRoundNecklineCurveD(frame, fmtNum);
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
    cardiganRoundNecklineCubicD(cubic, fmtNum),
    `L ${fmtNum(frame.afterRight)} ${fmtNum(frame.shoulderY)}`,
    `L ${fmtNum(frame.afterRight)} ${fmtNum(frame.lastArmholeY)}`,
    `L ${fmtNum(frame.boRight)} ${fmtNum(frame.armholeStartY)}`,
    `L ${fmtNum(frame.right)} ${fmtNum(frame.armholeStartY)}`,
    ...rightClose.map((pt) => `L ${fmtNum(pt.x)} ${fmtNum(pt.y)}`),
    "Z",
  ].join(" ");
  return [
    `<path class="sleeveless-cardigan-round-notation__body" data-role="body-outline" d="${silhouette}" fill="${FILL}" stroke="${STROKE}" stroke-width="1.6" stroke-linejoin="round"/>`,
    `<path data-role="center-front-edge" d="${polylineD(leftBody)}" fill="none" stroke="none"/>`,
    `<path data-role="left-body-path" d="${polylineD(leftBody)}" fill="none" stroke="none"/>`,
    `<path data-role="right-body-path" data-shaping-edge="side-seam" d="${polylineD(rightBody)}" fill="none" stroke="none"/>`,
    `<path data-role="armhole-outline" data-side="right" d="${polylineD(rightArmhole)}" fill="none" stroke="none"/>`,
    `<path data-role="neckline-outline" data-contour="one-sided-scoop" d="${necklineD}" fill="none" stroke="none"/>`,
    `<path data-role="shoulder-outline" data-side="right" data-contour="slope" d="${polylineD(rightShoulder)}" fill="none" stroke="none"/>`,
    `<g data-role="cf-neck-start" data-x="${fmtNum(frame.neckLeft)}" data-y="${fmtNum(frame.neckStartY)}"></g>`,
  ].join("");
}

function drawNotationStack(
  lines: readonly string[],
  x: number,
  lastBaselineY: number,
  attrs: string,
  textAnchor: "middle" | "start" | "end" = "middle",
  gap: number = NOTATION_GAP,
): string {
  const cleaned = lines.filter((line) => line.length > 0);
  if (cleaned.length === 0) return "";
  return cleaned
    .map((line, i) => {
      const y = lastBaselineY - i * gap;
      return `<text x="${fmtNum(x)}" y="${fmtNum(y)}" text-anchor="${textAnchor}" fill="${MUTED}" ${textFont(FS_NOTATION)} ${attrs}>${escapeXml(line)}</text>`;
    })
    .join("");
}

function dashedLine(x1: number, y: number, x2: number, role: string, extra = ""): string {
  return `<line data-role="${role}" x1="${fmtNum(x1)}" y1="${fmtNum(y)}" x2="${fmtNum(x2)}" y2="${fmtNum(y)}" stroke="${GUIDE}" stroke-width="1" stroke-dasharray="4 3" fill="none"${extra}/>`;
}

function rcText(x: number, y: number, text: string, role: string, extra = ""): string {
  if (!text) return "";
  return `<text data-role="${role}" x="${fmtNum(x)}" y="${fmtNum(y)}" text-anchor="end" dominant-baseline="middle" fill="${MUTED}" ${textFont(FS_RC)}${extra}>${escapeXml(text)}</text>`;
}

function eventHook(role: string, displayRc: number, garmentRc: number, y: number): string {
  return `<g data-role="${role}" data-rc="${escapeXml(formatRcNotation(displayRc))}" data-garment-rc="${fmtNum(garmentRc)}" data-y="${fmtNum(y)}"></g>`;
}

function rightShoulderOutlineXAtY(frame: Frame, y: number): number {
  if (y >= frame.shoulderY) return frame.afterRight;
  if (y <= frame.neckCornerY) return frame.neckRight;
  const span = frame.shoulderY - frame.neckCornerY;
  if (!(span > 0)) return Math.max(frame.afterRight, frame.neckRight);
  const t = clamp((frame.shoulderY - y) / span, 0, 1);
  return frame.afterRight + t * (frame.neckRight - frame.afterRight);
}

function rightArmholeOutlineXAtY(frame: Frame, y: number): number {
  if (y >= frame.armholeStartY) return frame.right;
  if (y <= frame.lastArmholeY) return frame.afterRight;
  const span = frame.armholeStartY - frame.lastArmholeY;
  if (!(span > 0)) return Math.max(frame.right, frame.afterRight);
  const t = clamp((frame.armholeStartY - y) / span, 0, 1);
  return frame.boRight + t * (frame.afterRight - frame.boRight);
}

function stackYs(lastBaselineY: number, count: number, gap: number, direction: "up" | "down"): number[] {
  const n = Math.max(1, count);
  return Array.from({ length: n }, (_, i) =>
    direction === "down" ? lastBaselineY + i * gap : lastBaselineY - i * gap,
  );
}

function buildLabels(
  result: SleevelessBackPatternResult,
  patternData: unknown,
  shoulderShaping: string,
): NotationLabels {
  const repl = buildFrontJapaneseNotationReplacements(result, patternData);
  return {
    castOn: repl["jp-caston"] ?? "",
    armholeBo: repl["jp-armhole-bo"] ?? "",
    armholeShaping: repl["jp-armhole-shaping"] ?? "",
    neckBo: repl["jp-neckline-bo"] ?? "",
    neckShaping: repl["jp-neckline-shaping"] ?? "",
    shoulderShaping,
    bodyShaping: repl["jp-body-shaping"] ?? "",
    rcCastOn: repl["rc-caston"] ?? "",
    rcHem: repl["rc-hem"] ?? "",
    rcArmholeBo: repl["rc-armhole-bo"] ?? "",
    rcReset: repl.rc_reset ?? "",
    rcNeckStart: repl["rc-neckline-start"] ?? "",
    rcShoulderStart: repl["rc-shoulder-start"] ?? "",
  };
}

/** LEFT FRONT shoulder strings — front timeline + cardigan one-shoulder budget. */
function cardiganRoundFrontShoulderNotationLines(
  result: SleevelessBackPatternResult,
  model: SleevelessFrontStsRowsDiagramModel,
): string[] {
  const timeline = frontTimeline(result);
  if (timeline.length === 0) return [];
  return shoulderShapingNotationLinesFromTimeline(timeline, "right", undefined, {
    shoulderStitchesBudget: model.shoulder.stitchesPerSide,
  });
}

function displayRcAfterArmholeReset(garmentRc: number, armholeStart: number): number {
  return Math.max(0, Math.floor(garmentRc) - Math.floor(armholeStart));
}

function frontTimeline(result: SleevelessBackPatternResult) {
  return result.frontNeckShoulderTimeline ?? result.frontNeckShoulderShapingChart.timeline ?? [];
}

function resolveCardiganCfNeckBindOffSts(
  result: SleevelessBackPatternResult,
  model: SleevelessFrontStsRowsDiagramModel,
): number {
  const fromDebug = result.debug.cardiganFrontInitialNeckBindOffStitches;
  if (typeof fromDebug === "number" && Number.isFinite(fromDebug) && fromDebug > 0) {
    return Math.round(fromDebug);
  }
  if (
    isSleevelessFrontStsRowsRoundNeckline(model.neckline) &&
    model.neckline.centerBindOffStitches > 0
  ) {
    return Math.round(model.neckline.centerBindOffStitches);
  }
  return cardiganFrontInitialNeckBindOffStitches(
    model.widths.necklineStitches,
    isSleevelessFrontStsRowsRoundNeckline(model.neckline) ? model.neckline.depthRows : 0,
  );
}

function isSupportedCardiganRoundModel(model: SleevelessFrontStsRowsDiagramModel): boolean {
  if (model.piece !== "front" || model.garmentStyle !== "cardigan") return false;
  if (model.frontPiece !== "leftFront") return false;
  if (model.neckline.style !== "round") return false;
  if (model.neckline.construction !== "half-front-cf") return false;
  if (model.bodyShape === "straight") return model.bodyShaping.direction === "straight";
  return model.bodyShape === "aline";
}

function unsupportedSvg(): string {
  return [
    `<svg xmlns="http://www.w3.org/2000/svg" class="sleeveless-cardigan-round-notation-svg" viewBox="0 0 ${VB_W} ${VB_H}" width="100%" height="auto" preserveAspectRatio="xMidYMid meet" role="img" data-sleeveless-cardigan-round-generated-notation="true" data-supported="false">`,
    `<title>Sleeveless Cardigan Round-neck Front shaping notation unavailable</title>`,
    `<rect x="0" y="0" width="${VB_W}" height="${VB_H}" fill="#fff"/>`,
    `</svg>`,
  ].join("");
}

export function shouldUseGeneratedSleevelessFrontCardiganRoundNotation(
  result: SleevelessBackPatternResult,
  patternData?: unknown,
): boolean {
  if (!isSleevelessCardiganGarmentStyle(patternData ?? {})) return false;
  if (isSleevelessVNeckChoice(patternData)) return false;
  if (
    isSleevelessShapedBodyShape(
      patternData && typeof patternData === "object" && !Array.isArray(patternData)
        ? (patternData as Record<string, unknown>)
        : {},
    )
  ) {
    return false;
  }
  if (!result.frontNeckShoulderChartUsesLiveRows) return false;
  const model = buildSleevelessFrontStsRowsDiagramModel(result, patternData);
  return model != null && isSupportedCardiganRoundModel(model);
}

export function buildSleevelessFrontCardiganRoundShapingNotationDiagramSvg(
  result: SleevelessBackPatternResult,
  patternData?: unknown,
): string {
  if (!shouldUseGeneratedSleevelessFrontCardiganRoundNotation(result, patternData)) {
    return unsupportedSvg();
  }
  let model = buildSleevelessFrontStsRowsDiagramModel(result, patternData);
  if (
    !model ||
    !isSupportedCardiganRoundModel(model) ||
    !isSleevelessFrontStsRowsRoundNeckline(model.neckline)
  ) {
    return unsupportedSvg();
  }

  const pieceNotation = setInCenterSeamHalfNotation(result);
  if (pieceNotation && isSleevelessFrontStsRowsRoundNeckline(model.neckline)) {
    const armholeStartRc = model.armhole.startGarmentRc;
    model = {
      ...model,
      neckline: {
        ...model.neckline,
        startGarmentRc:
          pieceNotation.neckStartLocalRc !== undefined
            ? armholeStartRc + pieceNotation.neckStartLocalRc
            : model.neckline.startGarmentRc,
      },
      shoulder: {
        ...model.shoulder,
        startGarmentRc:
          pieceNotation.shoulderStartLocalRc !== undefined
            ? armholeStartRc + pieceNotation.shoulderStartLocalRc
            : model.shoulder.startGarmentRc,
      },
    };
  }

  const { frame, bands } = buildCardiganRoundFrame(model);
  const tapered = usesSleevelessFrontAlineBodySilhouette(model);
  const frontShoulderLines = pieceNotation
    ? pieceNotation.shoulderLines
    : cardiganRoundFrontShoulderNotationLines(result, model);
  const labels = buildLabels(result, patternData ?? {}, frontShoulderLines.join("\n"));
  const armholeStart = model.armhole.startGarmentRc;
  const neckStartGarmentRc = model.neckline.startGarmentRc;
  const timeline = frontTimeline(result);
  const neckPoints = collectRoundFrontInnerNeckShapingPoints(timeline, pieceNotation?.side ?? "right");
  const cfNeckBoSts =
    pieceNotation && pieceNotation.neckOpeningStitches > 0
      ? pieceNotation.neckOpeningStitches
      : resolveCardiganCfNeckBindOffSts(result, model);
  const neckBoSource = pieceNotation
    ? "center-seam-half-timeline"
    : "cardiganFrontInitialNeckBindOffStitches";
  const gutterX = Math.max(8, frame.left - 10);
  const resetY = labels.rcReset ? frame.armholeStartY - RC_RESET_GAP : frame.armholeStartY;
  const hemMidX = (frame.hemLeft + frame.hemRight) / 2;
  const d = result.debug;

  const parts: string[] = [
    drawSilhouette(frame, tapered),
    drawSetInPatternHemBand({
      patternData,
      hemRows: model.rows.hemRows,
      hemY: frame.hemY,
      bottomY: frame.bottomY,
      leftSide: sleevelessFrontCardiganCenterFrontPoints(frame),
      rightSide: sleevelessFrontBodySidePoints(frame, "right", tapered),
      outlineStroke: STROKE,
    }),
    dashedLine(
      gutterX + 6,
      frame.armholeStartY,
      frame.right + 8,
      "armhole-start",
      ` data-garment-rc="${fmtNum(armholeStart)}" data-y="${fmtNum(frame.armholeStartY)}"`,
    ),
    dashedLine(
      gutterX + 6,
      frame.neckStartY,
      frame.neckRight,
      "neck-start",
      ` data-garment-rc="${fmtNum(neckStartGarmentRc)}" data-rc="${escapeXml(labels.rcNeckStart)}" data-y="${fmtNum(frame.neckStartY)}"`,
    ),
    dashedLine(
      frame.afterLeft,
      frame.shoulderY,
      frame.afterRight,
      "shoulder-start",
      ` data-rc="${escapeXml(labels.rcShoulderStart)}" data-y="${fmtNum(frame.shoulderY)}"`,
    ),
  ];
  if (d.hemRows > 0) {
    parts.push(
      dashedLine(gutterX + 6, frame.hemY, frame.left + 12, "hem", ` data-y="${fmtNum(frame.hemY)}"`),
    );
  }
  parts.push(
    rcText(gutterX, frame.bottomY, labels.rcCastOn, "rc-caston", ` data-rc="${escapeXml(labels.rcCastOn)}"`),
  );
  if (d.hemRows > 0) {
    parts.push(rcText(gutterX, frame.hemY, labels.rcHem, "rc-hem", ` data-rc="${escapeXml(labels.rcHem)}"`));
  }
  parts.push(
    rcText(
      gutterX,
      frame.armholeStartY,
      labels.rcArmholeBo,
      "armhole-start-rc",
      ` data-rc="${escapeXml(labels.rcArmholeBo)}" data-garment-rc="${fmtNum(armholeStart)}"`,
    ),
  );
  if (labels.rcReset) {
    parts.push(
      rcText(gutterX, resetY, labels.rcReset, "rc-reset", ` data-rc="${escapeXml(labels.rcReset)}"`),
    );
  }
  const neckStartOffset =
    labels.rcReset && Math.abs(frame.neckStartY - frame.armholeStartY) < 1.5
      ? RC_RESET_GAP + Math.round(FS_RC * 1.25)
      : 0;
  const neckRcY = separateBaseline(
    frame.neckStartY - neckStartOffset,
    [resetY, frame.armholeStartY, frame.shoulderY],
    rcBaselineGap(FS_RC),
    { min: 16, max: VB_H - 16 },
  );
  parts.push(
    rcText(
      gutterX,
      neckRcY,
      labels.rcNeckStart,
      "neck-start-rc",
      ` data-rc="${escapeXml(labels.rcNeckStart)}" data-garment-rc="${fmtNum(neckStartGarmentRc)}"`,
    ),
  );
  const shareTopRcGuide = Math.abs(neckRcY - frame.shoulderY) < FS_RC;
  if (labels.rcShoulderStart && !shareTopRcGuide) {
    parts.push(
      rcText(
        gutterX,
        frame.shoulderY,
        labels.rcShoulderStart,
        "shoulder-start-rc",
        ` data-rc="${escapeXml(labels.rcShoulderStart)}"`,
      ),
    );
  }

  if (model.armhole.bindOffStsEachSide > 0) {
    parts.push(eventHook("armhole-event", 0, armholeStart, frame.armholeStartY));
  }
  for (const ev of model.armhole.events.filter((e) => e.kind === "decrease")) {
    parts.push(
      eventHook(
        "armhole-event",
        displayRcAfterArmholeReset(ev.garmentRc, armholeStart),
        ev.garmentRc,
        yAtRc(ev.garmentRc, bands),
      ),
    );
  }
  parts.push(
    eventHook(
      "neck-start",
      displayRcAfterArmholeReset(neckStartGarmentRc, armholeStart),
      neckStartGarmentRc,
      frame.neckStartY,
    ),
  );
  if (cfNeckBoSts > 0) {
    parts.push(
      eventHook(
        "cf-neck-bo-event",
        displayRcAfterArmholeReset(neckStartGarmentRc, armholeStart),
        neckStartGarmentRc,
        frame.neckStartY,
      ),
    );
  }
  for (const pt of neckPoints) {
    parts.push(
      eventHook(
        "neck-event",
        displayRcAfterArmholeReset(pt.row, armholeStart),
        pt.row,
        yAtRc(pt.row, bands),
      ),
    );
  }
  for (const pt of model.shoulder.points) {
    parts.push(
      eventHook(
        "shoulder-event",
        displayRcAfterArmholeReset(pt.row, armholeStart),
        pt.row,
        yAtRc(pt.row, bands),
      ),
    );
  }
  if (tapered) {
    for (const row of model.bodyShaping.rowNumbers) {
      parts.push(
        `<g data-role="body-event" data-rc="${escapeXml(formatRcNotation(row))}" data-garment-rc="${fmtNum(row)}" data-y="${fmtNum(yAtRc(row, bands))}" data-body-shaping-direction="${model.bodyShaping.direction}"></g>`,
      );
    }
  }

  const garmentEdgeXAt = (y: number) => {
    if (y >= frame.armholeStartY - 0.5) return sleevelessFrontRightBodyOutlineXAtY(frame, y, tapered);
    if (y >= frame.lastArmholeY) return Math.max(rightArmholeOutlineXAtY(frame, y), frame.afterRight);
    return Math.max(rightShoulderOutlineXAtY(frame, y), frame.afterRight);
  };
  const labelXClearOfGarment = (preferredX: number, y: number, line: string) => {
    const box = notationLabelBox(preferredX, y, line, FS_NOTATION, "start");
    const edge = garmentEdgeXAt(y);
    if (box.left >= edge - 1) return preferredX;
    return clamp(edge + ARMHOLE_LABEL_CLEARANCE, edge + ARMHOLE_LABEL_CLEARANCE, ARMHOLE_LABEL_SAFE_MAX_X);
  };

  const ahLines = labels.armholeShaping.split("\n").filter(Boolean);
  const armholeStack = [
    { role: "armhole-bo", notation: labels.armholeBo, line: labels.armholeBo },
    ...ahLines.map((line) => ({
      role: "armhole-shaping",
      notation: labels.armholeShaping,
      line,
    })),
  ].filter((entry) => entry.line.length > 0);
  const armholeBoY = frame.armholeStartY;
  const armholePlaced = placeUpwardStackClearOfCeiling({
    count: armholeStack.length,
    startY: armholeBoY,
    gap: NECK_NOTATION_GAP,
    topBaseline: armholeTopBaseline(frame.shoulderY, FS_NOTATION),
    belowY: frame.armholeStartY + NECK_NOTATION_GAP,
  });
  const armholeYs = armholePlaced.ys;
  const armholeUpYs = armholeYs.filter((y, index) => index === 0 || y <= armholeBoY + 0.5);
  const armholeOutlineX = armholeUpYs.reduce(
    (maxX, y) => Math.max(maxX, rightArmholeOutlineXAtY(frame, y)),
    frame.afterRight,
  );
  const armholeLabelX = clamp(
    armholeOutlineX + ARMHOLE_LABEL_CLEARANCE,
    armholeOutlineX + ARMHOLE_LABEL_CLEARANCE,
    ARMHOLE_LABEL_SAFE_MAX_X,
  );
  parts.push(
    `<g data-role="armhole-label-zone" data-x="${fmtNum(armholeLabelX)}" data-y="${fmtNum(armholeBoY)}" data-outline-x="${fmtNum(armholeOutlineX)}" data-clearance="${fmtNum(ARMHOLE_LABEL_CLEARANCE)}"></g>`,
  );
  const armholePlacedLabels = armholeStack.map((entry, i) => {
    const y = armholeYs[i]!;
    const x =
      y > frame.armholeStartY + 1 ? labelXClearOfGarment(armholeLabelX, y, entry.line) : armholeLabelX;
    return { entry, x, y };
  });
  for (const [i, placed] of armholePlacedLabels.entries()) {
    parts.push(
      `<text data-role="${placed.entry.role}" data-notation="${escapeXml(placed.entry.notation)}" data-label-zone="armhole" data-stack-order="${i}" x="${fmtNum(placed.x)}" y="${fmtNum(placed.y)}" text-anchor="start" fill="${MUTED}" ${textFont(FS_NOTATION)}>${escapeXml(placed.entry.line)}</text>`,
    );
  }
  if (armholePlaced.firstOverflow >= 0) {
    parts.push(
      notationElbowLeader({
        role: "armhole-label-leader",
        edgeX: frame.afterRight,
        edgeY: frame.lastArmholeY,
        labelX: armholeLabelX,
        labelY: armholeYs[armholePlaced.firstOverflow]!,
      }),
    );
  }

  const neckShapingLines = labels.neckShaping.split("\n").filter(Boolean);
  const neckStack = [
    { role: "neck-bo", notation: labels.neckBo, line: labels.neckBo },
    ...neckShapingLines.map((line) => ({
      role: "neck-shaping",
      notation: labels.neckShaping,
      line,
    })),
  ].filter((entry) => entry.line.length > 0);
  const scoopTop = Math.min(frame.neckStartY, frame.neckCornerY);
  const neckStackH = Math.max(0, (neckStack.length - 1) * NECK_NOTATION_GAP);
  const preferredBoY = frame.neckStartY;
  const topIfPreferred = preferredBoY - neckStackH;
  const minTop = scoopTop + 8;
  const neckLastBaseline =
    topIfPreferred < minTop ? preferredBoY + (minTop - topIfPreferred) : preferredBoY;
  const preliminaryNeckYs = stackYs(neckLastBaseline, neckStack.length, NECK_NOTATION_GAP, "up");
  const preliminaryMidY =
    preliminaryNeckYs.length > 0
      ? (Math.min(...preliminaryNeckYs) + Math.max(...preliminaryNeckYs)) / 2
      : frame.neckStartY;
  const scoopX = cardiganRoundScoopXAtY(frame, preliminaryMidY);
  const rcSafeX = gutterX + RC_GUTTER_MIN_CLEARANCE;
  const neckLabelX = clamp(Math.max(scoopX + SCOOP_EDGE_GAP, rcSafeX), rcSafeX, ARMHOLE_LABEL_SAFE_MAX_X);
  const roundNeckLineFits = (line: string, baseline: number) => {
    if (baseline <= frame.neckCornerY + 2) return false;
    const box = notationLabelBox(neckLabelX, baseline, line, FS_NOTATION, "start");
    const samples = [baseline - FS_NOTATION * 0.35, baseline];
    for (const y of samples) {
      if (y >= frame.neckStartY || y <= frame.neckCornerY) continue;
      if ((box.left + box.right) / 2 < cardiganRoundScoopXAtY(frame, y) + 2) return false;
      const slopeX = rightShoulderOutlineXAtY(frame, y);
      const inset = (box.right - box.left) * 0.2;
      if (slopeX > box.left + inset && slopeX < box.right - inset) return false;
    }
    if (
      notationBoxHitsSegment(box, frame.neckRight, frame.neckCornerY, frame.afterRight, frame.shoulderY, 6) ||
      notationBoxHitsSegment(box, frame.neckLeft, frame.shoulderY, frame.afterRight, frame.shoulderY, 6) ||
      notationBoxHitsSegment(box, frame.neckLeft, frame.neckStartY, frame.neckRight, frame.neckStartY, 6) ||
      notationBoxHitsSegment(box, frame.neckLeft, frame.armholeStartY, frame.right, frame.armholeStartY, 4)
    ) {
      return false;
    }
    return true;
  };
  const neckYs = dropStackKeepingGaps({
    ys: preliminaryNeckYs,
    gap: NECK_NOTATION_GAP,
    limit: Math.min(VB_H - 28, frame.armholeStartY + NECK_NOTATION_GAP * 2),
    fits: (index, baseline) => roundNeckLineFits(neckStack[index]?.line ?? "", baseline),
  });
  const inBand = neckYs.filter((y) => y <= frame.neckStartY + 0.5);
  const neckDrawnLast =
    inBand.length > 0 ? Math.max(...inBand) : neckYs.length > 0 ? Math.max(...neckYs) : neckLastBaseline;
  const neckTopY = neckYs.length > 0 ? Math.min(...neckYs) : frame.neckStartY;
  const neckLeaderEdgeY = Math.min(frame.neckStartY, Math.max(neckTopY, frame.neckCornerY + 1));
  const neckLeaderEdgeX = cardiganRoundScoopXAtY(frame, neckLeaderEdgeY);
  parts.push(
    `<g data-role="neck-label-zone" data-x="${fmtNum(neckLabelX)}" data-y="${fmtNum(neckDrawnLast)}" data-scoop-x="${fmtNum(scoopX)}" data-rc-safe-x="${fmtNum(rcSafeX)}" data-placement="cardigan-round-scoop"></g>`,
  );
  const neckLeavesScoop = neckYs.some((y) => y > frame.neckStartY + 1);
  if (!neckLeavesScoop && (neckTopY >= frame.neckStartY - 2 || neckLabelX - neckLeaderEdgeX > 22)) {
    parts.push(
      notationElbowLeader({
        role: "neck-label-leader",
        edgeX: neckLeaderEdgeX,
        edgeY: neckLeaderEdgeY,
        labelX: neckLabelX,
        labelY: neckTopY,
      }),
    );
  }
  const neckXClearOfBody = (y: number, line: string) => {
    if (y <= frame.neckStartY + 1) return neckLabelX;
    let x = labelXClearOfGarment(neckLabelX, y, line);
    if (x === neckLabelX) return x;
    for (const arm of armholePlacedLabels) {
      const neckBox = notationLabelBox(x, y, line, FS_NOTATION, "start");
      const armBox = notationLabelBox(arm.x, arm.y, arm.entry.line, FS_NOTATION, "start");
      if (!notationBoxesOverlap(neckBox, armBox, 2)) continue;
      x = clamp(armBox.right + 6, armBox.right + 6, ARMHOLE_LABEL_SAFE_MAX_X);
    }
    const settled = notationLabelBox(x, y, line, FS_NOTATION, "start");
    const stillHits = armholePlacedLabels.some((arm) =>
      notationBoxesOverlap(
        settled,
        notationLabelBox(arm.x, arm.y, arm.entry.line, FS_NOTATION, "start"),
        2,
      ),
    );
    return stillHits ? neckLabelX : x;
  };
  const neckPlaced = neckStack.map((entry, i) => {
    const y = neckYs[i]!;
    const x = neckXClearOfBody(y, entry.line);
    return { entry, x, y, moved: x !== neckLabelX };
  });
  for (const [i, placed] of neckPlaced.entries()) {
    parts.push(
      `<text data-role="${placed.entry.role}" data-notation="${escapeXml(placed.entry.notation)}" data-label-zone="neck" data-stack-order="${i}" x="${fmtNum(placed.x)}" y="${fmtNum(placed.y)}" text-anchor="start" fill="${MUTED}" ${textFont(FS_NOTATION)}>${escapeXml(placed.entry.line)}</text>`,
    );
  }
  const firstMovedNeck = neckPlaced.find((item) => item.moved);
  if (firstMovedNeck) {
    parts.push(
      notationElbowLeader({
        role: "neck-label-leader",
        edgeX: frame.neckRight,
        edgeY: frame.neckStartY,
        labelX: firstMovedNeck.x,
        labelY: firstMovedNeck.y,
      }),
    );
  }

  const shLines = labels.shoulderShaping.split("\n").filter(Boolean);
  const shAnchorX = frame.afterRight + SHOULDER_SLOPE_T * (frame.neckRight - frame.afterRight);
  const shAnchorY = frame.shoulderY + SHOULDER_SLOPE_T * (frame.neckCornerY - frame.shoulderY);
  const shLastBaseline = shAnchorY - SHOULDER_OUT_UP;
  const shYs = stackYs(shLastBaseline, shLines.length, NOTATION_GAP, "up");
  const shoulderOutlineX = shYs.reduce(
    (maxX, y) => Math.max(maxX, rightShoulderOutlineXAtY(frame, y)),
    frame.afterRight,
  );
  const setInShoulder = isSetInSleeveDiagramPattern(patternData)
    ? drawSetInShoulderNotation({
        lines: shLines,
        notation: labels.shoulderShaping,
        shoulderY: frame.shoulderY,
        neckCornerY: frame.neckCornerY,
        outlineXAtY: (y) => rightShoulderOutlineXAtY(frame, y),
        fontSize: FS_NOTATION,
        gap: NOTATION_GAP,
        maxX: ARMHOLE_LABEL_SAFE_MAX_X,
        clearance: SET_IN_FRONT_SHOULDER_CLEARANCE,
        raise: SET_IN_FRONT_SHOULDER_RAISE,
        fill: MUTED,
        textFont: textFont(FS_NOTATION),
        escapeXml,
      })
    : null;
  if (setInShoulder) {
    parts.push(setInShoulder.markup);
  } else {
    const shLabelX = clamp(
      Math.max(shAnchorX + SHOULDER_OUT_RIGHT, shoulderOutlineX + SHOULDER_OUTLINE_CLEARANCE),
      shoulderOutlineX + SHOULDER_OUTLINE_CLEARANCE,
      ARMHOLE_LABEL_SAFE_MAX_X,
    );
    parts.push(
      `<g data-role="shoulder-label-zone" data-x="${fmtNum(shLabelX)}" data-y="${fmtNum(shLastBaseline)}" data-outline-x="${fmtNum(shoulderOutlineX)}" data-slope-t="${fmtNum(SHOULDER_SLOPE_T)}"></g>`,
    );
    for (const [i, line] of shLines.entries()) {
      const y = shYs[i] ?? shLastBaseline;
      parts.push(
        `<text data-role="shoulder-shaping" data-label-zone="shoulder" data-notation="${escapeXml(labels.shoulderShaping)}" data-stack-order="${i}" x="${fmtNum(shLabelX)}" y="${fmtNum(y)}" text-anchor="start" fill="${MUTED}" ${textFont(FS_NOTATION)}>${escapeXml(line)}</text>`,
      );
    }
  }
  parts.push(
    `<text data-role="cast-on" data-notation="${escapeXml(labels.castOn)}" x="${fmtNum(hemMidX)}" y="${fmtNum(Math.min(VB_H - 8, frame.bottomY + 16))}" text-anchor="middle" fill="${MUTED}" ${textFont(FS_NOTATION)}>${escapeXml(labels.castOn)}</text>`,
  );
  const bodyLines = tapered ? labels.bodyShaping.split("\n").filter(Boolean) : [];
  let bodyLabelX = 0;
  let bodyOutlineX = 0;
  let bodyLastBaseline = 0;
  if (bodyLines.length > 0) {
    const bodyMidY = (frame.shapeStartY + frame.shapeEndY) / 2;
    const bodyStackH = Math.max(0, (bodyLines.length - 1) * BODY_NOTATION_GAP);
    bodyLastBaseline = clamp(
      bodyMidY + bodyStackH / 2,
      frame.armholeStartY + 40 + bodyStackH,
      frame.bottomY - 28,
    );
    bodyOutlineX = sleevelessFrontRightBodyOutlineXAtY(frame, bodyLastBaseline, tapered);
    bodyLabelX = bodyOutlineX + BODY_LABEL_OUTLINE_CLEARANCE;
    parts.push(
      `<g data-role="body-shaping-label-zone" data-body-label-x="${fmtNum(bodyLabelX)}" data-body-outline-x-at-label="${fmtNum(bodyOutlineX)}" data-body-label-y="${fmtNum(bodyLastBaseline)}" data-body-label-clearance="${BODY_LABEL_OUTLINE_CLEARANCE}"></g>`,
    );
    parts.push(
      drawNotationStack(
        bodyLines,
        bodyLabelX,
        bodyLastBaseline,
        `data-role="body-shaping" data-label-zone="body" data-notation="${escapeXml(labels.bodyShaping)}"`,
        "start",
        BODY_NOTATION_GAP,
      ),
    );
  }

  const safeBody = parts
    .join("")
    .replace(/\bNaN\b/g, "0")
    .replace(/\bInfinity\b/g, "0")
    .replace(/\bundefined\b/g, "");
  const desc = `Sleeveless Cardigan left Front Round-neck shaping notation. ${labels.castOn}. Neck ${labels.rcNeckStart}. Armhole ${labels.rcArmholeBo}.`;

  return [
    `<svg xmlns="http://www.w3.org/2000/svg" class="sleeveless-cardigan-round-notation-svg" viewBox="0 0 ${VB_W} ${VB_H}" role="img" aria-labelledby="sleeveless-cardigan-round-notation-title" data-sleeveless-cardigan-round-generated-notation="true" data-supported="true" data-piece="front" data-garment-style="cardigan" data-front-piece="leftFront" data-neckline-style="round" data-neckline-construction="half-front-cf" data-body-shape="${escapeXml(model.bodyShape)}" data-body-shaping-direction="${escapeXml(model.bodyShaping.direction)}" data-body-start-stitches="${fmtNum(model.bodyShaping.hemStitches)}" data-body-end-stitches="${fmtNum(model.bodyShaping.bustStitches)}" data-body-shaping-start-rc="${fmtNum(model.bodyShaping.startRc)}" data-body-shaping-end-rc="${fmtNum(model.bodyShaping.endRc)}" data-body-shaping-start-y="${fmtNum(frame.shapeStartY)}" data-body-shaping-end-y="${fmtNum(frame.shapeEndY)}" data-body-shaping="${escapeXml(tapered ? labels.bodyShaping : "")}" data-body-label-x="${fmtNum(bodyLabelX)}" data-body-outline-x-at-label="${fmtNum(bodyOutlineX)}" data-shaping-edge="side-seam" data-front-band-included="false" data-cf-x="${fmtNum(frame.left)}" data-rc-gutter-x="${fmtNum(gutterX)}" data-rc-gutter-min-clearance="${fmtNum(RC_GUTTER_MIN_CLEARANCE)}" data-scoop-edge-gap="${fmtNum(SCOOP_EDGE_GAP)}" data-neck-contour="one-sided-scoop" data-shoulder-contour="slope" data-reset="${labels.rcReset ? "true" : "false"}" data-hem-sts="${fmtNum(model.widths.hemStitches)}" data-bust-sts="${fmtNum(model.widths.bustStitches)}" data-after-armhole-sts="${fmtNum(model.widths.stitchesAfterArmhole)}" data-neck-sts="${fmtNum(model.widths.necklineStitches)}" data-shoulder-sts="${fmtNum(model.widths.shoulderStitchesPerSide)}" data-hem-width="${fmtNum(frame.hemWidth)}" data-bust-width="${fmtNum(frame.bodyWidth)}" data-after-armhole-width="${fmtNum(frame.afterWidth)}" data-neck-width="${fmtNum(frame.neckWidth)}" data-px-per-stitch="${fmtNum(frame.pxPerStitch)}" data-hem-left="${fmtNum(frame.hemLeft)}" data-hem-right="${fmtNum(frame.hemRight)}" data-bust-left="${fmtNum(frame.left)}" data-bust-right="${fmtNum(frame.right)}" data-after-left="${fmtNum(frame.afterLeft)}" data-after-right="${fmtNum(frame.afterRight)}" data-bo-right="${fmtNum(frame.boRight)}" data-neck-left="${fmtNum(frame.neckLeft)}" data-neck-right="${fmtNum(frame.neckRight)}" data-bottom-y="${fmtNum(frame.bottomY)}" data-hem-y="${fmtNum(frame.hemY)}" data-armhole-start-y="${fmtNum(frame.armholeStartY)}" data-last-armhole-y="${fmtNum(frame.lastArmholeY)}" data-neck-start-y="${fmtNum(frame.neckStartY)}" data-shoulder-y="${fmtNum(frame.shoulderY)}" data-neck-corner-y="${fmtNum(frame.neckCornerY)}" data-shoulder-top-y="${fmtNum(frame.shoulderTopY)}" data-armhole-start-garment-rc="${fmtNum(armholeStart)}" data-neck-start-garment-rc="${fmtNum(neckStartGarmentRc)}" data-last-armhole-garment-rc="${fmtNum(model.armhole.lastGarmentRc)}" data-bind-off-sts="${fmtNum(model.armhole.bindOffStsEachSide)}" data-decrease-sts="${fmtNum(model.armhole.decreaseStsEachSide)}" data-cf-neck-bo-sts="${fmtNum(cfNeckBoSts)}" data-center-held="false" data-neck-decrease-count="${fmtNum(neckPoints.length)}" data-shoulder-point-count="${fmtNum(model.shoulder.points.length)}" data-shoulder-budget="${fmtNum(model.shoulder.stitchesPerSide)}" data-shoulder-shaping-source="frontNeckShoulderTimeline-right" data-cast-on="${escapeXml(labels.castOn)}" data-armhole-bo="${escapeXml(labels.armholeBo)}" data-armhole-shaping="${escapeXml(labels.armholeShaping)}" data-neck-bo="${escapeXml(labels.neckBo)}" data-neck-shaping="${escapeXml(labels.neckShaping)}" data-shoulder-shaping="${escapeXml(labels.shoulderShaping)}" data-rc-neck-start="${escapeXml(labels.rcNeckStart)}" data-rc-armhole-bo="${escapeXml(labels.rcArmholeBo)}" data-rc-reset="${escapeXml(labels.rcReset)}" data-rc-shoulder-start="${escapeXml(labels.rcShoulderStart)}" data-cf-neck-bo-source="${neckBoSource}" data-neck-shaping-source="frontNeckShoulderTimeline-inner-right" data-timeline-source="frontNeckShoulderTimeline-cardigan-round-right-edge" width="100%" height="auto" preserveAspectRatio="xMidYMid meet">`,
    `<title id="sleeveless-cardigan-round-notation-title">Sleeveless Cardigan left Front Round-neck shaping notation</title>`,
    `<desc>${escapeXml(desc)}</desc>`,
    `<style type="text/css"><![CDATA[text{font-family:${FONT}}]]></style>`,
    `<rect x="0" y="0" width="${VB_W}" height="${VB_H}" fill="#fff"/>`,
    safeBody,
    `</svg>`,
  ].join("");
}

export const SLEEVELESS_FRONT_CARDIGAN_ROUND_NOTATION_VIEWBOX = { width: VB_W, height: VB_H } as const;
export const SLEEVELESS_FRONT_CARDIGAN_ROUND_NOTATION_FS_NOTATION = FS_NOTATION;
export const SLEEVELESS_FRONT_CARDIGAN_ROUND_NOTATION_FS_RC = FS_RC;
export const SLEEVELESS_FRONT_CARDIGAN_ROUND_RC_GUTTER_MIN_CLEARANCE = RC_GUTTER_MIN_CLEARANCE;
export const SLEEVELESS_FRONT_CARDIGAN_ROUND_ARMHOLE_LABEL_CLEARANCE = ARMHOLE_LABEL_CLEARANCE;
export const SLEEVELESS_FRONT_CARDIGAN_ROUND_SHOULDER_OUTLINE_CLEARANCE = SHOULDER_OUTLINE_CLEARANCE;
export const SLEEVELESS_FRONT_CARDIGAN_ROUND_SCOOP_EDGE_GAP = SCOOP_EDGE_GAP;

export function tryBuildLiveSleevelessFrontCardiganRoundNotationSvg(
  result: SleevelessBackPatternResult,
  patternData?: unknown,
): string | null {
  if (!shouldUseGeneratedSleevelessFrontCardiganRoundNotation(result, patternData)) return null;
  const svg = buildSleevelessFrontCardiganRoundShapingNotationDiagramSvg(result, patternData);
  if (!svg.includes('data-sleeveless-cardigan-round-generated-notation="true"')) return null;
  if (!svg.includes('data-supported="true"')) return null;
  return svg;
}
