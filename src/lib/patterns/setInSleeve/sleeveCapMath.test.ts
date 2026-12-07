import { describe, expect, it } from "vitest";
import { calculateSetInArmhole } from "./setInArmhole";
import {
  resolveDropShoulderFinishedUpperArmInches,
  resolveDropShoulderUpperArmEaseInches,
} from "../dropShoulderSleeveEase";
import { FIT_EASE_INCHES_BY_CHOICE } from "../fitEaseInches";
import {
  SLEEVE_CAP_SEAM_TOLERANCE_INCHES,
  TOP_OF_CAP_WIDTH_INCHES,
  calculateSetInSleeveCap,
  topOfCapStitches,
  topOfCapWidthInches,
  upperSlopeRows,
  type SetInSleeveCapInput,
  type SetInSleeveCapSuccess,
} from "./sleeveCapMath";

const STANDARD_BODY_EASE = FIT_EASE_INCHES_BY_CHOICE.standard;

type SizeSample = {
  name: string;
  chartAudience: "misses" | "plus" | "men";
  bodyBustInches: number;
  shoulderWidthInches: number;
  armholeDepthInches: number;
  bodyUpperArmInches: number;
};

/** Chart body measurements. Finished bust adds standard body ease (+3 in). */
const SIZES: SizeSample[] = [
  {
    name: "Misses 1",
    chartAudience: "misses",
    bodyBustInches: 31.5,
    shoulderWidthInches: 12,
    armholeDepthInches: 7,
    bodyUpperArmInches: 9.75,
  },
  {
    name: "Misses 7",
    chartAudience: "misses",
    bodyBustInches: 40,
    shoulderWidthInches: 13.75,
    armholeDepthInches: 7.75,
    bodyUpperArmInches: 12,
  },
  {
    name: "Plus 1x",
    chartAudience: "plus",
    bodyBustInches: 43,
    shoulderWidthInches: 16.37,
    armholeDepthInches: 10,
    bodyUpperArmInches: 14,
  },
  {
    name: "Plus 6x",
    chartAudience: "plus",
    bodyBustInches: 63,
    shoulderWidthInches: 19,
    armholeDepthInches: 12,
    bodyUpperArmInches: 19,
  },
  {
    name: "Men Sm",
    chartAudience: "men",
    bodyBustInches: 34,
    shoulderWidthInches: 15,
    armholeDepthInches: 8.5,
    bodyUpperArmInches: 12,
  },
  {
    name: "Men 4X",
    chartAudience: "men",
    bodyBustInches: 48,
    shoulderWidthInches: 21,
    armholeDepthInches: 12,
    bodyUpperArmInches: 20,
  },
];

const GAUGES = [
  { name: "7 sts / 10 rows", stitchesPerInch: 7, rowsPerInch: 10 },
  { name: "5 sts / 7 rows", stitchesPerInch: 5, rowsPerInch: 7 },
  { name: "6 sts / 8 rows", stitchesPerInch: 6, rowsPerInch: 8 },
  { name: "4 sts / 6 rows", stitchesPerInch: 4, rowsPerInch: 6 },
  { name: "8 sts / 11 rows", stitchesPerInch: 8, rowsPerInch: 11 },
  { name: "3.5 sts / 5 rows", stitchesPerInch: 3.5, rowsPerInch: 5 },
  { name: "9 sts / 12 rows", stitchesPerInch: 9, rowsPerInch: 12 },
];

function inputFor(size: SizeSample, gauge: { stitchesPerInch: number; rowsPerInch: number }): SetInSleeveCapInput {
  return {
    finishedBustInches: size.bodyBustInches + STANDARD_BODY_EASE,
    shoulderWidthInches: size.shoulderWidthInches,
    armholeDepthInches: size.armholeDepthInches,
    bodyUpperArmInches: size.bodyUpperArmInches,
    chartAudience: size.chartAudience,
    fit: "standard",
    stitchesPerInch: gauge.stitchesPerInch,
    rowsPerInch: gauge.rowsPerInch,
  };
}

