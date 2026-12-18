import { afterEach, describe, expect, it, vi } from "vitest";
import { buildSleevelessFinishingPrintListHtml } from "./sleevelessPatternFinishingHtml";
import { sleevelessFinishingFromPattern } from "./sleevelessPatternFinishing";
import { buildSleevelessScreenBasicsSummaryDlHtml } from "./sleevelessPrintBasicsSummaryHtml";
import { validatePatternBuilderRequired } from "./patternBuilderValidation";
import { mergedPatternForDisplayFromSources } from "./sleevelessPatternBuilderMerge";
import {
  buildSetInSleeveDiagramModel,
  setInSleeveCapNotationLines,
  setInSleeveCapOutlineMarks,
} from "./setInSleeve/setInSleeveDiagram";
import { generateSetInSleevePattern } from "./setInSleevePatternOutput";
import {
  SET_IN_SLEEVE_CAP_TIP_ID,
  SET_IN_SLEEVE_CAP_TIP_TITLE,
} from "./setInSleeve/setInSleeveInstructions";
import { renderPatternDisplayRowsHtml } from "./sleevelessPatternDisplayHtml";
import { renderSleevelessPrintPieceHtml } from "./sleevelessPatternPrintRender";
import {
  armholeLocalRcActiveShoulderChecklistStart,
  buildActiveSideInstructionTableRows,
} from "./neckShoulderActiveSideChecklist";
import { SET_IN_CARDIGAN_FRONT_OPPOSITE_FRONT_SENTENCE } from "./neckShoulderActiveIntroCopy";
import {
  FINAL_SHOULDER_HOLD_NO_KNIT_SENTENCE,
  renderNeckShoulderShapingChartTableOnlyHtml,
} from "./neckShoulderShapingChartHtml";
import { renderSleevelessPatternTabFrontChartTableHtml } from "./sleevelessFrontChartIntroHtml";
import {
  buildSetInSleeveTesterSampleDraft,
  buildSetInSleeveTesterSampleGeneratorInput,
  SET_IN_SLEEVE_TESTER_SAMPLE_PATH,
} from "./setInSleeveTesterSample";
import {
  clearSetInSleeveTesterSampleLock,
  engageSetInSleeveTesterSampleLock,
} from "./setInSleeveTesterSampleLock";
import { isSetInSleeveTesterSamplePath } from "./setInSleeveTesterSamplePath";
import { clearCurrentPattern, getCurrentPattern, getPatternData, saveCurrentPattern } from "./patternStorage";
import { resolvePatternMembershipGateDecision } from "./patternMembershipPageGate";
import { invalidateSleevelessUserAccessCache } from "./sleevelessPatternSystemAccessClient";

afterEach(() => {
  clearSetInSleeveTesterSampleLock();
  vi.unstubAllGlobals();
});

