import { describe, expect, it } from "vitest";
import {
  armholeBindOffDecreaseFromEachSide,
  buildBackJapaneseNotationReplacements,
  formatBindOffNotation,
} from "../sleevelessBackJapaneseNotation";
import { buildSleevelessBackStsRowsDiagramModel } from "../sleevelessBackStsRowsDiagramModel";
import { tryBuildLiveSleevelessBackNotationSvg } from "../sleevelessBackShapingNotationDiagramSvg";
import { tryBuildLiveSleevelessFrontRoundNotationSvg } from "../sleevelessFrontRoundShapingNotationDiagramSvg";
import missesSizes from "../../../../public/data/sizing_sweaters_misses.json";
import { tryBuildLiveSleevelessFrontStsRowsDiagramSvg } from "../sleevelessFrontStsRowsDiagramSvg";
import type { ChartRow } from "../sleevelessExpressSizeChartTypes";
import { computeDefaultMeasurementsFromChartRow } from "../sleevelessExpressSizeChartClient";
import { generateSetInSleevePattern } from "../setInSleevePatternOutput";
import { buildSetInSleeveTesterSampleGeneratorInput } from "../setInSleeveTesterSample";
import { withSetInSleeveConstructionAuthored } from "../setInSleeveConstructionIdentity";
import {
  castOnEdgeDiagramLabel,
  formatPatternDiagramMeasurement,
} from "../patternStitchesRowsDiagramLabel";
import { formatRcColon } from "../sleevelessPatternOutput";
import { DROP_SHOULDER_USER_EDITED_SLEEVE_FIELDS_KEY } from "../dropShoulderUserEditedSleeveFields";
import {
  buildSetInSleeveDiagramModel,
  tryBuildSetInSleeveShapingNotationSvg,
  tryBuildSetInSleeveStitchesRowsSvg,
} from "./setInSleeveDiagram";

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
  audience: string;
  row: ChartRow;
  stitchesPerInch: number;
  rowsPerInch: number;
  sleeveLength?: string;
}): Record<string, unknown> {
  const measurements = computeDefaultMeasurementsFromChartRow(options.row, "standard", {
    bodyShape: "straight",
  });
  return {
    fit: {
      sizingChart: options.audience,
      easeChoice: "standard",
      selectedMeasurements: measurements,
    },
    style: withSetInSleeveConstructionAuthored(
      {
        recipientCategory: options.audience,
        garmentStyle: "pullover",
        neckline: "round",
        bodyShape: "straight",
      },
      options.sleeveLength ?? "long",
    ),
    yarnGaugeMachine: {
      gaugeStitchesPerInch: options.stitchesPerInch,
      gaugeRowsPerInch: options.rowsPerInch,
      availableNeedles: 250,
    },
  };
}

const cases = [
  { name: "misses size 7 at 5 sts and 7 rows", audience: "misses", row: MISSES_7, stitchesPerInch: 5, rowsPerInch: 7 },
  { name: "men's 4X at 6 sts and 8 rows", audience: "men", row: MEN_4X, stitchesPerInch: 6, rowsPerInch: 8 },
] as const;