function assertSchedule(
  steps: { stitchesEachSide: number; everyRows: number; times: number }[],
  stitchesEachSide: number,
  rows: number,
) {
  expect(steps.length).toBeGreaterThan(0);
  let stitchSum = 0;
  let rowSum = 0;
  for (const step of steps) {
    expect(Number.isInteger(step.stitchesEachSide)).toBe(true);
    expect(Number.isInteger(step.everyRows)).toBe(true);
    expect(Number.isInteger(step.times)).toBe(true);
    expect(step.stitchesEachSide).toBeGreaterThan(0);
    expect(step.everyRows).toBeGreaterThan(0);
    expect(step.times).toBeGreaterThan(0);
    stitchSum += step.stitchesEachSide * step.times;
    rowSum += step.everyRows * step.times;
  }
  expect(stitchSum).toBe(stitchesEachSide);
  expect(rowSum).toBe(rows);
}

function assertValidCap(result: SetInSleeveCapSuccess, gauge: { stitchesPerInch: number; rowsPerInch: number }) {
  const { stitchesPerInch, rowsPerInch } = gauge;
  const integers = [
    result.armhole.totalRows,
    result.armhole.shapingStitchesEachSide,
    result.armhole.bindOffStitchesEachSide,
    result.armhole.bindOffRows,
    result.armhole.stairStepStitchesEachSide,
    result.armhole.stairStepRows,
    result.armhole.matchedBindOffStitchesEachSide,
    result.armhole.decreaseStitchesEachSide,
    result.armhole.decreaseRows,
    result.armhole.straightRows,
    result.armhole.sewingStraightRows,
    result.armhole.bodyStitchesAtUnderarm,
    result.armhole.bodyStitchesAtShoulder,
    result.sleeve.upperArmStitches,
    result.sleeve.initialBindOffStitchesEachSide,
    result.sleeve.initialBindOffRows,
    result.sleeve.matchedBindOffStitchesEachSide,
    result.sleeve.matchedBindOffRows,
    result.top.stitches,
    result.upperSlope.stitchesEachSide,
    result.upperSlope.rows,
    result.upperSlope.plainRows,
    result.workingCap.stitchesEachSide,
    result.workingCap.rows,
    result.workingCap.zones.lower.stitchesEachSide,
    result.workingCap.zones.middle.stitchesEachSide,
    result.workingCap.zones.upper.stitchesEachSide,
    result.workingCap.zones.lower.rows,
    result.workingCap.zones.middle.rows,
    result.workingCap.zones.upper.rows,
    result.totals.capRows,
    result.totals.finalStitches,
  ];
  for (const count of integers) {
    expect(Number.isInteger(count)).toBe(true);
    expect(count).toBeGreaterThanOrEqual(0);
  }

  expect(result.intentionalCapEaseInches).toBe(0);
  expect(result.armhole.appliesTo).toBe("front-and-back");
  expect(result.armhole.straightRows).toBe(
    result.armhole.totalRows - result.armhole.bindOffRows - result.armhole.decreaseRows,
  );
  expect(result.armhole.decreaseRows).toBe(result.armhole.decreaseStitchesEachSide * 2);
  expect(result.armhole.bindOffRows).toBe(2 * (1 + result.armhole.stairStepBindOffsEachSide.length));
  expect(
    result.armhole.bindOffStitchesEachSide +
      result.armhole.stairStepStitchesEachSide +
      result.armhole.decreaseStitchesEachSide,
  ).toBe(result.armhole.shapingStitchesEachSide);
  expect(result.armhole.stairStepBindOffsEachSide.reduce((sum, stitches) => sum + stitches, 0)).toBe(
    result.armhole.stairStepStitchesEachSide,
  );
  if (result.armhole.method === "alternate") {
    expect(result.armhole.stairStepStitchesEachSide).toBeGreaterThanOrEqual(4);
    expect(result.armhole.stairStepBindOffsEachSide.length).toBeGreaterThanOrEqual(2);
    expect(result.armhole.stairStepBindOffsEachSide.length).toBeLessThanOrEqual(3);
    for (const stitches of result.armhole.stairStepBindOffsEachSide) {
      expect(stitches).toBeGreaterThanOrEqual(2);
    }
  } else {
    expect(result.armhole.stairStepBindOffsEachSide).toEqual([]);
    expect(result.armhole.bindOffStitchesEachSide).toBe(
      Math.round(result.armhole.shapingStitchesEachSide / 2),
    );
  }

  const internal = calculateSetInArmhole({
    startingStitches: result.armhole.bodyStitchesAtUnderarm,
    targetStitches: result.armhole.bodyStitchesAtShoulder,
    totalRows: result.armhole.totalRows,
  });
  expect(internal.ok).toBe(true);
  if (!internal.ok) return;
  expect(result.armhole.method).toBe(internal.method);
  expect(result.armhole.bindOffStitchesEachSide).toBe(internal.initialBindOffStitchesEachSide);
  expect(result.armhole.stairStepBindOffsEachSide).toEqual(internal.stairStepBindOffsEachSide);
  expect(result.armhole.decreaseStitchesEachSide).toBe(internal.decreaseStitchesEachSide);
  expect(result.armhole.straightRows).toBe(internal.straightRows);

  expect(result.sleeve.initialBindOffStitchesEachSide).toBe(result.armhole.bindOffStitchesEachSide);
  expect(result.sleeve.stairStepBindOffsEachSide).toEqual(result.armhole.stairStepBindOffsEachSide);
  expect(result.sleeve.matchedBindOffStitchesEachSide).toBe(
    result.armhole.matchedBindOffStitchesEachSide,
  );
  expect(result.sleeve.matchedBindOffRows).toBe(result.armhole.bindOffRows);
  expect(result.top.widthInches).toBe(TOP_OF_CAP_WIDTH_INCHES);
  expect(result.top.widthInches).toBe(topOfCapWidthInches());
  expect(result.top.stitches).toBe(topOfCapStitches(stitchesPerInch));
  expect(result.armhole.sewingStraightRows).toBeLessThanOrEqual(result.armhole.straightRows);
  expect(result.armhole.edgeInches).toBeCloseTo(
    result.armhole.underarmBindOffInches +
      result.armhole.stairStepInches +
      result.armhole.decreaseEdgeInches +
      result.armhole.sewingStraightRows / rowsPerInch,
    6,
  );
  expect(result.totals.finalStitches).toBe(result.top.stitches);
  expect(result.top.knittedWidthInches).toBeCloseTo(result.top.stitches / stitchesPerInch, 8);
  expect(Math.abs(result.top.knittedWidthInches - result.top.widthInches)).toBeLessThanOrEqual(
    1 / stitchesPerInch + 1e-9,
  );

  expect(result.upperSlope.targetWidthInches).toBe(1);
  expect(result.upperSlope.targetHeightInches).toBe(0.5);
  expect(result.upperSlope.rows).toBe(upperSlopeRows(rowsPerInch));
  expect(result.upperSlope.rows % 2).toBe(0);
  expect(result.upperSlope.stitchesEachSide).toBeGreaterThanOrEqual(Math.round(stitchesPerInch));
  if (result.upperSlope.stitchesEachSide === Math.round(stitchesPerInch)) {
    expect(Math.abs(result.upperSlope.widthInches - 1)).toBeLessThanOrEqual(0.5 / stitchesPerInch + 1e-9);
  } else {
    expect(result.upperSlope.widthInches).toBeGreaterThan(1);
  }
  expect(Math.abs(result.upperSlope.heightInches - 0.5)).toBeLessThanOrEqual(1.5 / rowsPerInch + 1e-9);
  let previousSlope = 0;
  let slopeStitches = 0;
  for (const step of result.upperSlope.steps) {
    expect(step.rows).toBe(2);
    expect(step.stitchesEachSide).toBeGreaterThanOrEqual(previousSlope);
    previousSlope = step.stitchesEachSide;
    slopeStitches += step.stitchesEachSide;
  }
  expect(slopeStitches).toBe(result.upperSlope.stitchesEachSide);
  expect(result.upperSlope.steps.length * 2 + result.upperSlope.plainRows).toBe(result.upperSlope.rows);

  const { lower, middle, upper } = result.workingCap.zones;
  expect(lower.pace).toBe("faster");
  expect(middle.pace).toBe("slower");
  expect(upper.pace).toBe("faster");
  expect(lower.stitchesEachSide * middle.rows).toBeGreaterThan(middle.stitchesEachSide * lower.rows);
  expect(upper.stitchesEachSide * middle.rows).toBeGreaterThan(middle.stitchesEachSide * upper.rows);
  expect(lower.rows + middle.rows + upper.rows).toBe(result.workingCap.rows);
  expect(lower.stitchesEachSide + middle.stitchesEachSide + upper.stitchesEachSide).toBe(
    result.workingCap.stitchesEachSide,
  );
  expect(lower.rows).toBe(Math.floor(result.workingCap.rows / 4));
  expect(upper.rows).toBe(lower.rows);
  expect(middle.rows).toBe(result.workingCap.rows - lower.rows - upper.rows);
  assertSchedule(lower.steps, lower.stitchesEachSide, lower.rows);
  assertSchedule(middle.steps, middle.stitchesEachSide, middle.rows);
  assertSchedule(upper.steps, upper.stitchesEachSide, upper.rows);
  for (const zone of [lower, middle, upper]) {
    for (const step of zone.steps) expect(step.stitchesEachSide).toBe(1);
  }

  expect(result.workingCap.geometricHeightInches).toBeGreaterThan(0);
  expect(result.workingCap.rows).toBe(
    Math.round(result.workingCap.geometricHeightInches * rowsPerInch),
  );
  expect(
    Math.hypot(result.workingCap.widthInches, result.workingCap.geometricHeightInches),
  ).toBeCloseTo(result.workingCap.seamInches, 6);

  expect(result.totals.capRows).toBe(
    result.sleeve.matchedBindOffRows + result.workingCap.rows + result.upperSlope.rows,
  );
  expect(result.totals.capHeightInches).toBeCloseTo(result.totals.capRows / rowsPerInch, 8);
  expect(result.totals.capHeightInches).toBeGreaterThan(result.workingCap.knittedHeightInches);
  expect(result.totals.capHeightInches).toBeGreaterThan(result.upperSlope.heightInches);

  expect(Math.abs(result.seam.differenceInches)).toBeLessThanOrEqual(SLEEVE_CAP_SEAM_TOLERANCE_INCHES);
  expect(result.seam.toleranceInches).toBe(0.5);
  expect(result.seam.sleeveCapEdgeInches).toBeCloseTo(
    result.seam.armholeEdgeInches + result.seam.differenceInches,
    6,
  );
  expect(result.seam.armholeEdgeInches).toBeCloseTo(
    result.seam.underarmBindOffInches +
      result.seam.stairStepInches +
      result.seam.lowerCapInches +
      result.seam.middleCapInches +
      result.seam.upperCapInches +
      result.seam.upperSlopeInches +
      result.seam.halfTopBindOffInches -
      result.seam.differenceInches,
    6,
  );

  const top = result.phases[result.phases.length - 1];
  expect(top).toEqual({ kind: "top-bind-off", stitches: result.top.stitches });
  const stairCount = result.armhole.stairStepBindOffsEachSide.length;
  expect(result.phases.map((phase) => phase.kind)).toEqual([
    "underarm-bind-off",
    ...Array.from({ length: stairCount }, () => "stair-step-bind-off" as const),
    "decrease-zone",
    "decrease-zone",
    "decrease-zone",
    "upper-slope",
    "top-bind-off",
  ]);
  let previousStitches = result.sleeve.upperArmStitches;
  for (const phase of result.phases) {
    if (phase.kind === "top-bind-off") {
      expect(phase.stitches).toBe(previousStitches);
      continue;
    }
    expect(phase.stitchesAfter).toBeLessThan(previousStitches);
    expect(Number.isInteger(phase.stitchesAfter)).toBe(true);
    previousStitches = phase.stitchesAfter;
  }
}