describe("Misses size 3 set-in sleeve tester sample", () => {
  it("accepts only the fixed sample path", () => {
    expect(isSetInSleeveTesterSamplePath(SET_IN_SLEEVE_TESTER_SAMPLE_PATH)).toBe(true);
    expect(isSetInSleeveTesterSamplePath(`${SET_IN_SLEEVE_TESTER_SAMPLE_PATH}/`)).toBe(true);
    expect(isSetInSleeveTesterSamplePath("/patterns/set-in-sleeve/pattern/")).toBe(false);
    expect(isSetInSleeveTesterSamplePath("/patterns/set-in-sleeve/builder")).toBe(false);
    expect(isSetInSleeveTesterSamplePath("/patterns/set-in-sleeve/sample/other")).toBe(false);
    expect(isSetInSleeveTesterSamplePath("/patterns/set-in-sleeve/sample/welcome")).toBe(false);
  });

  it("uses the Misses size 3 cardigan inputs and knits the back in one piece", () => {
    const input = buildSetInSleeveTesterSampleGeneratorInput();
    const style = input.style as Record<string, unknown>;
    const fit = input.fit as Record<string, unknown>;
    const gauge = input.yarnGaugeMachine as Record<string, unknown>;
    expect(style.garmentStyle).toBe("cardigan");
    expect(style.centerSeams).toBe(false);
    expect(style.neckline).toBe("round");
    expect(style.bodyShape).toBe("straight");
    expect(style.sleeveLength).toBe("long");
    expect(fit.sizingChart).toBe("misses");
    expect((input.style as { recipientCategory?: string }).recipientCategory).toBe("misses");
    const measurements = fit.selectedMeasurements as Record<string, number>;
    expect(measurements.finished_bust_chest).toBe(36.5);
    expect(fit.easeChoice).toBe("standard");
    expect(gauge.gaugeStitchesPerInch).toBe(5);
    expect(gauge.gaugeRowsPerInch).toBe(7);
    expect(gauge.availableNeedles).toBe(200);

    const result = generateSetInSleevePattern(input);
    const text = [...result.displayRows, ...result.frontDisplayRows, ...result.sleeveDisplayRows, ...result.overviewRows]
      .map((row) => (row.kind === "block" ? (row.paragraphs ?? []).join(" ") : row.title ?? ""))
      .join("\n");
    expect(result.centerSeams).toBeUndefined();
    expect(text).not.toContain("LEFT BACK");
    expect(text).not.toContain("RIGHT BACK");
    expect(text).not.toContain("center-back seam");
    expect(text).toContain("Bind off 5 stitches at the beginning of each of the next 2 rows.");
    expect(text).toContain("Bind off 3 stitches at the beginning of each of the next 2 rows.");
    expect(text).toContain("Bind off 2 stitches at the beginning of each of the next 2 rows.");
    expect(text).toContain("Decrease 1 stitch at each armhole edge every other row, 4 times (RC: 006, 008, 010, 012).");
    expect(text).toContain("Knit 30 rows even.");
    expect(result.setInArmholePlan).toMatchObject({
      initialBindOffStitchesEachSide: 5,
      stairStepBindOffsEachSide: [3, 2],
      decreaseStitchesEachSide: 4,
      decreaseRows: 8,
      straightRows: 37,
      totalRows: 51,
    });
    expect(result.sleeveCap).toMatchObject({
      sleeve: { upperArmStitches: 62 },
      totals: { finalStitches: 4, capRows: 31 },
      armhole: { straightRows: 37, sewingStraightRows: 30 },
    });
    const finishing = sleevelessFinishingFromPattern(input, result.debug);
    const html = buildSleevelessFinishingPrintListHtml(finishing);
    expect(html).not.toContain("center-back seam");
    expect(html).not.toContain("center-front seam");
    expect(html).toContain("Join shoulders");

    const backText = result.displayRows
      .map((row) => (row.kind === "block" ? (row.paragraphs ?? []).join("\n") : ""))
      .join("\n");
    expect(backText).toContain("Work the hem using your preferred hem or ribbing method.");
    expect(backText).toContain("The finished hem is 92 stitches wide and 14 rows deep.");
    expect(backText).toContain(
      "When the hem is complete, set the row counter to RC: 014 before starting the body.",
    );
    expect(backText).not.toContain("Folded mock ribbing");
    expect(backText.match(/set the row counter to RC: 014 before starting the body/g)).toHaveLength(1);
    const hemTip = result.displayRows.find(
      (row) => row.kind === "block" && row.tipId === "sweater-body-hem-methods",
    );
    expect(hemTip && hemTip.kind === "block" ? hemTip.tipHtml : "").toContain(
      "If you're using folded mock ribbing, knit 28 rows for a finished depth of 14 rows.",
    );

    const screen = renderPatternDisplayRowsHtml(result.displayRows, { pieceSectionId: "back" });
    const printed = renderSleevelessPrintPieceHtml(result.displayRows, "", "back");
    const printedPlain = printed.replace(/<[^>]+>/g, " ");
    const screenPlain = screen.replace(/<[^>]+>/g, " ");
    const holdAt = screenPlain.search(/Set your machine to\s+HOLD\s*\./);
    const lifelineAt = screenPlain.toLowerCase().search(/lifeline\s+before dividing the neckline/);
    expect(holdAt).toBeGreaterThan(-1);
    expect(lifelineAt).toBeGreaterThan(holdAt);
    expect(screen).toContain('data-glossary-id="185"');
    expect(screen).toContain("Holding Position");
    expect(printed).toContain('data-glossary-id="185"');
    expect(printedPlain).toMatch(/Set your machine to\s+HOLD\s*\./);
    expect(printedPlain.toLowerCase().search(/lifeline\s+before dividing the neckline/)).toBeGreaterThan(
      printedPlain.search(/Set your machine to\s+HOLD\s*\./),
    );
    expect(printedPlain).toContain("The finished hem is 92 stitches wide and 14 rows deep.");
    expect(printedPlain).toContain(
      "If you're using folded mock ribbing, knit 28 rows for a finished depth of 14 rows.",
    );
    expect(result.frontDisplayRows.some((row) =>
      row.kind === "block" && (row.trustedParagraphs ?? []).some((line) => line.includes('data-glossary-id="185"')),
    )).toBe(false);
  });

  it("keeps the 51-row armhole and does not knit the last empty shoulder hold", () => {
    const input = buildSetInSleeveTesterSampleGeneratorInput();
    const result = generateSetInSleevePattern(input);
    expect(result.debug.armholeRows).toBe(51);
    expect(result.setInArmholePlan?.totalRows).toBe(51);
    const chart = result.neckShoulderShapingChart;
    expect(chart).toBeTruthy();
    if (!chart) return;
    const rcStart = armholeLocalRcActiveShoulderChecklistStart(chart, result.debug.armholeStartRow, {
      includeCenterNecklineSetupRow: true,
    });
    const checklist = renderNeckShoulderShapingChartTableOnlyHtml(chart, "ns-shaping-chart-back", "", {
      activeSideOnly: true,
      activeSideRcStart: rcStart,
      includeCenterNecklineSetupRow: true,
      hideCenterNecklineSetupRow: true,
      tableHeading: "First Shoulder Checklist",
      collapsibleDefaultOpen: false,
      resetRowCounterForSecondShoulder: true,
      shoulderStartingSetup: true,
      finishHeldNecklineAfterSecondShoulder: true,
    });
    const printed = renderSleevelessPrintPieceHtml(result.displayRows, checklist, "back");
    for (const html of [checklist, printed]) {
      const at051 = checklistRowsPlain(html, "051");
      const at050 = checklistRowsPlain(html, "050");
      expect(at051).toHaveLength(2);
      expect(at050).toHaveLength(2);
      for (const row of at051) expect(row).toContain(FINAL_SHOULDER_HOLD_NO_KNIT_SENTENCE);
      for (const row of at050) expect(row).not.toContain(FINAL_SHOULDER_HOLD_NO_KNIT_SENTENCE);
    }
    expect(result.debug.armholeRows).toBe(51);
    const plain = checklist.replace(/<[^>]+>/g, " ").replace(/\u00a0/g, " ");
    expect(plain).toContain("Hold 4 sts");
    expect(plain).toContain(
      "Put these needles into hold opposite the carriage. Knit across. Wrap the needle beside the working stitches.",
    );
    expect(plain).toContain(
      "Put these needles into hold opposite the carriage. Knit back. Wrap the needle beside the working stitches.",
    );
    expect(plain).not.toContain("on the carriage side");
    expect(plain).not.toContain("Bind off OR hold");
    const setupRows = buildActiveSideInstructionTableRows(chart, rcStart, {
      includeCenterNecklineSetupRow: true,
    });
    expect(setupRows.some((row) => row.action.includes("Place center 16 neckline stitches in hold"))).toBe(true);
    const backText = result.displayRows
      .map((row) => (row.kind === "block" ? (row.paragraphs ?? []).join(" ") : ""))
      .join("\n");
    const armholeAt = backText.indexOf("Insert a lifeline before you begin armhole shaping.");
    const bindOffAt = backText.indexOf("Bind off 5 stitches at the beginning");
    expect(armholeAt).toBeGreaterThan(-1);
    expect(bindOffAt).toBeGreaterThan(armholeAt);
    const sleeveText = result.sleeveDisplayRows
      .map((row) => (row.kind === "block" ? (row.paragraphs ?? []).join(" ") : ""))
      .join("\n");
    const finalAt = sleeveText.indexOf("Bind off the remaining 4 stitches without knitting another row.");
    const markerAt = sleeveText.indexOf(
      "Place a marker at the center of the bind-off edge. Line it up with the shoulder seam when you set in the sleeve.",
    );
    expect(finalAt).toBeGreaterThan(-1);
    expect(markerAt).toBeGreaterThan(finalAt);
  });

  it("keeps one front shoulder checklist and names the opposite-front edges", () => {
    const result = generateSetInSleevePattern(buildSetInSleeveTesterSampleGeneratorInput());
    const html = renderSleevelessPatternTabFrontChartTableHtml(result, {
      relocateIntro: true,
    });
    expect(html).toContain("First Shoulder Checklist");
    expect(html).toContain(SET_IN_CARDIGAN_FRONT_OPPOSITE_FRONT_SENTENCE);
    expect(html).not.toContain("reversing the edge shaping");
    expect(html).not.toContain("Second Shoulder Checklist");
    expect(html).not.toContain("Opposite Front Shoulder Checklist");
    expect(html).not.toContain("ns-shaping-chart--second-shoulder");
  });

  it("draws a rounded sleeve cap that follows the written cap shaping", () => {
    const result = generateSetInSleevePattern(buildSetInSleeveTesterSampleGeneratorInput());
    const cap = result.sleeveCap;
    expect(cap).toBeTruthy();
    if (!cap) return;
    const writtenCounts = sleeveCapStitchCounts(result.sleeveDisplayRows);
    const marks = setInSleeveCapOutlineMarks(cap);
    expect(marks[0]).toEqual({ rowsFromCapStart: 0, stitches: cap.sleeve.upperArmStitches });
    expect(marks.at(-1)?.stitches).toBe(cap.totals.finalStitches);
    expect(marks.at(-1)?.rowsFromCapStart).toBe(cap.totals.capRows);
    for (const count of writtenCounts) {
      expect(marks.some((mark) => mark.stitches === count)).toBe(true);
    }

    const model = buildSetInSleeveDiagramModel({
      sleevePiece: result.sleevePiece,
      sleeveCap: cap,
      stitchesPerInch: 5,
    });
    expect(model).toBeTruthy();
    if (!model) return;
    expect(model.stitchesPerInch).toBeCloseTo(cap.sleeve.upperArmStitches / cap.sleeve.finishedUpperArmInches);
    expect(model.rowsPerInch).toBeCloseTo(cap.totals.capRows / cap.totals.capHeightInches);
    expect(model.capHeightInches).toBeLessThan(model.upperArmInches * 0.45);

    const outline = marks.map((mark) => ({
      height: mark.rowsFromCapStart / model.rowsPerInch,
      halfWidth: mark.stitches / model.stitchesPerInch / 2,
    }));
    const shoulder = outline.findIndex((point, index) => {
      const next = outline[index + 1];
      return Boolean(next && next.height > point.height && next.halfWidth < point.halfWidth);
    });
    const start = outline[shoulder];
    const end = outline.at(-1);
    expect(start).toBeTruthy();
    expect(end).toBeTruthy();
    if (!start || !end) return;
    const midHeight = (start.height + end.height) / 2;
    const before = [...outline].reverse().find((point) => point.height <= midHeight);
    const after = outline.find((point) => point.height >= midHeight);
    expect(before && after).toBeTruthy();
    if (!before || !after || after.height === before.height) return;
    const span = (midHeight - before.height) / (after.height - before.height);
    const actual = before.halfWidth + (after.halfWidth - before.halfWidth) * span;
    const straight =
      start.halfWidth +
      ((end.halfWidth - start.halfWidth) * (midHeight - start.height)) / (end.height - start.height);
    expect(actual).toBeGreaterThan(straight + 0.2);
  });

  it("writes a one-time two-row cap decrease as a decrease plus one even row", () => {
    const result = generateSetInSleevePattern(buildSetInSleeveTesterSampleGeneratorInput());
    const cap = result.sleeveCap;
    expect(cap).toBeTruthy();
    if (!cap) return;
    const sentence = "Decrease 1 stitch on each side. Knit 1 row even.";
    const capBlocks = result.sleeveDisplayRows.filter(
      (row) => row.kind === "block" && row.rc,
    );
    const at = (rc: string) => capBlocks.find((row) => row.kind === "block" && row.rc === rc);
    const row108 = at("RC: 108");
    const row110 = at("RC: 110");
    const row124 = at("RC: 124");
    const row126 = at("RC: 126");
    expect(row108?.kind === "block" ? row108.paragraphs : []).toEqual([sentence]);
    expect(row108?.kind === "block" ? row108.stitchCount : undefined).toBe(42);
    expect(row124?.kind === "block" ? row124.paragraphs : []).toEqual([sentence]);
    expect(row124?.kind === "block" ? row124.stitchCount : undefined).toBe(22);
    expect(row110?.kind === "block" ? row110.paragraphs : []).toEqual([
      "Decrease 1 stitch on each side every row, 3 times.",
    ]);
    expect(row110?.kind === "block" ? row110.stitchCount : undefined).toBe(40);
    expect(row126?.kind === "block" ? row126.paragraphs : []).toEqual([
      "Decrease 1 stitch on each side every row, 3 times.",
    ]);
    expect(row126?.kind === "block" ? row126.stitchCount : undefined).toBe(20);

    const chart = result.sleeveDisplayRows.find(
      (row) => row.kind === "block" && row.sleeveShapingChartId === "set-in-sleeve-cap-shaping-chart",
    );
    const chartRows = chart && chart.kind === "block" ? chart.sleeveShapingChartRows ?? [] : [];
    expect(chartRows.filter((row) => [108, 110, 124, 126].includes(row.rc)).map((row) => ({
      rc: row.rc,
      action: row.action,
      stitches: row.stitchesRemaining,
    }))).toEqual([
      { rc: 108, action: "Decrease 1 stitch on each side", stitches: 42 },
      { rc: 110, action: "Decrease 1 stitch on each side", stitches: 40 },
      { rc: 124, action: "Decrease 1 stitch on each side", stitches: 22 },
      { rc: 126, action: "Decrease 1 stitch on each side", stitches: 20 },
    ]);
    expect(setInSleeveCapNotationLines(cap)).toEqual(
      expect.arrayContaining(["1s-2r-1x", "1s-1r-3x"]),
    );
    expect(setInSleeveCapNotationLines(cap).filter((line) => line === "1s-2r-1x")).toHaveLength(2);

    const screen = renderPatternDisplayRowsHtml(result.sleeveDisplayRows, { pieceSectionId: "sleeve" });
    const print = renderSleevelessPrintPieceHtml(result.sleeveDisplayRows, "", "sleeve");
    for (const html of [screen, print]) {
      expect(html).toContain(sentence);
      expect(html).toContain("RC: 108");
      expect(html).toContain("RC: 110");
      expect(html).toContain("RC: 124");
      expect(html).toContain("RC: 126");
      expect(html).not.toContain("every 2 rows, 1 time");
    }
  });

  it("binds off the remaining sleeve-cap stitches with the preferred method and no extra row", () => {
    const result = generateSetInSleevePattern(buildSetInSleeveTesterSampleGeneratorInput());
    const cap = result.sleeveCap;
    expect(cap?.totals.finalStitches).toBe(4);
    if (!cap) return;
    const sentence =
      "Bind off the remaining 4 stitches using your preferred bind-off method. This bind-off does not add a knitted row.";
    const finalRc = (result.sleevePiece?.sleeveBodyRows ?? 0) + cap.totals.capRows;
    const written = result.sleeveDisplayRows.find(
      (row) => row.kind === "block" && row.paragraphs?.includes(sentence),
    );
    expect(written?.kind === "block" ? written.rc : "").toBe(`RC: ${String(finalRc).padStart(3, "0")}`);
    expect(written?.kind === "block" ? written.stitchCount : undefined).toBe(4);
    const chart = result.sleeveDisplayRows.find(
      (row) => row.kind === "block" && row.sleeveShapingChartId === "set-in-sleeve-cap-shaping-chart",
    );
    const last = chart && chart.kind === "block" ? chart.sleeveShapingChartRows?.at(-1) : undefined;
    expect(last).toMatchObject({
      rc: finalRc,
      action: sentence,
      edge: "All stitches",
      stitchesRemaining: 4,
    });
    const screen = renderPatternDisplayRowsHtml(result.sleeveDisplayRows, { pieceSectionId: "sleeve" });
    const print = renderSleevelessPrintPieceHtml(result.sleeveDisplayRows, "", "sleeve");
    expect(screen).toContain(sentence);
    expect(print).toContain(sentence);
    expect(screen).not.toContain("without knitting another row");
    expect(print).not.toContain("without knitting another row");
  });

  it("shows Misses size 3, cardigan, and the 4-inch gauge without a center-back seam", () => {
    const draft = buildSetInSleeveTesterSampleDraft();
    const merged = mergedPatternForDisplayFromSources(
      draft.record as unknown as Record<string, unknown>,
      draft.builderData,
    );
    const html = buildSleevelessScreenBasicsSummaryDlHtml(merged, draft.builderData);
    expect(html).toContain("Misses");
    expect(html).toContain("Chart size 3");
    expect(html).not.toContain("Chart size 6X");
    expect(html).toContain("Cardigan");
    expect(html).toContain('20 sts / 28 rows over 4"');
    expect(html).not.toContain("Center back seam");
    expect(validatePatternBuilderRequired(merged).ok).toBe(true);
  });

  it("keeps a signed-out visitor on this preset and does not write their draft", () => {
    const store = new Map<string, string>();
    store.set("kbm_current_pattern", JSON.stringify({ id: "visitor-draft", style: { garmentStyle: "pullover" } }));
    viLikeLocalStorage(store);
    engageSetInSleeveTesterSampleLock(buildSetInSleeveTesterSampleDraft());
    expect(getCurrentPattern().patternProject?.title).toBe("Misses Size 3 set-in sleeve cardigan");
    expect((getCurrentPattern().style as { centerSeams?: boolean }).centerSeams).toBe(false);
    expect(getPatternData().yarnGaugeMachine).toMatchObject({
      gaugeStitchesPerInch: 5,
      gaugeRowsPerInch: 7,
    });
    saveCurrentPattern({ style: { centerSeams: true, garmentStyle: "pullover" } });
    expect((getCurrentPattern().style as { centerSeams?: boolean }).centerSeams).toBe(false);
    expect(store.get("kbm_current_pattern")).toContain("visitor-draft");
  });

  it("does not create or replace a working draft before the sample lock is filled", () => {
    const store = new Map<string, string>();
    store.set("kbm_current_pattern", JSON.stringify({ id: "visitor-draft", style: { garmentStyle: "pullover" } }));
    store.set("patternBuilderData", JSON.stringify({ style: { garmentStyle: "pullover" } }));
    viLikeLocalStorage(store);
    vi.stubGlobal("window", {
      location: { pathname: SET_IN_SLEEVE_TESTER_SAMPLE_PATH, search: "?gauge=9" },
    });
    clearSetInSleeveTesterSampleLock();
    expect(getCurrentPattern().id).toBe("set-in-sleeve-tester-sample-misses-size-3-cardigan");
    saveCurrentPattern({ style: { garmentStyle: "pullover", centerSeams: false } });
    clearCurrentPattern();
    expect(store.get("kbm_current_pattern")).toContain("visitor-draft");
    expect(store.get("patternBuilderData")).toContain("pullover");
  });

  it("opens the sample without membership and leaves the builder locked", async () => {
    const signedOut = {
      getCurrentMember: async () => ({ data: null }),
      getAppAndMember: async () => ({ data: { app: {}, member: null } }),
    };
    vi.stubGlobal("window", {
      location: { hostname: "kin-dev.netlify.app", pathname: SET_IN_SLEEVE_TESTER_SAMPLE_PATH, search: "" },
      $memberstackDom: signedOut,
    });
    invalidateSleevelessUserAccessCache();
    await expect(resolvePatternMembershipGateDecision()).resolves.toMatchObject({ state: "sample" });

    vi.stubGlobal("window", {
      location: { hostname: "knititnow.com", pathname: SET_IN_SLEEVE_TESTER_SAMPLE_PATH, search: "?gauge=9" },
      $memberstackDom: signedOut,
    });
    invalidateSleevelessUserAccessCache();
    await expect(resolvePatternMembershipGateDecision()).resolves.toMatchObject({ state: "sample" });

    vi.stubGlobal("window", {
      location: { hostname: "kin-dev.netlify.app", pathname: "/patterns/set-in-sleeve/builder", search: "" },
      $memberstackDom: signedOut,
    });
    invalidateSleevelessUserAccessCache();
    await expect(resolvePatternMembershipGateDecision()).resolves.toMatchObject({ state: "locked" });
    vi.unstubAllGlobals();
  });

  it("gives the first sleeve-cap shaping step the same block gap as the next step", () => {
    const result = generateSetInSleevePattern(buildSetInSleeveTesterSampleGeneratorInput());
    const capStart = result.sleeveDisplayRows.findIndex(
      (row) => row.kind === "section" && row.title === "SLEEVE CAP",
    );
    const capRows = result.sleeveDisplayRows.slice(capStart + 1);
    const intro = capRows[0];
    const firstStep = capRows[1];
    const nextStep = capRows[2];
    expect(intro?.kind).toBe("block");
    expect(firstStep?.kind).toBe("block");
    expect(nextStep?.kind).toBe("block");
    if (intro?.kind !== "block" || firstStep?.kind !== "block" || nextStep?.kind !== "block") return;
    expect(intro.rc).toBeUndefined();
    expect(intro.paragraphs).toEqual([]);
    expect(intro.tipId).toBe(SET_IN_SLEEVE_CAP_TIP_ID);
    expect(intro.tipHtml).toContain(SET_IN_SLEEVE_CAP_TIP_TITLE);
    expect(intro.tipHtml).toContain("Begin with 62 stitches and the carriage on the right.");
    expect(intro.tipHtml).toContain("Use your preferred bind-off method.");
    expect(intro.tipHtml).toContain(
      "For each shaping bind-off, bind off at the carriage edge, then knit across. Work the next shaping step at its listed row count.",
    );
    expect(intro.tipHtml).toContain(
      "Work the initial bind-offs one side at a time, alternating sides.",
    );
    expect(firstStep.rc).toBe("RC: 102");
    expect(firstStep.paragraphs).toEqual([
      "Bind off 5 stitches at the beginning of each of the next 2 rows.",
    ]);
    expect(firstStep.stitchCount).toBe(62);
    expect(nextStep.rc).toBe("RC: 104");
  });
});

