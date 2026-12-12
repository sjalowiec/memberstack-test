import { describe, expect, it } from "vitest";
import { generateDropShoulderPattern } from "./dropShoulderPatternOutput";
import { buildDropShoulderBackJapaneseNotationReplacements } from "./dropShoulderBodyJapaneseNotation";
import { buildSleevelessRoundNeckBackShapingMapData } from "./sleevelessRoundNeckBackShapingSchedule";
import type { SleevelessPatternDisplayRow } from "./sleevelessPatternOutput";

function pattern(args: {
  bust: number;
  neck: number;
  length: number;
  upperArm: number;
  spi: number;
  rpi: number;
  backDepth?: number;
}) {
  return {
    fit: {
      sizingChart: "women",
      selectedMeasurements: {
        finished_bust_chest: args.bust,
        back_neck_to_hem: args.length,
        upper_arm: args.upperArm,
        wrist: 8,
        sleeve_length: 12,
        shoulder_width: args.upperArm,
        neck_opening: args.neck,
        back_neck_depth: args.backDepth ?? 1,
        front_neck_depth: 4,
      },
    },
    yarnGaugeMachine: {
      gaugeStitchesPerInch: args.spi,
      gaugeRowsPerInch: args.rpi,
      availableNeedles: 200,
    },
    style: {
      construction: "drop-shoulder",
      frontStyle: "closed",
      neckline: "round",
    },
  };
}

function sectionText(rows: readonly SleevelessPatternDisplayRow[], title: string): string {
  let on = false;
  const parts: string[] = [];
  for (const row of rows) {
    if (row.kind === "section") {
      if (on) break;
      on = row.title === title;
      continue;
    }
    if (!on || row.kind !== "block") continue;
    parts.push(...(row.trustedParagraphs ?? []), ...(row.paragraphs ?? []));
  }
  return parts.join("\n");
}

describe("drop shoulder back short-row neckline", () => {
  it("finishes the 102-stitch example at RC 008 with 34 shoulder stitches", () => {
    const data = pattern({
      bust: 40.8,
      neck: 6.8,
      length: 24,
      upperArm: 16,
      spi: 5,
      rpi: 6,
    });
    const result = generateDropShoulderPattern(data);
    expect(result.debug.backStitches).toBe(102);
    expect(result.debug.necklineStitches).toBe(34);
    expect(result.debug.shoulderStitches).toBe(34);
    expect(result.debug.backNeckDepthRows).toBe(6);
    expect(result.debug.finalRC).toBe(144);
    expect(result.debug.armholeRows).toBe(48);
    expect(result.debug.backNecklineStartRC).toBe(136);

    const back = sectionText(result.displayRows, "BACK NECKLINE & SHOULDERS");
    expect(back).toContain("L51 through R8");
    expect(back).toContain("into hold (59 stitches total).");
    expect(back).toContain("Knit 43 stitches on needles");
    expect(back).toContain("R9 through R51");
    expect(back).toContain("for 2 rows.");
    expect(back).toContain("RC: 002");
    expect(back).toContain("put 3 additional needles into hold.");
    expect(back).toContain("Knit 40 stitches for 2 rows.");
    expect(back).toContain("RC: 004");
    expect(back).toContain("Knit 37 stitches for 2 rows.");
    expect(back).toContain("RC: 006");
    expect(back).toContain("Knit 34 stitches for 2 rows.");
    expect(back).toContain("RC: 008");
    expect(back).toContain("34 stitches remaining.");
    expect(back).toContain("The first shoulder is complete.");
    expect(back).toContain("The second shoulder is complete.");
    expect(back).toContain("L51 through L9");
    expect(back).toContain("to working position (43 stitches total).");
    expect(back).not.toMatch(/Bind off \d+ stitches/);

    const origin = result.debug.backNecklineStartRC!;
    const holds = (result.backNeckShoulderTimeline ?? []).flatMap((entry) =>
      entry.events
        .filter((event) => event.side === "right" && event.kind === "hold")
        .map((event) => ({ local: entry.row - origin, amount: event.amount })),
    );
    expect(holds).toEqual([
      { local: 2, amount: 3 },
      { local: 4, amount: 3 },
      { local: 6, amount: 3 },
    ]);

    const map = buildSleevelessRoundNeckBackShapingMapData(result.backNeckShoulderTimeline, {
      firstArmholeRc: origin,
      patternData: data,
    });
    const neck = map?.paths.find((path) => path.id === "neck");
    expect(neck?.steps[0]).toMatchObject({ stitches: 0, rows: 2 });
    expect(neck?.steps.slice(1).map((step) => step.stitches)).toEqual([3, 3, 3]);

    const notation = buildDropShoulderBackJapaneseNotationReplacements(result, data);
    expect(notation["jp-neckline-shaping"]).toBe("2r\n3s-2r-3x");
  });

  it("keeps garment length when a finer gauge needs more shaping rows", () => {
    const data = pattern({
      bust: 42,
      neck: 7,
      length: 22,
      upperArm: 14,
      spi: 7,
      rpi: 10,
      backDepth: 1.5,
    });
    const result = generateDropShoulderPattern(data);
    expect(result.debug.finalRC).toBe(220);
    expect(result.debug.armholeRows).toBe(70);
    expect(result.debug.backNeckDepthRows).toBe(10);
    const span = result.debug.finalRC! - result.debug.backNecklineStartRC!;
    expect(span).toBeGreaterThan(result.debug.backNeckDepthRows!);
    expect(span % 2).toBe(0);
    const back = sectionText(result.displayRows, "BACK NECKLINE & SHOULDERS");
    expect(back).toContain(`RC: ${String(span).padStart(3, "0")}`);
    expect(back).toContain("opposite the carriage");
    expect(back).not.toMatch(/Bind off \d+ stitches every other row/);
    expect(result.debug.backStitches).not.toBe(102);
  });
});
