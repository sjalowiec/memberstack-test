import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { MITTEN_SIZING_CHART, mittenSizingRow } from "../patterns/mitten/mittenSizingChart";
import {
  GORED_LOWER_MARKER_CIRCUMFERENCE_FRACTION,
  QUICK_HAND_WARMER_DEFAULT_SIZE,
  QUICK_HAND_WARMER_EASE_INCHES,
  QUICK_HAND_WARMER_EXAMPLE_ROWS_PER_4,
  QUICK_HAND_WARMER_EXAMPLE_STITCHES_PER_4,
  calculateHandWarmer,
  displayedHandWarmerMeasurements,
  displayedHandWarmerMeasurementsForSize,
  formatHandWarmerInches,
  formatHandWarmerRowCounter,
  handWarmerFingerTopFromTotal,
  handWarmerInstructionLines,
  handWarmerMeasurementsFromSizingRow,
  handWarmerPerInchFromSwatch,
  handWarmerTotalLengthInches,
  sumHandWarmerInches,
} from "./quickHandWarmersMath";

describe("Quick Hand Warmers size defaults", () => {
  it("maps mitten chart endpoints and adds the mitten builder ease of zero", () => {
    const row = mittenSizingRow("woman_sm");
    expect(row).toBeTruthy();
    if (!row) return;
    expect(QUICK_HAND_WARMER_EASE_INCHES).toBe(0);
    expect(GORED_LOWER_MARKER_CIRCUMFERENCE_FRACTION).toBe(0.15);

    const precise = handWarmerMeasurementsFromSizingRow(row);
    expect(precise.handCircumferenceInches).toBe(row.handCircumferenceInches);
    expect(precise.fingerEdgeInches).toBe(
      row.cuffLengthInches + row.handLengthInches - row.thumbLengthInches,
    );
    expect(precise.fingerEdgeInches).toBeLessThan(row.cuffLengthInches + row.handLengthInches);
    expect(precise.thumbStartInches).toBe(
      row.cuffLengthInches + row.thumbCircumferenceInches * 0.15,
    );
    expect(precise.thumbOpeningInches).toBe(row.thumbCircumferenceInches / 2);
    expect(precise.fingerTopInches).toBeCloseTo(
      precise.fingerEdgeInches - precise.thumbStartInches - precise.thumbOpeningInches,
      5,
    );

    const shown = displayedHandWarmerMeasurements(row);
    expect(shown).toEqual({
      handCircumferenceInches: 7,
      fingerEdgeInches: 6.1,
      thumbStartInches: 2.91,
      thumbOpeningInches: 1.38,
      fingerTopInches: 1.81,
    });
    expect(handWarmerTotalLengthInches(shown)).toBe(6.1);
  });

  it("keeps every chart size's markers inside a fingerless length", () => {
    const gauge = handWarmerPerInchFromSwatch(28, 40, "in");
    expect(gauge.stitchGaugePerInch).toBe(7);
    expect(gauge.rowGaugePerInch).toBe(10);
    for (const row of MITTEN_SIZING_CHART) {
      const measurements = displayedHandWarmerMeasurements(row);
      const legacyTotal = Number(
        formatHandWarmerInches(row.cuffLengthInches + row.handLengthInches - row.thumbLengthInches),
      );
      expect(measurements.fingerTopInches, row.label).toBe(
        handWarmerFingerTopFromTotal(
          legacyTotal,
          measurements.thumbStartInches,
          measurements.thumbOpeningInches,
        ),
      );
      expect(handWarmerTotalLengthInches(measurements), row.label).toBe(legacyTotal);
      const result = calculateHandWarmer(measurements, gauge);
      expect(result.ok, row.label).toBe(true);
      if (!result.ok) continue;
      expect(result.instructions.totalRows, row.label).toBe(Math.round(legacyTotal * 10));
    }
  });
});

