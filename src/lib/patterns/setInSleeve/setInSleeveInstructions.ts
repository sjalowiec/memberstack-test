/**
 * Written instructions for an adult set-in sleeve pullover.
 *
 * Armhole and sleeve-cap numbers come from the approved Step 4 calculations.
 * Neckline and shoulder lines come from the sleeveless timeline and its
 * instruction functions. Hem, cuff, and finishing wording follow the existing
 * sweater pattern lines. Cardigan fronts, V-necklines, and top-down sleeve
 * wording are not written here.
 */

import {
  dropShoulderSleeveShapingPlan,
  dropShoulderSleeveShapingPlanForDirection,
  formatDropShoulderSleeveShapingWrittenLines,
} from "../dropShoulderSleeveShaping";
import {
  NECKBAND_ROUND_PICKUP_ESTIMATE_NOTE,
  neckbandNeedleLimitWarning,
  neckbandPickupInstructionFromDebug,
} from "../legoBlocks/neckbandPickup";
import {
  mergedShapingInstructionLines,
  ONE_SHOULDER_AT_A_TIME_NOTE,
  shapingActionsFromTimeline,
} from "../legoBlocks/neckShoulderExecution";
import { isShallowHoldRoundPlan, type RoundNecklinePlanResult } from "../legoBlocks/roundNeckline";
import {
  DROP_SHOULDER_SLEEVE_BEGIN_SHAPING_LINE,
  buildDropShoulderSleeveShapingChartRows,
  dropShoulderSleevePreShapingSpan,
  dropShoulderSleeveShapingRcSequence,
  type DropShoulderSleeveShapingChartRow,
} from "../dropShoulderSleeveShapingChart";
import { shapingActionRowNumbers } from "../evenShapingSchedule";
import { formatRepeatedShapingInstruction } from "../legoBlocks/repeatedShapingInstruction";
import { formatParentheticalRcList, normalizeParentheticalRcLists } from "../parentheticalRcList";
import { RESET_ROW_COUNTER_TEXT } from "../rowCounterReset";
import {
  cuffUpSleeveCapChartCounterNote,
  cuffUpSleeveShapingChartCounterNote,
} from "../chartCounterHeader";
import { cuffUpSleeveBodyRowCounterResetBlock } from "../legoBlocks/cuffUpSleeveRowCounter";
import { buildPatternQuickTipInnerHtml } from "../patternQuickTip";
import { sidewaysCuffUpCuffChoiceLines } from "../sidewaysCardiganSleeveCuffCopy";
import {
  cuffUpNoRibbingCastOnSentence,
  sleeveCuffRibbingOmitted,
} from "../sleeveCuffRibbingDepth";
import { sweaterBodyHemChoiceLines, sweaterBodyHemFrontLines } from "../sweaterBodyHemInstructions";
import { buildNeckShoulderTimelineAndChartRows } from "../neckShoulderShapingChartRows";
import {
  roundNeckBackShallowSleevelessSummaryWrittenLines,
  roundNeckFrontSetInSetupWrittenLines,
  roundNeckPlanFinishHeldStitchesLine,
} from "../roundNeckPlanPresentation";
import {
  formatCenterNecklineBindOffShapingExecution,
  formatCenterNecklineHoldShapingExecution,
  formatRcColon,
  type SleevelessPatternDisplayRow,
} from "../sleevelessPatternOutput";
import type { SetInArmholePlan } from "./setInArmhole";
import type { SetInSleeveCapSuccess } from "./sleeveCapMath";
import type { SetInSleeveSweaterSuccess } from "./setInSleeveSweaterMath";

export type SetInInstructionSectionId = "overview" | "back" | "front" | "sleeves" | "finishing";

export type SetInInstructionBlock = {
  heading?: string;
  lines: string[];
};

export type SetInInstructionSection = {
  id: SetInInstructionSectionId;
  title: string;
  blocks: SetInInstructionBlock[];
};

export type SetInInstructionCheck = {
  ok: boolean;
  errors: string[];
  limitations: string[];
};

export type SetInSleevePatternInstructions = {
  sections: SetInInstructionSection[];
  checks: SetInInstructionCheck;
};

type CountLine = {
  text: string;
  /** Screen and print body. When omitted, the text after the row-counter prefix is used. */
  paragraphs?: string[];
  stitches?: number;
  rows?: number;
  /** Counter reading shown in the instruction column. */
  displayRc?: number;
  /**
   * Stitches in work at this row before the action. The accounting field
   * {@link stitches} stays the count after the line so cap checks can end at zero.
   */
  columnStitches?: number;
  /** Opening notes shown in the Sleeve Cap Tip instead of as instruction lines. */
  tipParagraphs?: string[];
};

export const SET_IN_SLEEVE_CAP_SHAPING_CHART_ID = "set-in-sleeve-cap-shaping-chart";

export type SetInSleeveCapChartRow = {
  rc: number;
  action: string;
  edge: string;
  stitchesRemaining: number;
};

const UNSUPPORTED = [
  "Cardigan fronts are not written for this set-in sleeve pattern.",
  "V-necklines are not written for this set-in sleeve pattern.",
  "Top-down sleeve wording is not written in this step. These sleeve instructions are cuff-up.",
] as const;

const KNIT_OTHER_ROWS =
  "Knit in pattern at all other rows in this section.";

/**
 * Cuff-to-sleeve-body sentence. The armhole uses the shared Reset Row Counter marker.
 * Hem depth resets and the second-shoulder counter instruction stay in their own writers.
 */
const SET_IN_ROW_COUNTER_RESET = "Reset row counter to RC: 000.";
const SET_IN_CUFF_METHODS_TIP_ID = "set-in-sleeve-cuff-methods";
export const SET_IN_SLEEVE_CAP_TIP_ID = "set-in-sleeve-cap";
export const SET_IN_SLEEVE_CAP_TIP_TITLE = "Sleeve Cap Tip";
const SET_IN_CUFF_CHOOSE = "Choose one way to begin:";

/** Keep the existing finished-cuff sentence, and the existing four steps for the tip. */
function splitSetInCuffChoiceLines(lines: readonly string[]): { summary: string; methods: string[] } {
  const [lead = "", ...steps] = lines;
  const marker = ` ${SET_IN_CUFF_CHOOSE}`;
  const summary = lead.endsWith(marker) ? lead.slice(0, -marker.length) : lead;
  return { summary, methods: [SET_IN_CUFF_CHOOSE, ...steps] };
}

function setInCuffMethodsTipFields(methodLines: readonly string[]): {
  tipHtml: string;
  tipHtmlIsFull: true;
  tipPresentation: "quick-tip";
  tipId: string;
} {
  return {
    tipHtml: buildPatternQuickTipInnerHtml({
      summaryLabel: "Cuff methods",
      bodyHtml: methodLines.map((line) => `<p>${line}</p>`).join(""),
    }),
    tipHtmlIsFull: true,
    tipPresentation: "quick-tip",
    tipId: SET_IN_CUFF_METHODS_TIP_ID,
  };
}

/** One armhole step. `plainText` keeps the written document; screen and print use the fields. */
export type SetInArmholeDisplayBlock = {
  /** Required-action marker. The pattern page supplies the garment row above it. */
  rowCounterReset?: boolean;
  /** Local counter reading for the instruction heading. */
  rc?: number;
  paragraphs: string[];
  stitchCount?: number;
  plainText: string;
};

function stitchWord(n: number): string {
  return n === 1 ? "stitch" : "stitches";
}

function rowWord(n: number): string {
  return n === 1 ? "row" : "rows";
}

function inches(n: number): string {
  return `${n.toFixed(2)} in`;
}

function remain(stitches: number): string {
  return `${stitches} ${stitchWord(stitches)} remain.`;
}

