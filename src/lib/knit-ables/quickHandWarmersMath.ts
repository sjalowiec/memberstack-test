/**
 * Stockinette rectangle instructions for Quick Hand Warmers.
 *
 * Size defaults come from the mitten builder chart. Endpoints:
 * - Hand circumference is the chart body measurement. The mitten builder knits
 *   that circumference as the finished width and adds no ease.
 * - Cuff length runs from the cast-on edge to the top of the cuff.
 * - Hand length runs from the top of the cuff to the closed fingertip, so it
 *   includes the fingers.
 * - Thumb length runs from the web to the tip. Subtracting it from the full
 *   cast-on-to-fingertip length leaves the fingers exposed.
 * - A gored mitten places the lower thumb markers 15% of the thumb circumference
 *   above the top of the cuff. The rectangle starts at the cast-on, so that
 *   offset is added to the cuff length.
 * - The slit length is half the thumb circumference. The two seamed edges form
 *   the opening, which is the same span as the gored marker gap.
 *
 * The finished length is three sections the knitter edits separately:
 * cast-on to the thumb opening, the thumb opening, and the top of that
 * opening to the finger edge. Total length is their sum.
 * Row counts round each cumulative length first, then subtract. The first
 * marker is the end of section 1, the second is the end of sections 1 and 2,
 * and the finger edge is the end of all three. The bind-off is not a knitted row.
 */
import {
  HAT_GAUGE_CM_TO_IN_FACTOR,
  HAT_GAUGE_IN_TO_CM_FACTOR,
} from "../patterns/hat/hatBuilderGaugeUnits";
import {
  mittenSizingRow,
  MITTEN_SIZING_CHART,
  type MittenSizingRow,
} from "../patterns/mitten/mittenSizingChart";

/** Nearest whole number. Halves round away from zero. Same rule as the mitten builder. */
function roundHalfUp(value: number): number {
  if (!Number.isFinite(value)) return NaN;
  return Math.sign(value) * Math.round(Math.abs(value));
}

function gaugePerInchFromPer4Inches(gaugePer4Inches: number): number {
  if (!handWarmerSwatchCountIsValid(gaugePer4Inches)) return 0;
  return gaugePer4Inches / 4;
}

/** Positive swatch count. Zero, blank, and non-numeric values are invalid. */
export function handWarmerSwatchCountIsValid(count: number): boolean {
  return count > 0;
}

/**
 * First swatch field that fails the same positive-count check the pattern builder uses.
 * Stitch is checked before row. Null means both counts can build a pattern.
 */
export function firstInvalidHandWarmerSwatchGauge(
  stitchCount: number,
  rowCount: number,
): "stitch" | "row" | null {
  if (!handWarmerSwatchCountIsValid(stitchCount)) return "stitch";
  if (!handWarmerSwatchCountIsValid(rowCount)) return "row";
  return null;
}

/** The gored mitten places the lower markers this far up the thumb circumference. */
export const GORED_LOWER_MARKER_CIRCUMFERENCE_FRACTION = 0.15;

/** The mitten builder does not add ease to the chart hand circumference. */
export const QUICK_HAND_WARMER_EASE_INCHES = 0;

/** Woman Small is the mitten builder's worked example size. */
export const QUICK_HAND_WARMER_DEFAULT_SIZE = "woman_sm";

export const QUICK_HAND_WARMER_EXAMPLE_STITCHES_PER_4 = 28;
export const QUICK_HAND_WARMER_EXAMPLE_ROWS_PER_4 = 40;

export type HandWarmerMeasurements = {
  handCircumferenceInches: number;
  /** Cast-on to the first thumb marker. */
  thumbStartInches: number;
  /** First thumb marker to the second. */
  thumbOpeningInches: number;
  /** Second thumb marker to the finger edge. */
  fingerTopInches: number;
  /** Sum of the three sections. Kept so saved patterns still have the old total. */
  fingerEdgeInches: number;
};

/** Inch lengths are stored on a 0.0001 inch grid, including centimeter entries. */
const HAND_WARMER_INCH_GRID = 10000;

function inchesOnGrid(inches: number): number {
  return Math.round(inches * HAND_WARMER_INCH_GRID);
}

/**
 * Add lengths on the inch grid.
 * 3.53 + 1.75 + 2.87 stays 8.15, so the default row count does not drop.
 */
export function sumHandWarmerInches(values: readonly number[]): number {
  let total = 0;
  for (const value of values) {
    if (!Number.isFinite(value)) return NaN;
    total += inchesOnGrid(value);
  }
  return total / HAND_WARMER_INCH_GRID;
}

