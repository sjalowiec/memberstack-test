/**
 * Set-in sleeve cap calculator (calculation only).
 *
 * One sleeveless armhole plan is used for the front and the back. The sleeve
 * underarm bind-off matches that plan. Finished upper-arm width comes from the
 * Drop Shoulder ease table. There is no extra sleeve-cap ease.
 *
 * The armhole plan comes from `calculateSetInArmhole`. Front and back share it.
 * The sleeve starts with that same bind-off sequence, including stair steps.
 * Armhole rows = round(depth × row gauge). Straight rows are what remain after
 * the bind-off rows and the every-other-row decreases.
 *
 * The sewn armhole edge runs from the underarm to the shoulder seam.
 * Rows after that seam are shoulder or neckline shaping and are not part of the sleeve seam.
 * Crown width = 6/7 inch. Both rounded trials bound off 6 stitches at 7 stitches per inch.
 * That width is converted to an even stitch count at the selected gauge.
 * Upper slope = 1 inch wide and about ½ inch tall, so the cap rounds into the short crown.
 * Working-cap height = √(remaining seam² − remaining width²).
 * The curve is divided into lower, middle, and upper decrease zones.
 */

import { magicFormulaIntervals } from "../../shaping/autoShaping";
import {
  calculateSetInArmhole,
  SET_IN_ARMHOLE_BIND_OFF_ROWS,
  type SetInArmholeMethod,
} from "./setInArmhole";
import {
  dropShoulderSleeveEaseGroupForChartAudience,
  normalizeSleeveEaseFit,
  resolveDropShoulderFinishedUpperArmInches,
  resolveDropShoulderUpperArmEaseInches,
} from "../dropShoulderSleeveEase";
import {
  evenPositiveBodyStitches,
  sleevelessBackHalfStitchesFromCircumference,
} from "../sleevelessBodyStitchMath";

/**
 * Short crown. Both rounded trials bound off 6 stitches at 7 stitches per inch.
 * The crown stays this width instead of growing with the upper arm.
 */
export const TOP_OF_CAP_WIDTH_INCHES = 6 / 7;
export const UPPER_SLOPE_WIDTH_INCHES = 1;
export const UPPER_SLOPE_HEIGHT_INCHES = 0.5;
/** Rows used by one bind-off action, one row on each side. */
export const UNDERARM_BIND_OFF_ROWS = SET_IN_ARMHOLE_BIND_OFF_ROWS;
/** A sleeve-cap seam this close to the armhole edge is accepted. */
export const SLEEVE_CAP_SEAM_TOLERANCE_INCHES = 0.5;

export type SleeveCapZoneName = "lower" | "middle" | "upper";
export type SleeveCapPace = "faster" | "slower";
export type SleeveCapStitchDivision = "thirds" | "adjusted";

export type SleeveCapFailureReason =
  | "invalid-input"
  | "adult-sizes-only"
  | "upper-arm"
  | "armhole-shaping"
  | "armhole-too-shallow"
  | "top-width"
  | "upper-slope"
  | "working-width"
  | "impossible-geometry"
  | "zone-shaping"
  | "decrease-schedule"
  | "stitch-accounting"
  | "seam-mismatch";

export type SetInSleeveCapInput = {
  /** Finished bust or chest, inches. Already includes body ease, as the sleeveless builder uses it. */
  finishedBustInches: number;
  /** Shoulder width, inches. Same measurement the sleeveless builder uses for stitches after the armhole. */
  shoulderWidthInches: number;
  /** Armhole depth, inches. */
  armholeDepthInches: number;
  /** Body upper-arm circumference before sleeve ease, inches. */
  bodyUpperArmInches: number;
  /**
   * Finished upper-arm circumference, inches. When set, sleeve ease is not added.
   * Omit it to keep the chart path: body upper arm plus Drop Shoulder ease.
   */
  finishedUpperArmInches?: number;
  /** Sizing audience. Adults only: misses, plus, men. */
  chartAudience: string;
  /** Upper-arm ease fit. Defaults to standard (2 inches for adults). */
  fit?: string;
  stitchesPerInch: number;
  rowsPerInch: number;
  /**
   * Straight rows from the end of the armhole decreases to the shoulder seam.
   * Rows beyond that seam are shoulder or neckline shaping and are left out of
   * the sleeve seam. Omit this to use the full armhole straight-row budget.
   */
  sewingStraightRows?: number;
};

/** One paired decrease instruction: remove the same stitches at both edges. */
export type PairedDecreaseInstruction = {
  stitchesEachSide: number;
  /** Row span of one repeat, including the shaping row. */
  everyRows: number;
  times: number;
};

export type UpperSlopeStep = {
  stitchesEachSide: number;
  /** Bind off on one side, then the other. */
  rows: 2;
};

export type SleeveCapZone = {
  name: SleeveCapZoneName;
  pace: SleeveCapPace;
  stitchesEachSide: number;
  rows: number;
  steps: PairedDecreaseInstruction[];
};

