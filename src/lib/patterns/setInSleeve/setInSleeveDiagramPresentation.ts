/**
 * Set-in sleeve presentation for reused Front and Back diagrams.
 *
 * Shoulder notation stays grouped beside the slanted shoulder, with a short
 * leader to that edge. Overview hems are drawn to the same vertical scale as
 * the piece. Sleeveless diagrams keep their existing placement and hem band.
 */

import { hasAuthoritativeSetInSleeveConstruction } from "../setInSleeveConstructionIdentity";

export const SET_IN_HEM_BAND_FILL = "#c3d39a";
export const SET_IN_HEM_BOUNDARY_STROKE = "#5f7040";
export const SET_IN_SHOULDER_CLEARANCE = 12;
export const SET_IN_FRONT_SHOULDER_CLEARANCE = 6;
export const SET_IN_FRONT_SHOULDER_RAISE = 8;

type Pt = { x: number; y: number };

function section(obj: unknown): Record<string, unknown> {
  return obj && typeof obj === "object" && !Array.isArray(obj) ? (obj as Record<string, unknown>) : {};
}

function fmt(n: number): string {
  if (!Number.isFinite(n)) return "0";
  return String(Math.round(n * 100) / 100);
}

function clamp(n: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, n));
}

/** True when this pattern is an authored set-in sleeve, not a sleeveless reuse. */
export function isSetInSleeveDiagramPattern(patternData: unknown): boolean {
  const data = section(patternData);
  return hasAuthoritativeSetInSleeveConstruction(section(data.style));
}

export function outlineXAtY(points: readonly Pt[], y: number): number {
  if (points.length === 0) return 0;
  const ordered = [...points].sort((a, b) => a.y - b.y);
  if (y <= ordered[0]!.y) return ordered[0]!.x;
  const last = ordered[ordered.length - 1]!;
  if (y >= last.y) return last.x;
  for (let i = 0; i < ordered.length - 1; i += 1) {
    const a = ordered[i]!;
    const b = ordered[i + 1]!;
    if (y < a.y || y > b.y) continue;
    const span = b.y - a.y;
    if (!(span > 0)) return b.x;
    const t = (y - a.y) / span;
    return a.x + t * (b.x - a.x);
  }
  return last.x;
}

/**
 * Lightly shaded hem with a thin line where the hem meets the body.
 * A 0-row hem draws nothing, including the boundary.
 */
export function drawSetInOverviewHemBand(args: {
  hemRows: number;
  hemY: number;
  bottomY: number;
  leftHemX: number;
  rightHemX: number;
  leftBottomX: number;
  rightBottomX: number;
  outlineStroke: string;
}): string {
  if (!(args.hemRows > 0) || !(args.bottomY - args.hemY > 0.5)) return "";
  const d = [
    `M ${fmt(args.leftHemX)} ${fmt(args.hemY)}`,
    `L ${fmt(args.rightHemX)} ${fmt(args.hemY)}`,
    `L ${fmt(args.rightBottomX)} ${fmt(args.bottomY)}`,
    `L ${fmt(args.leftBottomX)} ${fmt(args.bottomY)}`,
    "Z",
  ].join(" ");
  return [
    `<path data-role="hem-band" d="${d}" fill="${SET_IN_HEM_BAND_FILL}" stroke="none"/>`,
    `<path data-role="hem-outline" d="M ${fmt(args.leftBottomX)} ${fmt(args.bottomY)} L ${fmt(args.leftHemX)} ${fmt(args.hemY)} M ${fmt(args.rightHemX)} ${fmt(args.hemY)} L ${fmt(args.rightBottomX)} ${fmt(args.bottomY)} M ${fmt(args.leftBottomX)} ${fmt(args.bottomY)} L ${fmt(args.rightBottomX)} ${fmt(args.bottomY)}" fill="none" stroke="${args.outlineStroke}" stroke-width="1.6" stroke-linejoin="round"/>`,
    `<line data-role="hem-boundary" x1="${fmt(args.leftHemX)}" y1="${fmt(args.hemY)}" x2="${fmt(args.rightHemX)}" y2="${fmt(args.hemY)}" stroke="${SET_IN_HEM_BOUNDARY_STROKE}" stroke-width="1.25" fill="none"/>`,
  ].join("");
}