describe("set-in sleeve diagrams use calculated shaping", () => {
  it.each(cases)("$name shows the set-in armhole and sleeve cap", (sample) => {
    const result = generateSetInSleevePattern(
      pattern({
        audience: sample.audience,
        row: sample.row,
        stitchesPerInch: sample.stitchesPerInch,
        rowsPerInch: sample.rowsPerInch,
      }),
    );
    const plan = result.setInArmholePlan;
    const cap = result.sleeveCap;
    expect(plan).toBeTruthy();
    expect(cap).toBeTruthy();
    expect(result.sleevePiece).toBeTruthy();
    if (!plan || !cap || !result.sleevePiece) return;

    const backModel = buildSleevelessBackStsRowsDiagramModel(result, result.debug ? pattern({
      audience: sample.audience,
      row: sample.row,
      stitchesPerInch: sample.stitchesPerInch,
      rowsPerInch: sample.rowsPerInch,
    }) : {});
    expect(backModel).toBeTruthy();
    expect(backModel?.armhole.bindOffStsEachSide).toBe(plan.matchedBindOffStitchesEachSide);
    expect(backModel?.armhole.decreaseStsEachSide).toBe(plan.decreaseStitchesEachSide);
    const sleevelessSplit = armholeBindOffDecreaseFromEachSide(plan.shapingStitchesEachSide);
    if (sleevelessSplit.bindOffSts !== plan.initialBindOffStitchesEachSide) {
      expect(backModel?.armhole.bindOffStsEachSide).not.toBe(sleevelessSplit.bindOffSts);
    }
    const bindOffEvents = backModel?.armhole.events.filter(
      (event) => event.kind === "bindOff" && event.side === "right",
    );
    expect(bindOffEvents?.map((event) => event.amount)).toEqual([
      plan.initialBindOffStitchesEachSide,
      ...plan.stairStepBindOffsEachSide,
    ]);

    const patternData = pattern({
      audience: sample.audience,
      row: sample.row,
      stitchesPerInch: sample.stitchesPerInch,
      rowsPerInch: sample.rowsPerInch,
    });
    const notation = buildBackJapaneseNotationReplacements(result, patternData);
    const notationText = `${notation["jp-armhole-bo"]}\n${notation["jp-armhole-shaping"]}`;
    expect(notation["jp-armhole-bo"]).toBe(formatBindOffNotation(plan.initialBindOffStitchesEachSide));
    for (const stair of plan.stairStepBindOffsEachSide) {
      expect(notationText).toContain(formatBindOffNotation(stair));
    }
    expect(notationText).toContain(`1s-2r-${plan.decreaseStitchesEachSide}x`);
    if (plan.straightRows > 0) {
      const spanStart = plan.matchedBindOffRows + plan.decreaseRows;
      const span = `RC ${String(spanStart).padStart(3, "0")}–${String(plan.totalRows).padStart(3, "0")}`;
      expect(plan.totalRows - spanStart).toBe(plan.straightRows);
      expect(notationText).toContain(span);
      expect(notationText).not.toContain(`${plan.straightRows}r`);
    }

    const backNotationSvg = tryBuildLiveSleevelessBackNotationSvg(result, patternData);
    expect(backNotationSvg).toContain(formatBindOffNotation(plan.initialBindOffStitchesEachSide));
    const frontSvg = tryBuildLiveSleevelessFrontStsRowsDiagramSvg(result, patternData, "in");
    expect(frontSvg).toContain('data-supported="true"');
    expect(frontSvg).toContain(`data-bind-off-sts="${plan.matchedBindOffStitchesEachSide}"`);

    const sleeveModel = buildSetInSleeveDiagramModel({
      sleevePiece: result.sleevePiece,
      sleeveCap: cap,
      unit: "in",
      ...result.sleeveFinishedInches,
    });
    expect(sleeveModel?.wristStitches).toBe(result.sleevePiece.wristSts);
    expect(sleeveModel?.upperArmStitches).toBe(cap.sleeve.upperArmStitches);
    expect(sleeveModel?.topStitches).toBe(cap.totals.finalStitches);
    expect(sleeveModel?.capRows).toBe(cap.totals.capRows);
    expect(sleeveModel?.capNotationLines[0]).toBe(
      formatBindOffNotation(cap.sleeve.initialBindOffStitchesEachSide),
    );
    for (const stair of cap.sleeve.stairStepBindOffsEachSide) {
      expect(sleeveModel?.capNotationLines).toContain(formatBindOffNotation(stair));
    }
    expect(sleeveModel?.capNotationLines.join(" ")).toContain(
      formatBindOffNotation(cap.totals.finalStitches),
    );
    expect(sleeveModel?.capMarks[0]?.stitches).toBe(cap.sleeve.upperArmStitches);
    expect(sleeveModel?.capMarks[sleeveModel.capMarks.length - 1]?.stitches).toBe(
      cap.totals.finalStitches,
    );

    const diagramInput = {
      sleevePiece: result.sleevePiece,
      sleeveCap: cap,
      unit: "in" as const,
      ...result.sleeveFinishedInches,
    };
    const stsRows = tryBuildSetInSleeveStitchesRowsSvg(diagramInput);
    const shaping = tryBuildSetInSleeveShapingNotationSvg(diagramInput);
    expect(stsRows).toContain(`${result.sleevePiece.wristSts} sts`);
    expect(stsRows).toContain(`${cap.sleeve.upperArmStitches} sts`);
    expect(stsRows).toContain(`${cap.totals.finalStitches} sts`);
    expect(stsRows).toContain(formatRcColon(result.sleevePiece.sleeveBodyRows));
    const stsText = diagramTexts(stsRows ?? "").map((node) => node.text).join(" ");
    expect(stsText).not.toMatch(/1s-\d+r-\d+x/);
    expect(stsText).not.toMatch(/bo\d/);
    expect(shaping).toContain(formatBindOffNotation(cap.sleeve.initialBindOffStitchesEachSide));
    for (const zone of [cap.workingCap.zones.lower, cap.workingCap.zones.middle, cap.workingCap.zones.upper]) {
      for (const step of zone.steps) {
        expect(shaping).toContain(`${step.stitchesEachSide}s-${step.everyRows}r-${step.times}x`);
      }
    }
  });

  it("names the Misses size 1 back armhole span from RC 016 to RC 077", () => {
    const misses1 = (missesSizes as ChartRow[]).find((entry) => entry.size === 1);
    const data = pattern({
      audience: "misses",
      row: misses1!,
      stitchesPerInch: 5.5,
      rowsPerInch: 11,
    });
    const result = generateSetInSleevePattern(data);
    const notation = buildBackJapaneseNotationReplacements(result, data);
    expect(result.setInArmholePlan?.straightRows).toBe(61);
    expect(notation["jp-armhole-shaping"].split("\n").at(-1)).toBe("RC 016–077");
    const svg = tryBuildLiveSleevelessBackNotationSvg(result, data) ?? "";
    expect(svg).toContain(">RC 016–077<");
    expect(svg).not.toContain(">61r<");
    const span = svg.match(/<text[^>]*data-role="armhole-shaping"[^>]*>RC 016–077<\/text>/);
    expect(span?.[0]).toContain('font-size="13"');
    expect(span?.[0]).toContain('x="320"');
    const even = result.displayRows.find(
      (row) => row.kind === "block" && row.paragraphs?.includes("Knit 50 rows even."),
    );
    expect(even && even.kind === "block" ? even.rc : "").toBe("RC: 016");
    const front = tryBuildLiveSleevelessFrontRoundNotationSvg(result, data) ?? "";
    expect(front).toContain("61r");
  });
});

type DiagramText = {
  role: string;
  text: string;
  x: number;
  y: number;
  anchor: string;
  order: number | null;
  side: string;
  kind: string;
  rowCounter: number | null;
};

