import { describe, expect, it } from "vitest";
import { handWarmerStitchesRowsSvg } from "./quickHandWarmersDiagram";
import {
  calculateHandWarmer,
  displayedHandWarmerMeasurementsForSize,
  handWarmerPerInchFromSwatch,
  QUICK_HAND_WARMER_DEFAULT_SIZE,
  QUICK_HAND_WARMER_EXAMPLE_ROWS_PER_4,
  QUICK_HAND_WARMER_EXAMPLE_STITCHES_PER_4,
  type HandWarmerInstructions,
} from "./quickHandWarmersMath";

function baseline(): HandWarmerInstructions {
  const measurements = displayedHandWarmerMeasurementsForSize(QUICK_HAND_WARMER_DEFAULT_SIZE);
  if (!measurements) throw new Error("missing Woman Small measurements");
  const result = calculateHandWarmer(
    measurements,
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

describe("Quick Hand Warmers Stitches & Rows diagram", () => {
  it("matches the Woman Small written instructions at 28 stitches and 40 rows", () => {
    const instructions = baseline();
    expect(instructions).toMatchObject({
      castOnStitches: 49,
      lowerMarkerRow: 29,
      upperMarkerRow: 43,
      totalRows: 61,
    });
    const svg = handWarmerStitchesRowsSvg(instructions);
    expect(svg).toContain("49 sts");
    expect(svg).toContain("61 rows");
    expect(svg).toContain("RC 029");
    expect(svg).toContain("RC 043");
    expect(svg).toContain("Thumb opening");
    expect(svg).toContain('data-cast-on-stitches="49"');
    expect(svg).toContain('data-total-rows="61"');
    expect(svg.match(/data-marker="/g)).toHaveLength(4);

    const body = svg.match(
      /data-warmer-body="true" x="([\d.]+)" y="([\d.]+)" width="([\d.]+)" height="([\d.]+)"/,
    );
    expect(body).toBeTruthy();
    const yTop = Number(body?.[2]);
    const height = Number(body?.[4]);
    const yBottom = yTop + height;
    const yLeft = attr(svg, "lower-left", "cy");
    const yRight = attr(svg, "lower-right", "cy");
    const yUpperLeft = attr(svg, "upper-left", "cy");
    const yUpperRight = attr(svg, "upper-right", "cy");

    expect(yLeft).toBe(yRight);
    expect(yUpperLeft).toBe(yUpperRight);
    expect(yLeft).toBeGreaterThan(yUpperLeft);
    expect((yBottom - yLeft) / height).toBeCloseTo(29 / 61, 4);
    expect((yBottom - yUpperLeft) / height).toBeCloseTo(43 / 61, 4);

    const castOnY = Number(svg.match(/data-cast-on-stitches="49"[^>]* y="([\d.]+)"/)?.[1]);
    const totalY = Number(svg.match(/data-total-rows="61"[^>]* y="([\d.]+)"/)?.[1]);
    expect(castOnY).toBeGreaterThan(yBottom);
    expect(totalY).toBeLessThan(yTop);

    const openingY = Number(svg.match(/data-thumb-opening-label="true"[^>]* y="([\d.]+)"/)?.[1]);
    expect(openingY).toBeGreaterThan(yUpperLeft);
    expect(openingY).toBeLessThan(yLeft);
  });

  it("moves the opening with the same rows the instructions use", () => {
    const measurements = displayedHandWarmerMeasurementsForSize(QUICK_HAND_WARMER_DEFAULT_SIZE);
    if (!measurements) throw new Error("missing Woman Small measurements");
    const shifted = calculateHandWarmer(
      { ...measurements, thumbStartInches: 4, thumbOpeningInches: 0.8 },
      handWarmerPerInchFromSwatch(28, 40, "in"),
    );
    expect(shifted.ok).toBe(true);
    if (!shifted.ok) return;
    const svg = handWarmerStitchesRowsSvg(shifted.instructions);
    const body = svg.match(/data-warmer-body="true"[^>]*height="([\d.]+)"/);
    const yTop = Number(svg.match(/data-warmer-body="true" x="[\d.]+" y="([\d.]+)"/)?.[1]);
    const height = Number(body?.[1]);
    const yBottom = yTop + height;
    const lower = attr(svg, "lower-left", "cy");
    const upper = attr(svg, "upper-left", "cy");
    expect((yBottom - lower) / height).toBeCloseTo(
      shifted.instructions.lowerMarkerRow / shifted.instructions.totalRows,
      4,
    );
    expect((yBottom - upper) / height).toBeCloseTo(
      shifted.instructions.upperMarkerRow / shifted.instructions.totalRows,
      4,
    );
    expect(svg).toContain(`RC ${String(shifted.instructions.lowerMarkerRow).padStart(3, "0")}`);
    expect(svg).toContain(`RC ${String(shifted.instructions.upperMarkerRow).padStart(3, "0")}`);
    expect(svg).not.toContain("RC 029");
  });
});