describe("Quick Hand Warmers instructions", () => {
  const womanSmall = displayedHandWarmerMeasurementsForSize(QUICK_HAND_WARMER_DEFAULT_SIZE);
  const gauge = handWarmerPerInchFromSwatch(
    QUICK_HAND_WARMER_EXAMPLE_STITCHES_PER_4,
    QUICK_HAND_WARMER_EXAMPLE_ROWS_PER_4,
    "in",
  );

  it("rounds cumulative rows before subtracting, and the bind-off adds no row", () => {
    expect(womanSmall).toBeTruthy();
    if (!womanSmall) return;
    const result = calculateHandWarmer(womanSmall, gauge);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.instructions).toMatchObject({
      castOnStitches: 49,
      lowerMarkerRow: 29,
      upperMarkerRow: 43,
      totalRows: 61,
      rowsToLowerMarker: 29,
      rowsBetweenMarkers: 14,
      rowsAfterUpperMarker: 18,
    });
    expect(result.instructions.rowsToLowerMarker).toBe(result.instructions.lowerMarkerRow);
    expect(
      result.instructions.rowsToLowerMarker +
        result.instructions.rowsBetweenMarkers +
        result.instructions.rowsAfterUpperMarker,
    ).toBe(result.instructions.totalRows);

    const lines = handWarmerInstructionLines(result.instructions);
    expect(lines[0]).toContain("RC 000");
    expect(lines[0]).toContain("cast on 49 stitches");
    expect(lines[1]).toContain("Knit 29 rows to RC 029");
    expect(lines[2]).toContain("Knit 14 rows to RC 043");
    expect(lines[3]).toContain("Knit 18 rows to RC 061");
    expect(lines[3]).toContain("bind-off adds no knitted row");
    expect(lines[4]).toBe("Knit a second identical rectangle.");
    expect(lines[5]).toContain("Leave the gap open for the thumb.");
    expect(formatHandWarmerRowCounter(0)).toBe("RC 000");
  });

  it("rejects a missing gauge and marker rows that are not distinct", () => {
    expect(womanSmall).toBeTruthy();
    if (!womanSmall) return;
    expect(calculateHandWarmer(womanSmall, { stitchGaugePerInch: 0, rowGaugePerInch: 10 }).ok).toBe(
      false,
    );
    expect(
      calculateHandWarmer(womanSmall, { stitchGaugePerInch: 7, rowGaugePerInch: -1 }).ok,
    ).toBe(false);

    const collided = calculateHandWarmer(
      {
        handCircumferenceInches: 7,
        thumbStartInches: 1,
        thumbOpeningInches: 0.04,
        fingerTopInches: 2.96,
        fingerEdgeInches: 4,
      },
      { stitchGaugePerInch: 7, rowGaugePerInch: 1 },
    );
    expect(collided.ok).toBe(false);
    if (!collided.ok) {
      expect(collided.message).toContain("same row");
    }

    const atBindOff = calculateHandWarmer(
      {
        handCircumferenceInches: 7,
        thumbStartInches: 1,
        thumbOpeningInches: 1,
        fingerTopInches: 0.04,
        fingerEdgeInches: 2.04,
      },
      { stitchGaugePerInch: 7, rowGaugePerInch: 1 },
    );
    expect(atBindOff.ok).toBe(false);
    if (!atBindOff.ok) expect(atBindOff.message).toContain("bind-off");

    const missingTop = calculateHandWarmer(
      {
        handCircumferenceInches: 7,
        thumbStartInches: 1,
        thumbOpeningInches: 1,
        fingerTopInches: 0,
        fingerEdgeInches: 2,
      },
      { stitchGaugePerInch: 7, rowGaugePerInch: 1 },
    );
    expect(missingTop.ok).toBe(false);
    if (!missingTop.ok) expect(missingTop.message).toContain("top of thumb");
  });

  it("changes each section without changing the other two", () => {
    expect(womanSmall).toBeTruthy();
    if (!womanSmall) return;
    const base = calculateHandWarmer(womanSmall, gauge);
    expect(base.ok).toBe(true);
    if (!base.ok) return;

    const longerStart = calculateHandWarmer(
      { ...womanSmall, thumbStartInches: womanSmall.thumbStartInches + 0.5 },
      gauge,
    );
    const longerOpening = calculateHandWarmer(
      { ...womanSmall, thumbOpeningInches: womanSmall.thumbOpeningInches + 0.5 },
      gauge,
    );
    const longerTop = calculateHandWarmer(
      { ...womanSmall, fingerTopInches: womanSmall.fingerTopInches + 0.5 },
      gauge,
    );
    expect(longerStart.ok && longerOpening.ok && longerTop.ok).toBe(true);
    if (!longerStart.ok || !longerOpening.ok || !longerTop.ok) return;

    expect(longerStart.instructions.lowerMarkerRow).not.toBe(base.instructions.lowerMarkerRow);
    expect(longerStart.instructions.upperMarkerRow).not.toBe(base.instructions.upperMarkerRow);
    expect(longerStart.instructions.totalRows).toBeGreaterThan(base.instructions.totalRows);

    expect(longerOpening.instructions.lowerMarkerRow).toBe(base.instructions.lowerMarkerRow);
    expect(longerOpening.instructions.upperMarkerRow).not.toBe(base.instructions.upperMarkerRow);
    expect(longerOpening.instructions.totalRows).toBeGreaterThan(base.instructions.totalRows);

    expect(longerTop.instructions.lowerMarkerRow).toBe(base.instructions.lowerMarkerRow);
    expect(longerTop.instructions.upperMarkerRow).toBe(base.instructions.upperMarkerRow);
    expect(longerTop.instructions.totalRows).toBeGreaterThan(base.instructions.totalRows);

    expect(
      sumHandWarmerInches([
        womanSmall.thumbStartInches,
        womanSmall.thumbOpeningInches,
        womanSmall.fingerTopInches,
      ]),
    ).toBe(womanSmall.fingerEdgeInches);
  });
});

describe("Quick Hand Warmers video record", () => {
  it("matches the no-gore fingerless mittens transcript", () => {
    const transcript = readFileSync(
      resolve("src/data/transcripts/en/1024807662.vtt"),
      "utf8",
    );
    expect(transcript).toMatch(/one by one/i);
    expect(transcript).toMatch(/stockinette/i);
    expect(transcript).toMatch(/rolled edge/i);
    const member = readFileSync(
      resolve("src/data/transcripts/generated/member.json"),
      "utf8",
    );
    expect(member).toContain('"vimeoId": "1024807662"');
    expect(member).toContain('"sourceFile": "1024807662.vtt"');
  });
});