function expectUniqueAttributes(svg: string) {
  const tags = svg.match(/<[^>]+>/g) ?? [];
  for (const tag of tags) {
    const names = [...tag.matchAll(/\s([A-Za-z_:][\w:.-]*)=/g)].map((match) => match[1]!);
    expect(names.filter((name, index) => names.indexOf(name) !== index)).toEqual([]);
  }
}

function diagramAttr(svg: string, name: string): string {
  return svg.match(new RegExp(`${name}="([^"]*)"`))?.[1] ?? "";
}

function diagramTexts(svg: string): DiagramText[] {
  const out: DiagramText[] = [];
  for (const match of svg.matchAll(/<text\b([^>]*)>([\s\S]*?)<\/text>/g)) {
    const open = match[1] ?? "";
    const read = (name: string) => open.match(new RegExp(`${name}="([^"]*)"`))?.[1] ?? "";
    const moved = open.match(/translate\(([-\d.]+) ([-\d.]+)\)/);
    const order = read("data-knit-order");
    const rowCounter = read("data-row-counter");
    out.push({
      role: read("data-role"),
      text: (match[2] ?? "").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim(),
      x: moved ? Number(moved[1]) : Number(read("x")),
      y: moved ? Number(moved[2]) : Number(read("y")),
      anchor: read("text-anchor") || "start",
      order: order ? Number(order) : null,
      side: read("data-side"),
      kind: read("data-kind"),
      rowCounter: rowCounter ? Number(rowCounter) : null,
    });
  }
  return out;
}

function diagramInputFor(result: ReturnType<typeof generateSetInSleevePattern>, unit: "in" | "cm" = "in") {
  return {
    sleevePiece: result.sleevePiece,
    sleeveCap: result.sleeveCap,
    unit,
    stitchesPerInch: result.debug.stitchesPerInch,
    ...result.sleeveFinishedInches,
  };
}

function customSleevePattern(): Record<string, unknown> {
  const measurements = computeDefaultMeasurementsFromChartRow(MISSES_7, "standard", {
    bodyShape: "straight",
  });
  return {
    fit: {
      sizingChart: "misses",
      easeChoice: "standard",
      selectedMeasurements: measurements,
      cbMeasurementOverrides: { upperArm: "16", wrist: "8", sleeveLength: "12" },
      [DROP_SHOULDER_USER_EDITED_SLEEVE_FIELDS_KEY]: {
        upperArm: true,
        sleeveLength: true,
        cuffCircumference: true,
      },
    },
    style: withSetInSleeveConstructionAuthored(
      {
        recipientCategory: "misses",
        garmentStyle: "pullover",
        neckline: "round",
        bodyShape: "straight",
      },
      "long",
    ),
    yarnGaugeMachine: {
      gaugeStitchesPerInch: 5,
      gaugeRowsPerInch: 7,
      availableNeedles: 250,
    },
  };
}