/** Section 3 from an older saved total that had no separate top section. */
export function handWarmerFingerTopFromTotal(
  totalInches: number,
  thumbStartInches: number,
  thumbOpeningInches: number,
): number {
  if (
    !Number.isFinite(totalInches) ||
    !Number.isFinite(thumbStartInches) ||
    !Number.isFinite(thumbOpeningInches)
  ) {
    return NaN;
  }
  return (
    (inchesOnGrid(totalInches) - inchesOnGrid(thumbStartInches) - inchesOnGrid(thumbOpeningInches)) /
    HAND_WARMER_INCH_GRID
  );
}

export function handWarmerTotalLengthInches(
  measurements: Pick<HandWarmerMeasurements, "thumbStartInches" | "thumbOpeningInches" | "fingerTopInches">,
): number {
  return sumHandWarmerInches([
    measurements.thumbStartInches,
    measurements.thumbOpeningInches,
    measurements.fingerTopInches,
  ]);
}

export type HandWarmerGauge = {
  /** Stitches per inch, after the 4-inch / 10 cm swatch is converted. */
  stitchGaugePerInch: number;
  rowGaugePerInch: number;
};

export type HandWarmerInstructions = {
  castOnStitches: number;
  lowerMarkerRow: number;
  upperMarkerRow: number;
  totalRows: number;
  rowsToLowerMarker: number;
  rowsBetweenMarkers: number;
  rowsAfterUpperMarker: number;
};

export type HandWarmerResult =
  | { ok: true; instructions: HandWarmerInstructions }
  | { ok: false; message: string };

export function formatHandWarmerInches(inches: number): string {
  if (!Number.isFinite(inches)) return "";
  const rounded = Math.round(inches * 100) / 100;
  return rounded.toFixed(2).replace(/0+$/, "").replace(/\.$/, "");
}

export function formatHandWarmerRowCounter(row: number): string {
  const digits = Math.max(3, String(Math.trunc(row)).length);
  return `RC ${String(Math.trunc(row)).padStart(digits, "0")}`;
}

export function handWarmerMeasurementsFromSizingRow(
  row: MittenSizingRow,
): HandWarmerMeasurements {
  const thumbCircumference = row.thumbCircumferenceInches;
  const thumbStartInches =
    row.cuffLengthInches + thumbCircumference * GORED_LOWER_MARKER_CIRCUMFERENCE_FRACTION;
  const thumbOpeningInches = thumbCircumference / 2;
  const fingerEdgeInches = row.cuffLengthInches + row.handLengthInches - row.thumbLengthInches;
  return {
    handCircumferenceInches: row.handCircumferenceInches + QUICK_HAND_WARMER_EASE_INCHES,
    thumbStartInches,
    thumbOpeningInches,
    fingerTopInches: fingerEdgeInches - thumbStartInches - thumbOpeningInches,
    fingerEdgeInches,
  };
}

/** Inch values as the builder writes them into the fields. */
export function displayedHandWarmerMeasurements(
  row: MittenSizingRow,
): HandWarmerMeasurements {
  const precise = handWarmerMeasurementsFromSizingRow(row);
  const thumbStartInches = Number(formatHandWarmerInches(precise.thumbStartInches));
  const thumbOpeningInches = Number(formatHandWarmerInches(precise.thumbOpeningInches));
  const fingerEdgeInches = Number(formatHandWarmerInches(precise.fingerEdgeInches));
  const fingerTopInches = handWarmerFingerTopFromTotal(
    fingerEdgeInches,
    thumbStartInches,
    thumbOpeningInches,
  );
  return {
    handCircumferenceInches: Number(formatHandWarmerInches(precise.handCircumferenceInches)),
    thumbStartInches,
    thumbOpeningInches,
    fingerTopInches,
    fingerEdgeInches: sumHandWarmerInches([thumbStartInches, thumbOpeningInches, fingerTopInches]),
  };
}

export function displayedHandWarmerMeasurementsForSize(
  size: string,
): HandWarmerMeasurements | null {
  const row = mittenSizingRow(size);
  return row ? displayedHandWarmerMeasurements(row) : null;
}

export function handWarmerPerInchFromSwatch(
  stitchCount: number,
  rowCount: number,
  unit: "in" | "cm",
): HandWarmerGauge {
  const stitchPer4 =
    unit === "cm" ? stitchCount * HAT_GAUGE_CM_TO_IN_FACTOR : stitchCount;
  const rowPer4 = unit === "cm" ? rowCount * HAT_GAUGE_CM_TO_IN_FACTOR : rowCount;
  return {
    stitchGaugePerInch: gaugePerInchFromPer4Inches(stitchPer4),
    rowGaugePerInch: gaugePerInchFromPer4Inches(rowPer4),
  };
}

