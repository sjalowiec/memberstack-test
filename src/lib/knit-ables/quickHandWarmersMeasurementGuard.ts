import { centimetersToCanonicalInches } from "../patterns/patternMeasurementDisplayUnit";

/**
 * Soft confirmation for Quick Hand Warmers measurements.
 *
 * The pattern math has no hard maximum. Chart sizes stay under 12 inches:
 * the largest finished hand circumference is 9 inches, and the longest
 * default length is under 9 inches. A section or circumference above 24
 * inches — more than double that — is treated as a possible missing decimal,
 * such as 81 inches instead of 8.1. The knitter can still keep the value
 * with “Use this measurement.” Centimeter entries use the same inch limit
 * after the usual centimeter-to-inch conversion, so 205.7 cm (81 inches)
 * warns and 5.1 cm (2.01 inches) does not.
 */
export const HAND_WARMER_SOFT_MEASUREMENT_LIMIT_INCHES = 24;

export const HAND_WARMER_USE_MEASUREMENT_LABEL = "Use this measurement";

export type HandWarmerMeasurementUnit = "in" | "cm";

export type HandWarmerMeasurementJudgement =
  | { status: "invalid" }
  | { status: "unusual"; inches: number; entered: string }
  | { status: "ok"; inches: number };

const INVALID_MEASUREMENT_MESSAGE: Record<string, string> = {
  "hand-warmers-hand-circ": "Enter a finished hand circumference greater than zero.",
  "hand-warmers-thumb-start": "Enter a cast-on to thumb-opening length greater than zero.",
  "hand-warmers-thumb-opening": "Enter a thumb opening length greater than zero.",
  "hand-warmers-finger-top": "Enter a top of thumb opening to finger-edge length greater than zero.",
};

export function handWarmerInvalidMeasurementMessage(fieldId: string): string {
  return INVALID_MEASUREMENT_MESSAGE[fieldId] ?? "Enter a measurement greater than zero.";
}

export function handWarmerUnusualMeasurementMessage(
  entered: string,
  unit: HandWarmerMeasurementUnit,
): string {
  const unitName = unit === "cm" ? "centimeters" : "inches";
  return `Did you mean ${entered} ${unitName}? Check this measurement or choose Use this measurement to continue.`;
}

/** Judge a measurement when the knitter leaves the field. Partial typing is not judged. */
export function judgeHandWarmerMeasurement(
  raw: string,
  unit: HandWarmerMeasurementUnit,
): HandWarmerMeasurementJudgement {
  const entered = raw.trim();
  if (!entered) return { status: "invalid" };
  const value = Number(entered);
  if (!Number.isFinite(value) || !(value > 0)) return { status: "invalid" };
  const inches = unit === "cm" ? centimetersToCanonicalInches(value) : value;
  if (!(inches > 0)) return { status: "invalid" };
  if (inches > HAND_WARMER_SOFT_MEASUREMENT_LIMIT_INCHES) {
    return { status: "unusual", inches, entered };
  }
  return { status: "ok", inches };
}