function checklistRowsPlain(html: string, rc: string): string[] {
  const pattern = new RegExp(`ns-shaping-chart__row-counter-number">${rc}<[\\s\\S]*?</tr>`, "g");
  return [...html.matchAll(pattern)].map((match) =>
    (match[0] ?? "").replace(/<[^>]+>/g, " ").replace(/\u00a0/g, " ").replace(/\s+/g, " ").trim(),
  );
}

function sleeveCapStitchCounts(
  rows: { kind: string; title?: string; stitchCount?: number; paragraphs?: string[] }[],
): number[] {
  const counts: number[] = [];
  let inCap = false;
  for (const row of rows) {
    if (row.kind === "section") {
      inCap = row.title === "SLEEVE CAP";
      continue;
    }
    if (!inCap || row.kind !== "block") continue;
    const begin = (row.paragraphs ?? []).join(" ").match(/Begin with (\d+) stitches/);
    if (begin) counts.push(Number(begin[1]));
    if (typeof row.stitchCount === "number") counts.push(row.stitchCount);
  }
  return counts;
}

function viLikeLocalStorage(store: Map<string, string>): void {
  vi.stubGlobal("localStorage", {
    getItem: (key: string) => store.get(key) ?? null,
    setItem: (key: string, value: string) => {
      store.set(key, value);
    },
    removeItem: (key: string) => {
      store.delete(key);
    },
  });
}
