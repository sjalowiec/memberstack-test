/**
 * Text block printed with the hand-warmer schematic and instructions.
 * Uses the same print layout hook as the pattern builders (`applyPatternPrintLayout`).
 */
import { inchesToCmRounded } from "../patterns/patternMeasurementDisplayUnit";
import type { QuickHandWarmersSnapshot } from "./quickHandWarmersProject";
import { formatHandWarmerInches } from "./quickHandWarmersMath";

function measurement(inches: number, unit: "in" | "cm"): string {
  if (unit === "cm") return `${inchesToCmRounded(inches)} cm`;
  return `${formatHandWarmerInches(inches)} in`;
}

export function handWarmerPrintFactLines(
  snapshot: QuickHandWarmersSnapshot,
  sizeLabel: string,
): string[] {
  const over = snapshot.unit === "cm" ? "10 cm" : "4 inches";
  const { measurements } = snapshot;
  return [
    `Size: ${sizeLabel}`,
    `Gauge: ${snapshot.stitchGauge} stitches and ${snapshot.rowGauge} rows over ${over}`,
    `Finished hand circumference: ${measurement(measurements.handCircumferenceInches, snapshot.unit)}`,
    `Cast-on to finger edge: ${measurement(measurements.fingerEdgeInches, snapshot.unit)}`,
    `Cast-on to thumb opening: ${measurement(measurements.thumbStartInches, snapshot.unit)}`,
    `Thumb opening length: ${measurement(measurements.thumbOpeningInches, snapshot.unit)}`,
    "Stitch pattern: any stitch, including Fair Isle. These counts use the swatch gauge above.",
  ];
}
