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
 * Row counts round each cumulative length first, then subtract. The bind-off
 * is not a knitted row.
 */
import {
  HAT_GAUGE_CM_TO_IN_FACTOR,
  HAT_GAUGE_IN_TO_CM_FACTOR,
} from "../patterns/hat/hatBuilderGaugeUnits";
import {
  GORED_LOWER_MARKER_CIRCUMFERENCE_FRACTION,
  gaugePerInchFromPer4Inches,
  roundHalfUp,
} from "../patterns/mitten/mittenMath";
import {
  mittenSizingRow,
  MITTEN_SIZING_CHART,
  type MittenSizingRow,
} from "../patterns/mitten/mittenSizingChart";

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

/** The mitten builder does not add ease to the chart hand circumference. */
export const QUICK_HAND_WARMER_EASE_INCHES = 0;

/** Woman Small is the mitten builder's worked example size. */
export const QUICK_HAND_WARMER_DEFAULT_SIZE = "woman_sm";

export const QUICK_HAND_WARMER_EXAMPLE_STITCHES_PER_4 = 28;
export const QUICK_HAND_WARMER_EXAMPLE_ROWS_PER_4 = 40;

export type HandWarmerMeasurements = {
  handCircumferenceInches: number;
  fingerEdgeInches: number;
  thumbStartInches: number;
  thumbOpeningInches: number;
};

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
  return {
    handCircumferenceInches: row.handCircumferenceInches + QUICK_HAND_WARMER_EASE_INCHES,
    fingerEdgeInches: row.cuffLengthInches + row.handLengthInches - row.thumbLengthInches,
    thumbStartInches:
      row.cuffLengthInches +
      thumbCircumference * GORED_LOWER_MARKER_CIRCUMFERENCE_FRACTION,
    thumbOpeningInches: thumbCircumference / 2,
  };
}

/** Inch values as the builder writes them into the fields. */
export function displayedHandWarmerMeasurements(
  row: MittenSizingRow,
): HandWarmerMeasurements {
  const precise = handWarmerMeasurementsFromSizingRow(row);
  return {
    handCircumferenceInches: Number(formatHandWarmerInches(precise.handCircumferenceInches)),
    fingerEdgeInches: Number(formatHandWarmerInches(precise.fingerEdgeInches)),
    thumbStartInches: Number(formatHandWarmerInches(precise.thumbStartInches)),
    thumbOpeningInches: Number(formatHandWarmerInches(precise.thumbOpeningInches)),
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
  if (!(measurements.fingerEdgeInches > 0)) {
    return { ok: false, message: "Enter a cast-on to finger-edge length greater than zero." };
  }
  if (!(measurements.thumbStartInches > 0)) {
    return { ok: false, message: "Enter a cast-on to thumb-opening length greater than zero." };
  }
  if (!(measurements.thumbOpeningInches > 0)) {
    return { ok: false, message: "Enter a thumb opening length greater than zero." };
  }

  const castOnStitches = roundHalfUp(
    measurements.handCircumferenceInches * gauge.stitchGaugePerInch,
  );
  const lowerMarkerRow = roundHalfUp(measurements.thumbStartInches * gauge.rowGaugePerInch);
  const upperMarkerRow = roundHalfUp(
    (measurements.thumbStartInches + measurements.thumbOpeningInches) * gauge.rowGaugePerInch,
  );
  const totalRows = roundHalfUp(measurements.fingerEdgeInches * gauge.rowGaugePerInch);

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
        "The upper thumb marker reaches the bind-off edge. Lengthen the hand warmer or shorten the thumb opening.",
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
