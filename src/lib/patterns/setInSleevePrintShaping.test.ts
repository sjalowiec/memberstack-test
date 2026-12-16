import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { NECK_SHOULDER_PRINT_KNIT_EVEN_LABEL } from "./neckShoulderShapingChart";
import type { ActiveSideInstructionTableRow } from "./neckShoulderActiveSideChecklist";
import { renderPatternDisplayRowsHtml } from "./sleevelessPatternDisplayHtml";
import { computeDefaultMeasurementsFromChartRow } from "./sleevelessExpressSizeChartClient";
import type { ChartRow } from "./sleevelessExpressSizeChartTypes";
import { formatRcColon } from "./sleevelessPatternOutput";
import { withSetInSleeveConstructionAuthored } from "./setInSleeveConstructionIdentity";
import { generateSetInSleevePattern, SET_IN_LEFT_FRONT_REVERSE_TITLE, SET_IN_RIGHT_BACK_REVERSE_TITLE } from "./setInSleevePatternOutput";
import {
  condenseChecklistRows,
  setInBackPrintShapingOptions,
  setInFrontPrintShapingOptions,
  setInNecklinePrintShaping,
} from "./setInSleevePrintShaping";

const MISSES_7: ChartRow = {
  bust_or_chest: 40,
  waist: 32,
  hip: 42,
  garment_back_length: 24.5,
  armhole_depth: 7.75,
  shoulder_width: 13.75,
  neck_opening: 7.5,
  front_neck_depth: 5,
  back_neck_depth: 1,
  upper_arm: 12,
  wrist: 6,
  sleeve_length: 17,
};

function pattern(options?: {
  bodyShape?: "straight" | "aline";
  neckline?: "round" | "v-neck";
  stitchesPerInch?: number;
  rowsPerInch?: number;
  availableNeedles?: number;
  centerSeams?: boolean;
}): Record<string, unknown> {
  const measurements = computeDefaultMeasurementsFromChartRow(MISSES_7, "standard", {
    bodyShape: options?.bodyShape ?? "straight",
  });
  return {
    fit: {
      sizingChart: "misses",
      easeChoice: "standard",
      selectedMeasurements: measurements,
      ...(options?.bodyShape === "aline"
        ? {
            cbMeasurementOverrides: {
              chestBust: "34.5",
              hip: "50",
              upperArm: "11.75",
              wrist: "9",
              sleeveLength: "16.25",
            },
            dropShoulderUserEditedSleeveFields: { upperArm: true, wrist: true, sleeveLength: true },
          }
        : {}),
    },
    style: withSetInSleeveConstructionAuthored(
      {
        recipientCategory: "misses",
        garmentStyle: "pullover",
        neckline: options?.neckline ?? "round",
        bodyShape: options?.bodyShape ?? "straight",
        ...(options?.centerSeams ? { centerSeams: true } : {}),
      },
      "long",
    ),
    yarnGaugeMachine: {
      gaugeStitchesPerInch: options?.stitchesPerInch ?? 5,
      gaugeRowsPerInch: options?.rowsPerInch ?? 7,
      availableNeedles: options?.availableNeedles ?? 200,
    },
  };
}

function printParagraphs(rows: readonly { kind: string; printInstructionParagraphs?: string[] }[]): string[] {
  return rows.flatMap((row) => (row.kind === "block" ? row.printInstructionParagraphs ?? [] : []));
}

function visibleText(rows: readonly { kind: string; paragraphs?: string[]; trustedParagraphs?: string[]; title?: string }[]): string {
  return rows
    .map((row) =>
      row.kind === "block"
        ? [...(row.paragraphs ?? []), ...(row.trustedParagraphs ?? [])].join(" ")
        : row.title ?? "",
    )
    .join("\n");
}

function sliceFor(paragraphs: readonly string[], side: "first" | "second"): string[] {
  const secondAt = paragraphs.findIndex((line) => line === "Second shoulder." || line === "Second side.");
  if (side === "first") return secondAt < 0 ? [...paragraphs] : paragraphs.slice(0, secondAt);
  return secondAt < 0 ? [] : paragraphs.slice(secondAt + 1);
}

