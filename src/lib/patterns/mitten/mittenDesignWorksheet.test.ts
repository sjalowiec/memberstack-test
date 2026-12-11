import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { buildSingleShortRowShapingMap } from "../heelToeShapingMap";
import { sockHoldOrientation } from "../sock/sockInstructionModel";
import { buildSockShortRowInstructionSection } from "../sock/sockShortRowInstructions";
import { formatRowCounterResetGarmentRcLabel } from "../rowCounterReset";
import { womanSmallExampleDraft, type MittenDraft } from "./mittenDraft";
import { buildMittenPatternHtml, MITTEN_INSTRUCTION_SIDES } from "./mittenInstructions";
import {
  buildMittenDesignWorksheetHtml,
  buildMittenWorksheetModel,
  fitWorksheetCells,
  goredThumbGridRows,
  MITTEN_WORKSHEET_LAYOUT,
  MITTEN_WORKSHEET_PENCIL_IN,
  mittenWorksheetMetaFromDraft,
  mittenWorksheetSheetSize,
  traceRowOutline,
  worksheetAxisLabels,
} from "./mittenDesignWorksheet";
import {
  calculateMittenPattern,
  goredMarkerPlacement,
  goredThumbCenterPasses,
  measurementsFromSizingRow,
  womanSmallPreviewCalc,
  womanSmallPreviewInput,
} from "./mittenMath";
import { mittenSizingRow } from "./mittenSizingChart";

const patternScript = readFileSync(resolve("src/scripts/mitten-pattern-page.ts"), "utf8");
const worksheetSource = readFileSync(resolve("src/lib/patterns/mitten/mittenDesignWorksheet.ts"), "utf8");
const worksheetCss = readFileSync(resolve("src/styles/patterns/mitten-design-worksheet.css"), "utf8");

function rc(value: number): string {
  return formatRowCounterResetGarmentRcLabel(value);
}

function gridHtml(html: string, grid: "mitten" | "thumb"): string {
  const start = html.indexOf(`<g data-grid="${grid}"`);
  expect(start).toBeGreaterThanOrEqual(0);
  const next = html.indexOf('<g data-grid=', start + 10);
  return html.slice(start, next === -1 ? undefined : next);
}

function axisNumbers(html: string, grid: "mitten" | "thumb", axis: "stitch" | "row"): number[] {
  const source = gridHtml(html, grid);
  if (axis === "row") {
    return [...source.matchAll(/data-row="(\d+)"/g)].map((match) => Number(match[1]));
  }
  return [...source.matchAll(/data-stitch="(\d+)" data-endpoint="(?:true|false)" data-place="top"/g)].map(
    (match) => Number(match[1]),
  );
}

function stitchLabels(html: string, grid: "mitten" | "thumb", place: "top" | "bottom"): Array<{ n: number; x: number; y: number }> {
  return [...gridHtml(html, grid).matchAll(
    new RegExp(`data-stitch="(\\d+)" data-endpoint="(?:true|false)" data-place="${place}" x="([^"]+)" y="([^"]+)"`, "g"),
  )].map((match) => ({ n: Number(match[1]), x: Number(match[2]), y: Number(match[3]) }));
}