describe("sleeve-cap formulas", () => {
  it("keeps the crown at 6/7 inch and converts it to even stitches", () => {
    expect(topOfCapWidthInches()).toBeCloseTo(6 / 7, 10);
    expect(TOP_OF_CAP_WIDTH_INCHES).toBeCloseTo(6 / 7, 10);
    expect(topOfCapStitches(7)).toBe(6);
    expect(topOfCapStitches(5)).toBe(4);
    expect(topOfCapStitches(6)).toBe(6);
    expect(topOfCapStitches(8)).toBe(6);
    expect(topOfCapStitches(4)).toBe(4);
    expect(topOfCapStitches(11)).toBe(10);
  });

  it("makes the upper slope an even row count of about ½ inch", () => {
    expect(upperSlopeRows(10)).toBe(6);
    expect(upperSlopeRows(7)).toBe(4);
    expect(upperSlopeRows(8)).toBe(4);
    expect(upperSlopeRows(5)).toBe(4);
    expect(upperSlopeRows(11)).toBe(6);
  });

  it("uses a ½ inch seam match limit", () => {
    expect(SLEEVE_CAP_SEAM_TOLERANCE_INCHES).toBe(0.5);
  });
});

describe("Misses 1 at 7 stitches and 10 rows", () => {
  const gauge = { stitchesPerInch: 7, rowsPerInch: 10 };
  const result = calculateSetInSleeveCap(inputFor(SIZES[0]!, gauge));

  it("matches the hand-worked cap", () => {
    expect(result.ok).toBe(true);
    if (!result.ok) return;

    expect(result.sleeve.upperArmEaseInches).toBe(2);
    expect(result.sleeve.finishedUpperArmInches).toBe(11.75);
    expect(result.sleeve.upperArmStitches).toBe(82);
    expect(result.armhole.method).toBe("alternate");
    expect(result.armhole.totalRows).toBe(70);
    expect(result.armhole.bodyStitchesAtUnderarm).toBe(122);
    expect(result.armhole.bodyStitchesAtShoulder).toBe(84);
    expect(result.armhole.shapingStitchesEachSide).toBe(19);
    expect(result.armhole.bindOffStitchesEachSide).toBe(6);
    expect(result.armhole.stairStepBindOffsEachSide).toEqual([2, 2, 2]);
    expect(result.armhole.decreaseStitchesEachSide).toBe(7);
    expect(result.armhole.decreaseRows).toBe(14);
    expect(result.armhole.bindOffRows).toBe(8);
    expect(result.armhole.straightRows).toBe(48);

    const bindOffEdge = 6 / 7;
    const stairEdge = 6 / 7;
    const decreaseEdge = Math.hypot(7 / 7, 14 / 10);
    const straightEdge = 4.8;
    expect(result.armhole.edgeInches).toBeCloseTo(bindOffEdge + stairEdge + decreaseEdge + straightEdge, 6);

    expect(result.top.widthInches).toBeCloseTo(6 / 7, 10);
    expect(result.top.stitches).toBe(6);
    expect(result.armhole.sewingStraightRows).toBe(result.armhole.straightRows);
    expect(result.upperSlope.stitchesEachSide).toBe(7);
    expect(result.upperSlope.rows).toBe(6);
    expect(result.upperSlope.steps.map((step) => step.stitchesEachSide)).toEqual([2, 2, 3]);
    expect(result.sleeve.matchedBindOffStitchesEachSide).toBe(12);
    expect(result.workingCap.stitchesEachSide).toBe(19);

    const slopeEdge = Math.hypot(1, 0.6);
    const halfTop = 6 / 7 / 2;
    const workingSeam = result.armhole.edgeInches - bindOffEdge - stairEdge - slopeEdge - halfTop;
    const workingWidth = 19 / 7;
    const height = Math.sqrt(workingSeam * workingSeam - workingWidth * workingWidth);
    expect(result.workingCap.seamInches).toBeCloseTo(workingSeam, 6);
    expect(result.workingCap.widthInches).toBeCloseTo(workingWidth, 6);
    expect(result.workingCap.geometricHeightInches).toBeCloseTo(height, 6);
    expect(result.workingCap.rows).toBe(Math.round(height * 10));
    expect(result.workingCap.stitchDivision).toBe("thirds");
    expect(result.workingCap.zones.lower.stitchesEachSide).toBe(6);
    expect(result.workingCap.zones.middle.stitchesEachSide).toBe(7);
    expect(result.workingCap.zones.upper.stitchesEachSide).toBe(6);
    expect(result.totals.finalStitches).toBe(6);
    expect(result.totals.capRows).toBe(8 + result.workingCap.rows + 6);
    expect(Math.abs(result.seam.differenceInches)).toBeLessThanOrEqual(SLEEVE_CAP_SEAM_TOLERANCE_INCHES);
  });

  it("satisfies the cap checks", () => {
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    assertValidCap(result, gauge);
  });
});