describe("set-in sleeve diagram presentation", () => {
  it("draws Stitches & Rows with Drop Shoulder dimension lines, cuff at the bottom, and cap at the top", () => {
    const result = generateSetInSleevePattern(
      pattern({ audience: "misses", row: MISSES_7, stitchesPerInch: 5, rowsPerInch: 7 }),
    );
    const sts = tryBuildSetInSleeveStitchesRowsSvg(diagramInputFor(result))!;
    const shaping = tryBuildSetInSleeveShapingNotationSvg(diagramInputFor(result))!;
    const finished = result.sleeveFinishedInches!;
    const cap = result.sleeveCap!;

    expect(Number(diagramAttr(sts, "data-wrist-y"))).toBeGreaterThan(Number(diagramAttr(sts, "data-cap-start-y")));
    expect(Number(diagramAttr(sts, "data-cap-start-y"))).toBeGreaterThan(Number(diagramAttr(sts, "data-cap-top-y")));
    expect(sts.match(/data-role="sleeve-outline" d="([^"]+)"/)?.[1]).toBe(
      shaping.match(/data-role="sleeve-outline" d="([^"]+)"/)?.[1],
    );
    for (const role of ["wrist-width", "upper-arm-width", "cap-top-width", "cuff-depth", "sleeve-body-length", "cap-height", "sleeve-length"]) {
      expect(sts).toContain(`data-${role}="true"`);
    }
    expect(sts).toContain("cuff to underarm, not including the cap");
    expect(sts).not.toContain("sleeve width at the underarm");
    expect(Number(diagramAttr(sts, "data-sleeve-length-inches"))).toBeCloseTo(
      Number(diagramAttr(sts, "data-cuff-depth-inches")) +
        Number(diagramAttr(sts, "data-sleeve-body-inches")),
      2,
    );
    expect(sts).toContain('fill="#52682d"');
    for (const inches of [
      cap.sleeve.finishedUpperArmInches,
      cap.totals.finalWidthInches,
      finished.cuffDepthInches,
      finished.sleeveLengthInches! - finished.cuffDepthInches!,
      cap.totals.capHeightInches,
    ]) {
      expect(sts).toContain(formatPatternDiagramMeasurement(inches, "in"));
    }
    for (const line of castOnEdgeDiagramLabel(
      Number(diagramAttr(sts, "data-wrist-stitches")),
      result.debug.stitchesPerInch,
      "in",
    ).split("\n")) {
      expect(sts).toContain(line);
    }
    expect(sts).toContain('width="100%"');
    expect(sts).toContain('preserveAspectRatio="xMidYMid meet"');
    expect(sts).not.toMatch(/\bNaN\b/);
    expectUniqueAttributes(sts);
    expectUniqueAttributes(shaping);
  });

  it("draws the calculated cap steps instead of a straight trapezoid", () => {
    const result = generateSetInSleevePattern(
      pattern({ audience: "misses", row: MISSES_7, stitchesPerInch: 5, rowsPerInch: 7 }),
    );
    const model = buildSetInSleeveDiagramModel(diagramInputFor(result))!;
    const cap = result.sleeveCap!;
    const underarm = cap.phases[0]!;
    expect(underarm.kind).toBe("underarm-bind-off");
    expect(model.capMarks[0]).toEqual({ rowsFromCapStart: 0, stitches: cap.sleeve.upperArmStitches });
    expect(model.capMarks[1]).toEqual({
      rowsFromCapStart: 0,
      stitches: underarm.kind === "underarm-bind-off" ? underarm.stitchesAfter : 0,
    });
    expect(model.capMarks[model.capMarks.length - 1]).toEqual({
      rowsFromCapStart: cap.totals.capRows,
      stitches: cap.totals.finalStitches,
    });
    const sts = tryBuildSetInSleeveStitchesRowsSvg(diagramInputFor(result))!;
    const path = sts.match(/data-role="sleeve-outline" d="([^"]+)"/)?.[1] ?? "";
    const points = [...path.matchAll(/[ML] ([-\d.]+) ([-\d.]+)/g)].map((match) => ({
      x: Number(match[1]),
      y: Number(match[2]),
    }));
    const capStartY = Number(diagramAttr(sts, "data-cap-start-y"));
    const atUnderarm = points.filter((point) => Math.abs(point.y - capStartY) < 0.05 && point.x > 215);
    expect(new Set(atUnderarm.map((point) => point.x)).size).toBeGreaterThan(1);
    expect(diagramTexts(sts).some((node) => /^(?:bo\d+|1s-)/.test(node.text))).toBe(false);
  });

  it("labels a 17 in sleeve as a 14 in body under a 3 in cuff, with the cap above", () => {
    const measurements = computeDefaultMeasurementsFromChartRow(MISSES_7, "standard", {
      bodyShape: "straight",
    });
    const result = generateSetInSleevePattern({
      fit: {
        sizingChart: "misses",
        easeChoice: "standard",
        selectedMeasurements: measurements,
        cbMeasurementOverrides: { cuffDepth: "3", sleeveLength: "17" },
      },
      style: withSetInSleeveConstructionAuthored(
        {
          recipientCategory: "misses",
          garmentStyle: "pullover",
          neckline: "round",
          bodyShape: "straight",
          patternMode: "custom-build",
        },
        "long",
      ),
      yarnGaugeMachine: {
        gaugeStitchesPerInch: 7,
        gaugeRowsPerInch: 10,
        availableNeedles: 200,
      },
    });
    const sts = tryBuildSetInSleeveStitchesRowsSvg(diagramInputFor(result))!;
    const shaping = tryBuildSetInSleeveShapingNotationSvg(diagramInputFor(result))!;
    expect(result.sleeveFinishedInches?.sleeveLengthInches).toBe(17);
    expect(result.sleeveFinishedInches?.cuffDepthInches).toBe(3);
    expect(Number(diagramAttr(sts, "data-sleeve-length-inches"))).toBeCloseTo(17, 2);
    expect(Number(diagramAttr(sts, "data-cuff-depth-inches"))).toBeCloseTo(3, 2);
    expect(Number(diagramAttr(sts, "data-sleeve-body-inches"))).toBeCloseTo(14, 2);
    expect(Number(diagramAttr(sts, "data-cap-start-y"))).toBeGreaterThan(Number(diagramAttr(sts, "data-cap-top-y")));
    expect(sts).toContain("Sleeve length 17 in");
    expect(sts).toContain(formatPatternDiagramMeasurement(14, "in"));
    expect(sts).toContain(formatPatternDiagramMeasurement(3, "in"));
    expect(shaping.match(/data-role="sleeve-outline" d="([^"]+)"/)?.[1]).toBe(
      sts.match(/data-role="sleeve-outline" d="([^"]+)"/)?.[1],
    );
    const capStartY = Number(diagramAttr(sts, "data-cap-start-y"));
    const points = [...(sts.match(/data-role="sleeve-outline" d="([^"]+)"/)?.[1] ?? "").matchAll(/[ML] ([-\d.]+) ([-\d.]+)/g)].map(
      (match) => ({ x: Number(match[1]), y: Number(match[2]) }),
    );
    const atUnderarm = points.filter((point) => Math.abs(point.y - capStartY) < 0.05);
    expect(new Set(atUnderarm.map((point) => point.x)).size).toBeGreaterThan(2);
  });

  it("places Japanese notation from the underarm bind-off upward to the final bind-off", () => {
    const result = generateSetInSleevePattern(
      pattern({ audience: "misses", row: MISSES_7, stitchesPerInch: 5, rowsPerInch: 7 }),
    );
    const shaping = tryBuildSetInSleeveShapingNotationSvg(diagramInputFor(result))!;
    const cap = result.sleeveCap!;
    const piece = result.sleevePiece!;
    const nodes = diagramTexts(shaping);
    const capNodes = nodes.filter((node) => node.order !== null && node.kind);
    const byOrder = new Map<number, DiagramText[]>();
    for (const node of capNodes) {
      const group = byOrder.get(node.order!) ?? [];
      group.push(node);
      byOrder.set(node.order!, group);
    }
    const orders = [...byOrder.keys()].sort((a, b) => a - b);
    expect(byOrder.get(orders[0]!)!.every((node) => node.kind === "underarm-bind-off")).toBe(true);
    expect(byOrder.get(orders[0]!)!.map((node) => node.text)).toContain(
      formatBindOffNotation(cap.sleeve.initialBindOffStitchesEachSide),
    );
    expect(byOrder.get(orders[orders.length - 1]!)![0]?.kind).toBe("top-bind-off");
    expect(byOrder.get(orders[orders.length - 1]!)![0]?.text).toBe(
      formatBindOffNotation(cap.totals.finalStitches),
    );

    let previousY = Number.POSITIVE_INFINITY;
    for (const order of orders) {
      const group = byOrder.get(order)!;
      const y = group[0]!.y;
      expect(Math.max(...group.map((node) => node.y)) - Math.min(...group.map((node) => node.y))).toBeLessThan(0.05);
      expect(previousY).toBeGreaterThan(y);
      previousY = y;
    }
    for (const side of ["left", "right"]) {
      const column = capNodes.filter((node) => node.side === side).sort((a, b) => b.y - a.y);
      for (let i = 1; i < column.length; i++) {
        const below = column[i - 1]!;
        const above = column[i]!;
        if (below.y - above.y < 20) expect(Math.abs(below.x - above.x)).toBeGreaterThan(12);
      }
    }

    const left = capNodes.find((node) => node.kind === "underarm-bind-off" && node.side === "left")!;
    const right = capNodes.find((node) => node.kind === "underarm-bind-off" && node.side === "right")!;
    expect(left.text).toBe(right.text);
    expect(left.x).toBeLessThan(right.x);
    expect(left.y).toBeCloseTo(right.y, 1);

    const castOn = nodes.find((node) => node.role === "cast-on")!;
    const cuff = nodes.find((node) => node.role === "cuff")!;
    const finalBindOff = nodes.find((node) => node.role === "cap-bind-off")!;
    expect(castOn.y).toBeGreaterThan(cuff.y);
    expect(cuff.y).toBeGreaterThan(left.y);
    expect(finalBindOff.y).toBeLessThan(Number(diagramAttr(shaping, "data-cap-top-y")));

    const counters = nodes
      .filter((node) => node.role === "rc-landmark" && node.rowCounter !== null && node.rowCounter > 0)
      .sort((a, b) => a.rowCounter! - b.rowCounter!);
    expect(counters.map((node) => node.rowCounter)).toContain(piece.sleeveBodyRows);
    expect(counters.map((node) => node.rowCounter)).toContain(piece.sleeveBodyRows + cap.totals.capRows);
    for (let i = 1; i < counters.length; i++) {
      expect(counters[i]!.y).toBeLessThan(counters[i - 1]!.y);
    }
    expect(shaping).toContain(formatRcColon(piece.sleeveBodyRows));
    expect(shaping).toContain(formatRcColon(piece.sleeveBodyRows + cap.totals.capRows));
    expect(shaping).not.toMatch(/\bNaN\b/);
  });

  it("uses centimeters when that display unit is selected", () => {
    const result = generateSetInSleevePattern(
      pattern({ audience: "misses", row: MISSES_7, stitchesPerInch: 5, rowsPerInch: 7 }),
    );
    const cm = tryBuildSetInSleeveStitchesRowsSvg(diagramInputFor(result, "cm"))!;
    const inches = tryBuildSetInSleeveStitchesRowsSvg(diagramInputFor(result, "in"))!;
    expect(cm).toContain('data-display-unit="cm"');
    const wristSts = result.sleevePiece?.wristSts ?? 0;
    const wristCm = castOnEdgeDiagramLabel(wristSts, result.debug.stitchesPerInch, "cm");
    const wristIn = castOnEdgeDiagramLabel(wristSts, result.debug.stitchesPerInch, "in");
    for (const line of wristCm.split("\n")) expect(cm).toContain(line);
    for (const line of wristIn.split("\n")) expect(inches).toContain(line);
    expect(cm).not.toContain(wristIn.split("\n")[1] ?? " in");
  });

  it("follows a customized upper arm, cuff, and sleeve length without changing the written sleeve", () => {
    const data = customSleevePattern();
    const before = JSON.stringify(data);
    const result = generateSetInSleevePattern(data);
    expect(JSON.stringify(data)).toBe(before);
    const piece = result.sleevePiece!;
    const cap = result.sleeveCap!;
    const finished = result.sleeveFinishedInches!;
    expect(finished.wristInches).toBe(8);
    expect(finished.sleeveLengthInches).toBe(12);
    expect(cap.sleeve.finishedUpperArmInches).toBe(16);
    const written = result.sleeveDisplayRows
      .map((row) => {
        const rc = "rc" in row ? row.rc : undefined;
        const paragraphs = "paragraphs" in row ? (row.paragraphs ?? []) : [];
        const tip = "tipHtml" in row && row.tipHtml ? row.tipHtml.replace(/<[^>]+>/g, " ") : "";
        return [rc, ...paragraphs, tip].filter((part) => part && part.length > 0).join(" ");
      })
      .join("\n");
    expect(written).toContain(
      `Begin with ${cap.sleeve.upperArmStitches} stitches and the carriage on the`,
    );
    expect(written).toContain(
      `${formatRcColon(piece.sleeveBodyRows)} Bind off`,
    );
    expect(written).toContain(
      `${formatRcColon(piece.sleeveBodyRows + cap.totals.capRows)} Bind off the remaining ${cap.totals.finalStitches}`,
    );

    const sts = tryBuildSetInSleeveStitchesRowsSvg(diagramInputFor(result))!;
    const shaping = tryBuildSetInSleeveShapingNotationSvg(diagramInputFor(result))!;
    expect(sts).toContain(`${piece.wristSts} sts`);
    expect(sts).toContain(`${cap.sleeve.upperArmStitches} sts`);
    expect(sts).toContain(formatPatternDiagramMeasurement(8, "in"));
    expect(sts).toContain(formatPatternDiagramMeasurement(16, "in"));
    expect(sts).toContain(formatPatternDiagramMeasurement(12 - finished.cuffDepthInches!, "in"));
    expect(shaping).toContain(formatRcColon(piece.sleeveBodyRows));
    expect(diagramTexts(shaping).find((node) => node.kind === "underarm-bind-off")?.text).toBe(
      formatBindOffNotation(cap.sleeve.initialBindOffStitchesEachSide),
    );
    expect(diagramTexts(shaping).find((node) => node.kind === "top-bind-off")?.y).toBeLessThan(
      diagramTexts(shaping).find((node) => node.kind === "underarm-bind-off")!.y,
    );
    expectProportionalSleeve(sts, result);
    expect(diagramAttr(sts, "data-sleeve-outline") || sts).toContain("sleeve-outline");
    expect(sts.match(/data-role="sleeve-outline" d="([^"]+)"/)?.[1]).toBe(
      shaping.match(/data-role="sleeve-outline" d="([^"]+)"/)?.[1],
    );
  });

  it("draws a 17 inch sleeve body about 3.4 times a 5 inch cap, and keeps short sleeves in proportion", () => {
    const longBody = generateSetInSleevePattern({
      ...pattern({ audience: "misses", row: MISSES_7, stitchesPerInch: 5, rowsPerInch: 7 }),
      fit: {
        sizingChart: "misses",
        easeChoice: "standard",
        selectedMeasurements: computeDefaultMeasurementsFromChartRow(MISSES_7, "standard", {
          bodyShape: "straight",
        }),
        cbMeasurementOverrides: { sleeveLength: "19" },
        [DROP_SHOULDER_USER_EDITED_SLEEVE_FIELDS_KEY]: { sleeveLength: true },
      },
    });
    const bodyIn = longBody.sleeveFinishedInches!.sleeveLengthInches! - longBody.sleeveFinishedInches!.cuffDepthInches!;
    const capIn = longBody.sleeveCap!.totals.capHeightInches;
    expect(bodyIn).toBeCloseTo(17, 5);
    const sts = tryBuildSetInSleeveStitchesRowsSvg(diagramInputFor(longBody))!;
    const sections = sleeveSections(sts);
    expect(sections.body / sections.cap).toBeCloseTo(bodyIn / capIn, 2);
    expect(sections.body / sections.cap).toBeCloseTo((17 / 5) * (5 / capIn), 2);
    expect(17 / 5).toBeCloseTo(3.4, 5);

    const laidOpen = generateSetInSleevePattern({
      ...pattern({ audience: "misses", row: MISSES_7, stitchesPerInch: 7, rowsPerInch: 10 }),
      fit: {
        sizingChart: "misses",
        easeChoice: "standard",
        selectedMeasurements: computeDefaultMeasurementsFromChartRow(MISSES_7, "standard", {
          bodyShape: "straight",
        }),
        cbMeasurementOverrides: { upperArm: "14", wrist: "7.5", sleeveLength: "16.5", cuffDepth: "2" },
        [DROP_SHOULDER_USER_EDITED_SLEEVE_FIELDS_KEY]: {
          upperArm: true,
          sleeveLength: true,
          cuffCircumference: true,
          cuffDepth: true,
        },
      },
    });
    const laidOpenSvg = tryBuildSetInSleeveStitchesRowsSvg(diagramInputFor(laidOpen))!;
    const laidOpenSections = sleeveSections(laidOpenSvg);
    const laidOpenUpper = underarmAxisWidth(laidOpenSvg);
    const cuffToUnderarm = laidOpenSections.cuff + laidOpenSections.body;
    expect(laidOpen.sleeveFinishedInches?.sleeveLengthInches).toBeCloseTo(16.5, 2);
    expect(laidOpen.sleeveCap?.sleeve.finishedUpperArmInches).toBeCloseTo(14, 2);
    expect(laidOpenUpper / cuffToUnderarm).toBeCloseTo(14 / 16.5, 2);
    expect(laidOpenUpper / cuffToUnderarm).toBeCloseTo(0.8485, 2);
    const viewBox = laidOpenSvg.match(/viewBox="([^"]+)"/)?.[1]?.split(/\s+/).map(Number) ?? [];
    expect(viewBox[2]).not.toBe(430);
    expect(viewBox[2]! / laidOpenUpper).toBeGreaterThan(1);

    const samples = [
      pattern({ audience: "misses", row: MISSES_7, stitchesPerInch: 5, rowsPerInch: 7, sleeveLength: "long" }),
      pattern({ audience: "misses", row: MISSES_7, stitchesPerInch: 5, rowsPerInch: 7, sleeveLength: "short" }),
      pattern({ audience: "misses", row: MISSES_7, stitchesPerInch: 4, rowsPerInch: 6, sleeveLength: "long" }),
      pattern({ audience: "men", row: MEN_4X, stitchesPerInch: 6, rowsPerInch: 8, sleeveLength: "short" }),
      customSleevePattern(),
    ];
    const savedShape = generateSetInSleevePattern({
      ...pattern({
        audience: "misses",
        row: { ...MISSES_7, upper_arm: 11.75, wrist: 9, sleeve_length: 16.25 },
        stitchesPerInch: 7,
        rowsPerInch: 10,
      }),
      fit: {
        sizingChart: "misses",
        easeChoice: "standard",
        selectedMeasurements: computeDefaultMeasurementsFromChartRow(
          { ...MISSES_7, upper_arm: 11.75, wrist: 9, sleeve_length: 16.25 },
          "standard",
          { bodyShape: "straight" },
        ),
        cbMeasurementOverrides: { upperArm: "11.75", wrist: "9", sleeveLength: "16.25", cuffDepth: "2" },
        [DROP_SHOULDER_USER_EDITED_SLEEVE_FIELDS_KEY]: {
          upperArm: true,
          sleeveLength: true,
          cuffCircumference: true,
          cuffDepth: true,
        },
      },
    });
    const savedSts = tryBuildSetInSleeveStitchesRowsSvg(diagramInputFor(savedShape))!;
    const savedShaping = tryBuildSetInSleeveShapingNotationSvg(diagramInputFor(savedShape))!;
    const savedUpper = underarmAxisWidth(savedSts);
    const savedLength = sleeveSections(savedSts).cuff + sleeveSections(savedSts).body;
    expect(savedUpper / savedLength).toBeCloseTo(11.75 / 16.25, 3);
    expect(savedUpper / savedLength).toBeCloseTo(0.7231, 3);
    expect(savedSts).toContain('data-sleeve-schematic="laid-open-gauge-v1"');
    expect(savedShaping).toContain('data-sleeve-schematic="laid-open-gauge-v1"');
    expect(savedSts.match(/data-role="sleeve-outline" d="([^"]+)"/)?.[1]).toBe(
      savedShaping.match(/data-role="sleeve-outline" d="([^"]+)"/)?.[1],
    );
    const captionY = textBaseline(savedSts, "sleeve-length-caption");
    const noteY = textBaseline(savedSts, "sleeve-length-note");
    const capLabelY = textBaseline(savedSts, "cap-top-width");
    const capTopY = Number(diagramAttr(savedSts, "data-cap-top-y"));
    expect(noteY - captionY).toBeGreaterThanOrEqual(20);
    expect(capLabelY - noteY).toBeGreaterThanOrEqual(28);
    expect(capTopY).toBeGreaterThan(capLabelY + 30);

    const sample = generateSetInSleevePattern(buildSetInSleeveTesterSampleGeneratorInput());
    const sampleSvg = tryBuildSetInSleeveStitchesRowsSvg(diagramInputFor(sample))!;
    expect(sampleSvg).not.toContain("sleeve width at the underarm");
    expect(sampleSvg).toContain("62 sts");
    expect(sampleSvg).toContain("12.25 in");
    const sampleCapStart = Number(diagramAttr(sampleSvg, "data-cap-start-y"));
    const marker = dimensionLine(sampleSvg, "upper-arm-width");
    const underarm = svgLine(sampleSvg, 'data-sleeve-upper-arm-axis="true"');
    const countY = textBaseline(sampleSvg, "upper-arm-width");
    expect(marker.y).toBeGreaterThan(sampleCapStart);
    expect(marker.y).toBeLessThan(sampleCapStart + 24);
    expect(countY).toBeGreaterThan(marker.y + 20);
    const leftInset = marker.x1 - underarm.x1;
    const rightInset = underarm.x2 - marker.x2;
    expect(leftInset).toBeGreaterThan(12);
    expect(rightInset).toBeCloseTo(leftInset, 1);
    expect((marker.x1 + marker.x2) / 2).toBeCloseTo((underarm.x1 + underarm.x2) / 2, 1);
    expect(sampleSvg).toMatch(/data-role="cap-start"[^>]*stroke="transparent"/);
    const visibleAtUnderarm = horizontalLines(sampleSvg).filter(
      (line) =>
        line.stroke !== "transparent" &&
        Math.abs(line.y1 - sampleCapStart) < 30 &&
        Math.abs(line.x2 - line.x1) > 80,
    );
    expect(visibleAtUnderarm).toEqual([
      expect.objectContaining({ x1: marker.x1, x2: marker.x2, y1: marker.y }),
    ]);
    const markerGroup = sampleSvg.match(/data-upper-arm-width="true">([\s\S]*?)<\/g>/)?.[1] ?? "";
    expect(markerGroup.match(/<rect\b/g)?.length).toBe(2);
    const sampleShaping = tryBuildSetInSleeveShapingNotationSvg(diagramInputFor(sample))!;
    expect(
      horizontalLines(sampleShaping).filter(
        (line) =>
          line.stroke !== "transparent" &&
          Math.abs(line.y1 - sampleCapStart) < 30 &&
          Math.abs(line.x2 - line.x1) > 80,
      ),
    ).toEqual([]);
    expect(sampleShaping).toContain('data-role="sleeve-outline"');
    const capHeight = dimensionLine(sampleSvg, "cap-height");
    const sleeveLength = dimensionLine(sampleSvg, "sleeve-body-length");
    expect(capHeight.x).toBeCloseTo(sleeveLength.x, 2);
    expect(capHeight.y2).toBeCloseTo(sleeveLength.y1, 2);
    expect(capHeight.y2).toBeCloseTo(sampleCapStart, 2);

    for (const data of samples) {
      const result = generateSetInSleevePattern(data);
      const diagram = tryBuildSetInSleeveStitchesRowsSvg(diagramInputFor(result))!;
      const shaping = tryBuildSetInSleeveShapingNotationSvg(diagramInputFor(result))!;
      expectProportionalSleeve(diagram, result);
      expect(diagram.match(/data-role="sleeve-outline" d="([^"]+)"/)?.[1]).toBe(
        shaping.match(/data-role="sleeve-outline" d="([^"]+)"/)?.[1],
      );
    }
  });
});

