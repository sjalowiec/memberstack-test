import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { MEMBERSHIPS } from "../../config/memberships";
import { getOpenPatternHrefForProject } from "./customPatternProjectNavigation";
import type { CustomPatternProject } from "./customPatternProjectTypes";
import { buildDropShoulderSleeveShapingChartRows } from "./dropShoulderSleeveShapingChart";
import { generateDropShoulderPattern } from "./dropShoulderPatternOutput";
import { withDropShoulderConstructionAuthored } from "./patternConstructionIdentity";
import {
  patternSystemDisplayName,
  resolvePatternSystemFromProject,
} from "./patternSystemId";
import { buildSetInSleeveNeedleCapacityHtml, centerSeamHalfStitches } from "./centerSeamConstruction";
import {
  SET_IN_SLEEVE_PATTERN_LANDING_CANONICAL_URL,
  SET_IN_SLEEVE_PATTERN_LANDING_PATH,
  SET_IN_SLEEVE_PATTERN_PRINT_ORIGIN_URL,
} from "./setInSleevePatternLanding";
import { computeDefaultMeasurementsFromChartRow } from "./sleevelessExpressSizeChartClient";
import type { ChartRow } from "./sleevelessExpressSizeChartTypes";
import {
  buildSleevelessFinishingPrintListHtml,
  buildSleevelessFinishingStepsHtml,
} from "./sleevelessPatternFinishingHtml";
import { sleevelessFinishingFromPattern } from "./sleevelessPatternFinishing";
import {
  EWRAP_CAST_ON_GLOSSARY_ID,
  generateSleevelessBackPattern,
  LIFELINE_GLOSSARY_ID,
} from "./sleevelessPatternOutput";
import { ROUND_BACK_NECKLINE_SHAPING_VIDEO_TIP_ID } from "./roundBackNecklineShapingVideoTip";
import {
  SET_IN_BACK_ARMHOLE_BIND_OFF_TIP_ID,
  SET_IN_NECKLINE_ORIENTATION_TIP_ID,
} from "./setInSleeveLearningResources";
import { renderPatternDisplayRowsHtml } from "./sleevelessPatternDisplayHtml";
import { renderSleevelessPrintPieceHtml } from "./sleevelessPatternPrintRender";
import { RESET_ROW_COUNTER_TEXT, formatRowCounterResetGarmentRcLabel } from "./rowCounterReset";
import {
  canCreatePatternForSystem,
  canEditPatternSettingsForSystem,
  hasPatternSystemAccess,
  resolvePatternSystemAccess,
  type SleevelessUserAccess,
} from "./sleevelessPatternSystemAccess";
import {
  generateSetInSleevePattern,
  SET_IN_LEFT_FRONT_REVERSE_TITLE,
  SET_IN_RIGHT_BACK_REVERSE_TITLE,
  SET_IN_SPLIT_BACK_TIP_ID,
  SET_IN_SPLIT_BACK_TIP_TITLE,
} from "./setInSleevePatternOutput";
import { renderSetInCenterSeamNeckChartHtml } from "./setInSleevePrintShaping";
import { tryBuildLiveSleevelessFrontStsRowsDiagramSvg } from "./sleevelessFrontStsRowsDiagramSvg";
import { tryBuildLiveSleevelessFrontCardiganRoundNotationSvg } from "./sleevelessFrontCardiganRoundShapingNotationDiagramSvg";
import { tryBuildLiveSleevelessFrontCardiganVNeckNotationSvg } from "./sleevelessFrontCardiganVNeckShapingNotationDiagramSvg";
import { SWEATER_BODY_HEM_TECHNIQUE_TIP_ID } from "./sweaterBodyHemInstructions";
import { tryBuildLiveSleevelessFrontRoundNotationSvg } from "./sleevelessFrontRoundShapingNotationDiagramSvg";
import { tryBuildLiveSleevelessBackNotationSvg } from "./sleevelessBackShapingNotationDiagramSvg";
import {
  activeShoulderStartingStitchCount,
  armholeLocalRcActiveShoulderChecklistStart,
  buildActiveSideInstructionTableRows,
  SET_IN_HOLD_BACK_SEQUENCE,
  SET_IN_HOLD_KNIT_SEQUENCE,
} from "./neckShoulderActiveSideChecklist";
import { buildSleevelessRoundNeckBackShapingMapData } from "./sleevelessRoundNeckBackShapingSchedule";
import { renderShapingMapSvg } from "./shapingMapSvg";
import {
  renderActiveShoulderChartIntroHtml,
  renderNeckShoulderShapingChartTableOnlyHtml,
} from "./neckShoulderShapingChartHtml";
import {
  renderSleevelessFrontChartIntroHtml,
  renderSleevelessPatternTabFrontChartTableHtml,
} from "./sleevelessFrontChartIntroHtml";
import { centerBindOffStitchesFromNeckShoulderChart } from "./sleevelessPatternOutput";
import { buildSleevelessRoundNeckShapingMapData } from "./sleevelessRoundNeckShapingSchedule";
import {
  SET_IN_SLEEVE_CONSTRUCTION,
  SET_IN_SLEEVE_DIRECTION,
  withSetInSleeveConstructionAuthored,
  withSetInSleeveConstructionFamily,
} from "./setInSleeveConstructionIdentity";
import plusSizes from "../../../public/data/sizing_sweaters_plus.json";
import missesSizes from "../../../public/data/sizing_sweaters_misses.json";
import { buildSetInSleeveDiagramModel } from "./setInSleeve/setInSleeveDiagram";
import type { SetInSleeveCapSuccess } from "./setInSleeve/sleeveCapMath";

const finishingDeps = {
  escapeHtml: (s: string) => s,
  glossaryTooltip: (_id: number, term: string) => term,
  neckFinishingVideoKey: "onePieceBand",
  neckFinishingButtonLabel: "One-piece neckband",
  neckFinishingLeadHtml: "",
};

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

const MEN_4X: ChartRow = {
  bust_or_chest: 48,
  waist: 46,
  hip: 52.5,
  garment_back_length: 29,
  armhole_depth: 12,
  shoulder_width: 21,
  neck_opening: 8.25,
  front_neck_depth: 5.75,
  back_neck_depth: 1.5,
  upper_arm: 20,
  wrist: 8,
  sleeve_length: 19.75,
};

function pattern(options: {
  audience?: string;
  row?: ChartRow;
  fit?: string;
  bodyShape?: "straight" | "aline";
  garmentStyle?: "pullover" | "cardigan";
  neckline?: "round" | "v-neck";
  sleeveLength?: string;
  stitchesPerInch?: number;
  rowsPerInch?: number;
  availableNeedles?: number;
}): Record<string, unknown> {
  const audience = options.audience ?? "misses";
  const row = options.row ?? MISSES_7;
  const fit = options.fit ?? "standard";
  const measurements = computeDefaultMeasurementsFromChartRow(row, fit, {
    bodyShape: options.bodyShape ?? "straight",
  });
  return {
    fit: {
      sizingChart: audience,
      easeChoice: fit,
      selectedMeasurements: measurements,
    },
    style: withSetInSleeveConstructionAuthored(
      {
        recipientCategory: audience,
        garmentStyle: options.garmentStyle ?? "pullover",
        neckline: options.neckline ?? "round",
        bodyShape: options.bodyShape ?? "straight",
      },
      options.sleeveLength ?? "long",
    ),
    yarnGaugeMachine: {
      gaugeStitchesPerInch: options.stitchesPerInch ?? 5,
      gaugeRowsPerInch: options.rowsPerInch ?? 7,
      availableNeedles: options.availableNeedles ?? 200,
    },
  };
}

function sectionRows<T extends { kind: string; title?: string }>(rows: readonly T[], title: string): T[] {
  const start = rows.findIndex((row) => row.kind === "section" && row.title === title);
  if (start < 0) return [];
  const out: T[] = [];
  for (const row of rows.slice(start + 1)) {
    if (row.kind === "section") break;
    out.push(row);
  }
  return out;
}

function blockRc(
  rows: ReadonlyArray<{ kind: string; paragraphs?: string[]; rc?: string }>,
  snippet: string,
): string | undefined {
  return rows.find(
    (row) => row.kind === "block" && row.paragraphs?.some((paragraph) => paragraph.includes(snippet)),
  )?.rc;
}

function capChartRows(
  rows: ReadonlyArray<{ sleeveShapingChartRows?: Array<{ rc: number; stitchesRemaining: number; action: string }> }>,
): Array<{ rc: number; stitchesRemaining: number; action: string }> {
  return (
    rows.find((row) =>
      row.sleeveShapingChartRows?.some((entry) => entry.action.startsWith("Bind off the remaining")),
    )?.sleeveShapingChartRows ?? []
  );
}

function textOf(rows: ReadonlyArray<{ kind: string; paragraphs?: string[]; title?: string }>): string {
  return rows
    .map((row) => (row.kind === "block" ? (row.paragraphs ?? []).join(" ") : row.title ?? ""))
    .join("\n");
}

function savedProject(
  construction: "set-in-sleeve" | "drop-shoulder" | "sleeveless",
): Pick<CustomPatternProject, "pattern" | "customOverrides"> {
  if (construction === "sleeveless") {
    return {
      pattern: { style: { patternMode: "express" } } as CustomPatternProject["pattern"],
      customOverrides: {},
    };
  }
  const style =
    construction === "set-in-sleeve"
      ? withSetInSleeveConstructionAuthored({ neckline: "round" }, "long")
      : withDropShoulderConstructionAuthored({ neckline: "round" }, "long");
  return {
    pattern: { style } as CustomPatternProject["pattern"],
    customOverrides:
      construction === "set-in-sleeve" ? withSetInSleeveConstructionFamily({}) : {},
  };
}

function notationTextLines(svg: string, role: string): string[] {
  const found: string[] = [];
  const re = new RegExp(`data-role="${role}"[^>]*>([^<]*)<`, "g");
  let match: RegExpExecArray | null;
  while ((match = re.exec(svg))) found.push(match[1] ?? "");
  return found;
}

