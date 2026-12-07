import { describe, expect, it } from "vitest";
import {
  centimetersToCanonicalInches,
  inchesToCmRounded,
} from "../patterns/patternMeasurementDisplayUnit";
import { handWarmerMarkerFractions, handWarmerMeasurementDiagram } from "./quickHandWarmersDiagram";
import {
  calculateHandWarmer,
  displayedHandWarmerMeasurementsForSize,
  handWarmerFingerTopFromTotal,
  handWarmerPerInchFromSwatch,
  handWarmerTotalLengthInches,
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

function bodyBox(svg: string): { x: number; yTop: number; width: number; height: number; yBottom: number } {
  const body = svg.match(
    /data-warmer-body="true" x="([\d.]+)" y="([\d.]+)" width="([\d.]+)" height="([\d.]+)"/,
  );
  expect(body).toBeTruthy();
  const x = Number(body?.[1]);
  const yTop = Number(body?.[2]);
  const width = Number(body?.[3]);
  const height = Number(body?.[4]);
  return { x, yTop, width, height, yBottom: yTop + height };
}

function lineBox(svg: string, marker: string): { x1: number; y1: number; x2: number; y2: number; length: number } {
  const group = svg.match(new RegExp(`${marker}[\\s\\S]*?<line x1="([\\d.]+)" y1="([\\d.]+)" x2="([\\d.]+)" y2="([\\d.]+)"`));
  expect(group).toBeTruthy();
  const x1 = Number(group?.[1]);
  const y1 = Number(group?.[2]);
  const x2 = Number(group?.[3]);
  const y2 = Number(group?.[4]);
  return { x1, y1, x2, y2, length: Math.hypot(x2 - x1, y2 - y1) };
}

function piece(width: number, length: number, thumbStart = 2.5, thumbOpening = 1.5): HandWarmerMeasurements {
  const fingerTopInches = handWarmerFingerTopFromTotal(length, thumbStart, thumbOpening);
  return {
    handCircumferenceInches: width,
    thumbStartInches: thumbStart,
    thumbOpeningInches: thumbOpening,
    fingerTopInches,
    fingerEdgeInches: handWarmerTotalLengthInches({
      thumbStartInches: thumbStart,
      thumbOpeningInches: thumbOpening,
      fingerTopInches,
    }),
  };
}

describe("Quick Hand Warmers measurement diagram", () => {
  it("places thumb markers from the size measurements before gauge is entered", () => {
    const measurements = womanSmall();
    const fractions = handWarmerMarkerFractions(measurements, null);
    const total = handWarmerTotalLengthInches(measurements);
    expect(fractions?.lower).toBeCloseTo(measurements.thumbStartInches / total, 5);
    expect(fractions?.upper).toBeCloseTo(
      (measurements.thumbStartInches + measurements.thumbOpeningInches) / total,
      5,
    );

    const diagram = handWarmerMeasurementDiagram({ measurements, instructions: null });
    expect(diagram.svg).not.toContain("sts");
    expect(diagram.svg).not.toContain("RC ");
    expect(diagram.svg).toContain('data-dimension="hand-circumference"');
    expect(diagram.svg).toContain('data-dimension="total-length"');
    expect(diagram.svg).toContain('data-thumb-start="true"');
    expect(diagram.svg).toContain('data-thumb-opening="true"');
    expect(diagram.svg).toContain('data-finger-top="true"');
    expect(diagram.anchors.map((anchor) => anchor.id)).toEqual([
      "hand-circ",
      "total-length",
      "thumb-start",
      "thumb-opening",
      "finger-top",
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

  it("draws a square when the circumference and the length are both 7 inches", () => {
    const svg = handWarmerMeasurementDiagram({
      measurements: piece(7, 7),
      instructions: null,
    }).svg;
    const body = bodyBox(svg);
    const widthLine = lineBox(svg, 'data-dimension="hand-circumference"');
    const lengthLine = lineBox(svg, 'data-dimension="total-length"');
    expect(body.width).toBeCloseTo(body.height, 2);
    expect(widthLine.length).toBeCloseTo(lengthLine.length, 2);
    expect(widthLine.length).toBeCloseTo(body.width, 2);
    const loop = svg.match(/data-cuff-loop="true" cx="([\d.]+)" cy="([\d.]+)" rx="([\d.]+)" ry="([\d.]+)"/);
    expect(loop).toBeTruthy();
    expect(Number(loop?.[1])).toBeCloseTo(body.x + body.width / 2, 2);
    expect(Number(loop?.[2])).toBeCloseTo(body.yBottom, 2);
    expect(Number(loop?.[3])).toBeGreaterThan(body.width / 2);
  });

  it("draws 9 inches wide and 7 inches long on one scale, including the thumb spans", () => {
    const measurements = piece(9, 7, 2.5, 1.5);
    const svg = handWarmerMeasurementDiagram({ measurements, instructions: null }).svg;
    const body = bodyBox(svg);
    const widthLine = lineBox(svg, 'data-dimension="hand-circumference"');
    const lengthLine = lineBox(svg, 'data-dimension="total-length"');
    const thumbStart = lineBox(svg, 'data-thumb-start="true"');
    const thumbOpening = lineBox(svg, 'data-thumb-opening="true"');
    const fingerTop = lineBox(svg, 'data-finger-top="true"');
    expect(body.width / body.height).toBeCloseTo(9 / 7, 3);
    expect(widthLine.length / lengthLine.length).toBeCloseTo(9 / 7, 3);
    expect(thumbStart.length / lengthLine.length).toBeCloseTo(2.5 / 7, 3);
    expect(thumbOpening.length / lengthLine.length).toBeCloseTo(1.5 / 7, 3);
    expect(fingerTop.length / lengthLine.length).toBeCloseTo(3 / 7, 3);
    expect(svg).toContain('data-cuff-loop="true"');
  });

  it("aligns the three length brackets on one line just outside the right edge", () => {
    const diagram = handWarmerMeasurementDiagram({
      measurements: womanSmall(),
      instructions: baseline(),
    });
    const svg = diagram.svg;
    const body = bodyBox(svg);
    const yLower = attr(svg, "lower-right", "cy");
    const yUpper = attr(svg, "upper-right", "cy");
    const thumbStart = lineBox(svg, 'data-thumb-start="true"');
    const thumbOpening = lineBox(svg, 'data-thumb-opening="true"');
    const fingerTop = lineBox(svg, 'data-finger-top="true"');
    const total = lineBox(svg, 'data-dimension="total-length"');
    const rightEdge = body.x + body.width;

    for (const line of [thumbStart, thumbOpening, fingerTop]) {
      expect(line.x1).toBeCloseTo(line.x2, 2);
      expect(line.x1).toBeCloseTo(thumbStart.x1, 2);
      expect(line.x1).toBeGreaterThan(rightEdge);
      expect(line.x1 - rightEdge).toBeLessThan(28);
    }
    expect(Math.min(fingerTop.y1, fingerTop.y2)).toBeCloseTo(body.yTop, 2);
    expect(Math.max(fingerTop.y1, fingerTop.y2)).toBeCloseTo(yUpper, 2);
    expect(Math.min(thumbOpening.y1, thumbOpening.y2)).toBeCloseTo(yUpper, 2);
    expect(Math.max(thumbOpening.y1, thumbOpening.y2)).toBeCloseTo(yLower, 2);
    expect(Math.min(thumbStart.y1, thumbStart.y2)).toBeCloseTo(yLower, 2);
    expect(Math.max(thumbStart.y1, thumbStart.y2)).toBeCloseTo(body.yBottom, 2);
    expect(total.x1).toBeLessThan(body.x);
    expect(total.x1).toBeCloseTo(total.x2, 2);

    const sectionAnchors = ["thumb-start", "thumb-opening", "finger-top"].map(
      (id) => diagram.anchors.find((anchor) => anchor.id === id)!,
    );
    expect(sectionAnchors[0].x).toBeCloseTo(sectionAnchors[1].x, 2);
    expect(sectionAnchors[1].x).toBeCloseTo(sectionAnchors[2].x, 2);
    expect(sectionAnchors[0].x).toBeGreaterThan(diagram.anchors.find((anchor) => anchor.id === "total-length")!.x);
    const viewH = Number(svg.match(/viewBox="0 0 [\d.]+ ([\d.]+)"/)?.[1]);
    expect(sectionAnchors.find((anchor) => anchor.id === "finger-top")!.y).toBeCloseTo(
      (((body.yTop + yUpper) / 2) / viewH) * 100,
      1,
    );
    expect(sectionAnchors.find((anchor) => anchor.id === "thumb-opening")!.y).toBeCloseTo(
      (((yUpper + yLower) / 2) / viewH) * 100,
      1,
    );
    expect(sectionAnchors.find((anchor) => anchor.id === "thumb-start")!.y).toBeCloseTo(
      (((yLower + body.yBottom) / 2) / viewH) * 100,
      1,
    );
  });

  it("keeps those brackets on the edges and markers after the lengths change", () => {
    const measurements = piece(8, 9, 3.25, 2.4);
    const svg = handWarmerMeasurementDiagram({ measurements, instructions: null }).svg;
    const body = bodyBox(svg);
    const yLower = attr(svg, "lower-right", "cy");
    const yUpper = attr(svg, "upper-right", "cy");
    const thumbStart = lineBox(svg, 'data-thumb-start="true"');
    const thumbOpening = lineBox(svg, 'data-thumb-opening="true"');
    const fingerTop = lineBox(svg, 'data-finger-top="true"');
    expect(thumbStart.x1).toBeCloseTo(thumbOpening.x1, 2);
    expect(thumbOpening.x1).toBeCloseTo(fingerTop.x1, 2);
    expect(thumbStart.x1).toBeGreaterThan(body.x + body.width);
    expect(Math.min(fingerTop.y1, fingerTop.y2)).toBeCloseTo(body.yTop, 2);
    expect(Math.max(fingerTop.y1, fingerTop.y2)).toBeCloseTo(yUpper, 2);
    expect(Math.min(thumbOpening.y1, thumbOpening.y2)).toBeCloseTo(yUpper, 2);
    expect(Math.max(thumbOpening.y1, thumbOpening.y2)).toBeCloseTo(yLower, 2);
    expect(Math.min(thumbStart.y1, thumbStart.y2)).toBeCloseTo(yLower, 2);
    expect(Math.max(thumbStart.y1, thumbStart.y2)).toBeCloseTo(body.yBottom, 2);
    const total = handWarmerTotalLengthInches(measurements);
    expect(thumbStart.length / lineBox(svg, 'data-dimension="total-length"').length).toBeCloseTo(3.25 / total, 3);
    expect(thumbOpening.length / lineBox(svg, 'data-dimension="total-length"').length).toBeCloseTo(2.4 / total, 3);
  });

  it("draws the same brackets when the chips are stacked under the drawing", () => {
    const overlaid = handWarmerMeasurementDiagram({
      measurements: piece(7, 7),
      instructions: null,
      chipRoom: true,
    }).svg;
    const compact = handWarmerMeasurementDiagram({
      measurements: piece(7, 7),
      instructions: null,
      chipRoom: false,
    }).svg;
    const overView = Number(overlaid.match(/viewBox="0 0 ([\d.]+)/)?.[1]);
    const compactView = Number(compact.match(/viewBox="0 0 ([\d.]+)/)?.[1]);
    const overBody = bodyBox(overlaid);
    const compactBody = bodyBox(compact);
    expect(compactBody.width).toBeCloseTo(compactBody.height, 2);
    expect(compactBody.width / compactView).toBeCloseTo(overBody.width / overView, 3);
    expect(lineBox(compact, 'data-thumb-start="true"').x1).toBeCloseTo(
      lineBox(compact, 'data-finger-top="true"').x1,
      2,
    );
    expect(compact).toContain('data-cuff-loop="true"');
    expect(compact.match(/data-marker="/g)).toHaveLength(4);
  });

  it("keeps the same proportions after an inches and centimeters round trip", () => {
    const roundTrip = (inches: number) => centimetersToCanonicalInches(inchesToCmRounded(inches));
    const inches = handWarmerMeasurementDiagram({
      measurements: piece(9, 7),
      instructions: null,
    }).svg;
    const centimeters = handWarmerMeasurementDiagram({
      measurements: piece(roundTrip(9), roundTrip(7), roundTrip(2.5), roundTrip(1.5)),
      instructions: null,
    }).svg;
    const inchBody = bodyBox(inches);
    const cmBody = bodyBox(centimeters);
    expect(cmBody.width / cmBody.height).toBeCloseTo(inchBody.width / inchBody.height, 2);
  });
});