export type SleeveCapPhase =
  | {
      kind: "underarm-bind-off";
      stitchesEachSide: number;
      rows: number;
      stitchesAfter: number;
    }
  | {
      kind: "stair-step-bind-off";
      stitchesEachSide: number;
      rows: number;
      stitchesAfter: number;
    }
  | {
      kind: "decrease-zone";
      zone: SleeveCapZoneName;
      pace: SleeveCapPace;
      stitchesEachSide: number;
      rows: number;
      steps: PairedDecreaseInstruction[];
      stitchesAfter: number;
    }
  | {
      kind: "upper-slope";
      stitchesEachSide: number;
      rows: number;
      steps: UpperSlopeStep[];
      plainRows: number;
      stitchesAfter: number;
    }
  | {
      kind: "top-bind-off";
      stitches: number;
    };

export type SetInSleeveCapSuccess = {
  ok: true;
  /** Cap ease is not added. The seam is drafted to the armhole edge. */
  intentionalCapEaseInches: 0;
  armhole: {
    /** This plan is used for both the front and the back. */
    appliesTo: "front-and-back";
    method: SetInArmholeMethod;
    totalRows: number;
    shapingStitchesEachSide: number;
    /** First underarm bind-off. */
    bindOffStitchesEachSide: number;
    /** All bind-off rows: the first bind-off plus any stair steps. */
    bindOffRows: number;
    stairStepBindOffsEachSide: number[];
    stairStepStitchesEachSide: number;
    stairStepRows: number;
    matchedBindOffStitchesEachSide: number;
    decreaseStitchesEachSide: number;
    decreaseRows: number;
    straightRows: number;
    /** Straight rows actually sewn to the sleeve, ending at the shoulder seam. */
    sewingStraightRows: number;
    bodyStitchesAtUnderarm: number;
    bodyStitchesAtShoulder: number;
    edgeInches: number;
    underarmBindOffInches: number;
    stairStepInches: number;
    decreaseEdgeInches: number;
    straightEdgeInches: number;
  };
  sleeve: {
    bodyUpperArmInches: number;
    upperArmEaseInches: number;
    finishedUpperArmInches: number;
    upperArmStitches: number;
    initialBindOffStitchesEachSide: number;
    initialBindOffRows: number;
    stairStepBindOffsEachSide: number[];
    matchedBindOffStitchesEachSide: number;
    matchedBindOffRows: number;
  };
  top: {
    /** Exact inch width from the approved formula, before stitch rounding. */
    widthInches: number;
    stitches: number;
    knittedWidthInches: number;
  };
  upperSlope: {
    targetWidthInches: number;
    targetHeightInches: number;
    stitchesEachSide: number;
    rows: number;
    widthInches: number;
    heightInches: number;
    /** Straight edge used to solve the working-cap height. */
    edgeInches: number;
    /** Edge of the stepped decreases plus any plain rows. */
    knittedEdgeInches: number;
    steps: UpperSlopeStep[];
    plainRows: number;
  };
  workingCap: {
    stitchesEachSide: number;
    widthInches: number;
    /** Seam length assigned to the curve before it is divided into zones. */
    seamInches: number;
    geometricHeightInches: number;
    rows: number;
    knittedHeightInches: number;
    stitchDivision: SleeveCapStitchDivision;
    zones: {
      lower: SleeveCapZone;
      middle: SleeveCapZone;
      upper: SleeveCapZone;
    };
  };
  totals: {
    capRows: number;
    capHeightInches: number;
    finalStitches: number;
    finalWidthInches: number;
  };
  seam: {
    armholeEdgeInches: number;
    sleeveCapEdgeInches: number;
    /** Sleeve-cap edge minus armhole edge. */
    differenceInches: number;
    toleranceInches: number;
    underarmBindOffInches: number;
    stairStepInches: number;
    lowerCapInches: number;
    middleCapInches: number;
    upperCapInches: number;
    upperSlopeInches: number;
    halfTopBindOffInches: number;
    /**
     * Present for a split back. Each piece is the edge actually sewn to the sleeve.
     * The sleeve edge is the knitted cap edge that joins that piece.
     */
    sewingEdges?: {
      front: SetInSleeveSewingEdge;
      back: SetInSleeveSewingEdge;
    };
  };
  phases: SleeveCapPhase[];
};

export type SetInSleeveCapFailure = {
  ok: false;
  reason: SleeveCapFailureReason;
  message: string;
};

export type SetInSleeveCapResult = SetInSleeveCapSuccess | SetInSleeveCapFailure;

/** Finished crown width in inches. The same width is used for every adult size. */
export function topOfCapWidthInches(): number {
  return TOP_OF_CAP_WIDTH_INCHES;
}

/** Even stitch count for the crown at this gauge. */
export function topOfCapStitches(stitchesPerInch: number): number {
  return nearestEvenStitchCount(TOP_OF_CAP_WIDTH_INCHES * stitchesPerInch);
}

