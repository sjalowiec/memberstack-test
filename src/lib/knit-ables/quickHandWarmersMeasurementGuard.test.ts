import { describe, expect, it } from "vitest";
import { inchesToCmRounded } from "../patterns/patternMeasurementDisplayUnit";
import {
  HAND_WARMER_SOFT_MEASUREMENT_LIMIT_INCHES,
  HAND_WARMER_USE_MEASUREMENT_LABEL,
  handWarmerUnusualMeasurementMessage,
  judgeHandWarmerMeasurement,
} from "./quickHandWarmersMeasurementGuard";

describe("Quick Hand Warmers measurement guard", () => {
  it("accepts a normal decimal and the chart-sized measurements", () => {
    expect(judgeHandWarmerMeasurement("2.01", "in")).toEqual({ status: "ok", inches: 2.01 });
    expect(judgeHandWarmerMeasurement("1.81", "in")).toMatchObject({ status: "ok" });
    expect(judgeHandWarmerMeasurement("9", "in")).toMatchObject({ status: "ok" });
    expect(judgeHandWarmerMeasurement(String(HAND_WARMER_SOFT_MEASUREMENT_LIMIT_INCHES), "in")).toMatchObject({
      status: "ok",
    });
  });

  it("asks before using a length above the soft limit, including 81 inches", () => {
    const judged = judgeHandWarmerMeasurement("81", "in");
    expect(judged).toEqual({ status: "unusual", inches: 81, entered: "81" });
    expect(handWarmerUnusualMeasurementMessage("81", "in")).toBe(
      "Did you mean 81 inches? Check this measurement or choose Use this measurement to continue.",
    );
    expect(HAND_WARMER_USE_MEASUREMENT_LABEL).toBe("Use this measurement");
    expect(judgeHandWarmerMeasurement("24.01", "in").status).toBe("unusual");
  });

  it("uses the same inch limit for the centimeter equivalents", () => {
    const normalCm = String(inchesToCmRounded(2.01));
    const largeCm = String(inchesToCmRounded(81));
    const restoredCm = String(inchesToCmRounded(1.81));
    expect(normalCm).toBe("5.1");
    expect(largeCm).toBe("205.7");
    expect(restoredCm).toBe("4.6");
    expect(judgeHandWarmerMeasurement(normalCm, "cm").status).toBe("ok");
    expect(judgeHandWarmerMeasurement(largeCm, "cm")).toMatchObject({
      status: "unusual",
      entered: largeCm,
    });
    expect(handWarmerUnusualMeasurementMessage(largeCm, "cm")).toBe(
      "Did you mean 205.7 centimeters? Check this measurement or choose Use this measurement to continue.",
    );
    expect(judgeHandWarmerMeasurement(restoredCm, "cm").status).toBe("ok");
  });

  it("treats a cleared or non-positive entry as invalid only as a finished value", () => {
    expect(judgeHandWarmerMeasurement("", "in").status).toBe("invalid");
    expect(judgeHandWarmerMeasurement("  ", "cm").status).toBe("invalid");
    expect(judgeHandWarmerMeasurement("0", "in").status).toBe("invalid");
    expect(judgeHandWarmerMeasurement("-2", "in").status).toBe("invalid");
    expect(judgeHandWarmerMeasurement("abc", "in").status).toBe("invalid");
    expect(judgeHandWarmerMeasurement("2.", "in")).toEqual({ status: "ok", inches: 2 });
  });
});