function assertChecklistRows(paragraphs: readonly string[], rows: readonly ActiveSideInstructionTableRow[]): void {
  for (const row of rows) {
    const rc = formatRcColon(row.rc);
    const sentence = paragraphs.find((line) => line.includes(rc));
    expect(sentence, rc).toBeTruthy();
    const line = sentence ?? "";
    if (row.rcEnd !== undefined && row.rcEnd !== row.rc) {
      expect(line).toContain(String(row.rcEnd).padStart(3, "0"));
    }
    if (/^right$/i.test(row.carriagePosition)) expect(line).toMatch(/carriage on the right/i);
    if (/^left$/i.test(row.carriagePosition)) expect(line).toMatch(/carriage on the left/i);
    if (/alternating/i.test(row.carriagePosition)) expect(line).toMatch(/alternating/i);
    expect(line.toLowerCase()).toContain(row.action.trim().replace(/\.$/, "").toLowerCase());
    const display = row.stitchesRemainingDisplay?.trim();
    if (display) expect(line).toContain(display.replace(/\.$/, ""));
    else expect(line).toContain(String(Math.max(0, Math.floor(row.stitchesRemaining))));
    if (row.passNote) expect(line).toContain(row.passNote.trim());
    if (row.action !== NECK_SHOULDER_PRINT_KNIT_EVEN_LABEL) {
      expect(line).toMatch(/hold|bind off|decrease|scrap|return|knit/i);
    }
  }
}

function rowRcs(row: ActiveSideInstructionTableRow): number[] {
  const end = row.rcEnd !== undefined && row.rcEnd > row.rc ? row.rcEnd : row.rc;
  const rcs: number[] = [];
  for (let rc = row.rc; rc <= end; rc += 1) rcs.push(rc);
  return rcs;
}

function assertAccountsForEveryRow(rows: readonly ActiveSideInstructionTableRow[]): void {
  const condensed = condenseChecklistRows(rows);
  const shaping = rows
    .filter((row) => row.action !== NECK_SHOULDER_PRINT_KNIT_EVEN_LABEL)
    .flatMap(rowRcs)
    .sort((a, b) => a - b);
  const knit = rows
    .filter((row) => row.action === NECK_SHOULDER_PRINT_KNIT_EVEN_LABEL)
    .flatMap(rowRcs)
    .sort((a, b) => a - b);
  expect([...condensed.shapingRcs].sort((a, b) => a - b)).toEqual(shaping);
  const knitAccounted = [...condensed.interveningKnitRcs, ...condensed.plainKnitRcs].sort((a, b) => a - b);
  expect(knitAccounted).toEqual(knit);
  expect(new Set(condensed.shapingRcs).size).toBe(condensed.shapingRcs.length);
  expect(new Set(knitAccounted).size).toBe(knitAccounted.length);
  const covered = new Set<number>();
  for (const group of condensed.groups) {
    expect(condensed.lines).toContain(group.line);
    expect(group.line).toContain(group.carriage);
    expect(group.line).toContain(formatRcColon(group.rcs[0]!));
    if (group.times > 1) expect(group.line).toContain(`${group.times} times`);
    for (const rc of group.rcs) {
      expect(covered.has(rc)).toBe(false);
      covered.add(rc);
    }
  }
}

