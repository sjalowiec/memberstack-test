import { describe, expect, it } from "vitest";
import { roundFinishedHatSizeFromHead, roundToEvenPreferUp } from "../patterns/hat/hatMath";
import {
  MILE_A_MINUTE_HAT_CHART,
  calculateMileAMinuteHat,
  mileAMinuteHatChartRow,
  mileAMinuteRectangleLengthInches,
} from "./mileAMinuteHatsMath";

describe("Mile-a-Minute Hats sizing", () => {
  it("uses the full chart length and applies hat ease once", () => {
    expect(MILE_A_MINUTE_HAT_CHART.length).toBeGreaterThan(0);
    for (const row of MILE_A_MINUTE_HAT_CHART) {
      expect(mileAMinuteRectangleLengthInches(row)).toBe(row.hatLength);
      expect(row.hatLength).toBeGreaterThan(row.suggestedCrownDepth ?? 0);
    }

    const woman = mileAMinuteHatChartRow("adult_woman");
    const child = mileAMinuteHatChartRow("child");
    expect(woman?.circumference).toBe(22.5);
    expect(woman?.hatLength).toBe(11);
    expect(woman?.suggestedCrownDepth).toBe(2);
    expect(child?.circumference).toBe(20);
    expect(child?.hatLength).toBe(8.5);

    expect(roundFinishedHatSizeFromHead(22.5)).toBe(20.5);
    expect(roundFinishedHatSizeFromHead(20)).toBe(18);
  });

  it("checks Adult Woman at 28 stitches and 40 rows over 4 inches by hand", () => {
    const finished = roundFinishedHatSizeFromHead(22.5);
    expect(finished).toBe(20.5);
    expect(roundToEvenPreferUp(finished * (28 / 4))).toBe(144);
    expect(roundToEvenPreferUp(11 * (40 / 4))).toBe(110);
    expect(roundToEvenPreferUp(22.5 * (28 / 4))).toBe(158);
    expect(roundToEvenPreferUp(finished * 0.9 * (28 / 4))).toBe(130);
    expect(roundToEvenPreferUp((11 - 2) * (40 / 4))).toBe(90);

    const result = calculateMileAMinuteHat({
      size: "adult_woman",
      stitchGaugeDisplay: 28,
      rowGaugeDisplay: 40,
      unit: "in",
    });
    expect(result).toEqual({
      ok: true,
      castOnStitches: 144,
      mainYarnRows: 110,
      finishedCircumferenceInches: 20.5,
      rectangleLengthInches: 11,
    });
  });

  it("checks Child at 22 stitches and 30 rows over 4 inches by hand", () => {
    const finished = roundFinishedHatSizeFromHead(20);
    expect(finished).toBe(18);
    expect(roundToEvenPreferUp(finished * (22 / 4))).toBe(100);
    expect(roundToEvenPreferUp(8.5 * (30 / 4))).toBe(64);

    const result = calculateMileAMinuteHat({
      size: "child",
      stitchGaugeDisplay: 22,
      rowGaugeDisplay: 30,
      unit: "in",
    });
    expect(result).toEqual({
      ok: true,
      castOnStitches: 100,
      mainYarnRows: 64,
      finishedCircumferenceInches: 18,
      rectangleLengthInches: 8.5,
    });
  });

  it("converts a 10 cm swatch with the hat gauge factor", () => {
    const perTenCm = 28 * (10 / (4 * 2.54));
    const result = calculateMileAMinuteHat({
      size: "adult_woman",
      stitchGaugeDisplay: perTenCm,
      rowGaugeDisplay: 40 * (10 / (4 * 2.54)),
      unit: "cm",
    });
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.castOnStitches).toBe(144);
    expect(result.mainYarnRows).toBe(110);
  });
});