/**
 * Even row count for the upper slope.
 * Starts from round(½ inch × row gauge). An odd count gains one row so each
 * stepped decrease can be worked on both sides.
 */
export function upperSlopeRows(rowsPerInch: number): number {
  const nearest = Math.round(rowsPerInch * UPPER_SLOPE_HEIGHT_INCHES);
  const even = nearest % 2 === 0 ? nearest : nearest + 1;
  return Math.max(2, even);
}

function fail(reason: SleeveCapFailureReason, message: string): SetInSleeveCapFailure {
  return { ok: false, reason, message };
}

function positiveFinite(n: unknown): n is number {
  return typeof n === "number" && Number.isFinite(n) && n > 0;
}

function nearestEvenStitchCount(stitches: number): number {
  return Math.round(stitches / 2) * 2;
}

function inches(n: number): string {
  return `${n.toFixed(2)} in`;
}

export type SetInSleeveSewingEdge = {
  straightRows: number;
  armholeEdgeInches: number;
  sleeveCapEdgeInches: number;
  /** Sleeve-cap edge minus this piece's armhole edge. */
  differenceInches: number;
  withinTolerance: boolean;
};

/**
 * Armhole length sewn to one sleeve edge.
 * Bind-offs are stitch width. Decreases are the hypotenuse. Straight rows are the rows
 * before the shoulder seam, divided by the row gauge.
 */
export function setInArmholeSewingEdgeInches(args: {
  underarmBindOffInches: number;
  stairStepInches: number;
  decreaseEdgeInches: number;
  straightRows: number;
  rowsPerInch: number;
}): number {
  return (
    args.underarmBindOffInches +
    args.stairStepInches +
    args.decreaseEdgeInches +
    args.straightRows / args.rowsPerInch
  );
}

/** Compare one knitted sleeve-cap edge with the front sewing edge and the back sewing edge. */
export function compareSetInSleeveSewingEdges(args: {
  underarmBindOffInches: number;
  stairStepInches: number;
  decreaseEdgeInches: number;
  rowsPerInch: number;
  sleeveCapEdgeInches: number;
  toleranceInches: number;
  frontStraightRows: number;
  backStraightRows: number;
}): {
  front: SetInSleeveSewingEdge;
  back: SetInSleeveSewingEdge;
  withinTolerance: boolean;
  message: string;
} {
  const edge = (straightRows: number): SetInSleeveSewingEdge => {
    const armholeEdgeInches = setInArmholeSewingEdgeInches({
      underarmBindOffInches: args.underarmBindOffInches,
      stairStepInches: args.stairStepInches,
      decreaseEdgeInches: args.decreaseEdgeInches,
      straightRows,
      rowsPerInch: args.rowsPerInch,
    });
    const differenceInches = args.sleeveCapEdgeInches - armholeEdgeInches;
    return {
      straightRows,
      armholeEdgeInches,
      sleeveCapEdgeInches: args.sleeveCapEdgeInches,
      differenceInches,
      withinTolerance: Math.abs(differenceInches) <= args.toleranceInches + 1e-9,
    };
  };
  const front = edge(args.frontStraightRows);
  const back = edge(args.backStraightRows);
  const withinTolerance = front.withinTolerance && back.withinTolerance;
  const place = (side: "front" | "back", sewing: SetInSleeveSewingEdge) =>
    `The ${side} pair is ${sewing.withinTolerance ? "within" : "outside"} that limit.`;
  return {
    front,
    back,
    withinTolerance,
    message: `The front armhole sewing edge is ${inches(front.armholeEdgeInches)} and its sleeve-cap edge is ${inches(front.sleeveCapEdgeInches)}. The back armhole sewing edge is ${inches(back.armholeEdgeInches)} and its sleeve-cap edge is ${inches(back.sleeveCapEdgeInches)}. The match limit is ${inches(args.toleranceInches)}. ${place("front", front)} ${place("back", back)}`,
  };
}

function middleIsSlower(
  lowerStitches: number,
  lowerRows: number,
  middleStitches: number,
  middleRows: number,
  upperStitches: number,
  upperRows: number,
): boolean {
  return (
    lowerStitches * middleRows > middleStitches * lowerRows &&
    upperStitches * middleRows > middleStitches * upperRows
  );
}

type ZoneSplit = {
  lowerStitches: number;
  middleStitches: number;
  upperStitches: number;
  lowerRows: number;
  middleRows: number;
  upperRows: number;
  stitchDivision: SleeveCapStitchDivision;
};

/**
 * Row split is ¼ / ½ / ¼, with leftover rows in the middle.
 * Stitches start as equal thirds, leftover stitches in the middle.
 * If that split cannot be knitted as faster / slower / faster, the nearest
 * split that can is used. The row split is not changed.
 */
