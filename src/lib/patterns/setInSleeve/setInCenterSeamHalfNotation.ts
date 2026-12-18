/**
 * Shaping-notation tokens for one Set-In Sleeve center-seam half.
 * Reads that half's front timeline, which is the same schedule as its checklist.
 */

import {
  formatShapingSegment,
  type StitchDecreasePoint,
} from "../shapingNotationCompress";
import {
  formatBindOffNotation,
  formatHoldNotation,
} from "../sleevelessBackJapaneseNotation";
import type { SleevelessBackPatternResult } from "../sleevelessPatternOutput";
import { collectOuterShoulderBindOffPoints } from "../shoulderShapingNotation";
import type { RowEntry } from "../shapingTimeline";

export type SetInCenterSeamHalfNotation = {
  side: "left" | "right";
  /** `bo11` or `hold11`. Empty when the neckline starts with a decrease. */
  neckOpeningToken: string;
  neckOpeningStitches: number;
  /** Armhole-local RC of the first neckline action. */
  neckStartLocalRc?: number;
  neckShapingLines: string[];
  shoulderLines: string[];
  /** Armhole-local RC of the first shoulder bind-off. */
  shoulderStartLocalRc?: number;
  /** Straight rows at the armhole edge after decreases, up to the first shoulder bind-off. */
  armholeStraightRows: number;
};

type InnerPoint = StitchDecreasePoint & { kind: "bindOff" | "decrease" | "hold" };

export type SetInNotationActionKind = InnerPoint["kind"] | "bindOffOrHold";

export type SetInNotationAction = StitchDecreasePoint & { kind: SetInNotationActionKind };

/**
 * Grouped notation keeps the action. Decreases stay `Ns-Mr-Kx`.
 * Holds and bind-offs stay `hold` and `bo`. A shoulder that still offers either method stays `bo/hold`.
 * A short-row back shoulder, where every outer step is a hold, stays `hold`.
 */
export function setInActionNotationLines(points: readonly SetInNotationAction[]): string[] {
  const lines: string[] = [];
  let index = 0;
  while (index < points.length) {
    const first = points[index]!;
    let end = index + 1;
    let gap: number | null = null;
    while (end < points.length) {
      const next = points[end]!;
      if (next.kind !== first.kind || next.amount !== first.amount) break;
      const candidate = next.row - points[end - 1]!.row;
      if (candidate <= 0) break;
      if (gap === null) gap = candidate;
      if (candidate !== gap) break;
      end += 1;
    }
    const times = end - index;
    const rows = Math.max(1, times > 1 ? (gap ?? 1) : 1);
    if (first.kind === "decrease") {
      lines.push(formatShapingSegment(first.amount, rows, times));
    } else if (times === 1) {
      lines.push(
        first.kind === "hold"
          ? formatHoldNotation(first.amount)
          : first.kind === "bindOff"
            ? formatBindOffNotation(first.amount)
            : `bo/hold${first.amount}`,
      );
    } else {
      const verb = first.kind === "hold" ? "hold" : first.kind === "bindOff" ? "bo" : "bo/hold";
      lines.push(`${verb}${first.amount}-${rows}r-${times}x`);
    }
    index = end;
  }
  return lines;
}

function frontTimeline(result: SleevelessBackPatternResult): RowEntry[] {
  return result.frontNeckShoulderTimeline ?? result.frontNeckShoulderShapingChart.timeline ?? [];
}

function localRc(garmentRow: number, armholeStart: number): number {
  return Math.floor(garmentRow) - Math.floor(armholeStart);
}

function notationSide(timeline: readonly RowEntry[]): "left" | "right" {
  let left = 0;
  let right = 0;
  for (const entry of timeline) {
    for (const event of entry.events) {
      if (event.edge !== "inner" && event.edge !== "outer") continue;
      if (event.side === "left") left += 1;
      else if (event.side === "right") right += 1;
    }
  }
  return left > right ? "left" : "right";
}

function innerPoints(timeline: readonly RowEntry[], side: "left" | "right"): InnerPoint[] {
  const out: InnerPoint[] = [];
  for (const entry of [...timeline].sort((a, b) => a.row - b.row)) {
    let amount = 0;
    let kind: InnerPoint["kind"] | null = null;
    for (const event of entry.events) {
      if (event.side !== side || event.edge !== "inner") continue;
      if (event.kind !== "bindOff" && event.kind !== "decrease" && event.kind !== "hold") continue;
      if (event.amount <= 0) continue;
      if (kind === null) kind = event.kind;
      amount += event.amount;
    }
    if (kind && amount > 0) out.push({ row: entry.row, amount, kind });
  }
  return out;
}

function shoulderNotationKind(
  timeline: readonly RowEntry[],
  side: "left" | "right",
): "hold" | "bindOffOrHold" {
  let holds = 0;
  let bindOffs = 0;
  for (const entry of timeline) {
    for (const event of entry.events) {
      if (event.edge !== "outer" || event.amount <= 0) continue;
      if (side === "left" ? event.side !== "left" : event.side !== "right") continue;
      if (event.kind === "hold") holds += 1;
      else if (event.kind === "bindOff") bindOffs += 1;
    }
  }
  return holds > 0 && bindOffs === 0 ? "hold" : "bindOffOrHold";
}

function openingToken(point: InnerPoint | undefined): string {
  if (!point || point.kind === "decrease") return "";
  return point.kind === "hold" ? formatHoldNotation(point.amount) : formatBindOffNotation(point.amount);
}

/**
 * Straight armhole rows that are still the sleeve seam.
 * Counting starts when the armhole decreases end and stops at the first shoulder bind-off.
 * With no shoulder point, the whole straight-row budget remains the seam.
 */