describe("set-in sleeve pattern choices", () => {
  it("labels each front armhole bind-off per edge, matching the back", () => {
    const data = pattern({});
    const result = generateSetInSleevePattern(data);
    const plan = result.setInArmholePlan;
    expect(plan?.ok).toBe(true);
    if (!plan?.ok) return;
    expect(plan.stairStepBindOffsEachSide.length).toBeGreaterThan(0);
    const frontNotation = tryBuildLiveSleevelessFrontRoundNotationSvg(result, data);
    const backNotation = tryBuildLiveSleevelessBackNotationSvg(result, data);
    expect(frontNotation).toBeTruthy();
    expect(backNotation).toBeTruthy();
    const perEdge = [plan.initialBindOffStitchesEachSide, ...plan.stairStepBindOffsEachSide].map(
      (stitches) => `bo${stitches}`,
    );
    const frontArmhole = [
      ...notationTextLines(frontNotation!, "armhole-bo"),
      ...notationTextLines(frontNotation!, "armhole-shaping"),
    ];
    const backArmhole = [
      ...notationTextLines(backNotation!, "armhole-bo"),
      ...notationTextLines(backNotation!, "armhole-shaping"),
    ];
    expect(frontArmhole.filter((line) => line.startsWith("bo"))).toEqual(perEdge);
    expect(frontArmhole.filter((line) => line.startsWith("bo"))).toEqual(
      backArmhole.filter((line) => line.startsWith("bo")),
    );
    expect(frontArmhole).not.toContain(`bo${plan.matchedBindOffStitchesEachSide}`);
    expect(frontNotation).toContain(`data-bind-off-sts="${plan.matchedBindOffStitchesEachSide}"`);
    expect(result.debug.frontFinalRow! - result.debug.armholeStartRow!).toBe(result.debug.armholeRows);
  });

  it("builds a round-neck pullover with a cuff-up sleeve and matching cap", () => {
    const result = generateSetInSleevePattern(pattern({}));
    const overview = textOf(result.overviewRows);
    const back = textOf(result.displayRows);
    const sleeve = textOf(result.sleeveDisplayRows);
    expect(overview).toContain("pullover, round neckline");
    expect(overview).toContain("cuff-up");
    expect(overview).toMatch(/Finished bust 4\d/);
    expect(overview).toContain("The sleeve cap measures");
    expect(overview).toContain("from the underarm to the top of the cap.");
    expect(back).toContain("Bind off");
    expect(back).toMatch(/Decrease 1 stitch at each armhole edge every other row, \d+ times \(RC:/);
    expect(back).not.toContain("Knit these rows even");
    expect(back).not.toMatch(/removed total/);
    expect(sleeve).toContain("Make 2 sleeves.");
    expect(sleeve).toContain("Increase 1 stitch at each side every");
    expect(sleeve).toMatch(/\(RC: \d{3}(?:, \d{3})+\)/);
    expect(sleeve).not.toMatch(/\(RC: \d{3}, RC:/);
    expect(sleeve).toContain("The sleeve cap measures");
    expect(sleeve).toContain("from the underarm to the top of the cap.");
    const sleeveCapTip = result.sleeveDisplayRows.find(
      (row) => row.kind === "block" && row.tipId === "set-in-sleeve-cap",
    );
    expect(sleeveCapTip && sleeveCapTip.kind === "block" ? sleeveCapTip.tipHtml : "").toContain(
      "Work the initial bind-offs one side at a time, alternating sides.",
    );
    expect(sleeve).toMatch(
      /Now decrease 1 stitch on each side|Decrease 1 stitch on each side\. Knit 1 row even\./,
    );
    expect(result.sleeveDisplayRows.map((row) => (row.kind === "section" ? row.title : ""))).toEqual(
      expect.arrayContaining(["CUFF", "SLEEVE BODY", "SLEEVE SHAPING CHART", "SLEEVE CAP"]),
    );
    const sectionTitles = result.sleeveDisplayRows
      .filter((row) => row.kind === "section")
      .map((row) => (row.kind === "section" ? row.title : ""));
    expect(sectionTitles).toEqual([
      "CUFF",
      "SLEEVE BODY",
      "SLEEVE SHAPING CHART",
      "SLEEVE CAP",
      "SLEEVE CAP SHAPING CHART",
    ]);
    const chartBlock = result.sleeveDisplayRows.find(
      (row) => row.kind === "block" && row.sleeveShapingChartRows && row.sleeveShapingChartRows.length > 0,
    );
    const taperSource = buildDropShoulderSleeveShapingChartRows({
      topSts: result.sleevePiece!.topSts,
      wristSts: result.sleevePiece!.wristSts,
      cuffRows: result.sleevePiece!.cuffRows,
      sleeveBodyRows: result.sleevePiece!.sleeveBodyRows,
      sleeveTotalRows: result.sleevePiece!.sleeveTotalRows,
      direction: "cuff-up",
    }).filter((row) => row.stitchesRemaining > 0);
    let taperAtStart = result.sleevePiece!.wristSts;
    const taperAtStartRows = taperSource.map((row) => {
      const stitchesRemaining = taperAtStart;
      taperAtStart = row.stitchesRemaining;
      return { ...row, stitchesRemaining };
    });
    expect(chartBlock && chartBlock.kind === "block" ? chartBlock.sleeveShapingChartRows : []).toEqual(
      taperAtStartRows,
    );
    const cuffBlock = result.sleeveDisplayRows.find(
      (row, index) =>
        row.kind === "block" &&
        result.sleeveDisplayRows
          .slice(0, index)
          .some((earlier) => earlier.kind === "section" && earlier.title === "CUFF") &&
        !result.sleeveDisplayRows
          .slice(0, index)
          .some((earlier) => earlier.kind === "section" && earlier.title === "SLEEVE BODY"),
    );
    expect(cuffBlock && cuffBlock.kind === "block" ? cuffBlock.stitchCount : 0).toBe(
      result.sleevePiece?.wristSts,
    );
    const capStart = result.sleeveDisplayRows.findIndex(
      (row) => row.kind === "section" && row.title === "SLEEVE CAP",
    );
    const capOpening = result.sleeveDisplayRows
      .slice(capStart + 1)
      .find((row) => row.kind === "block" && row.tipId === "set-in-sleeve-cap");
    expect(capOpening && capOpening.kind === "block" ? capOpening.tipHtml : "").toMatch(
      new RegExp(
        `Begin with ${result.sleevePiece?.topSts} stitches and the carriage on the (left|right)\\.`,
      ),
    );
    expect(capOpening && capOpening.kind === "block" ? capOpening.rc : undefined).toBeUndefined();
    const capShaping = result.sleeveDisplayRows
      .slice(capStart + 1)
      .find((row) => row.kind === "block" && row.rc !== undefined);
    expect(capShaping && capShaping.kind === "block" ? capShaping.rc : "").toMatch(/^RC: \d{3}$/);
    expect(capShaping && capShaping.kind === "block" ? capShaping.stitchCount : 0).toBe(
      result.sleevePiece?.topSts ?? 0,
    );
    const html = renderPatternDisplayRowsHtml(result.sleeveDisplayRows, { pieceSectionId: "sleeve" });
    expect(html).toContain("ns-shaping-chart__row-check");
    expect(html).toContain("SLEEVE SHAPING CHART");
    expect(html).toContain("SLEEVE CAP SHAPING CHART");
    expect(html).toContain('data-chart-id="drop-shoulder-sleeve-shaping-chart-sleeve"');
    expect(html).toContain('data-chart-id="set-in-sleeve-cap-shaping-chart-sleeve"');
    expect(html).toContain("data-chart-progress-show-completed");
    expect(html).toContain("data-chart-progress-reset");
    expect(html).not.toContain("Bind off loosely or scrap off");
    expect(html).not.toContain("Knit these rows even");
    expect(html).toMatch(/\(RC: \d{3}(?:, \d{3})+\)/);
    expect(html).not.toMatch(/\(RC: \d{3}, RC:/);
    const printHtml = renderSleevelessPrintPieceHtml(result.sleeveDisplayRows, "", "sleeve");
    expect(printHtml).toMatch(/\(RC: \d{3}(?:, \d{3})+\)/);
    expect(printHtml).not.toMatch(/\(RC: \d{3}, RC:/);
    expect(printHtml).toContain("ns-shaping-chart__row-check");
    expect(printHtml).toContain('data-chart-id="set-in-sleeve-cap-shaping-chart-sleeve"');
    expect(printHtml).toContain('type="checkbox"');
    const capChart = result.sleeveDisplayRows.find(
      (row) => row.kind === "block" && row.sleeveShapingChartId === "set-in-sleeve-cap-shaping-chart",
    );
    const capRows = capChart && capChart.kind === "block" ? capChart.sleeveShapingChartRows ?? [] : [];
    const cap = result.sleeveCap;
    expect(capRows.length).toBeGreaterThan(0);
    expect(cap).not.toBeNull();
    expect(capRows[capRows.length - 1]).toMatchObject({
      rc: (result.sleevePiece?.sleeveBodyRows ?? 0) + (cap?.totals.capRows ?? -1),
      stitchesRemaining: cap?.totals.finalStitches,
    });
    expect(capRows[capRows.length - 1]?.action).toBe(
      `Bind off the remaining ${cap?.totals.finalStitches ?? 0} stitches using your preferred bind-off method. This bind-off does not add a knitted row.`,
    );
    expect(result.sleeveCap?.ok).toBe(true);
    expect(result.warnings.join(" ")).not.toMatch(/bind-off does not match/i);
    expect(result.setInArmholePlan?.appliesTo).toBe("front-and-back");
  });

  it("places the armhole reset marker, row counter, and stitch count on screen and in print", () => {
    const result = generateSetInSleevePattern(pattern({}));
    const armholeRows = sectionRows(result.displayRows, "ARMHOLE");
    const reset = armholeRows.find((row) => row.kind === "block" && row.rowCounterReset === true);
    const decrease = armholeRows.find(
      (row) =>
        row.kind === "block" &&
        row.paragraphs.some((paragraph) => /Decrease 1 stitch at each armhole edge every other row/.test(paragraph)),
    );
    expect(reset && reset.kind === "block" ? reset.rowCounterResetGarmentRc : undefined).toBe(
      result.debug.armholeStartRow,
    );
    expect(reset && reset.kind === "block" ? reset.stitchCount : 0).toBeUndefined();
    expect(reset && reset.kind === "block" ? reset.paragraphs : ["filled"]).toEqual([]);
    expect(decrease && decrease.kind === "block" ? decrease.rc : "").toMatch(/^RC: \d{3}$/);
    expect(decrease && decrease.kind === "block" ? decrease.stitchCount : 0).toBeGreaterThan(0);
    const decreaseText = decrease && decrease.kind === "block" ? decrease.paragraphs.join(" ") : "";
    expect(decreaseText).toMatch(/\(RC: \d{3}(?:, \d{3})+\)/);
    expect(decreaseText).not.toMatch(/RC: \d{3}, RC:/);
    expect(decreaseText).not.toMatch(/Knit these rows even|stitches remain/);

    const screen = renderPatternDisplayRowsHtml(armholeRows, { pieceSectionId: "back" });
    const printHtml = renderSleevelessPrintPieceHtml(armholeRows, "", "back");
    for (const html of [screen, printHtml]) {
      expect(html).toContain("row-counter-reset");
      expect(html).toContain(RESET_ROW_COUNTER_TEXT);
      expect(html).toContain(
        formatRowCounterResetGarmentRcLabel(
          reset && reset.kind === "block" ? (reset.rowCounterResetGarmentRc ?? 0) : 0,
        ),
      );
      expect(html).toContain("Decrease 1 stitch at each armhole edge every other row");
      expect(html).toMatch(/\(RC: \d{3}(?:, \d{3})+\)/);
      expect(html).not.toMatch(/RC: \d{3}, RC:/);
      expect(html).not.toContain("Knit these rows even");
      expect(html).not.toContain("Reset row counter to RC: 000.");
    }
    const decreaseSentence =
      decrease && decrease.kind === "block" ? decrease.paragraphs[0] ?? "" : "";
    const screenDecrease = screen.slice(Math.max(0, screen.indexOf(decreaseSentence) - 160));
    expect(screenDecrease).toContain(`class="sleeveless-pattern-rc">${decrease && decrease.kind === "block" ? decrease.rc : ""}`);
    expect(screen).toContain(
      `class="sleeveless-pattern-sts">${decrease && decrease.kind === "block" ? decrease.stitchCount : ""} sts`,
    );
    expect(printHtml).toContain(
      `class="print-inst-sts">${decrease && decrease.kind === "block" ? decrease.stitchCount : ""} sts`,
    );
    const resetScreen = screen.slice(0, screen.indexOf(RESET_ROW_COUNTER_TEXT) + RESET_ROW_COUNTER_TEXT.length);
    expect(resetScreen).not.toContain("sleeveless-pattern-sts");
  });

  it("writes cardigan armhole and finishing, not pullover sleeve hanging", () => {
    const data = pattern({ garmentStyle: "cardigan", neckline: "round" });
    const result = generateSetInSleevePattern(data);
    const front = textOf(result.frontDisplayRows);
    expect(textOf(result.overviewRows)).toContain("cardigan, round neckline");
    expect(front).toContain("at the armhole edge");
    expect(front).not.toContain("at each armhole edge");
    const finishing = sleevelessFinishingFromPattern(data, result.debug);
    expect(finishing.isSetInSleeve).toBe(true);
    expect(finishing.isCardigan).toBe(true);
    expect(finishing.steps.map((step) => step.id)).toContain("finishFrontEdges");
    expect(finishing.steps.map((step) => step.id)).not.toContain("finishArmholes");
    const html = buildSleevelessFinishingStepsHtml({
      isCardigan: true,
      isSetInSleeve: true,
      deps: finishingDeps,
    });
    expect(html).toContain("Lay the front and back flat with the shoulder seams joined and the side seams open.");
    expect(html).toContain("Match the center of the sleeve cap to the shoulder seam.");
    expect(html).toContain("Seam the sleeve cap into the armhole.");
    expect(html).toContain("5. Attach Sleeves");
    expect(html).toContain("6. Join Side and Sleeve Seams");
    expect(html).toContain(
      "Starting at the sleeve cuff, seam along the sleeve underarm to the body underarm, then continue down the body side seam to the hem.",
    );
    expect(html).not.toContain("Seam each sleeve.");
    expect(html).not.toContain("Seam from hem to underarm.");
    expect(html).not.toContain("Hang the live sleeve stitches.");
    expect(html).toContain("Finish Front Edges");
    expect(html).toContain("Knit 1 turning row.");
    expect(html).toContain("Fold the band on the turning row and stitch it down.");
  });

  it("links the first set-in finishing turning row to glossary 324", () => {
    const html = buildSleevelessFinishingStepsHtml({
      isCardigan: true,
      isSetInSleeve: true,
      deps: {
        ...finishingDeps,
        glossaryTooltip: (id, term) =>
          `<span class="glossary-tooltip-placeholder" data-glossary-id="${id}" data-term="${term}">${term}</span>`,
      },
    });
    expect(html).toContain('data-glossary-id="324"');
    expect(html).toContain('data-term="turning row"');
    expect(html.match(/data-glossary-id="324"/g)).toHaveLength(1);
    expect(html).toContain("Knit 1 <span class=\"glossary-tooltip-placeholder\" data-glossary-id=\"324\" data-term=\"turning row\">turning row</span>.");
    expect(html).toContain("Fold the band on the turning row and stitch it down.");
  });

  it("keeps V-neck instructions off the round-neck path", () => {
    const round = generateSetInSleevePattern(pattern({ neckline: "round" }));
    const vNeck = generateSetInSleevePattern(pattern({ neckline: "v-neck", garmentStyle: "cardigan" }));
    expect(textOf(vNeck.overviewRows)).toContain("cardigan, V-neck");
    expect(textOf(vNeck.frontDisplayRows)).toMatch(
      /Decrease 1 stitch at the armhole edge every other row, \d+ times \(RC:/,
    );
    expect(textOf(vNeck.frontDisplayRows)).not.toMatch(/removed total|Knit these rows even|bind off or hold/i);
    expect(textOf(round.frontDisplayRows)).not.toContain("V-neck");
    const vData = pattern({ neckline: "v-neck", garmentStyle: "pullover" });
    const finishing = sleevelessFinishingFromPattern(vData, vNeck.debug);
    const html = buildSleevelessFinishingStepsHtml({
      isCardigan: false,
      isSetInSleeve: true,
      deps: { ...finishingDeps, neckFinishingVideoKey: "vNeckBandFinishing" },
    });
    expect(finishing.isCardigan).toBe(false);
    expect(html).toContain("4. Attach Sleeves");
    expect(html).toContain("5. Join Side and Sleeve Seams");
    expect(html).toContain("Seam the sleeve cap into the armhole.");
    expect(html).not.toContain("Seam each sleeve.");
    expect(html).not.toContain("Finish Front Edges");
    const print = buildSleevelessFinishingPrintListHtml({
      isCardigan: true,
      isSetInSleeve: true,
    });
    expect(print).toContain("side seams open");
    expect(print).toContain("Join side and sleeve seams:");
    expect(print).not.toContain("seam each sleeve");
    expect(print).not.toContain("hang the live sleeve stitches");
  });

  it("uses straight and A-line hips from the existing body measurements", () => {
    const straight = generateSetInSleevePattern(pattern({ bodyShape: "straight" }));
    const aline = generateSetInSleevePattern(pattern({ bodyShape: "aline" }));
    const straightHip = textOf(straight.overviewRows).match(/Hip ([0-9.]+) in/)?.[1];
    const alineHip = textOf(aline.overviewRows).match(/Hip ([0-9.]+) in/)?.[1];
    expect(straightHip).toBeDefined();
    expect(alineHip).toBeDefined();
    expect(Number(alineHip)).toBeGreaterThan(Number(straightHip));
  });

  it("calculates Women's 6X and both armhole methods", () => {
    const plus6x = (plusSizes as ChartRow[]).find((row) => String(row.size) === "6x");
    expect(plus6x).toBeDefined();
    const plus = generateSetInSleevePattern(
      pattern({
        audience: "plus",
        row: plus6x,
        stitchesPerInch: 5,
        rowsPerInch: 7,
      }),
    );
    expect(plus.sleeveCap?.ok).toBe(true);
    expect(textOf(plus.overviewRows)).toContain("Armhole method:");
    expect(plus.warnings.join(" ")).not.toMatch(/bind-off does not match/i);

    const alternate = generateSetInSleevePattern(
      pattern({ stitchesPerInch: 5, rowsPerInch: 7 }),
    );
    const standard = generateSetInSleevePattern(
      pattern({
        audience: "men",
        row: MEN_4X,
        stitchesPerInch: 4,
        rowsPerInch: 6,
      }),
    );
    expect(alternate.setInArmholePlan?.method).toBe("alternate");
    expect(standard.setInArmholePlan?.method).toBe("standard");
    expect(standard.sleeveCap?.armhole.method).toBe("standard");
    expect(standard.warnings.join(" ")).not.toMatch(/bind-off does not match/i);
    expect(textOf(standard.sleeveDisplayRows)).toContain("Bind off");
  });

  it("changes sleeve instructions when gauge or sleeve length changes", () => {
    const fine = generateSetInSleevePattern(pattern({ stitchesPerInch: 7, rowsPerInch: 10 }));
    const coarse = generateSetInSleevePattern(pattern({ stitchesPerInch: 4, rowsPerInch: 6 }));
    const longSleeve = textOf(
      generateSetInSleevePattern(pattern({ sleeveLength: "long" })).sleeveDisplayRows,
    );
    const shortSleeve = textOf(
      generateSetInSleevePattern(pattern({ sleeveLength: "short" })).sleeveDisplayRows,
    );
    expect(fine.sleeveCap?.sleeve.upperArmStitches).not.toBe(
      coarse.sleeveCap?.sleeve.upperArmStitches,
    );
    expect(longSleeve).not.toBe(shortSleeve);
  });

  it("explains needle capacity without hiding a valid larger size", () => {
    const result = generateSetInSleevePattern(pattern({ availableNeedles: 40 }));
    expect(result.sleeveCap?.ok).toBe(true);
    expect(textOf(result.overviewRows)).toContain("needles at the widest piece");
    expect(textOf(result.overviewRows)).toContain("Panel seams are not added.");
    expect(textOf(result.displayRows)).toContain("Bind off");
  });

  it("keeps front and back armhole wording short on screen and in print", () => {
    const misses1 = (missesSizes as ChartRow[]).find((entry) => entry.size === 1);
    const plus6x = (plusSizes as ChartRow[]).find((entry) => String(entry.size) === "6x");
    const unsplit = generateSetInSleevePattern(
      pattern({ row: misses1, audience: "misses", stitchesPerInch: 5.5, rowsPerInch: 11 }),
    );
    const splitData = pattern({
      row: plus6x,
      audience: "plus",
      garmentStyle: "cardigan",
      stitchesPerInch: 5,
      rowsPerInch: 7,
      availableNeedles: 200,
    });
    const split = generateSetInSleevePattern({
      ...splitData,
      style: { ...(splitData.style as object), centerSeams: true },
    });

    const routine =
      /Take those stitches off the needle|Do not add a plain row|This is a decrease, not a bind-off|until the row counter shows|Do not mark .* complete/;
    const armholeText = (rows: typeof unsplit.displayRows) => textOf(sectionRows(rows, "ARMHOLE"));
    const expectSharedWording = (rows: typeof unsplit.displayRows, piece: "back" | "front") => {
      const armhole = sectionRows(rows, "ARMHOLE");
      const screen = renderPatternDisplayRowsHtml(armhole, { pieceSectionId: piece });
      const printHtml = renderSleevelessPrintPieceHtml(armhole, "", piece);
      const sentences = armhole.flatMap((row) => (row.kind === "block" ? row.paragraphs ?? [] : []));
      for (const sentence of sentences) {
        expect(screen).toContain(sentence);
        expect(printHtml).toContain(sentence);
      }
      expect(armholeText(rows)).not.toMatch(routine);
    };

    expect(unsplit.centerSeams).toBeUndefined();
    const backEven = sectionRows(unsplit.displayRows, "ARMHOLE").find(
      (row) => row.kind === "block" && row.rc === "RC: 016" && row.paragraphs?.includes("Knit 50 rows even."),
    );
    expect(backEven && backEven.kind === "block" ? backEven.paragraphs : []).toEqual(["Knit 50 rows even."]);
    expect(backEven && backEven.kind === "block" ? backEven.stitchCount : 0).toBeGreaterThan(0);
    const backNeck = unsplit.displayRows.find(
      (row) => row.kind === "section" && row.title === "BACK NECKLINE & SHOULDERS",
    );
    const backNeckIndex = unsplit.displayRows.indexOf(backNeck!);
    const backNeckRc = unsplit.displayRows.slice(backNeckIndex + 1).find((row) => row.kind === "block" && row.rc);
    expect(backNeckRc && backNeckRc.kind === "block" ? backNeckRc.rc : "").toBe("RC: 066");
    expectSharedWording(unsplit.displayRows, "back");
    expectSharedWording(unsplit.frontDisplayRows, "front");
    expect(armholeText(unsplit.frontDisplayRows)).toMatch(/Knit \d+ rows even\./);
    const sleeveCapTip = unsplit.sleeveDisplayRows.find(
      (row) => row.kind === "block" && row.tipId === "set-in-sleeve-cap",
    );
    expect(sleeveCapTip && sleeveCapTip.kind === "block" ? sleeveCapTip.tipHtml : "").toContain(
      "For each shaping bind-off, bind off at the carriage edge, then knit across.",
    );
    expect(textOf(sectionRows(unsplit.sleeveDisplayRows, "SLEEVE CAP"))).not.toContain("stitches remain");

    expect(split.centerSeams?.applied).toBe(true);
    expect(split.centerSeams?.splitBack).toBe(true);
    expectSharedWording(split.displayRows, "back");
    expectSharedWording(split.frontDisplayRows, "front");
    const leftArmhole = armholeText(split.displayRows);
    expect(leftArmhole).toContain("Bind off 12 stitches at the armhole edge.");
    expect(leftArmhole).toContain(
      "After the row-counter reset, the carriage is on the left. Work the first armhole bind-off with the carriage on the left.",
    );
    expect(leftArmhole).toContain("The carriage is at the armhole edge before this bind-off. Knit across.");
    expect(leftArmhole).toMatch(/Decrease 1 stitch at the armhole edge every other row, \d+ times \(RC:/);
    expect(textOf(split.displayRows)).toContain(SET_IN_RIGHT_BACK_REVERSE_TITLE);
    expect(textOf(split.displayRows)).toContain(
      "After the row-counter reset, the carriage is on the right. Bind off the armhole edge with the carriage on the right.",
    );
    expect(textOf(split.displayRows)).toContain("Swap Left and Right.");
    const frontArmhole = armholeText(split.frontDisplayRows);
    expect(frontArmhole).toContain("at the armhole edge");
    expect(frontArmhole).toContain("The carriage is at the armhole edge before this bind-off. Knit across.");
    expect(frontArmhole).toMatch(/Knit \d+ rows even\./);
    const frontScreen = renderPatternDisplayRowsHtml(split.frontDisplayRows, { pieceSectionId: "front" });
    const frontPrint = renderSleevelessPrintPieceHtml(split.frontDisplayRows, "", "front");
    expect(frontScreen).toContain("Use the checklist below for row-by-row neckline and shoulder shaping.");
    expect(frontPrint).toContain("Use the checklist below for row-by-row neckline and shoulder shaping.");
    expect(frontPrint).not.toContain("COR means carriage on the right.");
  });
});

describe("set-in sleeve saved patterns, print, and membership", () => {
  it("classifies saved projects separately from sleeveless and drop shoulder", () => {
    const setIn = savedProject("set-in-sleeve");
    const drop = savedProject("drop-shoulder");
    const sleeveless = savedProject("sleeveless");
    expect(resolvePatternSystemFromProject(setIn)).toBe("set-in-sleeve");
    expect(resolvePatternSystemFromProject(drop)).toBe("drop-shoulder");
    expect(resolvePatternSystemFromProject(sleeveless)).toBe("sleeveless");
    expect(patternSystemDisplayName("set-in-sleeve")).toBe("Set-In Sleeve");
    expect(getOpenPatternHrefForProject(setIn)).toBe("/patterns/set-in-sleeve/pattern/");
    expect(getOpenPatternHrefForProject(drop)).toBe("/patterns/drop-shoulder/pattern/");
    expect(getOpenPatternHrefForProject(sleeveless)).not.toContain("set-in-sleeve");
    const style = setIn.pattern?.style as Record<string, unknown>;
    expect(style.sleeveDirection).toBe(SET_IN_SLEEVE_DIRECTION);
    expect(style.construction).toBe(SET_IN_SLEEVE_CONSTRUCTION);
  });

  it("keeps Set-In Sleeve off the patterns page and prints from the pattern workspace", () => {
    const catalog = readFileSync("src/pages/patterns/index.astro", "utf8");
    expect(catalog).not.toContain("title: 'Set-In Sleeve Sweater'");
    expect(catalog).not.toContain("/patterns/set-in-sleeve/sample/");
    expect(catalog).toContain("const comingSoonPatterns");
    const patternPage = readFileSync("src/pages/patterns/set-in-sleeve/pattern/index.astro", "utf8");
    expect(patternPage).toContain("thumbnailSrc={SET_IN_SLEEVE_PATTERN_LANDING_IMAGE_SRC}");
    expect(patternPage).toContain("thumbnailWidth={1536}");
    expect(patternPage).toContain("thumbnailHeight={1024}");
    expect(patternPage).not.toContain("drop_shoulder.webp");
    expect(patternPage).toContain('data-express-construction="set-in-sleeve"');
    expect(patternPage).toContain("data-pattern-print-skip-modal");
    expect(patternPage).toContain("PatternPrintFooter");
    expect(SET_IN_SLEEVE_PATTERN_LANDING_PATH).toBe("/patterns/set-in-sleeve");
    expect(SET_IN_SLEEVE_PATTERN_LANDING_CANONICAL_URL).toBe(
      "https://knititnow.com/patterns/set-in-sleeve",
    );
    expect(SET_IN_SLEEVE_PATTERN_PRINT_ORIGIN_URL).toBe("KnitItNow.com/patterns/set-in-sleeve");
    expect(patternPage).toContain(
      "footerBottomLeftExtra={` · ${SET_IN_SLEEVE_PATTERN_PRINT_ORIGIN_URL}`}",
    );
    expect(patternPage).toContain("printOriginUrl={SET_IN_SLEEVE_PATTERN_PRINT_ORIGIN_URL}");
    expect(patternPage).not.toContain("KnitItNow.com/set-in-sleeve");
    expect(readFileSync("src/pages/patterns/set-in-sleeve/builder.astro", "utf8")).toContain(
      'data-express-review-href="/patterns/set-in-sleeve/pattern/?generated=1"',
    );
    expect(catalog).not.toContain("'/images/patterns/set-in.png'");
    expect(catalog).not.toContain("set-in.webp");
    expect(catalog).toContain("'/images/patterns/raglan.webp'");
    const landing = readFileSync("src/lib/patterns/setInSleevePatternLanding.ts", "utf8");
    expect(landing).toContain("/images/patterns/set-in.webp");
    expect(landing).not.toContain("/images/patterns/set-in.png");
    expect(readFileSync("src/pages/patterns/set-in-sleeve/index.astro", "utf8")).toContain(
      "SET_IN_SLEEVE_PATTERN_BUILDER_LANDING",
    );
  });

  it("follows membership access and does not treat a free claim as create access", () => {
    const member: SleevelessUserAccess = {
      loggedIn: true,
      memberId: "ms_member",
      activePlanIds: [MEMBERSHIPS.membership.memberstackPlanId],
      hasSystemAccess: true,
    };
    const loggedOut: SleevelessUserAccess = {
      loggedIn: false,
      hasSystemAccess: false,
    };
    expect(
      resolvePatternSystemAccess({
        activePlanIds: member.activePlanIds ?? [],
        patternSystemId: "set-in-sleeve",
      }).hasSystemAccess,
    ).toBe(true);
    expect(canCreatePatternForSystem(member, "set-in-sleeve")).toBe(true);
    expect(canEditPatternSettingsForSystem(member, "set-in-sleeve")).toBe(true);
    expect(hasPatternSystemAccess(loggedOut, "set-in-sleeve")).toBe(false);
    expect(canCreatePatternForSystem(loggedOut, "set-in-sleeve")).toBe(false);
    expect(
      resolvePatternSystemAccess({
        activePlanIds: [],
        patternSystemId: "set-in-sleeve",
        sleevelessUnlockedViaJson: true,
      }).hasSystemAccess,
    ).toBe(false);
  });
});

describe("existing sleeveless and drop-shoulder generation", () => {
  it("leaves sleeveless armhole wording unchanged when set-in mode is off", () => {
    const data = pattern({});
    const style = { ...(data.style as Record<string, unknown>) };
    delete style.construction;
    delete style.constructionAuthored;
    delete style.sleeveDirection;
    const sleeveless = generateSleevelessBackPattern({ ...data, style });
    const back = textOf(sleeveless.displayRows);
    expect(sleeveless.setInArmholePlan).toBeUndefined();
    expect(back).toMatch(/armhole/i);
    expect(back).not.toContain("Sleeve-cap height");
  });

  it("still generates a drop-shoulder pattern from drop-shoulder construction", () => {
    const data = pattern({});
    data.style = withDropShoulderConstructionAuthored(
      { ...(data.style as Record<string, unknown>) },
      "long",
    );
    const result = generateDropShoulderPattern(data);
    expect(result.isDropShoulder).toBe(true);
    expect((result as { isSetInSleeve?: boolean }).isSetInSleeve).not.toBe(true);
  });
});

function sectionPlainText(
  rows: ReturnType<typeof generateSetInSleevePattern>["displayRows"],
  title: string,
): string {
  let inSection = false;
  const parts: string[] = [];
  for (const row of rows) {
    if (row.kind === "section" && row.title === title) {
      inSection = true;
      continue;
    }
    if (inSection && row.kind === "section") break;
    if (inSection && row.kind === "block") {
      const paras = row.trustedParagraphs ?? row.paragraphs ?? [];
      parts.push(...paras);
    }
  }
  return parts.join("\n").replace(/<[^>]+>/g, "");
}

function backNeckSummaryPlainText(result: ReturnType<typeof generateSetInSleevePattern>): string {
  return sectionPlainText(result.displayRows, "BACK NECKLINE & SHOULDERS");
}

function frontNeckSummaryPlainText(result: ReturnType<typeof generateSetInSleevePattern>): string {
  return sectionPlainText(result.frontDisplayRows, "FRONT NECKLINE & SHOULDERS");
}

function stripTags(html: string): string {
  return html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
}

function backChecklistHtml(result: ReturnType<typeof generateSetInSleevePattern>): string {
  const chart = result.neckShoulderShapingChart;
  if (!chart) return "";
  const rcStart = armholeLocalRcActiveShoulderChecklistStart(chart, result.debug.armholeStartRow, {
    includeCenterNecklineSetupRow: true,
  });
  return renderNeckShoulderShapingChartTableOnlyHtml(chart, "ns-shaping-chart-back", "", {
    activeSideOnly: true,
    activeSideRcStart: rcStart,
    includeCenterNecklineSetupRow: true,
    hideCenterNecklineSetupRow: true,
    tableHeading: "First Shoulder Checklist",
    collapsibleDefaultOpen: false,
    resetRowCounterForSecondShoulder: true,
    finishHeldNecklineAfterSecondShoulder: true,
    shoulderStartingSetup: true,
  });
}

function firstChecklistCounter(html: string, marker: string): { rc: string; side: string } {
  const start = html.indexOf(marker);
  expect(start).toBeGreaterThanOrEqual(0);
  const match = html
    .slice(start)
    .match(
      /ns-shaping-chart__row-counter-number">([^<]+)<\/span>(?:\s*<span class="ns-shaping-chart__row-counter-side">\(([^)]+)\)<\/span>)?/,
    );
  expect(match?.[1]).toBeTruthy();
  const rc = match![1].split(/\u2013|-/)[0] ?? "";
  return { rc, side: match?.[2] ?? "" };
}

describe("set-in back neckline and shoulder checklist", () => {
  it("shows each shoulder's starting count on the diagram and both checklists", () => {
    const size1 = (missesSizes as ChartRow[]).find((row) => row.size === 1);
    const result = generateSetInSleevePattern(
      pattern({ row: size1, stitchesPerInch: 7, rowsPerInch: 11 }),
    );
    const chart = result.neckShoulderShapingChart!;
    const start = activeShoulderStartingStitchCount(chart, "right");
    const secondStart = activeShoulderStartingStitchCount(chart, "left");
    expect(start).toBe(32);
    expect(secondStart).toBe(32);
    const rows = buildActiveSideInstructionTableRows(chart, result.debug.backNecklineStartLocalRC ?? 0, {
      includeCenterNecklineSetupRow: true,
    }).filter((row) => row.edge === "Shoulder" || row.edge === "Neck");
    expect(rows[0]).toMatchObject({
      rc: 66,
      edge: "Neck",
      action: "Hold 2 sts",
      stitchesRemaining: 30,
      holdSequence: SET_IN_HOLD_KNIT_SEQUENCE,
    });
    expect(rows.find((row) => row.edge === "Shoulder")).toMatchObject({
      rc: 67,
      action: "Hold 4 sts",
      stitchesRemaining: 26,
      holdSequence: SET_IN_HOLD_BACK_SEQUENCE,
    });

    const setup = "RC 066 · Start with 32 stitches in work.";
    const html = backChecklistHtml(result);
    const firstSetup = html.indexOf(setup);
    const secondSetup = html.indexOf(setup, firstSetup + setup.length);
    expect(firstSetup).toBeGreaterThan(-1);
    expect(secondSetup).toBeGreaterThan(firstSetup);
    const firstChecklist = html.slice(firstSetup, secondSetup);
    expect(firstChecklist.indexOf(setup)).toBeLessThan(firstChecklist.indexOf("Hold 4 sts"));
    expect(firstChecklist).toContain(">30<");
    expect(html).toContain("return the 32 held stitches for the second shoulder to working position");
    expect(html).not.toContain("return the 28 held stitches");

    const print = renderSleevelessPrintPieceHtml(result.displayRows, "", "back");
    expect(print).toContain("Use the checklist below for row-by-row neckline and shoulder shaping.");
    expect(print).not.toContain("RC 066 · Start with 32 stitches in work.");
    expect(print).not.toContain("COR means carriage on the right.");
    expect(html.match(/RC 066 · Start with 32 stitches in work\./g)?.length).toBe(2);
    expect(html).toContain("return the 32 held stitches for the second shoulder to working position");
    expect(html).not.toContain("return the 28 held stitches");

    const map = buildSleevelessRoundNeckBackShapingMapData(result.backNeckShoulderTimeline, {
      firstArmholeRc: result.debug.armholeStartRow,
    });
    const svg = renderShapingMapSvg(
      { ...map!, startingSpan: { stitches: start, label: `Start with ${start} sts` } },
      { mirror: true },
    );
    expect(svg).toContain(">Start with 32 sts<");
    expect(map!.paths.find((path) => path.id === "shoulder")!.steps.map((step) => step.stitches)).toEqual(
      rows.filter((row) => row.edge === "Shoulder").map((row) => Number(/(\d+)/.exec(row.action)?.[1] ?? 0)),
    );

    const other = generateSetInSleevePattern(pattern({ row: MISSES_7 }));
    const otherChart = other.neckShoulderShapingChart!;
    const otherStart = activeShoulderStartingStitchCount(otherChart, "right");
    const otherRcStart = armholeLocalRcActiveShoulderChecklistStart(otherChart, other.debug.armholeStartRow, {
      includeCenterNecklineSetupRow: true,
    });
    const otherFirst = buildActiveSideInstructionTableRows(otherChart, otherRcStart, {
      includeCenterNecklineSetupRow: true,
    }).find((row) => row.edge === "Shoulder" || row.edge === "Neck");
    const otherHtml = backChecklistHtml(other);
    const otherSetup = `RC ${String(otherFirst?.rc ?? 0).padStart(3, "0")} · Start with ${otherStart} stitches in work.`;
    expect(otherStart).not.toBe(32);
    expect(otherFirst?.stitchesRemaining).toBeLessThan(otherStart);
    expect(otherHtml).toContain(otherSetup);
    expect(otherHtml).toContain(
      `return the ${otherStart} held stitches for the second shoulder to working position`,
    );
  });

  const cases = [
    { label: "misses 7 round", options: { row: MISSES_7, neckline: "round" as const } },
    { label: "misses 7 v-neck", options: { row: MISSES_7, neckline: "v-neck" as const } },
    {
      label: "men 4x finer gauge",
      options: { row: MEN_4X, audience: "men", stitchesPerInch: 4, rowsPerInch: 6, neckline: "round" as const },
    },
    {
      label: "plus size high row gauge",
      options: {
        row: (plusSizes as ChartRow[]).find((row) => String(row.size) === "6x"),
        audience: "plus",
        stitchesPerInch: 6,
        rowsPerInch: 8,
        neckline: "round" as const,
      },
    },
  ];

  it.each(cases)("renders both shoulder checklists for $label", ({ options }) => {
    const result = generateSetInSleevePattern(pattern(options));
    const summary = backNeckSummaryPlainText(result);
    expect(summary).toMatch(/Place center neckline needles L\d+ through R\d+ in hold/i);
    expect(summary).toMatch(/Put the Second Shoulder needles L\d+ through L\d+ into hold/i);
    expect(summary).toMatch(/Work the First Shoulder on needles R\d+ through R\d+/i);
    expect(summary).not.toMatch(/Scrap off or bind off all remaining held neckline stitches/i);
    expect(summary).toMatch(/Use the checklist below for row-by-row neckline and shoulder shaping/i);
    expect(summary).not.toMatch(/Put needles L\d+ through R\d+ into hold/i);
    expect(summary).not.toMatch(/right shoulder|left shoulder|Stage [123]/i);
    const backLabel = `RC:${String(Math.max(0, Math.floor(result.debug.backNecklineStartLocalRC ?? 0))).padStart(3, "0")}`;
    const introOptions = {
      localStartRcLabel: backLabel,
      centerBindOffStitches: centerBindOffStitchesFromNeckShoulderChart(result.neckShoulderShapingChart),
      chart: result.neckShoulderShapingChart,
      omitRepeatedNecklineSetup: true,
    };
    const backIntro = stripTags(
      renderActiveShoulderChartIntroHtml({
        ...introOptions,
        wrapperClass: "pattern-shaping-intro",
        layout: "labeled",
        includeWorkflowSteps: true,
      }),
    );
    const backPrint = stripTags(
      renderActiveShoulderChartIntroHtml({
        ...introOptions,
        wrapperClass: "print-chart-intro",
        layout: "compact",
      }),
    );
    for (const intro of [backIntro, backPrint]) {
      expect(intro).toContain("First Shoulder");
      expect(intro).toContain("Second Shoulder");
      expect(intro).toContain("neck edge");
      expect(intro).toContain("shoulder edge");
      expect(intro).toMatch(/Knit until the armhole row counter reads RC: \d{3}/);
      expect(intro).not.toMatch(/right shoulder|left shoulder|Stage [123]|three stages/i);
      expect(intro).not.toMatch(/place the center \d+ neckline stitches in hold/i);
    }
    expect(result.displayRows.some((row) => row.kind === "neckShoulderChartTableMount")).toBe(true);
    expect(result.neckShoulderChartUsesLiveRows).toBe(true);

    const html = backChecklistHtml(result);
    expect(html).toContain("First Shoulder Checklist");
    expect(html).toContain("Second Shoulder Checklist");
    expect(html).toContain("Show Completed Rows");
    expect(html).toContain("Reset Checklist");
    expect(html).toContain("Done");
    expect(html).toContain(">RC");
    expect(html).not.toMatch(/ns-shaping-chart__row-counter-number">RC/);
    expect(html).toContain("Action");
    expect(html).toContain("Edge");
    expect(html).toContain("Sts at Start");
    expect(html).toContain('type="checkbox"');
    expect(html).toContain("ns-shaping-chart--second-shoulder");
    expect(html).toContain("data-second-shoulder-content");
    const secondHeading = html.indexOf("Second Shoulder Checklist");
    const finishSentence = html.match(
      /Scrap off or bind off all \d+ held neckline stitches \(\d+ center stitch(?:es)? and \d+ at each neck edge\)\./,
    )?.[0];
    const finish = finishSentence ? html.indexOf(finishSentence) : -1;
    expect(secondHeading).toBeGreaterThanOrEqual(0);
    expect(finish).toBeGreaterThan(secondHeading);
    expect(html.slice(0, secondHeading)).not.toContain(finishSentence ?? "held neckline stitches");
    expect(html).not.toMatch(/right shoulder|left shoulder|Stage [123]/i);

    const rows = buildActiveSideInstructionTableRows(result.neckShoulderShapingChart!, 0, {
      includeCenterNecklineSetupRow: true,
      hideCenterNecklineSetupRow: true,
    });
    expect(rows.some((row) => row.edge === "Neck" && /Hold|Decrease|Bind off/.test(row.action))).toBe(true);
    expect(rows.some((row) => row.edge === "Shoulder" && /^Hold \d+/.test(row.action))).toBe(true);
  });

  it("keeps checklist neckline and shoulder rows on the timeline rows", () => {
    for (const { options } of cases) {
      const result = generateSetInSleevePattern(pattern(options));
      const armholeStart = result.debug.armholeStartRow ?? 0;
      const timeline = result.neckShoulderShapingChart?.timeline ?? [];
      const rcStart = armholeLocalRcActiveShoulderChecklistStart(
        result.neckShoulderShapingChart!,
        armholeStart,
        { includeCenterNecklineSetupRow: true },
      );
      const rows = buildActiveSideInstructionTableRows(result.neckShoulderShapingChart!, rcStart, {
        includeCenterNecklineSetupRow: true,
      }).filter((row) => row.edge === "Neck" || row.edge === "Shoulder");
      const expected: { rc: number; edge: "Neck" | "Shoulder" }[] = [];
      for (const entry of timeline) {
        for (const event of entry.events) {
          if (event.side !== "right" || event.amount <= 0) continue;
          if (event.edge === "inner") expected.push({ rc: entry.row - armholeStart, edge: "Neck" });
          else if (event.edge === "outer" && event.kind !== "decrease") {
            expected.push({ rc: entry.row - armholeStart, edge: "Shoulder" });
          }
        }
      }
      expect(expected.length).toBeGreaterThan(0);
      const actual = rows.map((row) => `${row.edge}@${row.rc}`);
      for (const event of expected) {
        expect(actual).toContain(`${event.edge}@${event.rc}`);
      }
      const lastTimelineRc = Math.max(...timeline.map((entry) => entry.row - armholeStart));
      for (const row of rows) {
        expect(row.rc).toBeLessThanOrEqual(lastTimelineRc);
      }
    }
  });

  it("tells the knitter to reset the row counter to the second shoulder's first row", () => {
    const startRcs = cases.map(({ options }) => {
      const result = generateSetInSleevePattern(pattern(options));
      const html = backChecklistHtml(result);
      const first = firstChecklistCounter(html, "First Shoulder Checklist");
      const second = firstChecklistCounter(html, "ns-shaping-chart--second-shoulder");
      expect(second.rc).toBe(first.rc);
      expect(second.side).not.toBe(first.side);
      expect(html).toContain(
        `Set the row counter to RC: ${second.rc} before beginning the Second Shoulder.`,
      );
      expect(html).toContain("cut yarn and return the");
      expect(html).toContain("held stitches for the second shoulder to working position");
      expect(html).toContain(
        "neckline shaping remains on the neck edge and shoulder shaping remains on the shoulder edge",
      );
      expect(html).toContain("Follow the second shoulder checklist below.");
      return second.rc;
    });
    expect(new Set(startRcs).size).toBeGreaterThan(1);
  });

  it("leaves the sleeveless transition without a row-counter reset", () => {
    const data = pattern({});
    const style = { ...(data.style as Record<string, unknown>) };
    delete style.construction;
    delete style.constructionAuthored;
    delete style.sleeveDirection;
    const sleeveless = generateSleevelessBackPattern({ ...data, style });
    const html = renderNeckShoulderShapingChartTableOnlyHtml(
      sleeveless.neckShoulderShapingChart!,
      "ns-shaping-chart-back",
      "",
      {
        activeSideOnly: true,
        includeCenterNecklineSetupRow: true,
        hideCenterNecklineSetupRow: true,
        tableHeading: "First Shoulder Checklist",
      },
    );
    expect(html).toContain("cut yarn and return the");
    expect(html).not.toContain("Set the row counter");
  });

  it("keeps the sleeveless back summary on separate center and shoulder ranges", () => {
    const data = pattern({});
    const style = { ...(data.style as Record<string, unknown>) };
    delete style.construction;
    delete style.constructionAuthored;
    delete style.sleeveDirection;
    const sleeveless = generateSleevelessBackPattern({ ...data, style });
    const summary = backNeckSummaryPlainText(sleeveless);
    expect(summary).toMatch(/Put the Second Shoulder needles L\d+ through L\d+ into hold/i);
    expect(summary).toMatch(/Work the First Shoulder on needles R\d+ through R\d+/i);
    expect(summary).not.toMatch(/Put needles L\d+ through R\d+ into hold/i);
  });

  it("connects the shared checklist renderer on the set-in pattern page", () => {
    const source = readFileSync("src/scripts/sleevelessPatternPageShared.ts", "utf8");
    const setIn = source.slice(
      source.indexOf("async function renderSetInSleeveMount"),
      source.indexOf("async function renderMount"),
    );
    expect(setIn).not.toContain("sg-overview");
    expect(setIn).not.toContain('"Overview"');
    expect(setIn).toContain('wrapPatternSection("sg-back", centerSeamApplied ? "BACK HALVES" : "BACK"');
    expect(setIn).toContain('mount.querySelector("#sg-neck-shoulder-chart-table-back")');
    expect(setIn).toContain("renderNeckShoulderShapingChartTableOnlyHtml");
    expect(setIn).toContain('tableHeading: "First Shoulder Checklist"');
    expect(setIn).toContain("renderSetInCenterSeamNeckChartHtml");
    expect(setIn).toContain("data-set-in-neck-chart");
    expect(setIn).toContain("window.kbmNeckShoulderChartPrintContext");
    expect(setIn).toContain("bindSecondShoulderChecklistToggles(mount)");
    expect(setIn).toContain("initChartProgressTracking");
    expect(setIn).toContain('mount.querySelector("#sg-neck-shoulder-chart-table-front")');
    expect(setIn).toContain("renderSleevelessPatternTabFrontChartTableHtml");
    expect(setIn).toContain("buildSleevelessRoundNeckShapingMapData");
    expect(setIn).toContain("buildSleevelessRoundNeckBackShapingMapData");
    expect(setIn).toContain("shapingMapData: backShapingMapData");
    expect(setIn).toContain("shapingMapNote: frontShapingMapNote");
    expect(setIn).toContain("front-neckline-shoulder-chart-print-btn");
    expect(setIn).toContain("resetRowCounterForSecondShoulder: true");
    expect(setIn).toMatch(/false,\s+true,\s+true,\s+setInBackNeckHelpCard/);
    expect(setIn).toContain("const frontHelpCardHtml = setInFrontNeckHelpCard;");
    expect(source).toContain("omitRepeatedNecklineSetup");
    const printCss = readFileSync("src/styles/ns-shaping-chart.css", "utf8");
    expect(printCss).toContain(".ns-shaping-chart__tabpanel[hidden]");
    expect(printCss).toContain(".ns-shaping-chart--second-shoulder[hidden]");
    expect(printCss).toContain("display: none !important;");
    expect(printCss).toContain("display: block !important;");
  });
});

describe("set-in front neckline and shoulder checklist", () => {
  const cases = [
    { label: "misses 7 round", options: { row: MISSES_7, neckline: "round" as const } },
    { label: "misses 7 v-neck", options: { row: MISSES_7, neckline: "v-neck" as const } },
    {
      label: "men 4x finer gauge",
      options: { row: MEN_4X, audience: "men", stitchesPerInch: 4, rowsPerInch: 6, neckline: "round" as const },
    },
    {
      label: "plus 6x high row gauge",
      options: {
        row: (plusSizes as ChartRow[]).find((row) => String(row.size) === "6x"),
        audience: "plus",
        stitchesPerInch: 6,
        rowsPerInch: 8,
        neckline: "v-neck" as const,
      },
    },
  ];

  it.each(cases)("renders the shared front checklist for $label", ({ options }) => {
    const result = generateSetInSleevePattern(pattern(options));
    expect(result.frontDisplayRows.some((row) => row.kind === "section" && row.title === "FRONT NECKLINE & SHOULDERS")).toBe(true);
    expect(result.frontDisplayRows.some((row) => row.kind === "neckShoulderChartTableMount")).toBe(true);
    expect(result.frontNeckShoulderChartUsesLiveRows).toBe(true);
    const html = renderSleevelessPatternTabFrontChartTableHtml(result, {
      relocateIntro: options.neckline === "round",
      resetRowCounterForSecondShoulder: true,
      finishHeldNecklineAfterSecondShoulder: options.neckline === "round",
    });
    expect(html).toContain("Show Completed Rows");
    expect(html).toContain("Reset Checklist");
    expect(html).toContain("Done");
    expect(html).toContain(">RC");
    expect(html).not.toMatch(/ns-shaping-chart__row-counter-number">RC/);
    expect(html).toContain("Action");
    expect(html).toContain("Edge");
    expect(html).toContain("Sts at Start");
    expect(html).toContain('type="checkbox"');
    const map = buildSleevelessRoundNeckShapingMapData(result.frontNeckShoulderTimeline, {
      firstArmholeRc: result.debug.armholeStartRow,
    });
    const frontSummary = frontNeckSummaryPlainText(result);
    if (options.neckline === "round") {
      expect(frontSummary).toMatch(/Remove center neckline needles L\d+ through R\d+ from work|Place center neckline needles L\d+ through R\d+ in hold/i);
      expect(frontSummary).toMatch(/Put the Second Shoulder needles L\d+ through L\d+ into hold/i);
      expect(frontSummary).toMatch(/Work the First Shoulder on needles R\d+ through R\d+/i);
      expect(frontSummary).not.toMatch(/right shoulder|left shoulder|Stage [123]/i);
      const frontPage = stripTags(renderSleevelessFrontChartIntroHtml(result, "page"));
      const frontPrint = stripTags(renderSleevelessFrontChartIntroHtml(result, "print"));
      for (const intro of [frontPage, frontPrint]) {
        expect(intro).toContain("First Shoulder");
        expect(intro).toContain("Second Shoulder");
        expect(intro).toContain("neck edge");
        expect(intro).toContain("shoulder edge");
        expect(intro).not.toMatch(/right shoulder|left shoulder|Stage [123]|First Side|Second Side/i);
        expect(intro).not.toMatch(/removing the center \d+ neckline stitches/i);
      }
      expect(html).toContain("First Shoulder Checklist");
      expect(html).toContain("Second Shoulder Checklist");
      expect(html).toContain("ns-shaping-chart--second-shoulder");
      const secondHeading = html.indexOf("Second Shoulder Checklist");
      const finish = html.indexOf("Scrap off or bind off all remaining held neckline stitches.");
      expect(finish).toBeGreaterThan(secondHeading);
      expect(frontSummary).not.toMatch(/Scrap off or bind off all remaining held neckline stitches/i);
      const first = firstChecklistCounter(html, "First Shoulder Checklist");
      const second = firstChecklistCounter(html, "ns-shaping-chart--second-shoulder");
      expect(second.rc).toBe(first.rc);
      expect(second.side).not.toBe(first.side);
      expect(html).toContain(
        `Set the row counter to RC: ${second.rc} before beginning the Second Shoulder.`,
      );
      expect(html).toContain("cut yarn and return the");
      expect(html).toContain(
        "neckline shaping remains on the neck edge and shoulder shaping remains on the shoulder edge",
      );
      expect(map).not.toBeNull();
    } else {
      expect(html).toContain("First Side");
      expect(html).toContain("Second Side");
      expect(html).toContain('data-ns-shoulder-panel="first"');
      expect(html).toContain('data-ns-shoulder-panel="second"');
      const first = firstChecklistCounter(html, 'data-ns-shoulder-panel="first"');
      const second = firstChecklistCounter(html, 'data-ns-shoulder-panel="second"');
      expect(second.rc).toBe(first.rc);
      expect(html).toContain(`Set the row counter to RC: ${second.rc} before beginning the Second Side.`);
      expect(html).toContain(
        "Neckline shaping remains at the neck edge and shoulder shaping remains at the shoulder edge.",
      );
      const secondPanel = html.slice(html.indexOf('data-ns-shoulder-panel="second"'));
      expect(secondPanel).not.toContain("cut yarn");
      expect(map).toBeNull();
      expect(frontSummary).not.toMatch(/First Shoulder|Second Shoulder|right shoulder|left shoulder|Stage [123]/i);
      const vPage = stripTags(renderSleevelessFrontChartIntroHtml(result, "page"));
      const vPrint = stripTags(renderSleevelessFrontChartIntroHtml(result, "print"));
      for (const intro of [vPage, vPrint]) {
        expect(intro).toContain("First Side");
        expect(intro).toContain("Second Side");
        expect(intro).toContain("neck edge");
        expect(intro).toMatch(/At RC: \d{3},/);
        expect(intro).not.toMatch(/At RC \d{3},/);
        expect(intro).not.toMatch(/First Shoulder|Second Shoulder|right shoulder|left shoulder|Stage [123]/i);
      }
    }
    const rows = buildActiveSideInstructionTableRows(result.frontNeckShoulderShapingChart, 0, {
      includeCenterNecklineSetupRow: true,
    });
    expect(rows.some((row) => row.edge === "Neck")).toBe(true);
    expect(rows.some((row) => row.edge === "Shoulder" || row.edge === "Armhole")).toBe(true);
  });
});

describe("set-in learning resources", () => {
  function tipCount(
    rows: ReadonlyArray<{ kind: string; tipId?: string }>,
    tipId: string,
  ): number {
    return rows.filter((row) => row.kind === "block" && row.tipId === tipId).length;
  }

  function armholeBindOffHosts(rows: ReturnType<typeof generateSetInSleevePattern>["displayRows"]) {
    let inArmhole = false;
    const hosts: typeof rows = [];
    for (const row of rows) {
      if (row.kind === "section" && row.title === "ARMHOLE") {
        inArmhole = true;
        continue;
      }
      if (inArmhole && row.kind === "section") break;
      if (inArmhole && row.kind === "block" && row.tipId === SET_IN_BACK_ARMHOLE_BIND_OFF_TIP_ID) {
        hosts.push(row);
      }
    }
    return hosts;
  }

  const variations = [
    { label: "misses round pullover", options: { row: MISSES_7, neckline: "round" as const, garmentStyle: "pullover" as const } },
    { label: "misses round cardigan", options: { row: MISSES_7, neckline: "round" as const, garmentStyle: "cardigan" as const } },
    { label: "misses v-neck pullover", options: { row: MISSES_7, neckline: "v-neck" as const, garmentStyle: "pullover" as const } },
    { label: "misses v-neck cardigan", options: { row: MISSES_7, neckline: "v-neck" as const, garmentStyle: "cardigan" as const } },
    { label: "men round pullover", options: { row: MEN_4X, audience: "men", neckline: "round" as const, garmentStyle: "pullover" as const } },
    { label: "men round cardigan", options: { row: MEN_4X, audience: "men", neckline: "round" as const, garmentStyle: "cardigan" as const } },
    { label: "men v-neck pullover", options: { row: MEN_4X, audience: "men", neckline: "v-neck" as const, garmentStyle: "pullover" as const } },
    { label: "men v-neck cardigan", options: { row: MEN_4X, audience: "men", neckline: "v-neck" as const, garmentStyle: "cardigan" as const } },
  ];

  it.each(variations)("places the bind-off tip once on the back armhole for $label", ({ options }) => {
    const result = generateSetInSleevePattern(pattern(options));
    const hosts = armholeBindOffHosts(result.displayRows);
    expect(hosts).toHaveLength(1);
    expect(hosts[0]?.paragraphs?.[0]).toMatch(/\bbind off\b/i);
    expect(tipCount(result.displayRows, SET_IN_BACK_ARMHOLE_BIND_OFF_TIP_ID)).toBe(1);
    expect(tipCount(result.frontDisplayRows, SET_IN_BACK_ARMHOLE_BIND_OFF_TIP_ID)).toBe(0);
    expect(tipCount(result.sleeveDisplayRows, SET_IN_BACK_ARMHOLE_BIND_OFF_TIP_ID)).toBe(0);
    expect(tipCount(result.displayRows, ROUND_BACK_NECKLINE_SHAPING_VIDEO_TIP_ID)).toBe(1);
    expect(tipCount(result.frontDisplayRows, ROUND_BACK_NECKLINE_SHAPING_VIDEO_TIP_ID)).toBe(0);

    const backHtml = renderPatternDisplayRowsHtml(result.displayRows, { pieceSectionId: "back" });
    const printHtml = renderSleevelessPrintPieceHtml(result.displayRows, "", "back");
    expect(backHtml).toContain(`data-tip-id="${SET_IN_BACK_ARMHOLE_BIND_OFF_TIP_ID}"`);
    expect(backHtml).toContain('data-content-id="5002"');
    expect(printHtml).toContain("Bind Off Trick");
    expect(printHtml).toContain("optional transfer trick");
    expect(printHtml).toContain('class="pattern-finishing-video-help pattern-help-link no-print"');
    expect(printHtml).toContain("<details open ");
    const frontHtml = renderPatternDisplayRowsHtml(result.frontDisplayRows, { pieceSectionId: "front" });
    expect(backHtml).not.toContain(`data-glossary-id="${EWRAP_CAST_ON_GLOSSARY_ID}"`);
    expect(frontHtml).toContain(`data-glossary-id="${EWRAP_CAST_ON_GLOSSARY_ID}"`);
    expect(backHtml).toContain(`data-glossary-id="${LIFELINE_GLOSSARY_ID}"`);
    expect(backHtml).not.toContain("hold stitches or use short-row shaping");
  });

  it.each(variations)("keeps one orientation card on the front for $label", ({ label, options }) => {
    const result = generateSetInSleevePattern(pattern(options));
    expect(tipCount(result.frontDisplayRows, SET_IN_NECKLINE_ORIENTATION_TIP_ID), label).toBe(1);
    const html = renderPatternDisplayRowsHtml(result.frontDisplayRows, { pieceSectionId: "front" });
    expect(html).toContain("Understanding Left, Right & Diagram Orientation");
    expect(html).toContain(`data-tip-id="${SET_IN_NECKLINE_ORIENTATION_TIP_ID}"`);
  });

  it("does not add the orientation card to a sleeveless V-neck pullover", () => {
    const sleeveless = generateSleevelessBackPattern(
      pattern({ row: MISSES_7, neckline: "v-neck", garmentStyle: "pullover" }),
    );
    expect(tipCount(sleeveless.frontDisplayRows, SET_IN_NECKLINE_ORIENTATION_TIP_ID)).toBe(0);
  });
});

describe("set-in sleeve center seams", () => {
  function withCenterSeams(data: Record<string, unknown>): Record<string, unknown> {
    return { ...data, style: { ...(data.style as object), centerSeams: true } };
  }

  function castOnNumbers(rows: ReadonlyArray<{ kind: string; paragraphs?: string[] }>): number[] {
    return rows
      .flatMap((row) => row.paragraphs ?? [])
      .map((line) => line.match(/Cast on (\d+) stitches/))
      .filter((match): match is RegExpMatchArray => match !== null)
      .map((match) => Number(match[1]));
  }

  it("keeps a fitting pattern as one full back and one full front", () => {
    const result = generateSetInSleevePattern(pattern({}));
    expect(result.centerSeams).toBeUndefined();
    expect(textOf(result.displayRows)).not.toContain("LEFT BACK");
    expect(textOf(result.displayRows)).toContain("Bind off");
    expect(result.needleCapacity?.fitsAsWritten).toBe(true);
    expect(result.needleCapacity?.offerSeams).toBe(false);
  });

  it("offers seams when the body is too wide and the halves fit", () => {
    const result = generateSetInSleevePattern(pattern({ availableNeedles: 80 }));
    expect(result.needleCapacity?.shouldBlock).toBe(true);
    expect(result.needleCapacity?.offerSeams).toBe(true);
    expect(textOf(result.displayRows)).toContain("Bind off");
  });

  it("prints the left back and right front checklists from each piece", () => {
    const seamed = generateSetInSleevePattern(withCenterSeams(pattern({ availableNeedles: 80 })));
    const backMounts = seamed.displayRows.filter((row) => row.kind === "neckShoulderChartTableMount");
    const frontMounts = seamed.frontDisplayRows.filter((row) => row.kind === "neckShoulderChartTableMount");
    expect(backMounts.map((row) => (row.kind === "neckShoulderChartTableMount" ? row.chartPiece : ""))).toEqual([
      "left-back",
    ]);
    expect(frontMounts.map((row) => (row.kind === "neckShoulderChartTableMount" ? row.chartPiece : ""))).toEqual([
      "right-front",
    ]);

    const pieces = seamed.centerSeamPieces!;
    const backHtml = renderSetInCenterSeamNeckChartHtml({
      piece: "left-back",
      chart: pieces.leftBack.frontNeckShoulderShapingChart,
      armholeStartRow: pieces.leftBack.debug.armholeStartRow,
    });
    const frontHtml = renderSetInCenterSeamNeckChartHtml({
      piece: "right-front",
      chart: pieces.rightFront!.frontNeckShoulderShapingChart,
      armholeStartRow: pieces.rightFront!.debug.armholeStartRow,
    });
    const plain = (html: string) => html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ");
    const backText = plain(backHtml);
    const frontText = plain(frontHtml);
    expect(backText).toContain("Left back neckline and shoulder");
    expect(backText).toContain("Center edge");
    expect(backText).not.toContain("Center-front");
    expect(frontText).toContain("Right front neckline and shoulder");
    expect(frontText).toContain("Center edge");
    expect(frontText).not.toContain("Left back");

    const introRc = (text: string) => text.match(/When Armhole RC reaches (\d+), begin neckline shaping at the center edge/)?.[1];
    const neck = (text: string, carriage: "Left" | "Right") =>
      text.match(new RegExp(`(\\d{3}) \\(${carriage}\\) (?:Bind off(?: OR hold)?|Hold) (\\d+) sts\\b.*? Neck (\\d+)`));
    const backNeck = neck(backText, "Right");
    const frontNeck = neck(frontText, "Left");
    expect(backNeck).toBeTruthy();
    expect(frontNeck).toBeTruthy();
    expect(introRc(backText)).toBe(backNeck?.[1]);
    expect(introRc(frontText)).toBe(frontNeck?.[1]);
    expect(backNeck?.[1]).not.toBe(frontNeck?.[1]);
    const carriages = (html: string) =>
      [...html.matchAll(/row-counter-number">(\d+)<\/span>\s*<span class="ns-shaping-chart__row-counter-side">\(([^)]+)\)/g)].map(
        (match) => ({ rc: Number(match[1]), carriage: match[2] ?? "" }),
      );
    for (const row of carriages(backHtml)) {
      if (row.carriage.startsWith("Alternating")) continue;
      expect(row.carriage).toBe(row.rc % 2 === 0 ? "Left" : "Right");
    }
    for (const row of carriages(frontHtml)) {
      if (row.carriage.startsWith("Alternating")) continue;
      expect(row.carriage).toBe(row.rc % 2 === 0 ? "Right" : "Left");
    }

    function lastArmholeStitches(rows: typeof seamed.displayRows): number {
      let section = "";
      let stitches = 0;
      for (const row of rows) {
        if (row.kind === "section") {
          section = row.title;
          continue;
        }
        if (section !== "ARMHOLE" || row.kind !== "block" || row.stitchCount === undefined) continue;
        stitches = row.stitchCount;
      }
      return stitches;
    }
    const backStart = lastArmholeStitches(seamed.displayRows);
    expect(Number(backNeck?.[3])).toBe(backStart);
    const frontChart = pieces.rightFront!.frontNeckShoulderShapingChart;
    const frontRcStart = armholeLocalRcActiveShoulderChecklistStart(
      frontChart,
      pieces.rightFront!.debug.armholeStartRow,
      { includeCenterNecklineSetupRow: true },
    );
    const frontNeckRow = buildActiveSideInstructionTableRows(frontChart, frontRcStart, {
      includeCenterNecklineSetupRow: true,
      countsAtStart: true,
    }).find((row) => row.edge === "Neck");
    expect(frontNeckRow?.stitchesAtStart).toBe(Number(frontNeck?.[3]));
    expect(backHtml).toContain('class="ns-shaping-chart');
    expect(frontHtml).toContain('class="ns-shaping-chart');
  });

  it("shapes the left back neckline from the back depth when the front neck depth is overridden", () => {
    const saved = pattern({ availableNeedles: 80 });
    const fit = saved.fit as Record<string, unknown>;
    fit.cbMeasurementOverrides = { neckDepth: "5" };
    const open = generateSetInSleevePattern(saved);
    const seamed = generateSetInSleevePattern(withCenterSeams(saved));
    const pieces = seamed.centerSeamPieces!;
    expect(pieces.leftBack.debug.frontNeckDepth).toBeLessThanOrEqual(1);
    expect(pieces.rightFront!.debug.frontNeckDepth).toBeGreaterThan(1);
    expect(pieces.rightFront!.debug.frontNecklineStartLocalRC).toBe(open.debug.frontNecklineStartLocalRC);
    expect(pieces.leftBack.debug.frontNecklineStartLocalRC).not.toBe(open.debug.frontNecklineStartLocalRC);
    const backDistance = Math.abs(
      (pieces.leftBack.debug.frontNecklineStartLocalRC ?? 0) - (open.debug.backNecklineStartLocalRC ?? 0),
    );
    const frontDistance = Math.abs(
      (pieces.leftBack.debug.frontNecklineStartLocalRC ?? 0) - (open.debug.frontNecklineStartLocalRC ?? 0),
    );
    expect(backDistance).toBeLessThan(frontDistance);

    const backHtml = renderSetInCenterSeamNeckChartHtml({
      piece: "left-back",
      chart: pieces.leftBack.frontNeckShoulderShapingChart,
      armholeStartRow: pieces.leftBack.debug.armholeStartRow,
    });
    const frontHtml = renderSetInCenterSeamNeckChartHtml({
      piece: "right-front",
      chart: pieces.rightFront!.frontNeckShoulderShapingChart,
      armholeStartRow: pieces.rightFront!.debug.armholeStartRow,
    });
    const plain = (html: string) => html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ");
    const neckRc = (text: string, carriage: "Left" | "Right") =>
      text.match(new RegExp(`(\\d{3}) \\(${carriage}\\) (?:Bind off(?: OR hold)?|Hold) (\\d+) sts\\b.*? Neck`))?.[1];
    const introRc = (text: string) =>
      text.match(/When Armhole RC reaches (\d+), begin neckline shaping at the center edge/)?.[1];
    const backText = plain(backHtml);
    const frontText = plain(frontHtml);
    expect(introRc(backText)).toBe(neckRc(backText, "Right"));
    expect(introRc(frontText)).toBe(neckRc(frontText, "Left"));
    expect(neckRc(backText, "Right")).not.toBe(neckRc(frontText, "Left"));
  });

  it("names each center-seam body chart for the piece whose rows it prints", () => {
    const saved = pattern({
      bodyShape: "aline",
      neckline: "round",
      stitchesPerInch: 7,
      rowsPerInch: 11,
      availableNeedles: 150,
    });
    (saved.fit as Record<string, unknown>).cbMeasurementOverrides = { hip: "50" };
    const seamed = generateSetInSleevePattern(withCenterSeams(saved));
    const bodyChart = (rows: typeof seamed.displayRows) =>
      rows.find((row) => row.kind === "block" && (row.bodyShapingChartRows?.length ?? 0) > 0);
    const back = bodyChart(seamed.displayRows);
    const front = bodyChart(seamed.frontDisplayRows);
    expect(back?.kind).toBe("block");
    expect(front?.kind).toBe("block");
    if (back?.kind !== "block" || front?.kind !== "block") return;
    expect(back.bodyShapingChartTitle).toBe("Left back body shaping");
    expect(front.bodyShapingChartTitle).toBe("Right front body shaping");
    expect(back.bodyShapingChartId).not.toBe(front.bodyShapingChartId);
    const backHem = seamed.centerSeamPieces!.leftBack.debug.cardiganHalfLeftCastOnSts ?? 0;
    const frontHem = seamed.centerSeamPieces!.rightFront!.debug.cardiganHalfLeftCastOnSts ?? 0;
    expect(back.bodyShapingChartRows?.[0]?.stitchesRemaining).toBe(backHem);
    expect(front.bodyShapingChartRows?.[0]?.stitchesRemaining).toBe(frontHem);
    expect(back.bodyShapingChartRows?.[0]?.action).toMatch(/armhole edge/i);
    expect(front.bodyShapingChartRows?.[0]?.action).toMatch(/armhole edge/i);
    const backHtml = renderPatternDisplayRowsHtml(seamed.displayRows, { pieceSectionId: "back" });
    const frontHtml = renderPatternDisplayRowsHtml(seamed.frontDisplayRows, { pieceSectionId: "front" });
    expect(backHtml).toContain("Left back body shaping");
    expect(frontHtml).toContain("Right front body shaping");
    expect(backHtml).toContain("RC continues from the start of this piece. Do not reset the counter for this chart.");
    expect(frontHtml).toContain("RC continues from the start of this piece. Do not reset the counter for this chart.");
    expect(backHtml).toContain('class="ns-shaping-chart');
    expect(frontHtml).toContain('class="ns-shaping-chart');
  });

  it("splits a round pullover into four halves and keeps the sleeve", () => {
    const full = generateSetInSleevePattern(pattern({ availableNeedles: 80 }));
    const seamed = generateSetInSleevePattern(withCenterSeams(pattern({ availableNeedles: 80 })));
    expect(seamed.centerSeams?.applied).toBe(true);
    expect(seamed.centerSeams?.splitFront).toBe(true);
    const back = textOf(seamed.displayRows);
    const front = textOf(seamed.frontDisplayRows);
    expect(back).toContain("LEFT BACK");
    expect(back).toContain(SET_IN_RIGHT_BACK_REVERSE_TITLE);
    expect(back).not.toContain("RIGHT BACK");
    expect(front).toContain("RIGHT FRONT");
    expect(front).toContain(SET_IN_LEFT_FRONT_REVERSE_TITLE);
    expect(front).not.toContain("LEFT FRONT");
    expect(back).toContain("seam stitch");
    const rightBack = back.slice(back.indexOf(SET_IN_RIGHT_BACK_REVERSE_TITLE));
    const leftBack = back.slice(0, back.indexOf(SET_IN_RIGHT_BACK_REVERSE_TITLE));
    expect(leftBack).toContain("the left back only");
    expect(leftBack).toContain("center edge on the right");
    expect(leftBack.indexOf("BACK NECKLINE")).toBeGreaterThan(-1);
    expect(leftBack.indexOf("BACK NECKLINE")).toBeLessThan(leftBack.length);
    expect(back.indexOf("BACK NECKLINE")).toBeLessThan(back.indexOf(SET_IN_RIGHT_BACK_REVERSE_TITLE));
    expect(rightBack).not.toContain("the right back only");
    expect(rightBack).toContain("The right back uses the same stitch counts and row numbers as the left back.");
    expect(rightBack).toContain("The center seam edge goes on the left and the armhole edge goes on the right.");
    expect(rightBack).toContain("Bind off the armhole edge with the carriage on the right.");
    expect(rightBack).toContain(
      "At the start of the neckline, work the center edge with the carriage on the left, including the seam stitch. Use the same hold, bind-off, or decrease as the left back.",
    );
    expect(rightBack).toContain("Swap Left and Right.");
    expect(back).toContain("BACK NECKLINE");
    expect(back).not.toContain("FRONT NECKLINE");
    const leftFront = front.slice(front.indexOf(SET_IN_LEFT_FRONT_REVERSE_TITLE));
    const rightFront = front.slice(0, front.indexOf(SET_IN_LEFT_FRONT_REVERSE_TITLE));
    expect(front.indexOf("FRONT NECKLINE")).toBeLessThan(front.indexOf(SET_IN_LEFT_FRONT_REVERSE_TITLE));
    expect(rightFront).toContain("the right front only");
    expect(rightFront).toContain("center edge on the left");
    expect(leftFront).toContain("The left front uses the same stitch counts and row numbers as the right front.");
    expect(leftFront).toContain("The center seam edge goes on the right and the armhole edge goes on the left.");
    expect(leftFront).toContain("Bind off the armhole edge with the carriage on the left.");
    expect(leftFront).toContain(
      "At the start of the neckline, work the center edge with the carriage on the right, including the seam stitch. Use the same hold, bind-off, or decrease as the right front.",
    );
    expect(leftFront).toContain("Swap Left and Right.");
    expect(leftFront).not.toContain("Cast on");
    expect(front).not.toContain("Work the RIGHT FRONT to match");
    expect(textOf(seamed.sleeveDisplayRows)).toContain("Bind off");
    const fullHem = full.debug.hemCastOnStitches ?? 0;
    const halves = castOnNumbers(seamed.displayRows);
    expect(halves).toEqual([seamed.centerSeams?.backHem]);
    expect((seamed.centerSeams?.backHem ?? 0) + (seamed.centerSeams?.backRightHem ?? 0) - 2).toBe(fullHem);
    expect(seamed.centerSeams?.backHem).toBe(seamed.centerSeams?.backRightHem);
    const print = renderSleevelessPrintPieceHtml(seamed.displayRows, "", "back");
    expect(print).toContain("LEFT BACK");
    const finishing = sleevelessFinishingFromPattern(withCenterSeams(pattern({})), seamed.debug);
    const html = buildSleevelessFinishingStepsHtml({ ...finishing, deps: finishingDeps });
    expect(html).toContain("center-front seam");
    expect(html).toContain("center-back seam");
  });

  it("keeps cardigan fronts and splits only the back", () => {
    const full = generateSetInSleevePattern(pattern({ garmentStyle: "cardigan", availableNeedles: 80 }));
    const seamed = generateSetInSleevePattern(
      withCenterSeams(pattern({ garmentStyle: "cardigan", availableNeedles: 80 })),
    );
    expect(seamed.centerSeams?.splitFront).toBe(false);
    expect(textOf(seamed.frontDisplayRows)).toBe(textOf(full.frontDisplayRows));
    expect(textOf(seamed.displayRows)).toContain("LEFT BACK");
    expect(textOf(seamed.displayRows)).toContain(SET_IN_RIGHT_BACK_REVERSE_TITLE);
    expect(textOf(seamed.displayRows)).toContain("seam stitch");
    const finishing = sleevelessFinishingFromPattern(
      withCenterSeams(pattern({ garmentStyle: "cardigan" })),
      seamed.debug,
    );
    expect(buildSleevelessFinishingPrintListHtml(finishing)).toContain("center-back seam");
    expect(buildSleevelessFinishingPrintListHtml(finishing)).not.toContain("center-front seam");
  });

  it("checks the sleeve cap against the front plan and the split-back shoulder", () => {
    const row = (plusSizes as ChartRow[]).find((entry) => entry.size === "6x");
    expect(row).toBeDefined();
    if (!row) return;
    const seamed = generateSetInSleevePattern(
      withCenterSeams(
        pattern({
          audience: "plus",
          row,
          fit: "relaxed",
          garmentStyle: "cardigan",
          stitchesPerInch: 7,
          rowsPerInch: 11,
          availableNeedles: 200,
        }),
      ),
    );
    const edges = seamed.sleeveCap?.seam.sewingEdges;
    const planStraight = seamed.setInArmholePlan?.straightRows;
    expect(planStraight).toBeGreaterThan(0);
    expect(planStraight).toBe(88);
    expect(edges?.front.straightRows).toBe(78);
    expect(edges?.back.straightRows).toBe(78);
    expect(edges?.front.straightRows).toBeLessThan(planStraight ?? 0);
    expect(seamed.sleeveCap?.armhole.sewingStraightRows).toBe(78);
    expect(seamed.sleeveCap?.armhole.straightRows).toBe(88);
    expect(seamed.sleeveCap?.top.stitches).toBe(6);
    expect(seamed.sleeveCap?.sleeve.initialBindOffStitchesEachSide).toBe(17);
    expect(seamed.sleeveCap?.sleeve.stairStepBindOffsEachSide).toEqual([6, 6, 5]);
    expect(edges?.front.sleeveCapEdgeInches).toBe(edges?.back.sleeveCapEdgeInches);
    expect(edges?.front.withinTolerance).toBe(true);
    expect(edges?.back.withinTolerance).toBe(true);
    expect(Math.abs(seamed.sleeveCap?.seam.differenceInches ?? 1)).toBeLessThanOrEqual(0.5);
    expect(seamed.sleeveSaveBlocker).toBeNull();
    expect(textOf(seamed.displayRows)).toContain("LEFT BACK");
    expect(textOf(seamed.sleeveDisplayRows)).toContain("The back pair is within that limit.");
    expect(textOf(seamed.sleeveDisplayRows)).toContain("The front pair is within that limit.");
    expect(textOf(seamed.sleeveDisplayRows)).toContain("Bind off the remaining 6 stitches");
  });

  function withUpperArm(data: Record<string, unknown>, inches: string): Record<string, unknown> {
    const fit = data.fit as Record<string, unknown>;
    fit.cbMeasurementOverrides = { ...(fit.cbMeasurementOverrides as object), upperArm: inches };
    fit.dropShoulderUserEditedSleeveFields = { upperArm: true };
    return data;
  }

  function expectCapReconciles(cap: SetInSleeveCapSuccess) {
    let stitches = cap.sleeve.upperArmStitches;
    let rows = 0;
    for (const phase of cap.phases) {
      if (phase.kind === "top-bind-off") {
        expect(phase.stitches).toBe(stitches);
        continue;
      }
      expect(phase.rows).toBeGreaterThan(0);
      rows += phase.rows;
      stitches -= phase.stitchesEachSide * 2;
      expect(phase.stitchesAfter).toBe(stitches);
      if (phase.kind === "decrease-zone") {
        const decreased = phase.steps.reduce((sum, step) => sum + step.stitchesEachSide * step.times, 0);
        const stepRows = phase.steps.reduce((sum, step) => sum + step.everyRows * step.times, 0);
        expect(decreased).toBe(phase.stitchesEachSide);
        expect(stepRows).toBe(phase.rows);
      }
    }
    expect(rows).toBe(cap.totals.capRows);
    expect(stitches).toBe(cap.totals.finalStitches);
    expect(Math.abs(cap.seam.differenceInches)).toBeLessThanOrEqual(0.5);
  }

  it("rounds the two reference caps to the shoulder seam", () => {
    const plus6 = (plusSizes as ChartRow[]).find((entry) => entry.size === "6x");
    const miss1 = (missesSizes as ChartRow[]).find((entry) => entry.size === 1);
    expect(plus6).toBeDefined();
    expect(miss1).toBeDefined();
    if (!plus6 || !miss1) return;

    const six = generateSetInSleevePattern(
      withCenterSeams(
        withUpperArm(
          pattern({
            audience: "plus",
            row: plus6,
            fit: "relaxed",
            garmentStyle: "cardigan",
            stitchesPerInch: 7,
            rowsPerInch: 11,
            availableNeedles: 200,
          }),
          "24",
        ),
      ),
    );
    const sixCap = six.sleeveCap;
    expect(sixCap?.ok).not.toBe(false);
    if (!sixCap) return;
    expect(sixCap.sleeve.upperArmStitches).toBe(168);
    expect(sixCap.sleeve.initialBindOffStitchesEachSide).toBe(17);
    expect(sixCap.sleeve.stairStepBindOffsEachSide).toEqual([6, 6, 5]);
    expect(sixCap.top.stitches).toBe(6);
    expect(sixCap.top.knittedWidthInches).toBeCloseTo(6 / 7, 6);
    expect(sixCap.armhole.sewingStraightRows).toBe(78);
    expect((six.debug.shoulderStartRow ?? 0) - (six.debug.armholeStartRow ?? 0)).toBe(122);
    expect(sixCap.totals.capRows).toBe(100);
    expect(sixCap.totals.capHeightInches).toBeCloseTo(100 / 11, 6);
    expect(sixCap.seam.armholeEdgeInches).toBeCloseTo(16.1101, 3);
    expect(sixCap.seam.differenceInches).toBeCloseTo(0.117, 3);
    expect(six.sleevePiece?.sleeveBodyRows).toBe(165);
    expectCapReconciles(sixCap);
    const sixSleeve = textOf(six.sleeveDisplayRows);
    expect(sixSleeve).toContain("to RC: 165. 168 stitches remain.");
    expect(blockRc(six.sleeveDisplayRows, "Bind off 17 stitches")).toBe("RC: 165");
    expect(sixSleeve).toContain("Bind off 17 stitches");
    expect(sixSleeve).toContain("Bind off the remaining 6 stitches");
    expect(blockRc(six.sleeveDisplayRows, "Bind off the remaining 6 stitches")).toBe("RC: 265");
    const sixChart = capChartRows(six.sleeveDisplayRows);
    expect(sixChart.at(-1)?.rc).toBe(265);
    expect(sixChart.at(-1)?.stitchesRemaining).toBe(6);
    expect(sixChart[0]?.stitchesRemaining).toBe(168);
    const sixPrint = renderSleevelessPrintPieceHtml(six.sleeveDisplayRows, "", "sleeve");
    expect(sixPrint).toContain("Bind off the remaining 6 stitches");
    expect(sixPrint).toContain("RC: 265");
    const sixDiagram = buildSetInSleeveDiagramModel({
      sleevePiece: six.sleevePiece,
      sleeveCap: sixCap,
      unit: "in",
      ...six.sleeveFinishedInches,
    });
    expect(sixDiagram?.topStitches).toBe(6);
    expect(sixDiagram?.capRows).toBe(100);
    expect(sixDiagram?.capMarks.at(-1)?.stitches).toBe(6);

    const one = generateSetInSleevePattern(
      pattern({
        audience: "misses",
        row: miss1,
        fit: "close",
        garmentStyle: "pullover",
        stitchesPerInch: 7,
        rowsPerInch: 11,
        availableNeedles: 200,
      }),
    );
    const oneCap = one.sleeveCap;
    if (!oneCap) return;
    expect(oneCap.sleeve.upperArmStitches).toBe(76);
    expect(oneCap.sleeve.initialBindOffStitchesEachSide).toBe(5);
    expect(oneCap.sleeve.stairStepBindOffsEachSide).toEqual([3, 2]);
    expect(oneCap.top.stitches).toBe(6);
    expect(oneCap.armhole.sewingStraightRows).toBe(50);
    expect((one.debug.shoulderStartRow ?? 0) - (one.debug.armholeStartRow ?? 0)).toBe(66);
    expect(oneCap.totals.capRows).toBe(48);
    expect(oneCap.totals.capHeightInches).toBeCloseTo(48 / 11, 6);
    expect(oneCap.seam.differenceInches).toBeCloseTo(0.087, 3);
    expectCapReconciles(oneCap);
    expect(textOf(one.sleeveDisplayRows)).toContain("Bind off the remaining 6 stitches");
    const oneDiagram = buildSetInSleeveDiagramModel({
      sleevePiece: one.sleevePiece,
      sleeveCap: oneCap,
      unit: "in",
      ...one.sleeveFinishedInches,
    });
    expect(oneDiagram?.topStitches).toBe(6);
    expect(oneDiagram?.capRows).toBe(48);

    const middle = (missesSizes as ChartRow[]).find((entry) => entry.size === 7);
    expect(middle).toBeDefined();
    if (!middle) return;
    for (const gauge of [
      { stitchesPerInch: 7, rowsPerInch: 10 },
      { stitchesPerInch: 5, rowsPerInch: 7 },
      { stitchesPerInch: 6, rowsPerInch: 8 },
      { stitchesPerInch: 4, rowsPerInch: 6 },
    ]) {
      const result = generateSetInSleevePattern(
        pattern({
          audience: "misses",
          row: middle,
          fit: "standard",
          stitchesPerInch: gauge.stitchesPerInch,
          rowsPerInch: gauge.rowsPerInch,
          availableNeedles: 200,
        }),
      );
      const cap = result.sleeveCap;
      expect(cap, `${gauge.stitchesPerInch}/${gauge.rowsPerInch}`).toBeTruthy();
      if (!cap) return;
      expect(result.sleeveSaveBlocker).toBeNull();
      expect(cap.top.stitches).toBe(Math.round(((6 / 7) * gauge.stitchesPerInch) / 2) * 2);
      expect(cap.armhole.sewingStraightRows).toBeLessThan(cap.armhole.straightRows);
      expectCapReconciles(cap);
      const diagram = buildSetInSleeveDiagramModel({
        sleevePiece: result.sleevePiece,
        sleeveCap: cap,
        unit: "in",
        ...result.sleeveFinishedInches,
      });
      expect(diagram?.topStitches).toBe(cap.totals.finalStitches);
      expect(diagram?.capRows).toBe(cap.totals.capRows);
      expect(textOf(result.sleeveDisplayRows)).toContain(
        `Bind off the remaining ${cap.totals.finalStitches} stitches`,
      );
    }
  });

  it("writes a V-neck pullover half from the center edge", () => {
    const full = generateSetInSleevePattern(pattern({ neckline: "v-neck", availableNeedles: 200 }));
    const seamed = generateSetInSleevePattern(
      withCenterSeams(pattern({ neckline: "v-neck", availableNeedles: 80 })),
    );
    const front = textOf(seamed.frontDisplayRows);
    expect(front).toContain("RIGHT FRONT");
    expect(front).toContain(SET_IN_LEFT_FRONT_REVERSE_TITLE);
    expect(front).not.toContain("LEFT FRONT");
    expect(front).toContain("The first center-edge decrease removes that seam stitch.");
    expect(front).not.toContain("could not be scheduled");
    expect(front).not.toMatch(/exceed/i);
    const right = front.slice(0, front.indexOf(SET_IN_LEFT_FRONT_REVERSE_TITLE));
    const shoulders = [...right.matchAll(/(\d+) shoulder stitches remain/g)].map((match) => Number(match[1]));
    expect(shoulders).toEqual([full.debug.shoulderStitches]);
    const expectedDecreases = Math.round((full.debug.necklineStitches ?? 0) / 2) + 1;
    const line = right.match(/Decrease 1 stitch at the center edge on row ([^.]+)\./);
    expect(line?.[1]?.split(",").filter((part) => part.trim()).length).toBe(expectedDecreases);
    expect(front.slice(front.indexOf(SET_IN_LEFT_FRONT_REVERSE_TITLE))).not.toContain("Decrease 1 stitch");
  });

  it("offers center seams for a women's A-line 50-inch hip at 28 stitches per 4 inches on 150 needles", () => {
    const saved = {
      ...pattern({
        bodyShape: "aline",
        neckline: "v-neck",
        stitchesPerInch: 7,
        rowsPerInch: 11,
        availableNeedles: 150,
      }),
    };
    const fit = saved.fit as Record<string, unknown>;
    fit.cbMeasurementOverrides = {
      chestBust: "34.5",
      hip: "50",
      upperArm: "11.75",
      wrist: "9",
      sleeveLength: "16.25",
    };
    fit.dropShoulderUserEditedSleeveFields = { upperArm: true, wrist: true, sleeveLength: true };
    const plain = generateSetInSleevePattern(saved);
    expect(plain.debug.hemCastOnStitches).toBe(176);
    expect(plain.sleeveCap?.sleeve.upperArmStitches).toBe(82);
    expect(plain.needleCapacity?.fitsAsWritten).toBe(false);
    expect(plain.needleCapacity?.offerSeams).toBe(true);
    expect(plain.needleCapacity?.shouldBlock).toBe(true);
    const card = buildSetInSleeveNeedleCapacityHtml(
      plain.needleCapacity!,
      "/patterns/set-in-sleeve/pattern/?edit=1",
    );
    expect(card).toContain("Continue with added seams");
    expect(card).toContain("176");
    expect(card).toContain("150");
    expect(card).not.toContain("Choose a smaller size");
    const seamed = generateSetInSleevePattern(withCenterSeams(saved));
    expect(seamed.centerSeams?.applied).toBe(true);
    expect(seamed.needleCapacity?.shouldBlock).toBe(false);
    expect(castOnNumbers(seamed.displayRows)).toEqual([89]);
    expect(castOnNumbers(seamed.frontDisplayRows)).toEqual([89]);
    expect(seamed.centerSeams?.backHem).toBe(89);
    expect(seamed.centerSeams?.backRightHem).toBe(89);
    expect(Math.max(...castOnNumbers(seamed.displayRows), ...castOnNumbers(seamed.frontDisplayRows))).toBeLessThanOrEqual(
      150,
    );
    const tooNarrow = generateSetInSleevePattern({
      ...saved,
      yarnGaugeMachine: { ...(saved.yarnGaugeMachine as object), availableNeedles: 88 },
    });
    expect(tooNarrow.needleCapacity?.offerSeams).toBe(false);
    expect(tooNarrow.needleCapacity?.shouldBlock).toBe(true);
    expect(
      buildSetInSleeveNeedleCapacityHtml(tooNarrow.needleCapacity!, "/patterns/set-in-sleeve/builder"),
    ).not.toContain("Continue with added seams");
  });

  it("draws the split back from the left half, including the seam stitch", () => {
    const saved = pattern({
      bodyShape: "aline",
      neckline: "v-neck",
      stitchesPerInch: 7,
      rowsPerInch: 11,
      availableNeedles: 150,
    });
    (saved.fit as Record<string, unknown>).cbMeasurementOverrides = { hip: "50" };
    const seamed = generateSetInSleevePattern(withCenterSeams(saved));
    const pieces = seamed.centerSeamPieces;
    expect(pieces?.leftBack.debug.cardiganHalfLeftCastOnSts).toBe(89);
    expect(pieces?.rightBack.debug.cardiganHalfLeftCastOnSts).toBe(89);
    const left = tryBuildLiveSleevelessFrontStsRowsDiagramSvg(pieces!.leftBack, pieces!.backPatternData, undefined, {
      pieceLabel: "LEFT BACK",
      centerEdge: "right",
    });
    const right = tryBuildLiveSleevelessFrontStsRowsDiagramSvg(pieces!.rightBack, pieces!.backPatternData, undefined, {
      pieceLabel: "RIGHT BACK",
      centerEdge: "left",
    });
    expect(left).toContain('data-hem-sts="89"');
    expect(left).toContain(`data-bust-sts="${pieces!.leftBack.debug.cardiganHalfLeftBustBodySts}"`);
    expect(left).toContain("Center edge on the right. Armhole edge on the left.");
    expect(left).toContain('data-side="left"');
    expect(right).toContain('data-hem-sts="89"');
    expect(right).toContain("Center edge on the left");
    const polygonX = (svg: string | null) => Number(svg?.match(/<polygon points="([0-9.]+)/)?.[1]);
    expect(polygonX(left)).not.toBe(polygonX(right));
    const notation = tryBuildLiveSleevelessFrontCardiganRoundNotationSvg(pieces!.leftBack, pieces!.backPatternData);
    expect(notation).toContain('data-hem-sts="89"');
    const frontNotation = tryBuildLiveSleevelessFrontCardiganVNeckNotationSvg(
      pieces!.rightFront!,
      pieces!.frontPatternData,
    );
    expect(frontNotation).toContain('data-hem-sts="89"');
    const darted = generateSetInSleevePattern(
      withCenterSeams({
        ...saved,
        style: { ...(saved.style as object), bustDart: { enabled: true, cupSize: "C" } },
      }),
    );
    const dartedNotation = tryBuildLiveSleevelessFrontCardiganVNeckNotationSvg(
      darted.centerSeamPieces!.rightFront!,
      darted.centerSeamPieces!.frontPatternData,
    );
    expect(dartedNotation).toContain('data-hem-sts="89"');
    const dartedFront = textOf(darted.frontDisplayRows);
    const dartedLeft = dartedFront.slice(dartedFront.indexOf(SET_IN_LEFT_FRONT_REVERSE_TITLE));
    expect(
      (darted.frontDisplayRows ?? [])
        .flatMap((row) => (row.kind === "bustDartCustomization" ? row.instructionParagraphs : []))
        .join("\n"),
    ).toMatch(/From the side \(armhole\) edge toward the Front center/i);
    expect(dartedLeft).toContain(
      "Place the needles in hold from the armhole edge toward the center, not from the center seam edge.",
    );
    expect(dartedLeft).not.toMatch(/Disengage the row counter/);
    expect(
      darted.displayRows.flatMap((row) => (row.kind === "bustDartCustomization" ? row.instructionParagraphs : [])),
    ).toEqual([]);
  });

  it("moves the split-back overview into a Pattern Tip and keeps the step cues", () => {
    const saved = {
      ...pattern({
        bodyShape: "aline",
        neckline: "v-neck",
        stitchesPerInch: 7,
        rowsPerInch: 11,
        availableNeedles: 150,
      }),
    };
    const fit = saved.fit as Record<string, unknown>;
    fit.cbMeasurementOverrides = { hip: "50" };
    const seamed = generateSetInSleevePattern(withCenterSeams(saved));
    const back = textOf(seamed.displayRows);
    const left = back.slice(0, back.indexOf(SET_IN_RIGHT_BACK_REVERSE_TITLE));
    const right = back.slice(back.indexOf(SET_IN_RIGHT_BACK_REVERSE_TITLE));
    expect(left).toContain(
      "The count is for the left back only and includes one center seam stitch. Place the center edge on the right side of the needle bed and the armhole edge on the left.",
    );
    expect(left).toContain(
      "Shape only at the armhole edge. Keep the center seam stitch through the body and armhole shaping.",
    );
    expect(left).toContain("Work the first armhole bind-off with the carriage on the left.");
    expect(left).toContain("Reset the row counter. Use Armhole RC from here.");
    expect(left).toContain(
      "Work the first center-edge action with the carriage on the right, including the seam stitch.",
    );
    expect(right).toContain("The center seam edge goes on the left and the armhole edge goes on the right.");
    expect(right).toContain("Work body shaping at the armhole edge.");
    expect(right).toContain("Bind off the armhole edge with the carriage on the right.");
    expect(right).toContain(
      "At the start of the neckline, work the center edge with the carriage on the left, including the seam stitch. Use the same hold, bind-off, or decrease as the left back.",
    );
    expect(right).toContain("Swap Left and Right.");
    expect(right).not.toContain("Cast on");
    expect(back).not.toContain("Work the piece from the hem up");
    expect(back).not.toContain("After the armhole reset, use Armhole RC");
    expect(castOnNumbers(seamed.displayRows)).toEqual([89]);

    const html = renderPatternDisplayRowsHtml(seamed.displayRows, { pieceSectionId: "back" });
    const frontHtml = renderPatternDisplayRowsHtml(seamed.frontDisplayRows, { pieceSectionId: "front" });
    expect(html.match(new RegExp(`data-tip-id="${SET_IN_SPLIT_BACK_TIP_ID}"`, "g"))).toHaveLength(1);
    expect(html).toContain(SET_IN_SPLIT_BACK_TIP_TITLE);
    expect(html).toContain('class="pattern-tip pattern-quick-tip"');
    expect(frontHtml).not.toContain(SET_IN_SPLIT_BACK_TIP_TITLE);

    const print = renderSleevelessPrintPieceHtml(seamed.displayRows, "", "back");
    const printedLines = [...print.matchAll(/<p class="print-line">([^<]*)<\/p>/g)]
      .map((match) => match[1] ?? "")
      .join("\n");
    expect(print).toContain(SET_IN_SPLIT_BACK_TIP_TITLE);
    expect(printedLines).toContain("The count is for the left back only and includes one center seam stitch.");
    expect(printedLines).toContain("Reset the row counter. Use Armhole RC from here.");
    expect(printedLines).toContain("Work the first armhole bind-off with the carriage on the left.");
    expect(printedLines).toContain("The right back uses the same stitch counts and row numbers as the left back.");
    expect(printedLines).toContain("Bind off the armhole edge with the carriage on the right.");
    expect(printedLines).not.toContain(SET_IN_SPLIT_BACK_TIP_TITLE);
    expect(printedLines).not.toContain("Work the piece from the hem up");

    const onePiece = generateSetInSleevePattern({
      ...saved,
      yarnGaugeMachine: { ...(saved.yarnGaugeMachine as object), availableNeedles: 200 },
    });
    expect(onePiece.centerSeams).toBeUndefined();
    const onePieceHtml = renderPatternDisplayRowsHtml(onePiece.displayRows, { pieceSectionId: "back" });
    expect(onePieceHtml).not.toContain(SET_IN_SPLIT_BACK_TIP_TITLE);
    expect(textOf(onePiece.displayRows)).not.toContain("The count is for the left back only");
  });

  function hemTipCount(rows: ReadonlyArray<{ kind: string; tipId?: string }>): number {
    return rows.filter((row) => row.kind === "block" && row.tipId === SWEATER_BODY_HEM_TECHNIQUE_TIP_ID).length;
  }

  function dartCount(rows: ReadonlyArray<{ kind: string }>): number {
    return rows.filter((row) => row.kind === "bustDartCustomization").length;
  }

  it("puts hem choices on the back and keeps bust darts on the front", () => {
    const onePiece = generateSetInSleevePattern(pattern({ availableNeedles: 200 }));
    const back = textOf(onePiece.displayRows);
    const front = textOf(onePiece.frontDisplayRows);
    expect(back).toMatch(/Cast on \d+ stitches for the back/);
    expect(back.indexOf("Cast on")).toBeLessThan(back.indexOf("The finished hem is"));
    expect(back).toContain("Work the hem using your preferred hem or ribbing method.");
    expect(back).toContain("When the hem is complete, set the row counter to");
    expect(back).not.toContain("Folded mock ribbing takes");
    expect(back).not.toContain("When the hem is complete, the row counter shows");
    expect(back).not.toContain("Finish your hem to match the back");
    expect(back).not.toMatch(/bust dart/i);
    expect(dartCount(onePiece.displayRows)).toBe(0);
    expect(onePiece.displayRows.some((row) => row.kind === "block" && row.tipId === "sleeveless-cast-on-back")).toBe(
      false,
    );
    expect(hemTipCount(onePiece.displayRows)).toBe(1);
    expect(front).toContain("Finish your hem to match the back");
    expect(dartCount(onePiece.frontDisplayRows)).toBe(1);
    const backPrint = renderSleevelessPrintPieceHtml(onePiece.displayRows, "", "back");
    const printed = [...backPrint.matchAll(/<p class="print-line">([^<]*)<\/p>/g)].map((match) => match[1] ?? "").join("\n");
    expect(printed).toContain("The finished hem is");
    expect(printed).toContain("When the hem is complete, set the row counter to");
    expect(printed).not.toContain("When the hem is complete, the row counter shows");
    expect(printed).not.toContain("Choose one way to work it");
    expect(printed).not.toContain("If you're using folded mock ribbing");
    expect(backPrint).toContain("Hem methods");
    expect(backPrint).toContain("If you're using folded mock ribbing");

    const saved = pattern({
      bodyShape: "aline",
      neckline: "v-neck",
      stitchesPerInch: 7,
      rowsPerInch: 11,
      availableNeedles: 150,
    });
    (saved.fit as Record<string, unknown>).cbMeasurementOverrides = { hip: "50" };
    const seamed = generateSetInSleevePattern(withCenterSeams(saved));
    const seamedBack = textOf(seamed.displayRows);
    const left = seamedBack.slice(0, seamedBack.indexOf(SET_IN_RIGHT_BACK_REVERSE_TITLE));
    const right = seamedBack.slice(seamedBack.indexOf(SET_IN_RIGHT_BACK_REVERSE_TITLE));
    expect(left.indexOf("Cast on")).toBeLessThan(left.indexOf("The finished hem is"));
    expect(left).toContain("When the hem is complete, set the row counter to");
    expect(left).not.toContain("Finish your hem to match the back");
    expect(left).toContain("includes one center seam stitch");
    expect(left).toContain("Shape only at the armhole edge");
    expect(right).toContain("Work body shaping at the armhole edge.");
    expect(right).not.toContain("The finished hem is");
    expect(hemTipCount(seamed.displayRows)).toBe(1);
    expect(dartCount(seamed.displayRows)).toBe(0);
    expect(textOf(seamed.frontDisplayRows)).toContain("Finish your hem to match the back");
    expect(dartCount(seamed.frontDisplayRows)).toBeGreaterThan(0);

    const dartedStyle = {
      ...(saved.style as object),
      bustDart: { enabled: true, cupSize: "C" },
    };
    const darted = generateSetInSleevePattern(withCenterSeams({ ...saved, style: dartedStyle }));
    const dartText = (rows: typeof darted.frontDisplayRows) =>
      rows
        .flatMap((row) => (row.kind === "bustDartCustomization" ? row.instructionParagraphs : []))
        .join("\n");
    expect(dartText(darted.displayRows)).toBe("");
    expect(dartText(darted.frontDisplayRows)).toMatch(/needles in hold/i);
    expect(dartCount(darted.frontDisplayRows)).toBe(1);
    const dartedFrontText = textOf(darted.frontDisplayRows);
    expect(dartedFrontText.indexOf("RIGHT FRONT")).toBeLessThan(
      dartedFrontText.indexOf(SET_IN_LEFT_FRONT_REVERSE_TITLE),
    );
    expect(dartedFrontText).toContain(
      "Place the needles in hold from the armhole edge toward the center, not from the center seam edge.",
    );
    const plainFront = textOf(seamed.frontDisplayRows);
    expect(plainFront.slice(plainFront.indexOf(SET_IN_LEFT_FRONT_REVERSE_TITLE))).not.toMatch(/bust dart|needles in hold/i);
    expect(textOf(darted.displayRows)).toContain("The count is for the left back only");
  });

  it("keeps A-line shaping on the armhole edge of each half", () => {
    const seamed = generateSetInSleevePattern(
      withCenterSeams(pattern({ bodyShape: "aline", availableNeedles: 90 })),
    );
    expect(seamed.centerSeams?.applied).toBe(true);
    expect(textOf(seamed.displayRows)).toContain("armhole edge");
    expect(textOf(seamed.displayRows)).not.toContain("at each side edge");
  });

  it("does not render a pattern when the sleeve is wider than the machine", () => {
    const row = { ...MISSES_7, upper_arm: 40 };
    const seamed = generateSetInSleevePattern(
      withCenterSeams(pattern({ row, availableNeedles: 80 })),
    );
    expect(seamed.centerSeams?.applied).toBe(false);
    expect(textOf(seamed.displayRows)).not.toContain("Cast on");
    expect(seamed.sleeveDisplayRows).toEqual([]);
  });

  it("uses the Women's 6X garment length from the chart", () => {
    const row = (plusSizes as ChartRow[]).find((item) => String(item.size) === "6x");
    const result = generateSetInSleevePattern(pattern({ audience: "plus", row, availableNeedles: 400 }));
    expect(result.debug.backNeckToHem).toBe(28);
    expect(result.centerSeams).toBeUndefined();
  });

  it("splits an even body into equal halves and keeps an odd width's extra stitch on the left", () => {
    const full = generateSetInSleevePattern(pattern({ availableNeedles: 400 }));
    const hem = full.debug.hemCastOnStitches ?? 0;
    expect(hem % 2).toBe(0);
    const seamed = generateSetInSleevePattern(withCenterSeams(pattern({ availableNeedles: 80 })));
    expect(castOnNumbers(seamed.displayRows)).toEqual([hem / 2 + 1]);
    expect(seamed.centerSeams?.backRightHem).toBe(hem / 2 + 1);
    expect(centerSeamHalfStitches(101, "left", true)).toBe(52);
    expect(centerSeamHalfStitches(101, "right", true)).toBe(51);
  });

  it("fits at the written needle count and blocks one needle below a seamed half", () => {
    const wide = generateSetInSleevePattern(pattern({ availableNeedles: 400 }));
    const backNeed = wide.needleCapacity?.pieces.find((piece) => piece.id === "back")?.requiredNeedles ?? 0;
    const exact = generateSetInSleevePattern(pattern({ availableNeedles: backNeed }));
    expect(exact.needleCapacity?.fitsAsWritten).toBe(true);
    expect(exact.needleCapacity?.offerSeams).toBe(false);
    const oneUnder = generateSetInSleevePattern(pattern({ availableNeedles: backNeed - 1 }));
    expect(oneUnder.needleCapacity?.fitsAsWritten).toBe(false);
    expect(oneUnder.needleCapacity?.offerSeams).toBe(true);
    const seamedNeed = Math.max(
      ...(oneUnder.needleCapacity?.seamedPieces ?? []).map((piece) => piece.requiredNeedles),
    );
    expect(seamedNeed).toBeGreaterThan(0);
    expect(seamedNeed).toBeLessThan(backNeed);
    const atHalf = generateSetInSleevePattern(withCenterSeams(pattern({ availableNeedles: seamedNeed })));
    expect(atHalf.centerSeams?.applied).toBe(true);
    const belowHalf = generateSetInSleevePattern(
      withCenterSeams(pattern({ availableNeedles: seamedNeed - 1 })),
    );
    expect(belowHalf.centerSeams?.applied).toBe(false);
    expect(belowHalf.needleCapacity?.offerSeams).toBe(false);
  });

  it("repeats the same halves when the saved center-seam choice is reopened", () => {
    const saved = withCenterSeams(pattern({ availableNeedles: 80 }));
    const first = textOf(generateSetInSleevePattern(saved).displayRows);
    const second = textOf(generateSetInSleevePattern(saved).displayRows);
    expect(second).toBe(first);
    expect(first).toContain("LEFT BACK");
  });
});