function splitWorkingCap(stitchesEachSide: number, rows: number): ZoneSplit | null {
  const quarterRows = Math.floor(rows / 4);
  if (quarterRows < 1 || stitchesEachSide < 3) return null;
  const lowerRows = quarterRows;
  const upperRows = quarterRows;
  const middleRows = quarterRows * 2 + (rows - quarterRows * 4);

  const fits = (lower: number, middle: number, upper: number) =>
    lower >= 1 &&
    middle >= 1 &&
    upper >= 1 &&
    lower <= lowerRows &&
    middle <= middleRows &&
    upper <= upperRows &&
    middleIsSlower(lower, lowerRows, middle, middleRows, upper, upperRows);

  const third = Math.floor(stitchesEachSide / 3);
  const middleThird = stitchesEachSide - third * 2;
  if (fits(third, middleThird, third)) {
    return {
      lowerStitches: third,
      middleStitches: middleThird,
      upperStitches: third,
      lowerRows,
      middleRows,
      upperRows,
      stitchDivision: "thirds",
    };
  }

  let best: { lower: number; middle: number; upper: number; score: number } | null = null;
  const target = stitchesEachSide / 3;
  for (let lower = 1; lower <= Math.min(lowerRows, stitchesEachSide - 2); lower += 1) {
    for (let upper = 1; upper <= Math.min(upperRows, stitchesEachSide - lower - 1); upper += 1) {
      const middle = stitchesEachSide - lower - upper;
      if (!fits(lower, middle, upper)) continue;
      const score =
        Math.abs(lower - target) +
        Math.abs(upper - target) +
        Math.abs(middle - target) +
        Math.abs(lower - upper);
      if (!best || score < best.score) best = { lower, middle, upper, score };
    }
  }
  if (!best) return null;
  return {
    lowerStitches: best.lower,
    middleStitches: best.middle,
    upperStitches: best.upper,
    lowerRows,
    middleRows,
    upperRows,
    stitchDivision: "adjusted",
  };
}

function pairedDecreaseSteps(
  rows: number,
  stitchesEachSide: number,
): PairedDecreaseInstruction[] | null {
  if (stitchesEachSide < 1 || rows < stitchesEachSide) return null;
  const formula = magicFormulaIntervals(rows, stitchesEachSide);
  const scheduled = formula.shortCount + formula.longCount;
  const rowSum =
    formula.shortCount * formula.shortInterval + formula.longCount * formula.longInterval;
  if (
    scheduled !== stitchesEachSide ||
    rowSum !== rows ||
    formula.shortInterval < 1 ||
    (formula.longCount > 0 && formula.longInterval < 1)
  ) {
    return null;
  }
  const steps = formula.steps
    .filter((step) => step.times > 0 && step.rows > 0)
    .map((step) => ({
      stitchesEachSide: step.sts,
      everyRows: step.rows,
      times: step.times,
    }));
  const stitchSum = steps.reduce((sum, step) => sum + step.stitchesEachSide * step.times, 0);
  const consumed = steps.reduce((sum, step) => sum + step.everyRows * step.times, 0);
  if (stitchSum !== stitchesEachSide || consumed !== rows) return null;
  if (steps.some((step) => step.stitchesEachSide !== 1)) return null;
  return steps;
}

/** Smaller decreases first, so the slope gets steeper toward the shoulder. */
function ascendingSlopeSteps(stitchesEachSide: number, pairCount: number): number[] {
  const count = Math.min(pairCount, stitchesEachSide);
  const base = Math.floor(stitchesEachSide / count);
  let extra = stitchesEachSide - base * count;
  const amounts = Array.from({ length: count }, () => base);
  for (let index = count - 1; index >= 0 && extra > 0; index -= 1) {
    amounts[index] += 1;
    extra -= 1;
  }
  return amounts;
}

function zoneEdgeInches(
  stitchesEachSide: number,
  rows: number,
  stitchesPerInch: number,
  rowsPerInch: number,
): number {
  return Math.hypot(stitchesEachSide / stitchesPerInch, rows / rowsPerInch);
}