describe("mitten design worksheet", () => {
  const calc = womanSmallPreviewCalc();
  const meta = mittenWorksheetMetaFromDraft(womanSmallExampleDraft());
  const model = buildMittenWorksheetModel(calc, meta);
  const html = buildMittenDesignWorksheetHtml(calc, meta);

  it("sizes every cell from the gauge proportion and names the size", () => {
    expect(model.cellWidthIn / model.cellHeightIn).toBeCloseTo(10 / 7, 6);
    expect(model.sizeLabel).toBe("Woman Small");
    expect(model.gaugeLabel).toContain("28 sts / 40 rows per 4 in");
    expect(model.gaugeLabel).toContain("7 sts and 10 rows per inch");
    expect(model.cellLabel).toContain("one stitch by one row");
    expect(model.cellLabel).toContain("7 sts and 10 rows per inch");
    expect(html).toContain('data-page-count="2"');
    expect(html).toContain('data-orientation="portrait"');
    expect(html).toContain('data-grid="mitten"');
    expect(html).toContain('data-grid="thumb"');
    expect(html).not.toContain("Print at Actual Size");
    expect(html).toContain('width="7.86in"');
    expect(html).toContain('height="10.36in"');
    expect(html).toContain('viewBox="0 0 7.86 10.36"');
  });

  it("draws the slotted mitten from cast-on through the fingertip passes", () => {
    const side = MITTEN_INSTRUCTION_SIDES[0]!;
    const section = buildSockShortRowInstructionSection({
      part: "heel",
      shaping: calc.fingertip,
      orientation: sockHoldOrientation(side.sock, "heel"),
      tubeStitches: calc.handSts,
      constructionDirection: "cuff-to-toe",
      sock: side.sock,
      arriveRc: calc.straightRows,
    });
    const mapped = buildSingleShortRowShapingMap(section, { title: "Mitten top", marker: "mitten-top" });
    expect(mapped.ok).toBe(true);
    if (!mapped.ok) return;

    expect(model.mitten.columns).toBe(calc.handSts);
    expect(model.mitten.rows).toHaveLength(
      calc.cuffRows + calc.hand1Rows + calc.straightRows + 1 + mapped.map.passes.length,
    );
    const cuff = model.mitten.rows[0]!;
    expect(cuff.segments[0]).toEqual({ start: 2, end: 48 });
    expect(cuff.ref).toBe(`Cuff ${rc(1)}`);
    expect(model.mitten.rows[calc.cuffRows - 1]?.ref).toBe(`Cuff ${rc(calc.cuffRows)}`);
    const hand = model.mitten.rows[calc.cuffRows]!;
    expect(hand.segments[0]).toEqual({ start: 0, end: calc.handSts });
    expect(hand.sectionLabel).toContain("RESET ROW COUNTER TO 000");
    expect(model.mitten.rows[calc.cuffRows + calc.hand1Rows - 1]?.ref).toBe(
      `Hand below the thumb ${rc(calc.hand1Rows)}`,
    );
    expect(model.mitten.rows[calc.cuffRows + calc.hand1Rows]?.sectionLabel).toContain(
      "Hand above the thumb — RESET ROW COUNTER TO 000",
    );
    expect(model.mitten.rows[calc.cuffRows + calc.handEndRc - 1]?.ref).toBe(
      `Hand above the thumb ${rc(calc.straightRows)}`,
    );
    const setup = model.mitten.rows[calc.cuffRows + calc.handEndRc]!;
    expect(setup.ref).toBe("Fingertip setup row (not on the row counter)");
    expect(setup.segments[0]).toEqual({ start: 0, end: calc.handSts });
    const firstPass = model.mitten.rows[calc.cuffRows + calc.handEndRc + 1]!;
    expect(firstPass.ref).toContain("Fingertip pass 1");
    expect(firstPass.ref).toContain(`row counter stopped at ${rc(calc.straightRows)}`);
    expect(firstPass.segments[0]).toEqual({
      start: calc.fingertip.heldStitches,
      end: calc.handSts - 1,
    });
    const narrow = model.mitten.rows.filter((row) => row.sectionId === "fingertips");
    expect(narrow).toHaveLength(calc.fingertip.shortRowKnittingRows);
    expect(Math.min(...narrow.map((row) => row.segments[0]!.end - row.segments[0]!.start))).toBe(
      calc.fingertip.remainingStitches,
    );

    const thumb = model.mitten.marks.find((mark) => mark.id === "thumb");
    expect(thumb?.label).toContain(`${calc.slotSts} stitches on the right edge`);
    expect(thumb?.label).toContain(`Hand below the thumb ${rc(calc.hand1Rows)}`);
    expect(thumb?.label).toContain("do not count on the row counter");
    expect(thumb?.stitchStart).toBe(calc.handSts - calc.slotSts);
    expect(thumb?.row).toBe(calc.cuffRows + calc.hand1Rows);
    expect(model.mitten.marks.find((mark) => mark.id === "cast-on")?.label).toBe(
      `Cast on ${calc.cuffSts} stitches`,
    );
    expect(model.mitten.marks.find((mark) => mark.id === "cuff-boundary")?.label).toContain(rc(calc.cuffRows));
    expect(model.mitten.marks.find((mark) => mark.id === "cuff-boundary")?.label).toContain(
      `Increase evenly ${calc.increaseSts} stitches`,
    );
    expect(model.mitten.marks.find((mark) => mark.id === "top-shaping")?.label).toContain("STOP ROW COUNTER");
    expect(model.mitten.marks.find((mark) => mark.id === "top-shaping")?.label).toContain(rc(calc.straightRows));
    expect(html).toContain('data-mark="cast-on"');
    expect(html).toContain('data-mark="cuff-boundary"');
    expect(html).toContain('data-mark="thumb"');
    expect(html).toContain('data-mark="seam-left"');
    expect(html).toContain('data-mark="seam-right-above"');
  });

  it("prints a separate slotted thumb grid for the right-edge slot", () => {
    expect(model.thumb.columns).toBe(calc.thumbSts);
    expect(model.thumb.rows).toHaveLength(calc.thumbRows);
    expect(model.thumb.rows.every((row) => row.segments[0]?.end === calc.thumbSts)).toBe(true);
    expect(model.thumb.rows[0]?.sectionLabel).toContain("RESET ROW COUNTER TO 000");
    expect(model.thumb.rows[calc.thumbRows - 1]?.ref).toBe(`Thumb ${rc(calc.thumbRows)}`);
    expect(model.thumb.notes[0]).toContain(`${calc.slotSts} stitches at the right edge`);
    expect(model.thumb.marks.find((mark) => mark.id === "center")?.label).toContain("Center stitch");
    expect(model.thumb.marks.find((mark) => mark.id === "gather")?.label).toContain("Gather");
    expect(html).toContain("center stitch between the two sides");
  });

  it("repeats the mitten stitch numbers below the cuff on the same columns", () => {
    const top = stitchLabels(html, "mitten", "top");
    const bottom = stitchLabels(html, "mitten", "bottom");
    expect(bottom.map((label) => label.n)).toEqual(top.map((label) => label.n));
    const cuffEdge = Number(gridHtml(html, "mitten").match(/data-row-line="0"[^>]*y1="([^"]+)"/)?.[1]);
    expect(cuffEdge).toBeGreaterThan(0);
    for (const label of bottom) {
      const match = top.find((item) => item.n === label.n);
      expect(match).toBeTruthy();
      expect(label.x).toBeCloseTo(match!.x, 6);
      expect(label.y).toBeGreaterThan(cuffEdge);
      expect(label.y).toBeLessThan(model.pageHeightIn);
    }
    expect(gridHtml(html, "thumb")).not.toContain('data-place="bottom"');
  });

  it("prints the mitten on page 1 and the thumb on page 2 at the same cell size", () => {
    const page = mittenWorksheetSheetSize();
    const fit = fitWorksheetCells({
      mittenColumns: model.mitten.columns,
      mittenRows: model.mitten.rows.length,
      thumbColumns: model.thumb.columns,
      thumbRows: model.thumb.rows.length,
      stitchGaugePerInch: 7,
      rowGaugePerInch: 10,
      pageWidthIn: page.widthIn,
      pageHeightIn: page.heightIn,
    });
    expect(model.cellWidthIn).toBeCloseTo(fit.cellWidthIn, 8);
    expect(model.cellHeightIn).toBeCloseTo(fit.cellHeightIn, 8);
    expect(model.thumbPlacement.x).toBe(model.mittenPlacement.x);
    const mittenCell = gridHtml(html, "mitten").match(/data-cell-width-in="([^"]+)" data-cell-height-in="([^"]+)"/);
    const thumbCell = gridHtml(html, "thumb").match(/data-cell-width-in="([^"]+)" data-cell-height-in="([^"]+)"/);
    expect(thumbCell?.[1]).toBe(mittenCell?.[1]);
    expect(thumbCell?.[2]).toBe(mittenCell?.[2]);
    const { headerH, stitchLabelH, bottomLabelH, rowLabelW, edgePad } = MITTEN_WORKSHEET_LAYOUT;
    const usedH = headerH + stitchLabelH + bottomLabelH + edgePad + model.mitten.rows.length * model.cellHeightIn;
    const usedW = edgePad * 2 + rowLabelW + model.mitten.columns * model.cellWidthIn;
    expect(usedH).toBeLessThanOrEqual(page.heightIn + 1e-6);
    expect(usedW).toBeLessThanOrEqual(page.widthIn + 1e-6);
    const biggerH = model.cellHeightIn * 1.01;
    const biggerW = biggerH * (10 / 7);
    const taller = headerH + stitchLabelH + bottomLabelH + edgePad + model.mitten.rows.length * biggerH;
    const wider = edgePad * 2 + rowLabelW + model.mitten.columns * biggerW;
    expect(taller > page.heightIn || wider > page.widthIn).toBe(true);
    expect(html.match(/<svg /g)).toHaveLength(2);
    expect(html).toContain('data-page="1"');
    expect(html).toContain('data-page="2"');
    expect(html).not.toContain("Align stitch");
    for (const grid of ["mitten", "thumb"] as const) {
      const columns = grid === "mitten" ? model.mitten.columns : model.thumb.columns;
      const rows = grid === "mitten" ? model.mitten.rows.length : model.thumb.rows.length;
      expect(axisNumbers(html, grid, "stitch")).toEqual(worksheetAxisLabels(columns));
      expect(axisNumbers(html, grid, "row")).toEqual(worksheetAxisLabels(rows));
    }
    expect(html).toContain('class="mitten-ws-grid-major"');
    expect(html).toContain('data-mark="cuff-boundary"');
    expect(html).toContain(">Cuff<");
    expect(html).toContain(">Thumb<");
    expect(html).toContain(">Fingertips<");
  });

  it("keeps the pattern print action on its own layout", () => {
    expect(patternScript).toContain("triggerPatternPrint(button, {})");
    expect(patternScript.indexOf("triggerPatternPrint")).toBeLessThan(
      patternScript.indexOf("mountMittenDesignWorksheetButton"),
    );
    expect(patternScript).toContain("mountMittenDesignWorksheetButton(patternActions, result.ok)");
    expect(worksheetSource).toContain("button.disabled = !enabled");
    expect(worksheetSource).toContain('button.className = "sleeveless-pattern-edit-action no-print"');
    expect(buildMittenPatternHtml(calc)).not.toContain("data-design-worksheet");
    expect(buildMittenPatternHtml(calc)).not.toContain("Print at Actual Size / 100%");
    expect(worksheetCss).toContain("size: letter portrait");
    expect(worksheetCss).toContain("background: #ffffff !important");
    expect(worksheetCss).toContain("stroke: none !important");
    expect(worksheetCss).toContain("print-color-adjust: exact");
    expect(worksheetCss).toContain("max-width: none !important");
    expect(html).not.toContain("mitten-ws-label-plate");
    expect(worksheetCss).toContain("body.pattern-print-global-footer.mitten-worksheet-print");
    expect(html).toContain('data-design-worksheet');
    expect(html).not.toContain("data-print-source");
  });
});