function sleeveSections(svg: string) {
  const wristY = Number(diagramAttr(svg, "data-wrist-y"));
  const cuffJoinY = Number(diagramAttr(svg, "data-cuff-join-y"));
  const capStartY = Number(diagramAttr(svg, "data-cap-start-y"));
  const capTopY = Number(diagramAttr(svg, "data-cap-top-y"));
  return {
    cuff: wristY - cuffJoinY,
    body: cuffJoinY - capStartY,
    cap: capStartY - capTopY,
  };
}

function horizontalLines(svg: string): { x1: number; x2: number; y1: number; y2: number; stroke: string }[] {
  return [...svg.matchAll(/<line\b[^>]*>/g)].flatMap((tag) => {
    const value = (name: string) => tag[0].match(new RegExp(`${name}="([^"]+)"`))?.[1] ?? "";
    const x1 = Number(value("x1"));
    const x2 = Number(value("x2"));
    const y1 = Number(value("y1"));
    const y2 = Number(value("y2"));
    if (Math.abs(y1 - y2) > 0.5 || Math.abs(x2 - x1) < 20) return [];
    return [{ x1, x2, y1, y2, stroke: value("stroke") }];
  });
}

function svgLine(svg: string, marker: string): { x1: number; x2: number; y1: number; y2: number; x: number; y: number } {
  const tag = svg.match(new RegExp(`<line\\b[^>]*${marker}[^>]*>`)) ?? svg.match(new RegExp(`<line\\b[^>]*data-${marker}="true"[^>]*>`));
  const value = (name: string) => Number(tag?.[0].match(new RegExp(`${name}="([^"]+)"`))?.[1]);
  const x1 = value("x1");
  const x2 = value("x2");
  const y1 = value("y1");
  const y2 = value("y2");
  return { x1, x2, y1, y2, x: x1, y: y1 };
}