describe("adult sizes and gauges", () => {
  const cases = SIZES.flatMap((size) =>
    GAUGES.map((gauge) => ({
      label: `${size.name} · ${gauge.name}`,
      size,
      gauge,
    })),
  );

  it("lists size and gauge combinations that cannot form a cap", () => {
    const failures: string[] = [];
    for (const { label, size, gauge } of cases) {
      const result = calculateSetInSleeveCap(inputFor(size, gauge));
      if (!result.ok) failures.push(`${label}: ${result.reason}: ${result.message}`);
    }
    expect(failures).toEqual([]);
  });

  it.each(cases)("$label forms a valid cap", ({ label, size, gauge }) => {
    const result = calculateSetInSleeveCap(inputFor(size, gauge));
    expect(result.ok, result.ok ? label : `${result.reason}: ${result.message}`).toBe(true);
    if (!result.ok) return;
    assertValidCap(result, gauge);
    expect(result.sleeve.finishedUpperArmInches).toBe(
      resolveDropShoulderFinishedUpperArmInches({
        chartAudience: size.chartAudience,
        fit: "standard",
        bodyUpperArmIn: size.bodyUpperArmInches,
      }),
    );
    expect(result.sleeve.upperArmEaseInches).toBe(
      resolveDropShoulderUpperArmEaseInches({
        chartAudience: size.chartAudience,
        fit: "standard",
      }),
    );
  });
});