function rcList(rows: readonly number[]): string {
  return rows.map((rc) => formatRcColon(rc)).join(", ");
}

function sectionPlain(section: SetInInstructionSection): string {
  return [
    section.title,
    ...section.blocks.flatMap((block) => [
      ...(block.heading ? [block.heading] : []),
      ...block.lines,
    ]),
  ].join("\n");
}

export function setInSleeveInstructionsPlainText(doc: SetInSleevePatternInstructions): string {
  return doc.sections.map(sectionPlain).join("\n\n");
}

export function setInSleeveInstructionSection(
  doc: SetInSleevePatternInstructions,
  id: SetInInstructionSectionId,
): string {
  const section = doc.sections.find((item) => item.id === id);
  return section ? sectionPlain(section) : "";
}

function knitInPatternTo(startRc: number, rowCount: number): string {
  return `${formatRcColon(startRc)} Knit in pattern to ${formatRcColon(startRc + rowCount)}.`;
}

function armholeKnitEvenLine(startRc: number, rows: number): string {
  const sentence = rows === 1 ? "Knit 1 row even." : `Knit ${rows} rows even.`;
  return `${formatRcColon(startRc)} ${sentence}`;
}

function groupEqualRows(amounts: readonly number[]): { stitches: number; rows: number }[] {
  const groups: { stitches: number; rows: number }[] = [];
  for (const stitches of amounts) {
    const last = groups[groups.length - 1];
    if (last && last.stitches === stitches) last.rows += 1;
    else groups.push({ stitches, rows: 1 });
  }
  return groups;
}

function bothEdgeBindOffRows(stitchesEachSide: readonly number[]): number[] {
  const rows: number[] = [];
  for (const stitches of stitchesEachSide) rows.push(stitches, stitches);
  return rows;
}

function groupedBindOffLines(
  startRc: number,
  startStitches: number,
  stitchesEachSide: readonly number[],
  stopBeforeLocalRc?: number,
  options?: { explainRoutine?: boolean },
): { lines: string[]; blocks: SetInArmholeDisplayBlock[]; rc: number; stitches: number; rows: number } {
  const lines: string[] = [];
  const blocks: SetInArmholeDisplayBlock[] = [];
  let rc = startRc;
  let stitches = startStitches;
  let rows = 0;
  for (const group of groupEqualRows(bothEdgeBindOffRows(stitchesEachSide))) {
    if (stopBeforeLocalRc !== undefined && rc >= stopBeforeLocalRc) break;
    let groupRows = group.rows;
    if (stopBeforeLocalRc !== undefined && rc + groupRows > stopBeforeLocalRc) {
      groupRows = stopBeforeLocalRc - rc;
    }
    if (groupRows <= 0) break;
    const where =
      groupRows === 1 ? "the next row" : `each of the next ${groupRows} ${rowWord(groupRows)}`;
    const stitchesAtStart = stitches;
    stitches -= group.stitches * groupRows;
    const bindOff = `Bind off ${group.stitches} ${stitchWord(group.stitches)} at the beginning of ${where}.`;
    const each = groupRows === 1 ? "this bind-off" : "each of these bind-offs";
    const instruction =
      options?.explainRoutine === false
        ? bindOff
        : `${bindOff} The carriage is at the edge being bound off. Take those stitches off the needle. After ${each}, knit across to the opposite edge and work the next action there. Do not add a plain row.`;
    lines.push(`${formatRcColon(rc)} ${instruction}`);
    blocks.push({
      rc,
      paragraphs: [instruction],
      stitchCount: stitchesAtStart,
      plainText: `${formatRcColon(rc)} ${instruction}`,
    });
    rc += groupRows;
    rows += groupRows;
  }
  return { lines, blocks, rc, stitches, rows };
}

/**
 * Uniform every-N-rows decrease. `edges` is 2 for both armhole edges and 1 for a cardigan front.
 * Row advance stays the full interval budget, including a neckline that cuts the list short.
 */
function decreaseScheduleBlock(args: {
  startRc: number;
  startStitches: number;
  stitchesPerAction: number;
  edges: 1 | 2;
  everyRows: number;
  times: number;
  edgePhrase: string;
  stopBeforeLocalRc?: number;
}): { block: SetInArmholeDisplayBlock | null; rc: number; stitches: number; rows: number } {
  let actionRows = shapingActionRowNumbers(args.startRc, args.times, args.everyRows);
  if (args.stopBeforeLocalRc !== undefined) {
    actionRows = actionRows.filter((rc) => rc < args.stopBeforeLocalRc);
  }
  const fullRows = args.times * args.everyRows;
  const rows =
    args.stopBeforeLocalRc !== undefined
      ? Math.max(0, Math.min(fullRows, args.stopBeforeLocalRc - args.startRc))
      : fullRows;
  const stitches = args.startStitches - actionRows.length * args.stitchesPerAction * args.edges;
  const repeated =
    actionRows.length === 0
      ? null
      : formatRepeatedShapingInstruction({
          action: "decrease",
          stitchesPerAction: args.stitchesPerAction,
          edgePhrase: args.edgePhrase,
          interval: args.everyRows,
          actionRows,
        });
  const sentence = repeated;
  const block =
    sentence === null
      ? null
      : {
          rc: args.startRc,
          paragraphs: [sentence],
          stitchCount: args.startStitches,
          plainText: `${formatRcColon(args.startRc)} ${sentence}`,
        };
  return { block, rc: args.startRc + rows, stitches, rows };
}

const ARMHOLE_EITHER_SIDE_NOTE =
  "You can begin armhole shaping with the carriage on either side.";

export const SET_IN_ARMHOLE_LIFELINE =
  "Insert a lifeline before you begin armhole shaping.";

export const SET_IN_SLEEVE_CAP_CENTER_MARKER =
  "Place a marker at the center of the bind-off edge. Line it up with the shoulder seam when you set in the sleeve.";

function armholeLifelineBlock(): SetInArmholeDisplayBlock {
  return {
    paragraphs: [SET_IN_ARMHOLE_LIFELINE],
    plainText: SET_IN_ARMHOLE_LIFELINE,
  };
}

function armholeResetBlocks(): SetInArmholeDisplayBlock[] {
  return [
    {
      rowCounterReset: true,
      paragraphs: [],
      plainText: RESET_ROW_COUNTER_TEXT,
    },
  ];
}

function armholeEitherSideBlock(): SetInArmholeDisplayBlock {
  return {
    paragraphs: [ARMHOLE_EITHER_SIDE_NOTE],
    plainText: ARMHOLE_EITHER_SIDE_NOTE,
  };
}

function armholeCompleteBlock(rc: number, stitches: number): SetInArmholeDisplayBlock {
  const instruction = "Armhole decreases are complete.";
  return {
    rc,
    paragraphs: [instruction],
    stitchCount: stitches,
    plainText: `${formatRcColon(rc)} ${instruction} ${remain(stitches)}`,
  };
}