function dimensionLine(svg: string, role: string) {
  const group = svg.match(new RegExp(`data-${role}="true">([\\s\\S]*?)</g>`));
  const tag = group?.[1].match(/<line\b[^>]*>/)?.[0] ?? "";
  const value = (name: string) => Number(tag.match(new RegExp(`${name}="([^"]+)"`))?.[1]);
  const x1 = value("x1");
  const x2 = value("x2");
  const y1 = value("y1");
  const y2 = value("y2");
  return { x1, x2, y1, y2, x: x1, y: y1 };
}

function textBaseline(svg: string, role: string): number {
  const group = svg.match(new RegExp(`data-${role}="true">([\\s\\S]*?)</g>`));
  const own = svg.match(new RegExp(`data-role="${role}"[^>]*\\sy="([^"]+)"`));
  const nested = group?.[1].match(/<text[^>]*\sy="([^"]+)"/);
  return Number(own?.[1] ?? nested?.[1]);
}

function underarmAxisWidth(svg: string): number {
  const line = svgLine(svg, 'data-sleeve-upper-arm-axis="true"');
  return Math.abs(line.x2 - line.x1);
}

function groupWidth(svg: string, attr: string): number {
  const group = svg.match(new RegExp(`data-${attr}="true">([\\s\\S]*?)</g>`));
  const lines = [...(group?.[1] ?? "").matchAll(/<line\b[^>]*\bx1="([^"]+)"[^>]*\bx2="([^"]+)"/g)];
  const widths = lines.map((line) => Math.abs(Number(line[2]) - Number(line[1])));
  return Math.max(0, ...widths);
}