export function convertHandWarmerSwatchDisplay(
  value: string,
  fromUnit: "in" | "cm",
  toUnit: "in" | "cm",
): string {
  const trimmed = value.trim();
  if (!trimmed || fromUnit === toUnit) return trimmed;
  const count = Number(trimmed);
  if (!(count > 0)) return trimmed;
  const factor = toUnit === "cm" ? HAT_GAUGE_IN_TO_CM_FACTOR : HAT_GAUGE_CM_TO_IN_FACTOR;
  return (count * factor).toFixed(1);
}

export function calculateHandWarmer(
  measurements: HandWarmerMeasurements,
  gauge: HandWarmerGauge,
): HandWarmerResult {
  if (
    !handWarmerSwatchCountIsValid(gauge.stitchGaugePerInch) ||
    !handWarmerSwatchCountIsValid(gauge.rowGaugePerInch)
  ) {
    return { ok: false, message: "Enter a stitch gauge and a row gauge greater than zero." };
  }
  if (!(measurements.handCircumferenceInches > 0)) {
    return { ok: false, message: "Enter a finished hand circumference greater than zero." };
  }
  if (!(measurements.thumbStartInches > 0)) {
    return { ok: false, message: "Enter a cast-on to thumb-opening length greater than zero." };
  }
  if (!(measurements.thumbOpeningInches > 0)) {
    return { ok: false, message: "Enter a thumb opening length greater than zero." };
  }
  if (!(measurements.fingerTopInches > 0)) {
    return {
      ok: false,
      message: "Enter a top of thumb opening to finger-edge length greater than zero.",
    };
  }

  const castOnStitches = roundHalfUp(
    measurements.handCircumferenceInches * gauge.stitchGaugePerInch,
  );
  const upperInches = sumHandWarmerInches([
    measurements.thumbStartInches,
    measurements.thumbOpeningInches,
  ]);
  const totalInches = handWarmerTotalLengthInches(measurements);
  const lowerMarkerRow = roundHalfUp(measurements.thumbStartInches * gauge.rowGaugePerInch);
  const upperMarkerRow = roundHalfUp(upperInches * gauge.rowGaugePerInch);
  const totalRows = roundHalfUp(totalInches * gauge.rowGaugePerInch);

  if (!(castOnStitches >= 1)) {
    return { ok: false, message: "The stitch gauge produces too few stitches to cast on." };
  }
  if (!(totalRows >= 1)) {
    return { ok: false, message: "The row gauge produces too few rows to knit the rectangle." };
  }
  if (!(lowerMarkerRow >= 1)) {
    return {
      ok: false,
      message:
        "The lower thumb marker lands on the cast-on row. Move the thumb opening up from the cast-on edge.",
    };
  }
  if (upperMarkerRow <= lowerMarkerRow) {
    return {
      ok: false,
      message:
        "The thumb markers round to the same row. Lengthen the thumb opening or change the row gauge.",
    };
  }
  if (!(upperMarkerRow < totalRows)) {
    return {
      ok: false,
      message:
        "The upper thumb marker reaches the bind-off edge. Lengthen the top of the thumb opening or shorten the thumb opening.",
    };
  }

  return {
    ok: true,
    instructions: {
      castOnStitches,
      lowerMarkerRow,
      upperMarkerRow,
      totalRows,
      rowsToLowerMarker: lowerMarkerRow,
      rowsBetweenMarkers: upperMarkerRow - lowerMarkerRow,
      rowsAfterUpperMarker: totalRows - upperMarkerRow,
    },
  };
}

export function handWarmerInstructionLines(instructions: HandWarmerInstructions): string[] {
  const lower = formatHandWarmerRowCounter(instructions.lowerMarkerRow);
  const upper = formatHandWarmerRowCounter(instructions.upperMarkerRow);
  const end = formatHandWarmerRowCounter(instructions.totalRows);
  return [
    `At ${formatHandWarmerRowCounter(0)}, cast on ${instructions.castOnStitches} stitches for one flat rectangle.`,
    `Knit ${instructions.rowsToLowerMarker} rows to ${lower}. Place a marker at both side edges.`,
    `Knit ${instructions.rowsBetweenMarkers} rows to ${upper}. Place a marker at both side edges.`,
    `Knit ${instructions.rowsAfterUpperMarker} rows to ${end}. Bind off loosely. The bind-off adds no knitted row.`,
    "Knit a second identical rectangle.",
    "Seam from the cast-on edge to the lower markers and from the upper markers to the bind-off edge. Leave the gap open for the thumb.",
  ];
}

export function quickHandWarmerSizeOptions(): Array<{ size: string; label: string }> {
  return MITTEN_SIZING_CHART.map((row) => ({ size: row.size, label: row.label }));
}