export function calculateSetInSleeveCap(input: SetInSleeveCapInput): SetInSleeveCapResult {
  const {
    finishedBustInches,
    shoulderWidthInches,
    armholeDepthInches,
    bodyUpperArmInches,
    finishedUpperArmInches: finishedUpperArmOverride,
    chartAudience,
    stitchesPerInch,
    rowsPerInch,
  } = input;

  if (
    !positiveFinite(finishedBustInches) ||
    !positiveFinite(shoulderWidthInches) ||
    !positiveFinite(armholeDepthInches) ||
    !positiveFinite(bodyUpperArmInches) ||
    !positiveFinite(stitchesPerInch) ||
    !positiveFinite(rowsPerInch) ||
    typeof chartAudience !== "string" ||
    chartAudience.trim() === ""
  ) {
    return fail(
      "invalid-input",
      "Sleeve-cap calculation needs a finished bust, shoulder width, armhole depth, body upper arm, stitch gauge, and row gauge, all greater than zero.",
    );
  }

  const sizeGroup = dropShoulderSleeveEaseGroupForChartAudience(chartAudience);
  if (sizeGroup !== "adult") {
    return fail(
      "adult-sizes-only",
      "This sleeve cap is for adult sizes, including plus sizes. Children's and baby sizes are not calculated.",
    );
  }

  const fit = normalizeSleeveEaseFit(input.fit);
  const customFinishedUpperArm =
    finishedUpperArmOverride !== undefined && positiveFinite(finishedUpperArmOverride);
  if (finishedUpperArmOverride !== undefined && !customFinishedUpperArm) {
    return fail("upper-arm", "Finished upper arm must be greater than zero.");
  }
  const chartUpperArmEaseInches = resolveDropShoulderUpperArmEaseInches({ chartAudience, fit });
  const chartFinishedUpperArmInches = resolveDropShoulderFinishedUpperArmInches({
    chartAudience,
    fit,
    bodyUpperArmIn: bodyUpperArmInches,
  });
  if (
    !customFinishedUpperArm &&
    (chartUpperArmEaseInches === undefined || chartFinishedUpperArmInches === undefined)
  ) {
    return fail(
      "upper-arm",
      "Finished upper-arm width could not be calculated from the body upper arm and Drop Shoulder ease.",
    );
  }
  const upperArmEaseInches = customFinishedUpperArm ? 0 : chartUpperArmEaseInches!;
  const finishedUpperArmInches = customFinishedUpperArm
    ? finishedUpperArmOverride!
    : chartFinishedUpperArmInches!;

  const upperArmStitches = evenPositiveBodyStitches(finishedUpperArmInches * stitchesPerInch);
  if (upperArmStitches < 4) {
    return fail(
      "upper-arm",
      `Finished upper arm ${inches(finishedUpperArmInches)} is only ${upperArmStitches} stitches at this gauge. The sleeve needs enough stitches for an underarm bind-off and a cap.`,
    );
  }

  const bodyStitchesAtUnderarm = sleevelessBackHalfStitchesFromCircumference(
    finishedBustInches,
    stitchesPerInch,
  );
  const bodyStitchesAtShoulder = evenPositiveBodyStitches(shoulderWidthInches * stitchesPerInch);
  if (bodyStitchesAtUnderarm < 4 || bodyStitchesAtShoulder < 2) {
    return fail(
      "armhole-shaping",
      "Bust and shoulder width do not produce enough stitches for an armhole at this gauge.",
    );
  }

  const totalArmholeRows = Math.round(armholeDepthInches * rowsPerInch);
  if (totalArmholeRows < UNDERARM_BIND_OFF_ROWS) {
    return fail(
      "armhole-too-shallow",
      `Armhole depth ${inches(armholeDepthInches)} is ${totalArmholeRows} rows. The underarm bind-off needs ${UNDERARM_BIND_OFF_ROWS} rows before any other shaping.`,
    );
  }

  const armhole = calculateSetInArmhole({
    startingStitches: bodyStitchesAtUnderarm,
    targetStitches: bodyStitchesAtShoulder,
    totalRows: totalArmholeRows,
  });
  if (!armhole.ok) return armhole;

  const straightRows = armhole.straightRows;
  let sewingStraightRows = straightRows;
  if (input.sewingStraightRows !== undefined) {
    if (!Number.isInteger(input.sewingStraightRows) || input.sewingStraightRows < 0) {
      return fail(
        "armhole-shaping",
        "The sewn armhole edge needs a whole number of straight rows, zero or more.",
      );
    }
    if (input.sewingStraightRows > straightRows) {
      return fail(
        "armhole-shaping",
        `The shoulder seam leaves ${input.sewingStraightRows} straight rows, and the armhole budget has only ${straightRows}.`,
      );
    }
    sewingStraightRows = input.sewingStraightRows;
  }
  const bindOffStitchesEachSide = armhole.initialBindOffStitchesEachSide;
  const stairStepBindOffsEachSide = armhole.stairStepBindOffsEachSide;
  const matchedBindOffStitchesEachSide = armhole.matchedBindOffStitchesEachSide;
  const underarmBindOffInches = bindOffStitchesEachSide / stitchesPerInch;
  const stairStepInches = armhole.stairStepStitchesEachSide / stitchesPerInch;
  const decreaseEdgeInches =
    armhole.decreaseStitchesEachSide === 0
      ? 0
      : zoneEdgeInches(
          armhole.decreaseStitchesEachSide,
          armhole.decreaseRows,
          stitchesPerInch,
          rowsPerInch,
        );
  const straightEdgeInches = sewingStraightRows / rowsPerInch;
  const armholeEdgeInches =
    underarmBindOffInches + stairStepInches + decreaseEdgeInches + straightEdgeInches;

  const topWidthInches = topOfCapWidthInches();
  const topStitches = topOfCapStitches(stitchesPerInch);
  if (!(topWidthInches > 0)) {
    return fail(
      "top-width",
      `Finished upper arm ${inches(finishedUpperArmInches)} makes the top of the cap ${inches(topWidthInches)}. The top width has to be greater than zero.`,
    );
  }
  if (topStitches < 2) {
    return fail(
      "top-width",
      `The top of the cap, ${inches(topWidthInches)}, is narrower than 2 stitches at ${stitchesPerInch} stitches per inch.`,
    );
  }

  const minimumSlopeStitches = Math.round(UPPER_SLOPE_WIDTH_INCHES * stitchesPerInch);
  const slopeRows = upperSlopeRows(rowsPerInch);
  if (minimumSlopeStitches < 1 || slopeRows < 2) {
    return fail(
      "upper-slope",
      "The 1-inch upper slope does not cover a whole stitch and a pair of rows at this gauge.",
    );
  }
  const halfTopBindOffInches = topStitches / stitchesPerInch / 2;
  const maxSlopeStitches =
    upperArmStitches / 2 - matchedBindOffStitchesEachSide - topStitches / 2 - 3;
  if (!Number.isInteger(maxSlopeStitches) || maxSlopeStitches < minimumSlopeStitches) {
    return fail(
      "working-width",
      `The sleeve is ${upperArmStitches} stitches wide. After the armhole bind-offs (${matchedBindOffStitchesEachSide} each side), the 1-inch upper slope (${minimumSlopeStitches} each side), and the top of the cap (${topStitches} stitches), ${maxSlopeStitches} stitches remain on each side for the curve. The curve needs at least 3 stitches on each side.`,
    );
  }

  /**
   * The slope starts at 1 inch. If that leaves more single decreases than rows,
   * extra stitches move into the slope so the cap can be knitted and still
   * rounds into the short crown. The narrowest slope that fits is used.
   */
  const solveCurve = (slopeStitchesEachSide: number) => {
    const slopeAmounts = ascendingSlopeSteps(slopeStitchesEachSide, slopeRows / 2);
    const slopeSteps: UpperSlopeStep[] = slopeAmounts.map((stitchesEachSide) => ({
      stitchesEachSide,
      rows: 2 as const,
    }));
    const slopePlainRows = slopeRows - slopeSteps.length * 2;
    if (
      slopePlainRows < 0 ||
      slopeSteps.reduce((sum, step) => sum + step.stitchesEachSide, 0) !== slopeStitchesEachSide
    ) {
      return null;
    }
    const workingStitchesEachSide =
      upperArmStitches / 2 -
      matchedBindOffStitchesEachSide -
      slopeStitchesEachSide -
      topStitches / 2;
    if (!Number.isInteger(workingStitchesEachSide) || workingStitchesEachSide < 3) return null;
    const slopeWidthInches = slopeStitchesEachSide / stitchesPerInch;
    const slopeEdgeInches = Math.hypot(slopeWidthInches, slopeRows / rowsPerInch);
    const slopeKnittedEdgeInches =
      slopeSteps.reduce(
        (sum, step) =>
          sum + Math.hypot(step.stitchesEachSide / stitchesPerInch, step.rows / rowsPerInch),
        0,
      ) +
      slopePlainRows / rowsPerInch;
    const workingWidthInches = workingStitchesEachSide / stitchesPerInch;
    const workingSeamInches =
      armholeEdgeInches - underarmBindOffInches - stairStepInches - slopeEdgeInches - halfTopBindOffInches;
    const heightSquared =
      workingSeamInches * workingSeamInches - workingWidthInches * workingWidthInches;
    if (!(workingSeamInches > workingWidthInches) || !(heightSquared > 0)) return null;
    const geometricHeightInches = Math.sqrt(heightSquared);
    const workingRows = Math.round(geometricHeightInches * rowsPerInch);
    if (workingRows < 4) return null;
    const split = splitWorkingCap(workingStitchesEachSide, workingRows);
    if (!split) return null;
    const lowerSteps = pairedDecreaseSteps(split.lowerRows, split.lowerStitches);
    const middleSteps = pairedDecreaseSteps(split.middleRows, split.middleStitches);
    const upperSteps = pairedDecreaseSteps(split.upperRows, split.upperStitches);
    if (!lowerSteps || !middleSteps || !upperSteps) return null;
    return {
      slopeStitchesEachSide,
      slopeSteps,
      slopePlainRows,
      slopeWidthInches,
      slopeEdgeInches,
      slopeKnittedEdgeInches,
      workingStitchesEachSide,
      workingWidthInches,
      workingSeamInches,
      geometricHeightInches,
      workingRows,
      split,
      lowerSteps,
      middleSteps,
      upperSteps,
    };
  };

  let curve: ReturnType<typeof solveCurve> = null;
  for (let slopeStitches = minimumSlopeStitches; slopeStitches <= maxSlopeStitches; slopeStitches += 1) {
    curve = solveCurve(slopeStitches);
    if (curve) break;
  }
  if (!curve) {
    const minimum = solveCurve(minimumSlopeStitches);
    if (!minimum) {
      const trialWidth =
        (upperArmStitches / 2 -
          matchedBindOffStitchesEachSide -
          minimumSlopeStitches -
          topStitches / 2) /
        stitchesPerInch;
      return fail(
        "impossible-geometry",
        `The armhole edge left for the curved cap cannot cover ${inches(Math.max(0, trialWidth))} of width, even after moving decreases into the upper slope. The seam is not long enough to form a sleeve cap.`,
      );
    }
  }
  if (!curve) {
    return fail(
      "zone-shaping",
      "The curved cap's decreases could not be scheduled in whole stitches, even after moving extra decreases into the upper slope.",
    );
  }

  const {
    slopeStitchesEachSide,
    slopeSteps,
    slopePlainRows,
    slopeWidthInches,
    slopeEdgeInches,
    slopeKnittedEdgeInches,
    workingStitchesEachSide,
    workingWidthInches,
    workingSeamInches,
    geometricHeightInches,
    workingRows,
    split,
    lowerSteps,
    middleSteps,
    upperSteps,
  } = curve;
  const slopeHeightInches = slopeRows / rowsPerInch;

  const zones = {
    lower: {
      name: "lower" as const,
      pace: "faster" as const,
      stitchesEachSide: split.lowerStitches,
      rows: split.lowerRows,
      steps: lowerSteps,
    },
    middle: {
      name: "middle" as const,
      pace: "slower" as const,
      stitchesEachSide: split.middleStitches,
      rows: split.middleRows,
      steps: middleSteps,
    },
    upper: {
      name: "upper" as const,
      pace: "faster" as const,
      stitchesEachSide: split.upperStitches,
      rows: split.upperRows,
      steps: upperSteps,
    },
  };

  if (zones.lower.rows + zones.middle.rows + zones.upper.rows !== workingRows) {
    return fail(
      "zone-shaping",
      "The lower, middle, and upper cap sections do not add up to the curved-cap row count.",
    );
  }
  if (
    zones.lower.stitchesEachSide + zones.middle.stitchesEachSide + zones.upper.stitchesEachSide !==
    workingStitchesEachSide
  ) {
    return fail(
      "zone-shaping",
      "The lower, middle, and upper cap sections do not remove the stitches required for the curve.",
    );
  }

  let stitchesOnNeedle = upperArmStitches;
  const phases: SleeveCapPhase[] = [];
  stitchesOnNeedle -= 2 * bindOffStitchesEachSide;
  phases.push({
    kind: "underarm-bind-off",
    stitchesEachSide: bindOffStitchesEachSide,
    rows: UNDERARM_BIND_OFF_ROWS,
    stitchesAfter: stitchesOnNeedle,
  });
  for (const stairStitches of stairStepBindOffsEachSide) {
    stitchesOnNeedle -= 2 * stairStitches;
    phases.push({
      kind: "stair-step-bind-off",
      stitchesEachSide: stairStitches,
      rows: UNDERARM_BIND_OFF_ROWS,
      stitchesAfter: stitchesOnNeedle,
    });
  }
  for (const zone of [zones.lower, zones.middle, zones.upper]) {
    stitchesOnNeedle -= 2 * zone.stitchesEachSide;
    phases.push({
      kind: "decrease-zone",
      zone: zone.name,
      pace: zone.pace,
      stitchesEachSide: zone.stitchesEachSide,
      rows: zone.rows,
      steps: zone.steps,
      stitchesAfter: stitchesOnNeedle,
    });
  }
  stitchesOnNeedle -= 2 * slopeStitchesEachSide;
  phases.push({
    kind: "upper-slope",
    stitchesEachSide: slopeStitchesEachSide,
    rows: slopeRows,
    steps: slopeSteps,
    plainRows: slopePlainRows,
    stitchesAfter: stitchesOnNeedle,
  });
  if (stitchesOnNeedle !== topStitches) {
    return fail(
      "stitch-accounting",
      `After the cap shaping, ${stitchesOnNeedle} stitches remain. The top of the cap is ${topStitches} stitches (${inches(topWidthInches)}). Those counts do not match, so no pattern was produced.`,
    );
  }
  phases.push({ kind: "top-bind-off", stitches: topStitches });

  const lowerCapInches = zoneEdgeInches(
    zones.lower.stitchesEachSide,
    zones.lower.rows,
    stitchesPerInch,
    rowsPerInch,
  );
  const middleCapInches = zoneEdgeInches(
    zones.middle.stitchesEachSide,
    zones.middle.rows,
    stitchesPerInch,
    rowsPerInch,
  );
  const upperCapInches = zoneEdgeInches(
    zones.upper.stitchesEachSide,
    zones.upper.rows,
    stitchesPerInch,
    rowsPerInch,
  );
  const sleeveCapEdgeInches =
    underarmBindOffInches +
    stairStepInches +
    lowerCapInches +
    middleCapInches +
    upperCapInches +
    slopeKnittedEdgeInches +
    halfTopBindOffInches;
  const differenceInches = sleeveCapEdgeInches - armholeEdgeInches;
  if (Math.abs(differenceInches) > SLEEVE_CAP_SEAM_TOLERANCE_INCHES) {
    return fail(
      "seam-mismatch",
      `The sleeve-cap seam is ${inches(sleeveCapEdgeInches)} and the armhole edge is ${inches(armholeEdgeInches)} (${inches(Math.abs(differenceInches))} apart). The match limit is ${inches(SLEEVE_CAP_SEAM_TOLERANCE_INCHES)}, so no pattern was produced.`,
    );
  }

  const capRows = armhole.matchedBindOffRows + workingRows + slopeRows;
  const wholeNumberCounts = [
    totalArmholeRows,
    bindOffStitchesEachSide,
    armhole.stairStepStitchesEachSide,
    armhole.matchedBindOffStitchesEachSide,
    armhole.matchedBindOffRows,
    armhole.decreaseStitchesEachSide,
    armhole.decreaseRows,
    straightRows,
    sewingStraightRows,
    bodyStitchesAtUnderarm,
    bodyStitchesAtShoulder,
    upperArmStitches,
    topStitches,
    slopeStitchesEachSide,
    slopeRows,
    slopePlainRows,
    workingStitchesEachSide,
    workingRows,
    zones.lower.stitchesEachSide,
    zones.middle.stitchesEachSide,
    zones.upper.stitchesEachSide,
    zones.lower.rows,
    zones.middle.rows,
    zones.upper.rows,
    capRows,
    stitchesOnNeedle,
  ];
  if (wholeNumberCounts.some((count) => !Number.isInteger(count))) {
    return fail(
      "stitch-accounting",
      "The sleeve cap produced a fractional stitch or row count. No pattern was produced.",
    );
  }

  return {
    ok: true,
    intentionalCapEaseInches: 0,
    armhole: {
      appliesTo: "front-and-back",
      method: armhole.method,
      totalRows: totalArmholeRows,
      shapingStitchesEachSide: armhole.shapingStitchesEachSide,
      bindOffStitchesEachSide,
      bindOffRows: armhole.matchedBindOffRows,
      stairStepBindOffsEachSide,
      stairStepStitchesEachSide: armhole.stairStepStitchesEachSide,
      stairStepRows: armhole.stairStepRows,
      matchedBindOffStitchesEachSide,
      decreaseStitchesEachSide: armhole.decreaseStitchesEachSide,
      decreaseRows: armhole.decreaseRows,
      straightRows,
      sewingStraightRows,
      bodyStitchesAtUnderarm,
      bodyStitchesAtShoulder,
      edgeInches: armholeEdgeInches,
      underarmBindOffInches,
      stairStepInches,
      decreaseEdgeInches,
      straightEdgeInches,
    },
    sleeve: {
      bodyUpperArmInches,
      upperArmEaseInches,
      finishedUpperArmInches,
      upperArmStitches,
      initialBindOffStitchesEachSide: bindOffStitchesEachSide,
      initialBindOffRows: UNDERARM_BIND_OFF_ROWS,
      stairStepBindOffsEachSide,
      matchedBindOffStitchesEachSide,
      matchedBindOffRows: armhole.matchedBindOffRows,
    },
    top: {
      widthInches: topWidthInches,
      stitches: topStitches,
      knittedWidthInches: topStitches / stitchesPerInch,
    },
    upperSlope: {
      targetWidthInches: UPPER_SLOPE_WIDTH_INCHES,
      targetHeightInches: UPPER_SLOPE_HEIGHT_INCHES,
      stitchesEachSide: slopeStitchesEachSide,
      rows: slopeRows,
      widthInches: slopeWidthInches,
      heightInches: slopeHeightInches,
      edgeInches: slopeEdgeInches,
      knittedEdgeInches: slopeKnittedEdgeInches,
      steps: slopeSteps,
      plainRows: slopePlainRows,
    },
    workingCap: {
      stitchesEachSide: workingStitchesEachSide,
      widthInches: workingWidthInches,
      seamInches: workingSeamInches,
      geometricHeightInches,
      rows: workingRows,
      knittedHeightInches: workingRows / rowsPerInch,
      stitchDivision: split.stitchDivision,
      zones,
    },
    totals: {
      capRows,
      capHeightInches: capRows / rowsPerInch,
      finalStitches: topStitches,
      finalWidthInches: topStitches / stitchesPerInch,
    },
    seam: {
      armholeEdgeInches,
      sleeveCapEdgeInches,
      differenceInches,
      toleranceInches: SLEEVE_CAP_SEAM_TOLERANCE_INCHES,
      underarmBindOffInches,
      stairStepInches,
      lowerCapInches,
      middleCapInches,
      upperCapInches,
      upperSlopeInches: slopeKnittedEdgeInches,
      halfTopBindOffInches,
    },
    phases,
  };
}