/** Same shaded hem as the Stitches & Rows overview, using this diagram's hem line. */
export function drawSetInPatternHemBand(args: {
  patternData: unknown;
  hemRows: number;
  hemY: number;
  bottomY: number;
  leftSide: readonly Pt[];
  rightSide: readonly Pt[];
  outlineStroke: string;
}): string {
  if (!isSetInSleeveDiagramPattern(args.patternData)) return "";
  return drawSetInOverviewHemBand({
    hemRows: args.hemRows,
    hemY: args.hemY,
    bottomY: args.bottomY,
    leftHemX: outlineXAtY(args.leftSide, args.hemY),
    rightHemX: outlineXAtY(args.rightSide, args.hemY),
    leftBottomX: outlineXAtY(args.leftSide, args.bottomY),
    rightBottomX: outlineXAtY(args.rightSide, args.bottomY),
    outlineStroke: args.outlineStroke,
  });
}

function notationWidth(text: string, fontSize: number): number {
  return Math.max(fontSize, text.length * fontSize * 0.56);
}

/**
 * Keep the Japanese shoulder stack grouped just outside the slanted edge,
 * and point a short leader at that edge. The leader stays on the slope,
 * above the shoulder-start row-counter guide.
 */
export function drawSetInShoulderNotation(args: {
  lines: readonly string[];
  notation: string;
  shoulderY: number;
  neckCornerY: number;
  outlineXAtY: (y: number) => number;
  fontSize: number;
  gap: number;
  maxX: number;
  minX?: number;
  clearance?: number;
  raise?: number;
  fill: string;
  textFont: string;
  escapeXml: (text: string) => string;
}): { markup: string; x: number; lastBaseline: number } | null {
  const lines = args.lines.filter((line) => line.length > 0);
  if (lines.length === 0) return null;

  const clearance = args.clearance ?? SET_IN_SHOULDER_CLEARANCE;
  const raise = args.raise ?? 0;
  const stackH = Math.max(0, (lines.length - 1) * args.gap);
  const slopeTop = Math.min(args.shoulderY, args.neckCornerY);
  const slopeBottom = Math.max(args.shoulderY, args.neckCornerY);
  const midY = (args.shoulderY + args.neckCornerY) / 2;
  const lastBaseline = Math.min(
    args.shoulderY - 10 - raise,
    Math.max(slopeTop + 2, midY + stackH / 2 - raise),
  );
  const ys = lines.map((_, index) => lastBaseline - index * args.gap);
  const descent = args.fontSize * 0.22;
  const outlineMax = Math.max(
    ...ys.map((y) => args.outlineXAtY(y + descent)),
    ...ys.map((y) => args.outlineXAtY(y)),
  );
  const widest = Math.max(...lines.map((line) => notationWidth(line, args.fontSize)));
  const groupCenterY = lastBaseline - stackH / 2 - args.fontSize * 0.35;
  const edgeY = clamp(groupCenterY, slopeTop + 1, slopeBottom - 1);
  const edgeX = args.outlineXAtY(edgeY);
  const minX = Math.max(outlineMax + clearance, edgeX + 8, args.minX ?? 0);
  const x = clamp(minX, outlineMax + 4, Math.max(outlineMax + 4, args.maxX - widest));
  const labelJoinX = x - 3;
  const leader =
    Math.abs(groupCenterY - edgeY) < 1.5
      ? `${fmt(edgeX)},${fmt(edgeY)} ${fmt(labelJoinX)},${fmt(edgeY)}`
      : `${fmt(edgeX)},${fmt(edgeY)} ${fmt(labelJoinX)},${fmt(edgeY)} ${fmt(labelJoinX)},${fmt(groupCenterY)}`;

  const texts = lines
    .map((line, index) => {
      const y = ys[index] ?? lastBaseline;
      return `<text data-role="shoulder-shaping" data-label-zone="shoulder" data-notation="${args.escapeXml(args.notation)}" data-stack-order="${index}" x="${fmt(x)}" y="${fmt(y)}" text-anchor="start" fill="${args.fill}" ${args.textFont}>${args.escapeXml(line)}</text>`;
    })
    .join("");

  return {
    x,
    lastBaseline,
    markup: [
      `<g data-role="shoulder-label-zone" data-x="${fmt(x)}" data-y="${fmt(lastBaseline)}" data-outline-x="${fmt(edgeX)}" data-leader="true"></g>`,
      `<polyline data-role="shoulder-label-leader" data-edge-x="${fmt(edgeX)}" data-edge-y="${fmt(edgeY)}" points="${leader}" fill="none" stroke="#4b5563" stroke-width="1.25"/>`,
      texts,
    ].join(""),
  };
}
