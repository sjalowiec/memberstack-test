/**
 * Text block printed with the hand-warmer schematic and instructions.
 * Uses the same print layout hook as the pattern builders (`applyPatternPrintLayout`).
 */
import { inchesToCmRounded } from "../patterns/patternMeasurementDisplayUnit";
import type { QuickHandWarmersSnapshot } from "./quickHandWarmersProject";
import { formatHandWarmerInches, sumHandWarmerInches } from "./quickHandWarmersMath";

function displayedAmount(inches: number, unit: "in" | "cm"): number {
  return unit === "cm" ? inchesToCmRounded(inches) : Number(formatHandWarmerInches(inches));
}

function measurement(amount: number, unit: "in" | "cm"): string {
  const text = formatHandWarmerInches(amount);
  return unit === "cm" ? `${text} cm` : `${text} in`;
}

export function handWarmerPrintFactLines(
  snapshot: QuickHandWarmersSnapshot,
  sizeLabel: string,
): string[] {
  const over = snapshot.unit === "cm" ? "10 cm" : "4 inches";
  const { measurements } = snapshot;
  const unit = snapshot.unit;
  const thumbStart = displayedAmount(measurements.thumbStartInches, unit);
  const thumbOpening = displayedAmount(measurements.thumbOpeningInches, unit);
  const fingerTop = displayedAmount(measurements.fingerTopInches, unit);
  const total = sumHandWarmerInches([thumbStart, thumbOpening, fingerTop]);
  return [
    `Size: ${sizeLabel}`,
    `Gauge: ${snapshot.stitchGauge} stitches and ${snapshot.rowGauge} rows over ${over}`,
    `Finished hand circumference: ${measurement(displayedAmount(measurements.handCircumferenceInches, unit), unit)}`,
    `Cast-on to thumb opening: ${measurement(thumbStart, unit)}`,
    `Thumb opening length: ${measurement(thumbOpening, unit)}`,
    `Top of thumb opening to finger edge: ${measurement(fingerTop, unit)}`,
    `Total length: ${measurement(total, unit)}`,
    "Stitch pattern: any stitch, including Fair Isle. These counts use the swatch gauge above.",
  ];
}