/** Shared front and back armhole steps, from the armhole row-counter reset. */
export function setInArmholeInstructionBlocks(
  armhole: Pick<
    SetInSleeveCapSuccess["armhole"],
    | "bindOffStitchesEachSide"
    | "stairStepBindOffsEachSide"
    | "decreaseStitchesEachSide"
    | "decreaseRows"
  >,
  stitchesAtUnderarm: number,
  stopBeforeLocalRc?: number,
): SetInArmholeDisplayBlock[] {
  const blocks: SetInArmholeDisplayBlock[] = [...armholeResetBlocks(), armholeLifelineBlock()];
  const bindOffs = groupedBindOffLines(
    0,
    stitchesAtUnderarm,
    [armhole.bindOffStitchesEachSide, ...armhole.stairStepBindOffsEachSide],
    stopBeforeLocalRc,
    { explainRoutine: false },
  );
  let eitherSideNoted = false;
  const noteEitherSide = () => {
    if (eitherSideNoted) return;
    eitherSideNoted = true;
    blocks.push(armholeEitherSideBlock());
  };
  if (bindOffs.blocks.length > 0) {
    noteEitherSide();
    blocks.push(...bindOffs.blocks);
  }
  let rc = bindOffs.rc;
  let stitches = bindOffs.stitches;
  const stopped = stopBeforeLocalRc !== undefined && rc >= stopBeforeLocalRc;
  if (!stopped && armhole.decreaseStitchesEachSide > 0) {
    const decreases = decreaseScheduleBlock({
      startRc: rc,
      startStitches: stitches,
      stitchesPerAction: 1,
      edges: 2,
      everyRows: 2,
      times: armhole.decreaseStitchesEachSide,
      edgePhrase: "each armhole edge",
      stopBeforeLocalRc,
    });
    if (decreases.block) {
      noteEitherSide();
      blocks.push(decreases.block);
    }
    rc = decreases.rc;
    stitches = decreases.stitches;
    if (stopBeforeLocalRc === undefined && decreases.rows !== armhole.decreaseRows) {
      const mismatch = "Armhole decrease rows do not match the every-other-row schedule.";
      blocks.push({ paragraphs: [mismatch], plainText: mismatch });
    }
  }
  if (stopBeforeLocalRc === undefined || rc < stopBeforeLocalRc) {
    blocks.push(armholeCompleteBlock(rc, stitches));
  }
  return blocks;
}

/** Shared front and back armhole text, from the armhole row-counter reset. */
export function setInArmholeInstructionLines(
  armhole: Pick<
    SetInSleeveCapSuccess["armhole"],
    | "bindOffStitchesEachSide"
    | "stairStepBindOffsEachSide"
    | "decreaseStitchesEachSide"
    | "decreaseRows"
  >,
  stitchesAtUnderarm: number,
  stopBeforeLocalRc?: number,
): string[] {
  return setInArmholeInstructionBlocks(armhole, stitchesAtUnderarm, stopBeforeLocalRc).map(
    (block) => block.plainText,
  );
}

/**
 * Cardigan front: the same per-edge set-in groups, worked on the armhole edge only.
 * Each bind-off is one shaping row and one knit-across row, so the row budget matches the back.
 */
export function setInOneEdgeArmholeInstructionBlocks(
  armhole: Pick<
    SetInArmholePlan,
    | "initialBindOffStitchesEachSide"
    | "stairStepBindOffsEachSide"
    | "decreaseStitchesEachSide"
    | "decreaseRows"
  >,
  stitchesAtArmhole: number,
  stopBeforeLocalRc?: number,
): SetInArmholeDisplayBlock[] {
  const blocks: SetInArmholeDisplayBlock[] = [...armholeResetBlocks(), armholeLifelineBlock()];
  let rc = 0;
  let stitches = stitchesAtArmhole;
  const steps = [armhole.initialBindOffStitchesEachSide, ...armhole.stairStepBindOffsEachSide];
  let stopped = false;
  for (const amount of steps) {
    if (amount <= 0) continue;
    if (stopBeforeLocalRc !== undefined && rc >= stopBeforeLocalRc) {
      stopped = true;
      break;
    }
    const stitchesAtStart = stitches;
    stitches -= amount;
    const instruction = `Bind off ${amount} ${stitchWord(amount)} at the armhole edge. The carriage is at the armhole edge before this bind-off. Knit across.`;
    blocks.push({
      rc,
      paragraphs: [instruction],
      stitchCount: stitchesAtStart,
      plainText: `${formatRcColon(rc)} ${instruction}`,
    });
    rc += 2;
  }
  if (!stopped && armhole.decreaseStitchesEachSide > 0 && (stopBeforeLocalRc === undefined || rc < stopBeforeLocalRc)) {
    const decreases = decreaseScheduleBlock({
      startRc: rc,
      startStitches: stitches,
      stitchesPerAction: 1,
      edges: 1,
      everyRows: 2,
      times: armhole.decreaseStitchesEachSide,
      edgePhrase: "the armhole edge",
      stopBeforeLocalRc,
    });
    if (decreases.block) blocks.push(decreases.block);
    stitches = decreases.stitches;
    const fullRows = armhole.decreaseRows;
    rc +=
      stopBeforeLocalRc !== undefined
        ? Math.max(0, Math.min(fullRows, stopBeforeLocalRc - rc))
        : fullRows;
  }
  if (stopBeforeLocalRc !== undefined && rc >= stopBeforeLocalRc) stopped = true;
  if (!stopped) blocks.push(armholeCompleteBlock(rc, stitches));
  return blocks;
}

export function setInOneEdgeArmholeInstructionLines(
  armhole: Pick<
    SetInArmholePlan,
    | "initialBindOffStitchesEachSide"
    | "stairStepBindOffsEachSide"
    | "decreaseStitchesEachSide"
    | "decreaseRows"
  >,
  stitchesAtArmhole: number,
  stopBeforeLocalRc?: number,
): string[] {
  return setInOneEdgeArmholeInstructionBlocks(armhole, stitchesAtArmhole, stopBeforeLocalRc).map(
    (block) => block.plainText,
  );
}

type SetInCuffUpSleeveInput = {
  wristStitches: number;
  upperArmStitches: number;
  cuffRows: number;
  cuffInches: number;
  rowsCuffToUpperArm: number;
  cap: SetInSleeveCapSuccess;
};

type SetInCuffUpSleevePresentation = {
  blocks: SetInInstructionBlock[];
  displayRows: SleevelessPatternDisplayRow[];
  shapingRcs: number[];
};

function carriageAfterRows(start: "left" | "right", rows: number): "left" | "right" {
  if (Math.abs(Math.floor(rows)) % 2 === 0) return start;
  return start === "left" ? "right" : "left";
}

function knitEvenSentence(rows: number, endRc: number): string {
  if (rows <= 0) return "";
  const end = ` to ${formatRcColon(endRc)}`;
  return rows === 1 ? `Knit 1 row even${end}.` : `Knit ${rows} rows even${end}.`;
}

function stripInstructionTags(line: string): string {
  return line.replace(/<[^>]+>/g, "");
}

/** Even rows after the last shaping RC. The cap still begins at the sleeve-body end RC. */
function rowsAfterLastSleeveShaping(endRc: number, lastShapingRc: number): number {
  return endRc - (lastShapingRc + 1);
}

function afterFinalSleeveShapingLine(
  verb: "increase" | "decrease",
  afterRows: number,
  endRc: number,
): string {
  if (afterRows <= 0) return "";
  const span = afterRows === 1 ? "1 row even" : `${afterRows} rows even`;
  return `After the final ${verb}, knit ${span} in pattern to ${formatRcColon(endRc)}.`;
}

/**
 * Drop-shoulder taper checklist without the upper-arm bind-off row.
 * Set-in sleeves continue into the sleeve cap at that RC.
 */
function setInSleeveTaperChartRows(
  input: SetInCuffUpSleeveInput,
): DropShoulderSleeveShapingChartRow[] {
  const rows = buildDropShoulderSleeveShapingChartRows({
    topSts: input.upperArmStitches,
    wristSts: input.wristStitches,
    cuffRows: input.cuffRows,
    sleeveBodyRows: input.rowsCuffToUpperArm,
    sleeveTotalRows: input.cuffRows + input.rowsCuffToUpperArm,
    direction: "cuff-up",
  });
  const last = rows[rows.length - 1];
  const shapingRows =
    last && last.stitchesRemaining === 0 && /bind off/i.test(last.action) ? rows.slice(0, -1) : rows;
  return chartRowsAtStart(shapingRows, input.wristStitches);
}

