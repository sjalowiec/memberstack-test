/**
 * One gathered-top rectangle for Mile-a-Minute Hats.
 *
 * Width uses the Hat Builder once: chart `circumference` is the head measurement,
 * and `roundFinishedHatSizeFromHead` is head × 0.9 rounded to the nearest 0.5".
 * That finished circumference is the cast-on width. Ease is not applied again.
 *
 * Length uses chart `hatLength`, the Standard finished hat length from the bottom
 * of the brim to the crown. `suggestedCrownDepth` is the part of that length the
 * Hat Builder knits after crown shaping starts (`bodyLength = hatLength − crown depth`).
 * A gathered top is one straight rectangle of the full finished length, so crown
 * depth is not added and is not subtracted.
 *
 * Stitches and rows use the Hat Builder gauge conversion (`hatGaugeToPerInch`) and
 * `roundToEvenPreferUp`. The gathered crown uses that same even stitch count, so
 * the crown adjustment does not change it a second time.
 * The row count is main yarn only.
 */
import hatSizingRows from "../../data/sizing_hats.json";
import {
  HAT_GAUGE_CM_TO_IN_FACTOR,
  HAT_GAUGE_IN_TO_CM_FACTOR,
} from "../patterns/hat/hatBuilderGaugeUnits";
import {
  buildHatSizeOptionLabel,
  type HatSizingLabelRow,
} from "../patterns/hat/hatBuilderSizingLabels";
import {
  hatGaugeToPerInch,
  roundFinishedHatSizeFromHead,
  roundToEvenPreferUp,
  type HatDisplayUnit,
} from "../patterns/hat/hatMath";

export type MileAMinuteHatChartRow = HatSizingLabelRow & {
  size: string;
  circumference: number;
  hatLength: number;
  suggestedCrownDepth?: number;
};

const chartRows = (Array.isArray(hatSizingRows) ? hatSizingRows : []) as MileAMinuteHatChartRow[];

export const MILE_A_MINUTE_HAT_CHART: readonly MileAMinuteHatChartRow[] = chartRows;

/** Adult Woman is the Hat Builder's worked example size. */
export const MILE_A_MINUTE_HATS_DEFAULT_SIZE = "adult_woman";

export type MileAMinuteDisplayUnit = "in" | "cm";

export function mileAMinuteHatChartRow(size: string): MileAMinuteHatChartRow | null {
  return MILE_A_MINUTE_HAT_CHART.find((row) => row.size === size) ?? null;
}

/**
 * Full rectangle length for a gathered top.
 * Null when the chart row has no finished hat length. Callers must not invent one.
 */
export function mileAMinuteRectangleLengthInches(row: MileAMinuteHatChartRow): number | null {
  const length = Number(row.hatLength);
  return Number.isFinite(length) && length > 0 ? length : null;
}

export function mileAMinuteHatSizeOptions(
  displayUnit: HatDisplayUnit = "inches",
): Array<{
  size: string;
  label: string;
  finishedCircumferenceInches: number;
  rectangleLengthInches: number;
}> {
  const options = [];
  for (const row of MILE_A_MINUTE_HAT_CHART) {
    const rectangleLengthInches = mileAMinuteRectangleLengthInches(row);
    if (rectangleLengthInches == null) continue;
    const finishedCircumferenceInches = roundFinishedHatSizeFromHead(Number(row.circumference));
    options.push({
      size: row.size,
      label: buildHatSizeOptionLabel(row, finishedCircumferenceInches, displayUnit),
      finishedCircumferenceInches,
      rectangleLengthInches,
    });
  }
  return options;
}

export function mileAMinuteSwatchCountIsValid(count: number): boolean {
  return count > 0;
}

export function firstInvalidMileAMinuteSwatchGauge(
  stitchCount: number,
  rowCount: number,
): "stitch" | "row" | null {
  if (!mileAMinuteSwatchCountIsValid(stitchCount)) return "stitch";
  if (!mileAMinuteSwatchCountIsValid(rowCount)) return "row";
  return null;
}

export function mileAMinuteDisplayUnit(unit: MileAMinuteDisplayUnit): HatDisplayUnit {
  return unit === "cm" ? "cm" : "inches";
}

export function convertMileAMinuteSwatchDisplay(
  value: string,
  fromUnit: MileAMinuteDisplayUnit,
  toUnit: MileAMinuteDisplayUnit,
): string {
  const trimmed = value.trim();
  if (!trimmed || fromUnit === toUnit) return trimmed;
  const count = Number(trimmed);
  if (!(count > 0)) return trimmed;
  const factor = toUnit === "cm" ? HAT_GAUGE_IN_TO_CM_FACTOR : HAT_GAUGE_CM_TO_IN_FACTOR;
  return (count * factor).toFixed(1);
}

export type MileAMinuteHatResult =
  | {
      ok: true;
      castOnStitches: number;
      mainYarnRows: number;
      finishedCircumferenceInches: number;
      rectangleLengthInches: number;
    }
  | { ok: false; message: string };

export function calculateMileAMinuteHat(input: {
  size: string;
  stitchGaugeDisplay: number;
  rowGaugeDisplay: number;
  unit: MileAMinuteDisplayUnit;
}): MileAMinuteHatResult {
  const row = mileAMinuteHatChartRow(input.size);
  if (!row) return { ok: false, message: "Choose a hat size." };
  const rectangleLengthInches = mileAMinuteRectangleLengthInches(row);
  if (rectangleLengthInches == null) {
    return {
      ok: false,
      message: "This size has no finished hat length on the Knit It Now hat chart.",
    };
  }
  const displayUnit = mileAMinuteDisplayUnit(input.unit);
  const stitchGaugePerInch = hatGaugeToPerInch(input.stitchGaugeDisplay, displayUnit);
  const rowGaugePerInch = hatGaugeToPerInch(input.rowGaugeDisplay, displayUnit);
  if (!(stitchGaugePerInch > 0) || !(rowGaugePerInch > 0)) {
    return { ok: false, message: "Enter a stitch gauge and a row gauge greater than zero." };
  }
  const finishedCircumferenceInches = roundFinishedHatSizeFromHead(Number(row.circumference));
  if (!(finishedCircumferenceInches > 0)) {
    return { ok: false, message: "This size has no finished circumference on the hat chart." };
  }
  const castOnStitches = roundToEvenPreferUp(finishedCircumferenceInches * stitchGaugePerInch);
  const mainYarnRows = roundToEvenPreferUp(rectangleLengthInches * rowGaugePerInch);
  if (!(castOnStitches >= 2)) {
    return { ok: false, message: "The stitch gauge produces too few stitches to cast on." };
  }
  if (!(mainYarnRows >= 2)) {
    return { ok: false, message: "The row gauge produces too few rows to knit the rectangle." };
  }
  return {
    ok: true,
    castOnStitches,
    mainYarnRows,
    finishedCircumferenceInches,
    rectangleLengthInches,
  };
}