describe("set-in instructions-only neckline shaping", () => {
  it("prints the on-screen neckline instead of a second essay", () => {
    const result = generateSetInSleevePattern(pattern());
    const back = printParagraphs(result.displayRows);
    const front = printParagraphs(result.frontDisplayRows);
    expect(visibleText(result.displayRows)).toMatch(/Use the checklist below/i);
    expect(visibleText(result.frontDisplayRows)).toMatch(/Use the checklist below/i);
    expect(back).toEqual([]);
    expect(front).toEqual([]);
    const backShaping = setInNecklinePrintShaping(
      result.neckShoulderShapingChart,
      result.debug.armholeStartRow,
      setInBackPrintShapingOptions({
        centerSeamHalf: false,
        shallowRound: result.debug.backNeckRoundNecklineStrategy === "shallow-round",
      }),
    );
    const frontShaping = setInNecklinePrintShaping(
      result.frontNeckShoulderShapingChart,
      result.debug.armholeStartRow,
      setInFrontPrintShapingOptions({
        splitFront: false,
        roundNeck: true,
        centerBindOff: Number(result.debug.frontCenterNeckBindOffStitches) || 0,
      }),
    );
    expect(backShaping.paragraphs.length).toBeGreaterThan(0);
    expect(frontShaping.paragraphs.length).toBeGreaterThan(0);
    expect(backShaping.paragraphs.join("\n")).not.toMatch(/checklist/i);
    assertAccountsForEveryRow(backShaping.firstRows);
    assertAccountsForEveryRow(backShaping.secondRows);
    assertAccountsForEveryRow(frontShaping.firstRows);
    assertAccountsForEveryRow(frontShaping.secondRows);
    expect(condenseChecklistRows(frontShaping.firstRows).lines.length).toBeLessThan(frontShaping.firstRows.length);
    expect(backShaping.firstRows.some((row) => row.action !== NECK_SHOULDER_PRINT_KNIT_EVEN_LABEL)).toBe(true);
    expect(frontShaping.firstRows.some((row) => row.action !== NECK_SHOULDER_PRINT_KNIT_EVEN_LABEL)).toBe(true);

    const backHtml = renderPatternDisplayRowsHtml(result.displayRows, { pieceSectionId: "back" });
    const frontHtml = renderPatternDisplayRowsHtml(result.frontDisplayRows, { pieceSectionId: "front" });
    expect(backHtml).not.toContain("pattern-print-written-shaping");
    expect(backHtml).toContain("pattern-print-checklist-pointer");
    expect(backHtml).toContain("Use the checklist below for row-by-row neckline and shoulder shaping.");
    expect(frontHtml).not.toContain("pattern-print-written-shaping");
    expect(frontHtml).toContain("pattern-print-checklist-pointer");
  });

  it("writes a center-seam back and a V-neck front without a missing checklist", () => {
    const result = generateSetInSleevePattern(
      pattern({
        bodyShape: "aline",
        neckline: "v-neck",
        stitchesPerInch: 7,
        rowsPerInch: 11,
        availableNeedles: 150,
        centerSeams: true,
      }),
    );
    expect(result.centerSeams?.applied).toBe(true);
    const backText = visibleText(result.displayRows);
    const frontText = visibleText(result.frontDisplayRows);
    expect(backText).toContain("LEFT BACK");
    expect(backText).toContain(SET_IN_RIGHT_BACK_REVERSE_TITLE);
    expect(backText).toMatch(/carriage on the opposite side/);
    expect(frontText).toContain("RIGHT FRONT");
    expect(frontText).toContain(SET_IN_LEFT_FRONT_REVERSE_TITLE);
    expect(frontText).toMatch(/carriage on the opposite side/);
    expect(frontText).toMatch(/Decrease 1 stitch at the center edge on row /);

    expect(printParagraphs(result.displayRows)).toEqual([]);
    expect(printParagraphs(result.frontDisplayRows)).toEqual([]);
    const backShaping = setInNecklinePrintShaping(
      result.neckShoulderShapingChart,
      result.debug.armholeStartRow,
      setInBackPrintShapingOptions({
        centerSeamHalf: true,
        shallowRound: false,
        invertCarriageParity: true,
      }),
    );
    const frontShaping = setInNecklinePrintShaping(
      result.frontNeckShoulderShapingChart,
      result.debug.armholeStartRow,
      setInFrontPrintShapingOptions({ splitFront: true, roundNeck: false, centerBindOff: 0 }),
    );
    expect(backShaping.paragraphs.join("\n")).not.toMatch(/checklist/i);
    expect(frontShaping.paragraphs.join("\n")).not.toMatch(/checklist/i);
    assertAccountsForEveryRow(backShaping.firstRows);
    assertAccountsForEveryRow(frontShaping.firstRows);
    expect(backShaping.secondRows).toEqual([]);
    expect(frontShaping.secondRows).toEqual([]);

    const frontHtml = renderPatternDisplayRowsHtml(result.frontDisplayRows, { pieceSectionId: "front" });
    expect(frontHtml).toContain("Decrease 1 stitch at the center edge");
    expect(frontHtml).not.toContain("pattern-print-written-shaping");
  });

  it("keeps diagrams and checklists with the on-screen instructions", () => {
    const page = readFileSync("src/pages/patterns/set-in-sleeve/pattern/index.astro", "utf8");
    const dropShoulder = readFileSync("src/pages/patterns/drop-shoulder/pattern/index.astro", "utf8");
    const choiceCss = readFileSync("src/styles/patterns/pattern-print-choice.css", "utf8");
    expect(page).toContain('class="sleeveless-pattern-mount pattern-print-keep-charts"');
    expect(page).not.toContain("pattern-print-written-shaping");
    expect(dropShoulder).toContain('class="sleeveless-pattern-mount"');
    expect(dropShoulder).not.toContain("pattern-print-keep-charts");
    expect(page).toContain(
      'html[data-pattern-print-choice="instructions"] .set-in-sleeve-pattern-page #pattern-content .sleeveless-pattern-reading-layout .sleeveless-pattern-diagram-tabs__panel[data-pattern-diagram-panel="shaping-notation"]',
    );
    expect(choiceCss).toContain(".pattern-print-keep-charts .ns-shaping-chart");
    expect(choiceCss).toContain(".pattern-print-written-shaping");
  });
});