describe("worksheet gauge and thumb constructions", () => {
  it("changes stitch and row counts and the printed cell size when the gauge changes", () => {
    const result = calculateMittenPattern({ ...womanSmallPreviewInput(), rowGaugePerInch: 11 });
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    const draft: MittenDraft = { ...womanSmallExampleDraft(), rowGaugePer4: "44" };
    const model = buildMittenWorksheetModel(result.calc, mittenWorksheetMetaFromDraft(draft));
    expect(model.cellWidthIn / model.cellHeightIn).toBeCloseTo(11 / 7, 6);
    expect(model.cellLabel).toContain("7 sts and 11 rows per inch");
    expect(result.calc.cuffRows).not.toBe(womanSmallPreviewCalc().cuffRows);
    expect(model.mitten.rows.some((row) => row.ref === `Cuff ${rc(result.calc.cuffRows)}`)).toBe(true);
    expect(model.thumb.rows).toHaveLength(result.calc.thumbRows);
  });

  it("marks both gored edges and shapes the thumb from the return schedule", () => {
    const result = calculateMittenPattern({ ...womanSmallPreviewInput(), thumbStyle: "gored" });
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    const place = goredMarkerPlacement(result.calc);
    expect(place).not.toBeNull();
    if (!place || !result.calc.gore) return;
    const model = buildMittenWorksheetModel(result.calc, mittenWorksheetMetaFromDraft({
      ...womanSmallExampleDraft(),
      thumbStyle: "gored",
    }));
    const html = buildMittenDesignWorksheetHtml(result.calc, mittenWorksheetMetaFromDraft({
      ...womanSmallExampleDraft(),
      thumbStyle: "gored",
    }));
    expect(model.mitten.rows.some((row) => row.ref === `Hand below the thumb ${rc(place.lowerAt)}`)).toBe(true);
    expect(model.mitten.rows.some((row) => row.ref === `Thumb markers ${rc(place.upperAt)}`)).toBe(true);
    expect(model.mitten.rows.some((row) => row.ref === `Hand above the thumb ${rc(result.calc.handEndRc)}`)).toBe(true);
    const thumbMark = model.mitten.marks.find((mark) => mark.id === "thumb");
    expect(thumbMark?.side).toBe("both");
    expect(thumbMark?.label).toContain(`Lower thumb marker at ${rc(place.lowerAt)}`);
    expect(thumbMark?.label).toContain(`upper thumb marker at ${rc(place.upperAt)}`);
    expect(thumbMark?.label).toContain(`${place.markerRows} rows apart`);
    expect(thumbMark?.label).not.toContain("slot stitches");
    expect(model.mitten.rows.filter((row) => row.sectionId === "fingertips")[0]?.ref).toContain(
      `row counter stopped at ${rc(result.calc.handEndRc)}`,
    );

    const gore = result.calc.gore;
    const goreRows = goredThumbGridRows(gore);
    expect(goreRows).toHaveLength(goredThumbCenterPasses(gore.heldEachSide, gore.returnNeedles));
    expect(goreRows[0]).toMatchObject({
      side: "center",
      needles: gore.startWorkingNeedles,
      start: gore.heldEachSide,
    });
    expect(goreRows[1]?.side).toBe("left");
    expect(goreRows.at(-1)).toMatchObject({ start: 0, end: gore.pickupNeedles });
    expect(model.goreFirstReturnSide).toBe("left");
    expect(model.thumb.columns).toBe(gore.pickupNeedles);
    expect(model.thumb.rows.filter((row) => row.sectionId === "gore")).toHaveLength(goreRows.length);
    expect(model.thumb.rows.filter((row) => row.sectionId === "thumb-knit")).toHaveLength(result.calc.thumbRows);
    expect(model.thumb.notes.join(" ")).toContain("do not name the first side");
    expect(model.thumb.notes.join(" ")).toContain(`${gore.firstEdgeStitches} stitches from one edge`);
    expect(html).toContain("left side of the chart first");
    expect(model.thumb.marks.find((mark) => mark.id === "gather")?.label).toContain("transfer every other stitch");
  });

  it("follows a one-needle gored return without adding a slotted center stitch", () => {
    const result = calculateMittenPattern({
      ...womanSmallPreviewInput(),
      stitchGaugePerInch: 5,
      rowGaugePerInch: 12,
      thumbStyle: "gored",
    });
    expect(result.ok).toBe(true);
    if (!result.ok || !result.calc.gore) return;
    const goreRows = goredThumbGridRows(result.calc.gore);
    expect(result.calc.gore.returnNeedles).toBe(1);
    expect(goreRows.filter((row) => row.side !== "center").every((row) => row.needles === 1)).toBe(true);
    const model = buildMittenWorksheetModel(result.calc, mittenWorksheetMetaFromDraft(womanSmallExampleDraft()));
    expect(model.cellWidthIn / model.cellHeightIn).toBeCloseTo(12 / 5, 6);
    expect(model.thumb.rows.some((row) => row.ref.includes("return 1 on the left"))).toBe(true);
    expect(model.thumb.notes.join(" ")).not.toContain("slot stitches");
  });

  it("continues a large mitten on the next sheet and keeps the thumb last", () => {
    const row = mittenSizingRow("man_lg");
    expect(row).toBeTruthy();
    if (!row) return;
    const result = calculateMittenPattern({
      ...measurementsFromSizingRow(row),
      stitchGaugePerInch: 8,
      rowGaugePerInch: 12,
      thumbStyle: "slotted",
    });
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    const draft: MittenDraft = {
      ...womanSmallExampleDraft(),
      sizeId: "man_lg",
      stitchGaugePer4: "32",
      rowGaugePer4: "48",
      cuffCircumference: "9",
      handCircumference: "9.5",
    };
    const model = buildMittenWorksheetModel(result.calc, mittenWorksheetMetaFromDraft(draft));
    const html = buildMittenDesignWorksheetHtml(result.calc, mittenWorksheetMetaFromDraft(draft));
    expect(model.cellWidthIn / model.cellHeightIn).toBeCloseTo(12 / 8, 6);
    expect(model.sizeLabel).toContain("measurements edited");
    expect(model.mittenSpans.length).toBeGreaterThan(1);
    expect(model.mittenSpans[0]?.start).toBe(0);
    expect(model.mittenSpans.at(-1)?.end).toBe(model.mitten.rows.length);
    for (let index = 1; index < model.mittenSpans.length; index += 1) {
      expect(model.mittenSpans[index]?.start).toBe(model.mittenSpans[index - 1]?.end);
    }
    expect(html.match(/<svg /g)).toHaveLength(model.mittenSpans.length + 1);
    expect(html).toContain(`data-page-count="${model.mittenSpans.length + 1}"`);
    expect(html).toContain("Align row");
    expect(html).toContain('data-align="start"');
    expect(html).toContain('data-align="end"');
    const mittenGroups = html.split('<g data-grid="mitten"').slice(1);
    expect(mittenGroups).toHaveLength(model.mittenSpans.length);
    const thumbAt = html.indexOf('<g data-grid="thumb"');
    expect(thumbAt).toBeGreaterThan(html.lastIndexOf('<g data-grid="mitten"'));
    const page = mittenWorksheetSheetSize();
    const { headerH, stitchLabelH, bottomLabelH, rowLabelW, edgePad } = MITTEN_WORKSHEET_LAYOUT;
    for (const span of model.mittenSpans) {
      const usedH = headerH + stitchLabelH + bottomLabelH + edgePad + (span.end - span.start) * model.cellHeightIn;
      expect(usedH).toBeLessThanOrEqual(page.heightIn + 1e-6);
    }
    const usedW = edgePad * 2 + rowLabelW + model.mitten.columns * model.cellWidthIn;
    expect(usedW).toBeLessThanOrEqual(page.widthIn + 1e-6);
    expect(html).toContain('data-grid="mitten" data-columns=');
    expect(html).toContain('data-row-start="0"');
    expect(html).toContain(`data-row-end="${model.mitten.rows.length}"`);
    const drawnBoundaries = [...html.matchAll(/data-row-line="(\d+)"/g)].map((match) => Number(match[1]));
    expect(drawnBoundaries).toContain(0);
    expect(drawnBoundaries).toContain(model.mitten.rows.length);
    expect(model.cellHeightIn).toBeGreaterThan(MITTEN_WORKSHEET_PENCIL_IN * 0.5);
  });

  it("steps the outline out at the cuff and in at the shaped half", () => {
    const rows = [
      { start: 2, end: 48 },
      { start: 0, end: 50 },
    ];
    expect(traceRowOutline(rows)).toEqual([
      { x: 2, y: 0 },
      { x: 48, y: 0 },
      { x: 48, y: 1 },
      { x: 50, y: 1 },
      { x: 50, y: 2 },
      { x: 0, y: 2 },
      { x: 0, y: 1 },
      { x: 2, y: 1 },
    ]);
  });
});
