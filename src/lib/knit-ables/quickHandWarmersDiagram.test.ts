import { describe, expect, it } from "vitest";
import { handWarmerMarkerFractions, handWarmerMeasurementDiagram } from "./quickHandWarmersDiagram";
import {
  calculateHandWarmer,
  displayedHandWarmerMeasurementsForSize,
  handWarmerPerInchFromSwatch,
  QUICK_HAND_WARMER_DEFAULT_SIZE,
  QUICK_HAND_WARMER_EXAMPLE_ROWS_PER_4,
  QUICK_HAND_WARMER_EXAMPLE_STITCHES_PER_4,
  type HandWarmerInstructions,
  type HandWarmerMeasurements,
} from "./quickHandWarmersMath";

function womanSmall(): HandWarmerMeasurements {
  const measurements = displayedHandWarmerMeasurementsForSize(QUICK_HAND_WARMER_DEFAULT_SIZE);
  if (!measurements) throw new Error("missing Woman Small measurements");
  return measurements;
}

function baseline(): HandWarmerInstructions {
  const result = calculateHandWarmer(
    womanSmall(),
    handWarmerPerInchFromSwatch(
      QUICK_HAND_WARMER_EXAMPLE_STITCHES_PER_4,
      QUICK_HAND_WARMER_EXAMPLE_ROWS_PER_4,
      "in",
    ),
  );
  if (!result.ok) throw new Error(result.message);
  return result.instructions;
}

function attr(svg: string, marker: string, name: string): number {
  const pattern = new RegExp(`data-marker="${marker}"[^>]*${name}="([\\d.]+)"`);
  const match = svg.match(pattern);
  if (!match) throw new Error(`missing ${name} for ${marker}`);
  return Number(match[1]);
}

function bodyBox(svg: string): { yTop: number; height: number; yBottom: number } {
  const body = svg.match(
    /data-warmer-body="true" x="([\d.]+)" y="([\d.]+)" width="([\d.]+)" height="([\d.]+)"/,
  );
  expect(body).toBeTruthy();
  const yTop = Number(body?.[2]);
  const height = Number(body?.[4]);
  return { yTop, height, yBottom: yTop + height };
}

describe("Quick Hand Warmers measurement diagram", () => {
  it("places thumb markers from the size measurements before gauge is entered", () => {
    const measurements = womanSmall();
    const fractions = handWarmerMarkerFractions(measurements, null);
    expect(fractions?.lower).toBeCloseTo(measurements.thumbStartInches / measurements.fingerEdgeInches, 5);
    expect(fractions?.upper).toBeCloseTo(
      (measurements.thumbStartInches + measurements.thumbOpeningInches) / measurements.fingerEdgeInches,
      5,
    );

    const diagram = handWarmerMeasurementDiagram({ measurements, instructions: null });
    expect(diagram.svg).not.toContain("sts");
    expect(diagram.svg).not.toContain("RC ");
    expect(diagram.svg).toContain('data-dimension="hand-circumference"');
    expect(diagram.svg).toContain('data-dimension="finger-edge"');
    expect(diagram.svg).toContain('data-thumb-start="true"');
    expect(diagram.svg).toContain('data-thumb-opening="true"');
    expect(diagram.anchors.map((anchor) => anchor.id)).toEqual([
      "hand-circ",
      "finger-edge",
      "thumb-start",
      "thumb-opening",
    ]);

    const { yTop, height, yBottom } = bodyBox(diagram.svg);
    const yLower = attr(diagram.svg, "lower-left", "cy");
    const yUpper = attr(diagram.svg, "upper-left", "cy");
    expect(attr(diagram.svg, "lower-left", "cy")).toBe(attr(diagram.svg, "lower-right", "cy"));
    expect(attr(diagram.svg, "upper-left", "cy")).toBe(attr(diagram.svg, "upper-right", "cy"));
    expect(yLower).toBeGreaterThan(yUpper);
    expect((yBottom - yLower) / height).toBeCloseTo(fractions!.lower, 2);
    expect((yBottom - yUpper) / height).toBeCloseTo(fractions!.upper, 2);
    expect(yUpper).toBeGreaterThan(yTop);
  });

  it("matches the Woman Small written instructions at 28 stitches and 40 rows", () => {
    const instructions = baseline();
    expect(instructions).toMatchObject({
      castOnStitches: 49,
      lowerMarkerRow: 29,
      upperMarkerRow: 43,
      totalRows: 61,
    });
    const diagram = handWarmerMeasurementDiagram({
      measurements: womanSmall(),
      instructions,
    });
    const svg = diagram.svg;
    expect(svg).toContain("49 sts");
    expect(svg).toContain("61 rows");
    expect(svg).toContain("RC 029");
    expect(svg).toContain("RC 043");
    expect(svg).toContain("Thumb opening");
    expect(svg).toContain('data-cast-on-stitches="49"');
    expect(svg).toContain('data-total-rows="61"');
    expect(svg.match(/data-marker="/g)).toHaveLength(4);

    const { yTop, height, yBottom } = bodyBox(svg);
    const yLower = attr(svg, "lower-left", "cy");
    const yUpper = attr(svg, "upper-left", "cy");
    expect(yLower).toBeGreaterThan(yUpper);
    expect((yBottom - yLower) / height).toBeCloseTo(29 / 61, 2);
    expect((yBottom - yUpper) / height).toBeCloseTo(43 / 61, 2);

    const castOnY = Number(svg.match(/data-cast-on-stitches="49"[^>]* y="([\d.]+)"/)?.[1]);
    const totalY = Number(svg.match(/data-total-rows="61"[^>]* y="([\d.]+)"/)?.[1]);
    expect(castOnY).toBeGreaterThan(yBottom);
    expect(totalY).toBeLessThan(yTop);

    const openingY = Number(svg.match(/data-thumb-opening="true" data-mid-y="([\d.]+)"/)?.[1]);
    expect(openingY).toBeGreaterThan(yUpper);
    expect(openingY).toBeLessThan(yLower);
  });

  it("moves the upper marker and the row reading when the thumb opening changes", () => {
    const measurements = womanSmall();
    const shifted = calculateHandWarmer(
      { ...measurements, thumbOpeningInches: 2 },
      handWarmerPerInchFromSwatch(28, 40, "in"),
    );
    expect(shifted.ok).toBe(true);
    if (!shifted.ok) return;
    expect(shifted.instructions.lowerMarkerRow).toBe(29);
    expect(shifted.instructions.upperMarkerRow).not.toBe(43);

    const svg = handWarmerMeasurementDiagram({
      measurements: { ...measurements, thumbOpeningInches: 2 },
      instructions: shifted.instructions,
    }).svg;
    const { height, yBottom } = bodyBox(svg);
    const lower = attr(svg, "lower-left", "cy");
    const upper = attr(svg, "upper-left", "cy");
    expect((yBottom - lower) / height).toBeCloseTo(
      shifted.instructions.lowerMarkerRow / shifted.instructions.totalRows,
      2,
    );
    expect((yBottom - upper) / height).toBeCloseTo(
      shifted.instructions.upperMarkerRow / shifted.instructions.totalRows,
      2,
    );
    expect(svg).toContain(`RC ${String(shifted.instructions.lowerMarkerRow).padStart(3, "0")}`);
    expect(svg).toContain(`RC ${String(shifted.instructions.upperMarkerRow).padStart(3, "0")}`);
    expect(svg).not.toContain("RC 043");
  });
});
