/**
 * Diagram adapter for an already-calculated set-in armhole plan.
 * Does not divide shaping stitches or change the armhole formula.
 * Sleeveless diagrams keep their own half bind-off / half decrease split.
 */

import {
  pulloverArmholeEvents,
  pulloverArmholeEventsFromSteps,
  type FrontArmholeEvent,
} from "../frontArmholeNecklineComposition";
import { formatShapingSegment } from "../shapingNotationCompress";
import type { SetInArmholePlan } from "./setInArmhole";

export type SetInArmholeDiagramShaping = {
  /** Sum of bind-off steps. Shared body silhouettes have one bind-off ledge. */
  bindOffSts: number;
  decreaseSts: number;
  straightRows: number;
  /** Working order: initial bind-off, then stair steps. */
  bindOffSteps: number[];
  events: FrontArmholeEvent[];
  /** First bind-off token, then later bind-offs, the decrease segment, and straight rows. */
  notationLines: string[];
};

function bindOffToken(stitches: number): string {
  const n = Math.max(0, Math.round(stitches));
  return n > 0 ? `bo${n}` : "";
}

function rowToken(rows: number): string {
  const n = Math.max(0, Math.round(rows));
  return n > 0 ? `${n}r` : "";
}

function paddedRc(rc: number): string {
  return String(Math.max(0, Math.round(rc))).padStart(3, "0");
}

/**
 * The straight-row remainder runs from the row counter after the armhole
 * decreases through the end of the armhole. That span includes the shoulder
 * rows, so the diagram names the two counters instead of a knit-even token.
 */
export function setInArmholeStraightSpanLabel(plan: {
  matchedBindOffRows: number;
  decreaseRows: number;
  totalRows: number;
}): string {
  const start = plan.matchedBindOffRows + plan.decreaseRows;
  return `RC ${paddedRc(start)}–${paddedRc(plan.totalRows)}`;
}

/** Replace only a trailing straight-row token on the back notation diagram. */
export function labelSetInBackArmholeSpan(
  lines: readonly string[],
  plan: SetInArmholePlan | null | undefined,
): string[] {
  if (!plan || plan.straightRows <= 0) return [...lines];
  const token = rowToken(plan.straightRows);
  const last = lines[lines.length - 1];
  const start = plan.matchedBindOffRows + plan.decreaseRows;
  if (last !== token || plan.totalRows - start !== plan.straightRows) return [...lines];
  return [...lines.slice(0, -1), setInArmholeStraightSpanLabel(plan)];
}

/**
 * Set-in plans keep every bind-off step. Other constructions keep the sleeveless
 * half bind-off / half decrease split the caller already computed.
 */
export function resolveArmholeDiagramShaping(args: {
  plan?: SetInArmholePlan | null;
  armholeStart: number;
  sleevelessBindOffSts: number;
  sleevelessDecreaseSts: number;
}): {
  bindOffSts: number;
  decreaseSts: number;
  events: FrontArmholeEvent[];
  /** Set when the plan supplies the written tokens. Otherwise the caller keeps its own text. */
  notationLines: string[] | null;
} {
  if (args.plan) {
    const shaping = setInArmholeDiagramShaping(args.plan, args.armholeStart);
    return {
      bindOffSts: shaping.bindOffSts,
      decreaseSts: shaping.decreaseSts,
      events: shaping.events,
      notationLines: shaping.notationLines,
    };
  }
  return {
    bindOffSts: args.sleevelessBindOffSts,
    decreaseSts: args.sleevelessDecreaseSts,
    events: pulloverArmholeEvents({
      firstArmholeGarmentRc: Math.floor(args.armholeStart),
      bindOffSts: args.sleevelessBindOffSts,
      decreaseSts: args.sleevelessDecreaseSts,
    }),
    notationLines: null,
  };
}

export function setInArmholeDiagramShaping(
  plan: SetInArmholePlan,
  armholeStart: number,
): SetInArmholeDiagramShaping {
  const bindOffSteps = [
    plan.initialBindOffStitchesEachSide,
    ...plan.stairStepBindOffsEachSide,
  ].filter((stitches) => stitches > 0);
  const notationLines = [
    ...bindOffSteps.map(bindOffToken),
    plan.decreaseStitchesEachSide > 0
      ? formatShapingSegment(1, 2, plan.decreaseStitchesEachSide)
      : "",
    plan.straightRows > 0 ? rowToken(plan.straightRows) : "",
  ].filter((line) => line.length > 0);

  return {
    bindOffSts: plan.matchedBindOffStitchesEachSide,
    decreaseSts: plan.decreaseStitchesEachSide,
    straightRows: plan.straightRows,
    bindOffSteps,
    events: pulloverArmholeEventsFromSteps({
      firstArmholeGarmentRc: Math.floor(armholeStart),
      bindOffStepsEachSide: bindOffSteps,
      decreaseStitchesEachSide: plan.decreaseStitchesEachSide,
    }),
    notationLines,
  };
}