describe("wide-shoulder men's cap", () => {
  it("keeps the quarter / half / quarter rows when equal thirds do not fit", () => {
    const men4x = SIZES.find((size) => size.name === "Men 4X");
    expect(men4x).toBeDefined();
    if (!men4x) return;
    const result = calculateSetInSleeveCap(
      inputFor(men4x, { stitchesPerInch: 5, rowsPerInch: 7 }),
    );
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.armhole.method).toBe("alternate");
    expect(result.workingCap.stitchDivision).toBe("adjusted");
    expect(result.workingCap.zones.lower.rows).toBe(Math.floor(result.workingCap.rows / 4));
    expect(result.workingCap.zones.upper.rows).toBe(result.workingCap.zones.lower.rows);
    expect(result.workingCap.zones.middle.rows).toBe(
      result.workingCap.rows - result.workingCap.zones.lower.rows - result.workingCap.zones.upper.rows,
    );
    assertValidCap(result, { stitchesPerInch: 5, rowsPerInch: 7 });
  });
});

describe("standard armhole on a wide-shoulder cap", () => {
  it("binds off about half the shaping stitches and does not add stair steps", () => {
    const men4x = SIZES.find((size) => size.name === "Men 4X");
    expect(men4x).toBeDefined();
    if (!men4x) return;
    const gauge = { stitchesPerInch: 4, rowsPerInch: 6 };
    const result = calculateSetInSleeveCap(inputFor(men4x, gauge));
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.armhole.method).toBe("standard");
    expect(result.armhole.shapingStitchesEachSide).toBe(9);
    expect(result.armhole.bindOffStitchesEachSide).toBe(5);
    expect(result.armhole.stairStepBindOffsEachSide).toEqual([]);
    expect(result.armhole.decreaseStitchesEachSide).toBe(4);
    expect(result.armhole.decreaseRows).toBe(8);
    expect(result.armhole.straightRows).toBe(62);
    expect(result.sleeve.initialBindOffStitchesEachSide).toBe(5);
    expect(result.sleeve.stairStepBindOffsEachSide).toEqual([]);
    expect(result.sleeve.upperArmStitches).toBe(88);
    expect(result.totals.finalStitches).toBe(4);
    expect(result.workingCap.stitchesEachSide).toBe(33);
    expect(Math.abs(result.seam.differenceInches)).toBeLessThanOrEqual(SLEEVE_CAP_SEAM_TOLERANCE_INCHES);
    assertValidCap(result, gauge);
  });
});