export function setInStraightRowsUntilShoulder(args: {
  straightRowBudget: number;
  shapingEndLocalRc: number;
  shoulderStartLocalRc?: number;
}): number {
  const budget = Math.max(0, Math.round(args.straightRowBudget));
  if (args.shoulderStartLocalRc === undefined || !Number.isFinite(args.shoulderStartLocalRc)) return budget;
  return Math.max(0, Math.floor(args.shoulderStartLocalRc) - Math.floor(args.shapingEndLocalRc));
}

/**
 * Set-in center-seam round halves are drawn on the cardigan-front silhouette.
 * Neck, shoulder, and straight-row tokens come from this half's timeline.
 * V-neck halves keep the V-neck diagram.
 */
export function setInCenterSeamHalfNotation(
  result: SleevelessBackPatternResult,
): SetInCenterSeamHalfNotation | null {
  if ((result as { isSetInSleeve?: boolean }).isSetInSleeve !== true) return null;
  if (result.debug.centerSeamStitch !== true) return null;
  if (result.frontNeckShoulderShapingChart.sleevelessFullWidthVNeckFront === true) return null;
  const plan = result.setInArmholePlan;
  if (!plan) return null;
  const armholeStart = result.debug.armholeStartRow;
  if (armholeStart === undefined || !Number.isFinite(armholeStart)) return null;
  const timeline = frontTimeline(result);
  if (timeline.length === 0) return null;

  const side = notationSide(timeline);
  const neck = innerPoints(timeline, side);
  const opening = neck[0] && neck[0].kind !== "decrease" ? neck[0] : undefined;
  const neckRest = opening ? neck.slice(1) : neck;
  const shapingEnd = plan.matchedBindOffRows + plan.decreaseRows;
  const shoulderPoints = collectOuterShoulderBindOffPoints(timeline, side).filter(
    (point) => localRc(point.row, armholeStart) >= shapingEnd,
  );
  const shoulderStartLocalRc = shoulderPoints[0]
    ? Math.max(0, localRc(shoulderPoints[0].row, armholeStart))
    : undefined;
  const neckHoldBeforeShoulder =
    shoulderStartLocalRc !== undefined &&
    neckRest.some((point) => localRc(point.row, armholeStart) === shoulderStartLocalRc - 1);
  const straightUntilLocalRc =
    neckHoldBeforeShoulder && shoulderStartLocalRc !== undefined
      ? shoulderStartLocalRc - 1
      : shoulderStartLocalRc;

  return {
    side,
    neckOpeningToken: openingToken(opening),
    neckOpeningStitches: opening?.amount ?? 0,
    ...(neck[0] ? { neckStartLocalRc: Math.max(0, localRc(neck[0].row, armholeStart)) } : {}),
    neckShapingLines: setInActionNotationLines(neckRest),
    shoulderLines: setInActionNotationLines(
      shoulderPoints.map((point) => ({ ...point, kind: shoulderNotationKind(timeline, side) })),
    ),
    ...(shoulderStartLocalRc !== undefined ? { shoulderStartLocalRc } : {}),
    armholeStraightRows: setInStraightRowsUntilShoulder({
      straightRowBudget: plan.straightRows,
      shapingEndLocalRc: shapingEnd,
      shoulderStartLocalRc: straightUntilLocalRc,
    }),
  };
}

/**
 * Armhole RC of the first shoulder bind-off.
 * The neck window ends at the armhole depth. Shoulder bind-offs sit at the end of
 * that window, on the armhole carriage side, which is an even armhole RC.
 */
export function setInShoulderLocalRc(args: {
  armholeTotalRows: number;
  backNeckDepthRows: number;
  shoulderBindoffRows: number;
}): number {
  const totalRows = Math.max(0, Math.round(args.armholeTotalRows));
  const neckRows = Math.max(0, Math.round(args.backNeckDepthRows));
  const shoulderRows = Math.max(1, Math.round(args.shoulderBindoffRows));
  const neckStartLocal = totalRows + 1 - neckRows;
  const workRows = Math.max(0, neckRows - 1);
  const placementRows = Math.min(shoulderRows, workRows);
  const startIndex = workRows - placementRows;
  let shoulderLocal = neckStartLocal + 1 + startIndex;
  if (shoulderLocal % 2 !== 0) shoulderLocal -= 1;
  return Math.max(0, shoulderLocal);
}

/** Straight rows sewn to the sleeve: after the armhole decreases, and before the shoulder seam. */
export function setInArmholeSewingStraightRows(args: {
  straightRowBudget: number;
  shapingEndLocalRc: number;
  armholeTotalRows: number;
  backNeckDepthRows: number;
  shoulderBindoffRows: number;
}): number {
  return setInStraightRowsUntilShoulder({
    straightRowBudget: args.straightRowBudget,
    shapingEndLocalRc: args.shapingEndLocalRc,
    shoulderStartLocalRc: setInShoulderLocalRc(args),
  });
}

/** Replace only the trailing straight-row token. Bind-offs and decreases stay as calculated. */
export function replaceSetInCenterSeamArmholeStraightRows(
  lines: readonly string[],
  straightRows: number,
): string[] {
  const straight = Math.max(0, Math.round(straightRows));
  const next = [...lines];
  const last = next[next.length - 1];
  if (last && /^\d+r$/.test(last)) {
    if (straight > 0) next[next.length - 1] = `${straight}r`;
    else next.pop();
    return next;
  }
  if (straight > 0) next.push(`${straight}r`);
  return next;
}