/** Each chart cell is the stitch count before that row's action. */
function chartRowsAtStart<T extends { stitchesRemaining: number }>(
  rows: readonly T[],
  stitchesAtFirstRow: number,
): T[] {
  let atStart = stitchesAtFirstRow;
  return rows.map((row) => {
    const stitchesRemaining = atStart;
    atStart = row.stitchesRemaining;
    return { ...row, stitchesRemaining };
  });
}

function chartLine(row: DropShoulderSleeveShapingChartRow): string {
  const action = /[.!?]$/.test(row.action) ? row.action : `${row.action}.`;
  return `${formatRcColon(row.rc)} ${action} ${row.edge}. ${row.stitchesRemaining} ${stitchWord(row.stitchesRemaining)}.`;
}

function escapeSleeveCapTipText(value: string): string {
  return value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

function sleeveCapTipFields(lines: readonly string[]): Pick<
  Extract<SleevelessPatternDisplayRow, { kind: "block" }>,
  "tipHtml" | "tipHtmlIsFull" | "tipPresentation" | "tipId"
> {
  const bodyHtml = lines.map((line) => `<p>${escapeSleeveCapTipText(line)}</p>`).join("");
  const tipHtml = buildPatternQuickTipInnerHtml({
    summaryLabel: SET_IN_SLEEVE_CAP_TIP_TITLE,
    bodyHtml,
  }).replace("<details ", "<details open ");
  return {
    tipHtml,
    tipHtmlIsFull: true,
    tipPresentation: "quick-tip",
    tipId: SET_IN_SLEEVE_CAP_TIP_ID,
  };
}

function capDisplayBlock(line: CountLine): Extract<SleevelessPatternDisplayRow, { kind: "block" }> {
  const rcMatch = /^RC:\s*(\d+)\s+([\s\S]+)$/.exec(line.text.trim());
  const remainMatch = /(-?\d+) stitches remain/.exec(line.text);
  const rc = line.displayRc ?? (rcMatch ? Number(rcMatch[1]) : undefined);
  const stitchCount =
    line.columnStitches !== undefined
      ? line.columnStitches
      : remainMatch
        ? Number(remainMatch[1])
        : line.stitches !== undefined && line.stitches > 0
          ? line.stitches
          : undefined;
  const tipParagraphs = line.tipParagraphs ?? [];
  const paragraphs =
    tipParagraphs.length > 0
      ? []
      : (line.paragraphs ?? [rcMatch ? rcMatch[2]!.split("\n")[0]! : line.text]);
  return {
    kind: "block",
    ...(rc !== undefined ? { rc: formatRcColon(rc) } : {}),
    paragraphs,
    ...(stitchCount !== undefined ? { stitchCount } : {}),
    ...(tipParagraphs.length > 0 ? sleeveCapTipFields(tipParagraphs) : {}),
  };
}

/**
 * Cuff-up sleeve presentation in the Drop Shoulder section order.
 * Increase and decrease row-counter readings stay on the shared cuff-up schedule.
 */
export function buildSetInCuffUpSleevePresentation(
  input: SetInCuffUpSleeveInput,
): SetInCuffUpSleevePresentation {
  const chartInput = {
    topSts: input.upperArmStitches,
    wristSts: input.wristStitches,
    cuffRows: input.cuffRows,
    sleeveBodyRows: input.rowsCuffToUpperArm,
    sleeveTotalRows: input.cuffRows + input.rowsCuffToUpperArm,
    direction: "cuff-up" as const,
  };
  const plan = dropShoulderSleeveShapingPlanForDirection(
    {
      topSts: input.upperArmStitches,
      wristSts: input.wristStitches,
      sleeveBodyRows: input.rowsCuffToUpperArm,
    },
    "cuff-up",
  );
  const shapingRcs = dropShoulderSleeveShapingRcSequence(chartInput);
  const preShaping = dropShoulderSleevePreShapingSpan(chartInput);
  const writtenShaping = formatDropShoulderSleeveShapingWrittenLines(
    plan.shapingDirection,
    plan.steps,
    shapingRcs,
  );
  const plainShaping = writtenShaping.map((line) =>
    normalizeParentheticalRcLists(stripInstructionTags(line)),
  );
  const trustedShaping = writtenShaping.map(normalizeParentheticalRcLists);
  const taperRows = setInSleeveTaperChartRows(input);
  const capCarriage = firstSleeveCapCarriage(input.cuffRows, input.rowsCuffToUpperArm);
  const capModel = buildSleeveCapInstructionModel(input.cap, input.rowsCuffToUpperArm, capCarriage);
  const capLines = capModel.lines.map((line) => line.text);
  const omitRibbing = sleeveCuffRibbingOmitted(input.cuffRows);
  const cuffChoiceHtml = omitRibbing
    ? { summary: "", methods: [] as string[] }
    : splitSetInCuffChoiceLines(sidewaysCuffUpCuffChoiceLines(input.wristStitches, input.cuffRows));
  const cuffChoicePlain = omitRibbing
    ? { summary: cuffUpNoRibbingCastOnSentence(input.wristStitches), methods: [] as string[] }
    : splitSetInCuffChoiceLines(
        sidewaysCuffUpCuffChoiceLines(input.wristStitches, input.cuffRows, {
          plainText: true,
        }),
      );
  const cuffLines = omitRibbing
    ? [
        "Make 2 sleeves.",
        `${formatRcColon(0)} ${cuffUpNoRibbingCastOnSentence(input.wristStitches)}`,
      ]
    : [
        "Make 2 sleeves.",
        ...sidewaysCuffUpCuffChoiceLines(input.wristStitches, input.cuffRows, {
          plainText: true,
          rcPrefix: formatRcColon(0),
        }),
        SET_IN_ROW_COUNTER_RESET,
      ];

  const sleeveBodyLines: string[] = [];
  const lastShapingRc = shapingRcs[shapingRcs.length - 1];
  const afterLine =
    lastShapingRc === undefined
      ? ""
      : afterFinalSleeveShapingLine(
          plan.shapingDirection,
          rowsAfterLastSleeveShaping(input.rowsCuffToUpperArm, lastShapingRc),
          input.rowsCuffToUpperArm,
        );
  if (shapingRcs.length === 0) {
    const straight = knitEvenSentence(input.rowsCuffToUpperArm, input.rowsCuffToUpperArm);
    sleeveBodyLines.push(
      `${formatRcColon(0)} ${straight ? `${straight} ` : ""}${remain(input.upperArmStitches)}`.trim(),
    );
  } else {
    if (preShaping.straightRows > 0) {
      sleeveBodyLines.push(
        `${formatRcColon(preShaping.bodyStartRc)} ${knitEvenSentence(preShaping.straightRows, preShaping.bodyStartRc + preShaping.straightRows)}`,
      );
    }
    sleeveBodyLines.push(
      `${formatRcColon(preShaping.firstShapingRc ?? 0)} ${DROP_SHOULDER_SLEEVE_BEGIN_SHAPING_LINE}`,
    );
    sleeveBodyLines.push(...plainShaping);
    if (afterLine) sleeveBodyLines.push(`${afterLine} ${remain(input.upperArmStitches)}`);
    else sleeveBodyLines.push(`${formatRcColon(input.rowsCuffToUpperArm)} ${remain(input.upperArmStitches)}`);
  }

  const chartLines =
    taperRows.length > 0
      ? taperRows.map(chartLine)
      : ["There is no side shaping on this sleeve. Continue to the sleeve cap."];

  const blocks: SetInInstructionBlock[] = [
    ...(omitRibbing ? [] : [{ heading: "CUFF", lines: cuffLines }]),
    { heading: "SLEEVE BODY", lines: omitRibbing ? [...cuffLines, ...sleeveBodyLines] : sleeveBodyLines },
    { heading: "SLEEVE SHAPING CHART", lines: chartLines },
    { heading: "SLEEVE CAP", lines: [...capLines, sleeveCapHeightNote(input.cap.totals.capHeightInches)] },
    { heading: "SLEEVE CAP SHAPING CHART", lines: capModel.chartRows.map(chartLine) },
  ];

  const displayRows: SleevelessPatternDisplayRow[] = [
    { kind: "piece", title: "SLEEVE" },
    { kind: "block", paragraphs: ["Make 2 sleeves."] },
    ...(omitRibbing
      ? [
          {
            kind: "block" as const,
            rc: formatRcColon(0),
            paragraphs: [
              "Begin the first counted row with the carriage on the right.",
              cuffChoicePlain.summary,
            ],
            stitchCount: input.wristStitches > 0 ? input.wristStitches : undefined,
          },
        ]
      : [
          { kind: "section" as const, title: "CUFF" },
          {
            kind: "block" as const,
            rc: formatRcColon(0),
            paragraphs: [
              "Begin the first counted row with the carriage on the right.",
              cuffChoicePlain.summary,
            ],
            trustedParagraphs: [cuffChoiceHtml.summary],
            stitchCount: input.wristStitches > 0 ? input.wristStitches : undefined,
            ...setInCuffMethodsTipFields(cuffChoiceHtml.methods),
          },
          {
            ...cuffUpSleeveBodyRowCounterResetBlock(),
            paragraphs: [
              ...cuffUpSleeveBodyRowCounterResetBlock().paragraphs,
              `The carriage is on the ${carriageAfterRows("right", input.cuffRows)}.`,
            ],
          },
        ]),
    { kind: "section", title: "SLEEVE BODY" },
  ];

  if (shapingRcs.length === 0) {
    const straight = knitEvenSentence(input.rowsCuffToUpperArm, input.rowsCuffToUpperArm);
    displayRows.push({
      kind: "block",
      rc: formatRcColon(0),
      paragraphs: [straight, remain(input.upperArmStitches)].filter((line) => line.length > 0),
      stitchCount: input.upperArmStitches > 0 ? input.upperArmStitches : undefined,
    });
  } else {
    if (preShaping.straightRows > 0) {
      displayRows.push({
        kind: "block",
        rc: formatRcColon(preShaping.bodyStartRc),
        paragraphs: [knitEvenSentence(preShaping.straightRows, preShaping.bodyStartRc + preShaping.straightRows)],
        stitchCount: input.wristStitches > 0 ? input.wristStitches : undefined,
      });
    }
    displayRows.push({
      kind: "block",
      rc: formatRcColon(preShaping.firstShapingRc ?? 0),
      paragraphs: [DROP_SHOULDER_SLEEVE_BEGIN_SHAPING_LINE, ...plainShaping],
      trustedParagraphs: [DROP_SHOULDER_SLEEVE_BEGIN_SHAPING_LINE, ...trustedShaping],
    });
    displayRows.push({
      kind: "block",
      rc: formatRcColon(afterLine ? (lastShapingRc ?? 0) + 1 : input.rowsCuffToUpperArm),
      paragraphs: [afterLine, remain(input.upperArmStitches)].filter((line) => line.length > 0),
      stitchCount: input.upperArmStitches > 0 ? input.upperArmStitches : undefined,
    });
  }

  const sleeveCounterReset = !omitRibbing;
  displayRows.push({ kind: "section", title: "SLEEVE SHAPING CHART" });
  if (taperRows.length > 0) {
    displayRows.push({
      kind: "block",
      paragraphs: [],
      sleeveShapingChartRows: taperRows,
      chartCounterNote: cuffUpSleeveShapingChartCounterNote(sleeveCounterReset),
      shapingCountColumnLabel: "Sts at Start",
    });
  } else {
    displayRows.push({
      kind: "block",
      paragraphs: ["There is no side shaping on this sleeve. Continue to the sleeve cap."],
    });
  }

  displayRows.push({ kind: "section", title: "SLEEVE CAP" });
  displayRows.push(...capModel.lines.map(capDisplayBlock));
  displayRows.push({
    kind: "block",
    paragraphs: [sleeveCapHeightNote(input.cap.totals.capHeightInches)],
  });
  displayRows.push({ kind: "section", title: "SLEEVE CAP SHAPING CHART" });
  displayRows.push({
    kind: "block",
    paragraphs: [],
    sleeveShapingChartRows: capModel.chartRows,
    sleeveShapingChartId: SET_IN_SLEEVE_CAP_SHAPING_CHART_ID,
    chartCounterNote: cuffUpSleeveCapChartCounterNote(sleeveCounterReset),
    shapingCountColumnLabel: "Sts at Start",
  });

  return { blocks, displayRows, shapingRcs };
}

export function setInCuffUpSleeveInstructionLines(input: SetInCuffUpSleeveInput): string[] {
  return buildSetInCuffUpSleevePresentation(input).blocks.flatMap((block) => [
    ...(block.heading ? [block.heading] : []),
    ...block.lines,
  ]);
}

function necklineInstructionLines(
  result: SetInSleeveSweaterSuccess,
  piece: "back" | "front",
  necklineStartRc: number,
): string[] {
  const plan: RoundNecklinePlanResult = result.body.neckline[piece];
  const schedule = result.body.neckline.shoulderBindOff;
  const built = buildNeckShoulderTimelineAndChartRows(
    {
      firstShapingRow: necklineStartRc,
      shoulderStitchesPerSide: result.body.neckline.shoulderStitchesPerSide,
      centerNeckBindOff: result.body.neckline.openingStitches,
      neckDepthRows: plan.necklineDepthRows,
      neckProfile: piece,
      stitchesAfterArmhole: result.body.stitchesAtShoulder,
      shoulderBindoffRows: schedule.placementRows,
    },
    { shoulderSchedule: schedule },
  );
  const row0 = built.chartRows[0];
  const centerLine = isShallowHoldRoundPlan(plan)
    ? formatCenterNecklineHoldShapingExecution({
        totalCenterHold: plan.centerBindOff,
        stitchesLeftAfter: row0?.leftStitchCount ?? 0,
        stitchesRightAfter: row0?.rightStitchCount ?? 0,
      })
    : formatCenterNecklineBindOffShapingExecution({
        totalCenterBindOff: plan.centerBindOff,
        stitchesLeftAfter: row0?.leftStitchCount ?? 0,
        stitchesRightAfter: row0?.rightStitchCount ?? 0,
      });
  const actions = shapingActionsFromTimeline(built.timeline, {
    centerBindOffShapingLine: centerLine,
  });
  const summary = (
    piece === "front"
      ? roundNeckFrontSetInSetupWrittenLines(plan, result.body.stitchesAtShoulder)
      : roundNeckBackShallowSleevelessSummaryWrittenLines(plan, {
          bodyWidthStitches: result.body.stitchesAtShoulder,
          necklineStartRcLabel: formatRcColon(necklineStartRc),
          disjointHoldRanges: true,
        })
  ).filter((line) => !/checklist below/i.test(line));
  const finishHeldNeckline =
    (piece === "back" && isShallowHoldRoundPlan(plan)) ||
    (piece === "front" && plan.centerBindOff > 0);
  return [
    ...summary,
    ONE_SHOULDER_AT_A_TIME_NOTE,
    ...mergedShapingInstructionLines(actions.neckActions, actions.shoulderActions),
    KNIT_OTHER_ROWS,
    ...(finishHeldNeckline ? [roundNeckPlanFinishHeldStitchesLine()] : []),
  ];
}

function bodyLines(result: SetInSleeveSweaterSuccess, piece: "back" | "front"): string[] {
  const { body } = result;
  const pieceName = piece === "back" ? "the back" : "the front";
  const hemOptions = {
    plainText: true,
    rcPrefix: formatRcColon(0),
    finishedDepthLabel: inches(body.hemInches),
  };
  const hemLines =
    piece === "back"
      ? sweaterBodyHemChoiceLines(body.bodyBlock.hemStitches, body.hemRows, hemOptions)
      : sweaterBodyHemFrontLines(body.bodyBlock.hemStitches, body.hemRows, hemOptions);
  const lines = [
    `${formatRcColon(0)} Cast on ${body.bodyBlock.hemStitches} ${stitchWord(body.bodyBlock.hemStitches)} for ${pieceName}.`,
    ...hemLines,
  ];
  if (body.bodyBlock.shapingDirection === "none" || body.bodyBlock.shapingRowNumbers.length === 0) {
    lines.push(
      `${knitInPatternTo(body.hemRows, body.rowsToArmhole)} ${remain(body.stitchesAtUnderarm)}`,
    );
    return lines;
  }
  const verb = body.bodyBlock.shapingDirection === "decrease" ? "Decrease" : "Increase";
  lines.push(
    `${knitInPatternTo(body.hemRows, body.rowsToArmhole)} ${verb} 1 stitch at each side when the counter reads ${rcList(body.bodyBlock.shapingRowNumbers)}, before knitting that row. ${remain(body.stitchesAtUnderarm)}`,
    );
  return lines;
}


/**
 * One underarm or slope bind-off is worked at the beginning of a row, first one side, then the other.
 * The calculation does not name a carriage side.
 */
function recordBindOffRows(
  chartRows: SetInSleeveCapChartRow[],
  startRc: number,
  startStitches: number,
  stitchesEachSide: readonly number[],
): void {
  let rc = startRc;
  let stitches = startStitches;
  bothEdgeBindOffRows(stitchesEachSide).forEach((amount, index) => {
    chartRows.push({
      rc,
      action: `Bind off ${amount} ${stitchWord(amount)}`,
      edge: index % 2 === 0 ? "One side" : "Other side",
      stitchesRemaining: stitches,
    });
    stitches -= amount;
    rc += 1;
  });
}

const SLEEVE_CAP_PREFERRED_BIND_OFF = "Use your preferred bind-off method.";

const SLEEVE_CAP_BIND_OFF_METHOD =
  "For each shaping bind-off, bind off at the carriage edge, then knit across. Work the next shaping step at its listed row count.";

const SLEEVE_CAP_ALTERNATING_BIND_OFFS =
  "Work the initial bind-offs one side at a time, alternating sides.";

function sleeveCapHeightNote(inchesTall: number): string {
  return `The sleeve cap measures ${inchesTall.toFixed(2)} in from the underarm to the top of the cap.`;
}

const SLEEVE_CAP_SINGLE_TWO_ROW_DECREASE = "Decrease 1 stitch on each side. Knit 1 row even.";

function sleeveCapDecreaseSentence(
  stitchesEachSide: number,
  everyRows: number,
  times: number,
  firstBothSides: boolean,
): string {
  if (stitchesEachSide === 1 && everyRows === 2 && times === 1) {
    return SLEEVE_CAP_SINGLE_TWO_ROW_DECREASE;
  }
  const interval = everyRows <= 1 ? "every row" : `every ${everyRows} rows`;
  const timesLabel = times === 1 ? "time" : "times";
  const decrease = `decrease ${stitchesEachSide} ${stitchWord(stitchesEachSide)} on each side`;
  if (firstBothSides) return `Now ${decrease} ${interval}, ${times} ${timesLabel}.`;
  return `Decrease ${stitchesEachSide} ${stitchWord(stitchesEachSide)} on each side ${interval}, ${times} ${timesLabel}.`;
}

function sleeveCapCountedLine(rc: number, paragraphs: string[], stitches: number | undefined, rows: number): CountLine {
  return {
    text: paragraphs
      .map((paragraph, index) => (index === 0 ? `${formatRcColon(rc)} ${paragraph}` : paragraph))
      .join("\n"),
    paragraphs,
    displayRc: rc,
    ...(stitches !== undefined ? { stitches } : {}),
    rows,
  };
}

/**
 * One row-counter heading per bind-off group. Opening notes stay in their own block
 * so the first shaping step gets the same gap as every later step. The row counter
 * stays with that step, and stitch counts stay on the shaping line.
 */
function appendSleeveCapBindOffs(
  lines: CountLine[],
  groups: SetInArmholeDisplayBlock[],
  totalRows: number,
  preface: string[],
  prefaceAsTip = false,
): void {
  if (groups.length === 0) return;
  const [first, ...rest] = groups;
  if (preface.length > 0) {
    lines.push({
      text: preface.join("\n"),
      paragraphs: prefaceAsTip ? [] : [...preface],
      ...(prefaceAsTip ? { tipParagraphs: [...preface] } : {}),
      rows: 0,
    });
  }
  lines.push(
    sleeveCapCountedLine(
      first?.rc ?? 0,
      [...(first?.paragraphs ?? [])],
      first?.stitchCount,
      rest.length === 0 ? totalRows : 0,
    ),
  );
  rest.forEach((block, index) => {
    lines.push(
      sleeveCapCountedLine(block.rc ?? 0, block.paragraphs, block.stitchCount, index === rest.length - 1 ? totalRows : 0),
    );
  });
}

/**
 * Sleeve-cap wording and checklist from the approved cap schedule.
 * Decrease RC readings are the counter before that decrease row.
 * The final bind-off is recorded at that same counter and does not add a knitted row.
 */
function buildSleeveCapInstructionModel(
  cap: SetInSleeveCapSuccess,
  capStartRc: number,
  firstBindOffCarriage: "left" | "right",
): { lines: CountLine[]; chartRows: SetInSleeveCapChartRow[] } {
  const lines: CountLine[] = [];
  const chartRows: SetInSleeveCapChartRow[] = [];
  let rc = capStartRc;
  let stitches = cap.sleeve.upperArmStitches;
  const opening = `Begin with ${stitches} ${stitchWord(stitches)} and the carriage on the ${firstBindOffCarriage}.`;
  let bindOffMethodStated = false;

  const underarmAmounts = [
    cap.sleeve.initialBindOffStitchesEachSide,
    ...cap.sleeve.stairStepBindOffsEachSide,
  ];
  const bindOffs = groupedBindOffLines(rc, stitches, underarmAmounts, undefined, { explainRoutine: false });
  recordBindOffRows(chartRows, rc, stitches, underarmAmounts);
  if (bindOffs.blocks.length > 0) {
    appendSleeveCapBindOffs(
      lines,
      bindOffs.blocks,
      bindOffs.rows,
      [
        opening,
        SLEEVE_CAP_PREFERRED_BIND_OFF,
        SLEEVE_CAP_BIND_OFF_METHOD,
        SLEEVE_CAP_ALTERNATING_BIND_OFFS,
      ],
      true,
    );
    bindOffMethodStated = true;
  } else {
    lines.push(sleeveCapCountedLine(rc, [opening], stitches > 0 ? stitches : undefined, 0));
  }
  rc = bindOffs.rc;
  stitches = bindOffs.stitches;

  let firstBothSidesDecrease = true;
  for (const zone of [
    cap.workingCap.zones.lower,
    cap.workingCap.zones.middle,
    cap.workingCap.zones.upper,
  ]) {
    for (const step of zone.steps) {
      if (step.times <= 0 || step.everyRows <= 0 || step.stitchesEachSide <= 0) continue;
      const actionRows = shapingActionRowNumbers(rc, step.times, step.everyRows);
      let after = stitches;
      for (const actionRc of actionRows) {
        chartRows.push({
          rc: actionRc,
          action: `Decrease ${step.stitchesEachSide} ${stitchWord(step.stitchesEachSide)} on each side`,
          edge: "Each side",
          stitchesRemaining: after,
        });
        after -= step.stitchesEachSide * 2;
      }
      const rows = step.times * step.everyRows;
      const sentence = sleeveCapDecreaseSentence(
        step.stitchesEachSide,
        step.everyRows,
        step.times,
        firstBothSidesDecrease,
      );
      firstBothSidesDecrease = false;
      lines.push(sleeveCapCountedLine(actionRows[0] ?? rc, [sentence], stitches, rows));
      rc += rows;
      stitches = after;
    }
  }

  const slopeAmounts: number[] = [];
  for (const step of cap.upperSlope.steps) slopeAmounts.push(step.stitchesEachSide);
  if (slopeAmounts.length > 0) {
    const slope = groupedBindOffLines(rc, stitches, slopeAmounts, undefined, { explainRoutine: false });
    recordBindOffRows(chartRows, rc, stitches, slopeAmounts);
    appendSleeveCapBindOffs(
      lines,
      slope.blocks,
      slope.rows,
      bindOffMethodStated ? [] : [SLEEVE_CAP_PREFERRED_BIND_OFF, SLEEVE_CAP_BIND_OFF_METHOD],
    );
    rc = slope.rc;
    stitches = slope.stitches;
  }
  if (cap.upperSlope.plainRows > 0) {
    lines.push({
      text: `${knitInPatternTo(rc, cap.upperSlope.plainRows)} ${remain(stitches)}`,
      stitches,
      rows: cap.upperSlope.plainRows,
    });
    rc += cap.upperSlope.plainRows;
  }
  const finalStitches = cap.totals.finalStitches;
  const finalBindOff = `Bind off the remaining ${finalStitches} ${stitchWord(finalStitches)} using your preferred bind-off method. This bind-off does not add a knitted row.`;
  lines.push({
    text: `${formatRcColon(rc)} ${finalBindOff} ${SET_IN_SLEEVE_CAP_CENTER_MARKER}`,
    paragraphs: [finalBindOff, SET_IN_SLEEVE_CAP_CENTER_MARKER],
    displayRc: rc,
    stitches: 0,
    columnStitches: stitches,
    rows: 0,
  });
  chartRows.push({
    rc,
    action: finalBindOff,
    edge: "All stitches",
    stitchesRemaining: stitches,
  });
  return { lines, chartRows };
}

function firstSleeveCapCarriage(cuffRows: number, bodyRows: number): "left" | "right" {
  const afterCuff = carriageAfterRows("right", cuffRows);
  return carriageAfterRows(afterCuff, bodyRows);
}

function sleeveCapLines(cap: SetInSleeveCapSuccess, capStartRc: number, cuffRows: number): CountLine[] {
  return buildSleeveCapInstructionModel(cap, capStartRc, firstSleeveCapCarriage(cuffRows, capStartRc)).lines;
}

function sleeveBodyRowAccount(endRc: number, shapingRcs: readonly number[]): number {
  if (shapingRcs.length === 0) return endRc;
  const first = shapingRcs[0]!;
  const last = shapingRcs[shapingRcs.length - 1]!;
  let between = 0;
  for (let index = 1; index < shapingRcs.length; index += 1) {
    between += shapingRcs[index]! - shapingRcs[index - 1]! - 1;
  }
  return first + shapingRcs.length + between + (endRc - (last + 1));
}

function checkWhole(label: string, value: number, errors: string[]): void {
  if (!Number.isInteger(value) || value < 0) {
    errors.push(`${label} is ${value}.`);
  }
}

function validate(
  result: SetInSleeveSweaterSuccess,
  armholeLines: string[],
  capLineRecords: CountLine[],
  sleeveBodyRows: number,
): SetInInstructionCheck {
  const errors: string[] = [];
  const limitations: string[] = [...UNSUPPORTED.slice(0, 2)];
  if (result.sleeveDirection !== "cuff-up") limitations.push(UNSUPPORTED[2]);

  const armhole = result.body.armhole;
  if (result.body.neckline.back.necklineDepthRows > armhole.straightRows) {
    errors.push("The back neckline is deeper than the straight armhole rows.");
  }
  if (result.body.neckline.front.necklineDepthRows > armhole.straightRows) {
    errors.push("The front neckline is deeper than the straight armhole rows.");
  }

  const shoulder = result.body.neckline.shoulderBindOff;
  const shoulderStitches =
    shoulder.leftChunks.reduce((sum, n) => sum + n, 0) +
    shoulder.rightChunks.reduce((sum, n) => sum + n, 0);
  if (shoulderStitches + result.body.neckline.openingStitches !== armhole.bodyStitchesAtShoulder) {
    errors.push("Shoulder bind-offs and the neck opening do not use every stitch at the shoulder.");
  }

  let capRows = 0;
  let capStitches = result.sleeve.upperArmStitches;
  for (const line of capLineRecords) {
    if (line.rows) capRows += line.rows;
    if (line.stitches !== undefined) {
      checkWhole("Sleeve stitch count", line.stitches, errors);
      capStitches = line.stitches;
    }
  }
  if (capRows !== result.sleeveCap.totals.capRows) {
    errors.push(
      `Sleeve-cap instructions use ${capRows} rows and the calculation uses ${result.sleeveCap.totals.capRows}.`,
    );
  }
  if (capStitches !== 0) {
    errors.push(`Sleeve-cap instructions end with ${capStitches} stitches on the needle.`);
  }
  if (sleeveBodyRows !== result.sleeve.rowsCuffToUpperArm) {
    errors.push(
      `Sleeve-body instructions use ${sleeveBodyRows} rows and the calculation uses ${result.sleeve.rowsCuffToUpperArm}.`,
    );
  }

  const carriageGroups = armholeLines.filter((line) => line.includes("Bind off"));
  const expectedGroups = groupEqualRows(
    bothEdgeBindOffRows([armhole.bindOffStitchesEachSide, ...armhole.stairStepBindOffsEachSide]),
  ).length;
  if (carriageGroups.length !== expectedGroups) {
    errors.push("Armhole bind-off groups do not match the calculated bind-off rows.");
  }
  if (!armholeLines.some((line) => line.includes("Decrease 1 stitch at each armhole edge"))) {
    if (armhole.decreaseStitchesEachSide > 0) errors.push("Armhole decrease instructions are missing.");
  }

  checkWhole("Body stitches at the underarm", result.body.stitchesAtUnderarm, errors);
  checkWhole("Body stitches at the shoulder", result.body.stitchesAtShoulder, errors);
  checkWhole("Upper-arm stitches", result.sleeve.upperArmStitches, errors);
  checkWhole("Final sleeve-cap stitches", result.sleeveCap.totals.finalStitches, errors);

  const text = armholeLines.join("\n");
  if (/\s-\d+ stitches remain/.test(text) || text.includes("NaN")) {
    errors.push("Armhole instructions contain a negative or invalid stitch count.");
  }

  return { ok: errors.length === 0, errors, limitations };
}

function finishingLines(result: SetInSleeveSweaterSuccess): string[] {
  const spi = result.body.neckline.openingStitches / result.finished.neckWidthInches;
  const rpi = result.body.neckline.back.necklineDepthRows / result.finished.backNeckDepthInches;
  const pickup = neckbandPickupInstructionFromDebug("round", {
    stitchesPerInch: spi,
    rowsPerInch: rpi,
    necklineStitches: result.body.neckline.openingStitches,
    frontNeckDepthRows: result.body.neckline.front.necklineDepthRows,
    backNeckDepthRows: result.body.neckline.back.necklineDepthRows,
    frontCenterNeckBindOffStitches: result.body.neckline.front.centerBindOff,
    centerNeckBindOffStitches: result.body.neckline.back.centerBindOff,
  });
  const needleLimitWarning = pickup
    ? neckbandNeedleLimitWarning(pickup.pickupStitches, result.needles.available)
    : null;
  return [
    "Block the pieces if you want to set the measurements before seaming.",
    "Lightly steam the pieces to the finished measurements. Allow the pieces to dry completely before assembly.",
    "Join one shoulder using your preferred method: linker, crochet slip stitch, or the machine bind-off method.",
    ...(pickup ? [pickup.primaryText, NECKBAND_ROUND_PICKUP_ESTIMATE_NOTE] : []),
    ...(needleLimitWarning ? [needleLimitWarning] : []),
    "Work the neckline trim or neckband.",
    "Finish the neckband as desired.",
    "Join the remaining shoulder seam and neckband seam.",
    "Lay the front and back flat with the shoulder seams joined and the side seams open.",
    "Match the center of the sleeve cap to the shoulder seam.",
    "Match the sleeve-cap underarm edges to the corresponding armhole underarm edges.",
    "Pin or clip the sleeve cap evenly around the armhole, matching shaping points.",
    "Seam the sleeve cap into the armhole.",
    "Repeat for the second sleeve.",
    "Fold the sweater with right sides together, matching the front and back edges and sleeve underarm edges.",
    "Match any markers placed during knitting.",
    "Starting at the sleeve cuff, seam along the sleeve underarm to the body underarm, then continue down the body side seam to the hem.",
    "Repeat for the other side.",
    "Lightly steam the seams if needed. Weave in the ends. Allow the garment to rest before wearing.",
  ];
}

export function generateSetInSleeveInstructions(
  result: SetInSleeveSweaterSuccess,
): SetInSleevePatternInstructions {
  const armhole = result.body.armhole;
  const armholeText = setInArmholeInstructionLines(armhole, result.body.stitchesAtUnderarm);
  const necklineStartBack = armhole.totalRows - result.body.neckline.back.necklineDepthRows;
  const necklineStartFront = armhole.totalRows - result.body.neckline.front.necklineDepthRows;
  const decreaseCompleteRc = armhole.bindOffRows + armhole.decreaseRows;
  const backNeck = [
    ...(necklineStartBack > decreaseCompleteRc
      ? [armholeKnitEvenLine(decreaseCompleteRc, necklineStartBack - decreaseCompleteRc)]
      : []),
    `${formatRcColon(necklineStartBack)} Begin the back neckline. The neckline uses ${result.body.neckline.back.necklineDepthRows} ${rowWord(result.body.neckline.back.necklineDepthRows)} and finishes the armhole at ${formatRcColon(armhole.totalRows)}.`,
    ...necklineInstructionLines(result, "back", necklineStartBack),
  ];
  const frontNeck = [
    ...(necklineStartFront > decreaseCompleteRc
      ? [armholeKnitEvenLine(decreaseCompleteRc, necklineStartFront - decreaseCompleteRc)]
      : []),
    `${formatRcColon(necklineStartFront)} Begin the front neckline. The neckline uses ${result.body.neckline.front.necklineDepthRows} ${rowWord(result.body.neckline.front.necklineDepthRows)} and finishes the armhole at ${formatRcColon(armhole.totalRows)}.`,
    ...necklineInstructionLines(result, "front", necklineStartFront),
  ];

  const cuffUp = dropShoulderSleeveShapingPlan({
    topSts: result.sleeve.upperArmStitches,
    wristSts: result.sleeve.wristStitches,
    sleeveBodyRows: result.sleeve.rowsCuffToUpperArm,
  });
  const sleeveChartInput = {
    topSts: result.sleeve.upperArmStitches,
    wristSts: result.sleeve.wristStitches,
    cuffRows: result.sleeve.cuffRows,
    sleeveBodyRows: result.sleeve.rowsCuffToUpperArm,
    sleeveTotalRows: result.sleeve.rowsToUpperArm,
    direction: "cuff-up" as const,
  };
  const shapingRcs = dropShoulderSleeveShapingRcSequence(sleeveChartInput);
  const capRecords = sleeveCapLines(result.sleeveCap, result.sleeve.rowsCuffToUpperArm, result.sleeve.cuffRows);
  const sleeveBodyRows = sleeveBodyRowAccount(result.sleeve.rowsCuffToUpperArm, shapingRcs);
  const checks = validate(result, armholeText, capRecords, sleeveBodyRows);
  const finalCapLine = capRecords[capRecords.length - 1]?.text ?? "";
  if (!finalCapLine.includes(`Bind off the remaining ${result.sleeveCap.totals.finalStitches}`)) {
    checks.errors.push("The final sleeve-cap bind-off does not match the calculation.");
    checks.ok = false;
  }
  if (cuffUp.steps.reduce((sum, step) => sum + step.times, 0) * 2 + result.sleeve.wristStitches !== result.sleeve.upperArmStitches) {
    checks.errors.push("Sleeve increases do not reach the upper-arm stitch count.");
    checks.ok = false;
  }

  const finished = result.finished;
  const overview: SetInInstructionSection = {
    id: "overview",
    title: "Pattern overview and measurements",
    blocks: [
      {
        lines: [
          "Set-in sleeve sweater, pullover, round neckline.",
          `Size audience: ${result.chartAudience}. Fit: ${result.fit}.`,
          `Finished bust ${inches(finished.bustInches)}, hip ${inches(finished.hipInches)}, length ${inches(finished.lengthInches)}.`,
          `Shoulder width ${inches(finished.shoulderWidthInches)}. Armhole depth ${inches(finished.armholeDepthInches)}.`,
          `Finished upper arm ${inches(finished.finishedUpperArmInches)}. Wrist ${inches(finished.wristInches)}.`,
          `Sleeve length from cuff to upper arm ${inches(finished.sleeveLengthInches)}. ${sleeveCapHeightNote(result.sleeveCap.totals.capHeightInches)}`,
          `Armhole method: ${armhole.method}. The same armhole is used on the front and the back.`,
          ...result.needles.messages,
          ...checks.limitations,
        ],
      },
    ],
  };

  const back: SetInInstructionSection = {
    id: "back",
    title: "Back",
    blocks: [
      { heading: "HEM", lines: bodyLines(result, "back") },
      { heading: "ARMHOLE", lines: armholeText },
      { heading: "NECKLINE AND SHOULDERS", lines: backNeck },
    ],
  };
  const front: SetInInstructionSection = {
    id: "front",
    title: "Front",
    blocks: [
      { heading: "HEM", lines: bodyLines(result, "front") },
      { heading: "ARMHOLE", lines: [...armholeText] },
      { heading: "NECKLINE AND SHOULDERS", lines: frontNeck },
    ],
  };

  const sleevePresentation = buildSetInCuffUpSleevePresentation({
    wristStitches: result.sleeve.wristStitches,
    upperArmStitches: result.sleeve.upperArmStitches,
    cuffRows: result.sleeve.cuffRows,
    cuffInches: result.sleeve.cuffInches,
    rowsCuffToUpperArm: result.sleeve.rowsCuffToUpperArm,
    cap: result.sleeveCap,
  });
  if (sleevePresentation.shapingRcs.join(",") !== shapingRcs.join(",")) {
    checks.errors.push("Sleeve increase row-counter readings do not match the cuff-up schedule.");
    checks.ok = false;
  }

  const sleeves: SetInInstructionSection = {
    id: "sleeves",
    title: "Sleeves",
    blocks: sleevePresentation.blocks,
  };

  const finishing: SetInInstructionSection = {
    id: "finishing",
    title: "Finishing",
    blocks: [{ lines: finishingLines(result) }],
  };

  return {
    sections: [overview, back, front, sleeves, finishing],
    checks,
  };
}