describe("sleeve ease and rejected measurements", () => {
  const misses7 = inputFor(SIZES[1]!, { stitchesPerInch: 7, rowsPerInch: 10 });

  it("follows Drop Shoulder ease for close, standard, and relaxed adult fits", () => {
    for (const fit of ["close", "standard", "relaxed"] as const) {
      const result = calculateSetInSleeveCap({ ...misses7, fit });
      const expectedEase = resolveDropShoulderUpperArmEaseInches({
        chartAudience: "misses",
        fit,
      });
      const expectedWidth = resolveDropShoulderFinishedUpperArmInches({
        chartAudience: "misses",
        fit,
        bodyUpperArmIn: misses7.bodyUpperArmInches,
      });
      expect(result.ok).toBe(true);
      if (!result.ok) return;
      expect(result.sleeve.upperArmEaseInches).toBe(expectedEase);
      expect(result.sleeve.finishedUpperArmInches).toBe(expectedWidth);
      assertValidCap(result, { stitchesPerInch: 7, rowsPerInch: 10 });
    }
  });

  it("uses a finished upper arm as given and does not add sleeve ease again", () => {
    const chart = calculateSetInSleeveCap(misses7);
    const custom = calculateSetInSleeveCap({ ...misses7, finishedUpperArmInches: 16 });
    expect(chart.ok).toBe(true);
    expect(custom.ok).toBe(true);
    if (!chart.ok || !custom.ok) return;
    expect(custom.sleeve.finishedUpperArmInches).toBe(16);
    expect(custom.sleeve.upperArmEaseInches).toBe(0);
    expect(custom.sleeve.upperArmStitches).toBe(112);
    expect(custom.sleeve.upperArmStitches).not.toBe(chart.sleeve.upperArmStitches);
    expect(custom.armhole.bodyStitchesAtUnderarm).toBe(chart.armhole.bodyStitchesAtUnderarm);
    expect(custom.totals.capRows).not.toBe(chart.totals.capRows);
  });

  it("rejects children and babies", () => {
    for (const chartAudience of ["kids", "baby"]) {
      const result = calculateSetInSleeveCap({ ...misses7, chartAudience });
      expect(result.ok).toBe(false);
      if (result.ok) return;
      expect(result.reason).toBe("adult-sizes-only");
    }
  });

  it("rejects a zero gauge", () => {
    const result = calculateSetInSleeveCap({ ...misses7, stitchesPerInch: 0 });
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.reason).toBe("invalid-input");
  });

  it("rejects an armhole too shallow for its decreases", () => {
    const result = calculateSetInSleeveCap({
      ...misses7,
      armholeDepthInches: 2,
    });
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.reason).toBe("armhole-too-shallow");
    expect(result.message).toContain("not enough rows");
  });

  it("rejects a wide sleeve whose armhole edge cannot cover the cap", () => {
    const result = calculateSetInSleeveCap({
      finishedBustInches: 36,
      shoulderWidthInches: 16,
      armholeDepthInches: 6,
      bodyUpperArmInches: 18,
      chartAudience: "misses",
      fit: "standard",
      stitchesPerInch: 7,
      rowsPerInch: 10,
    });
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.reason).toBe("impossible-geometry");
    expect(result.message).toContain("not long enough");
  });
});