function expectProportionalSleeve(svg: string, result: ReturnType<typeof generateSetInSleevePattern>) {
  const finished = result.sleeveFinishedInches!;
  const cap = result.sleeveCap!;
  const cuffIn = finished.cuffDepthInches!;
  const bodyIn = finished.sleeveLengthInches! - cuffIn;
  const capIn = cap.totals.capHeightInches;
  const sections = sleeveSections(svg);
  const pxPerInch = sections.body / bodyIn;
  expect(sections.cuff / cuffIn).toBeCloseTo(pxPerInch, 1);
  expect(sections.cap / capIn).toBeCloseTo(pxPerInch, 1);
  expect(sections.cuff + sections.body).toBeCloseTo((cuffIn + bodyIn) * pxPerInch, 1);
  const upperW = underarmAxisWidth(svg);
  const wristW = groupWidth(svg, "wrist-width");
  const topW = groupWidth(svg, "cap-top-width");
  expect(upperW / cap.sleeve.finishedUpperArmInches).toBeCloseTo(pxPerInch, 1);
  expect(wristW / finished.wristInches!).toBeCloseTo(pxPerInch, 1);
  expect(topW / cap.totals.finalWidthInches).toBeCloseTo(pxPerInch, 1);
  expect(upperW / (sections.cuff + sections.body)).toBeCloseTo(
    cap.sleeve.finishedUpperArmInches / finished.sleeveLengthInches!,
    2,
  );
  const capStartY = Number(diagramAttr(svg, "data-cap-start-y"));
  const path = svg.match(/data-role="sleeve-outline" d="([^"]+)"/)?.[1] ?? "";
  const points = [...path.matchAll(/[ML] ([-\d.]+) ([-\d.]+)/g)].map((match) => ({
    x: Number(match[1]),
    y: Number(match[2]),
  }));
  const midX = points.reduce((sum, point) => sum + point.x, 0) / points.length;
  const capRight = points.filter((point) => point.x > midX && point.y <= capStartY + 0.2);
  expect(new Set(capRight.map((point) => point.x.toFixed(1))).size).toBeGreaterThan(2);
}
