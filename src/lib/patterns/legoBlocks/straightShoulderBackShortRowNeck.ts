/**
 * Straight-shoulder back neckline, worked as short rows with needles in hold.
 *
 * Use this block when the back neck is a shallow round neck and the shoulder is
 * straight: nothing is bound off at the shoulder on the neck-hold rows. The
 * carriage starts at the shoulder. Two setup rows knit the full shoulder section
 * and bring the carriage back to the shoulder. Each additional hold is then
 * worked opposite the carriage, followed by two knit rows, including after the
 * last hold.
 *
 * Stitch groups stay on the measured-depth plan from the round-neckline block.
 * This block owns the longer row span: 2 setup rows + 2 rows per hold.
 *
 * Do not use it when the shoulder is shaped on the same rows as the neck holds
 * (sleeveless and set-in sleeve), for short-row or sloped shoulders, for a front
 * neckline, or for neckband pickup. Those keep their own schedules.
 *
 * A pattern that builds its back timeline with `straightShoulderBackShortRowNeck`
 * gets this hold sequence. The shaping map reads that timeline and draws the two
 * knit rows after the last hold. It does not look up the garment name.
 */

import type {
  RoundNecklinePlanResult,
  RoundNecklineShapingResult,
} from "./roundNeckline";
import {
  computeShallowBackNeckNeedleLayout,
  formatCenterNeedleHoldPhraseHtml,
  formatFirstSideHoldPhraseHtml,
  formatNeedleRangeHtml,
  formatNeedleRangeThrough,
  formatStitchCountValidation,
} from "./shallowBackNeckNeedleLayout";
import { roundNeckPlanOneSideBackNeckEdgeJpLines } from "../roundNeckPlanPresentation";
import { alignShallowHoldGroupsToShoulderSections } from "../straightShoulderShallowRoundNeck";
import { inlineRcHeadingLine, inlineSubheadingLine } from "../inlineRcHeading";

/** Knit rows before the first additional hold, and knit rows after every hold. */
export const STRAIGHT_SHOULDER_BACK_SHORT_ROW_SETUP_ROWS = 2;

/**
 * Timeline option. `groupDepthRows` is the measured neck depth used to size the
 * hold groups. The timeline's own `neckDepthRows` is the longer execution span.
 */
export type StraightShoulderBackShortRowNeckOption = {
  groupDepthRows: number;
};

export function straightShoulderBackShortRowActionCount(
  plan: RoundNecklinePlanResult | RoundNecklineShapingResult | null | undefined,
): number {
  if (!plan) return 0;
  const count = (groups: readonly number[]) => groups.filter((group) => group > 0).length;
  return Math.max(count(plan.left.holdGroups), count(plan.right.holdGroups));
}

/**
 * Local rows from the neckline reset through the counter reading at the shoulder.
 * Two setup rows, then two rows for every hold. Zero when there is no neck-edge hold.
 */
export function straightShoulderBackShortRowExecutionRows(actionCount: number): number {
  const actions = Math.max(0, Math.floor(actionCount));
  if (actions <= 0) return 0;
  return STRAIGHT_SHOULDER_BACK_SHORT_ROW_SETUP_ROWS * (actions + 1);
}

/**
 * Garment RC where the back neckline reset begins.
 * The longer short-row sequence starts early enough to end on the existing shoulder
 * row. The armhole marker does not move. With no neck-edge holds, the measured
 * depth is used.
 */
export function straightShoulderBackNecklineStartRc(args: {
  totalRows: number;
  armholeMarkerRc: number;
  measuredDepthRows: number;
  plan: RoundNecklinePlanResult | RoundNecklineShapingResult | null | undefined;
}): number {
  const totalRows = Math.max(0, Math.floor(args.totalRows));
  const marker = Math.max(0, Math.floor(args.armholeMarkerRc));
  const measured = Math.max(0, Math.floor(args.measuredDepthRows));
  const span = straightShoulderBackShortRowExecutionRows(
    straightShoulderBackShortRowActionCount(args.plan),
  );
  const shapingRows = span > 0 ? span : measured;
  if (totalRows <= 0 || shapingRows <= 0) return totalRows;
  return Math.max(marker, totalRows - shapingRows);
}

/** Local RC of each additional hold: 2, 4, 6, … while the carriage is at the shoulder. */
export function straightShoulderBackShortRowHoldLocalRcs(actionCount: number): number[] {
  const actions = Math.max(0, Math.floor(actionCount));
  return Array.from(
    { length: actions },
    (_, index) => STRAIGHT_SHOULDER_BACK_SHORT_ROW_SETUP_ROWS * (index + 1),
  );
}

/**
 * Hold-group index for a local row counted from the center row, or null when that
 * row is a setup row or a return row. Even local rows 2, 4, 6… are holds.
 */
export function straightShoulderBackShortRowHoldIndex(localFromCenter: number): number | null {
  const local = Math.floor(localFromCenter);
  if (local < STRAIGHT_SHOULDER_BACK_SHORT_ROW_SETUP_ROWS || local % 2 !== 0) return null;
  return local / STRAIGHT_SHOULDER_BACK_SHORT_ROW_SETUP_ROWS - 1;
}

function formatRcLabel(rc: number): string {
  return `RC: ${String(Math.max(0, Math.floor(rc))).padStart(3, "0")}`;
}

function needleWord(count: number): string {
  return count === 1 ? "needle" : "needles";
}

function stitchWord(count: number): string {
  return count === 1 ? "stitch" : "stitches";
}

function knitForTwoRows(stitches: number, needleRangeHtml?: string): string {
  const where = needleRangeHtml ? ` on needles ${needleRangeHtml}` : "";
  return `Knit ${stitches} ${stitchWord(stitches)}${where} for 2 rows.`;
}

function sideHoldLines(
  groups: readonly number[],
  sectionStitches: number,
  needleRangeHtml: string,
  shoulderCompleteRc: number,
): string[] {
  const lines: string[] = [knitForTwoRows(sectionStitches, needleRangeHtml)];
  let working = sectionStitches;
  let actionIndex = 0;
  for (const group of groups) {
    if (group <= 0) continue;
    const holdRc = STRAIGHT_SHOULDER_BACK_SHORT_ROW_SETUP_ROWS * (actionIndex + 1);
    actionIndex += 1;
    if (holdRc + STRAIGHT_SHOULDER_BACK_SHORT_ROW_SETUP_ROWS > shoulderCompleteRc) break;
    working = Math.max(0, working - group);
    lines.push(inlineRcHeadingLine(formatRcLabel(holdRc)));
    lines.push(
      `At the neck edge, opposite the carriage, put ${group} additional ${needleWord(group)} into hold.`,
    );
    lines.push(knitForTwoRows(working));
  }
  return lines;
}

/**
 * RIGHT SIDE / LEFT SIDE short-row instructions for a straight-shoulder back.
 * Both shoulders use the same row counters after the second shoulder resets to RC: 000.
 * The carriage is placed at the shoulder before each side.
 */
export function straightShoulderBackShortRowNeckWrittenLines(
  plan: RoundNecklinePlanResult | RoundNecklineShapingResult,
  bodyWidthStitches: number,
  rc: { shoulderCompleteRc: number },
): string[] {
  const aligned = alignShallowHoldGroupsToShoulderSections(
    bodyWidthStitches,
    plan.centerBindOff,
    plan.left.holdGroups,
    plan.right.holdGroups,
  );
  const layout = computeShallowBackNeckNeedleLayout(bodyWidthStitches, plan.centerBindOff);
  const { stitchCounts: counts } = layout;
  const centerRangeHtml = formatCenterNeedleHoldPhraseHtml(layout);
  const leftWorkRangeHtml = formatNeedleRangeHtml(
    formatNeedleRangeThrough(layout.leftShoulder.start, layout.leftShoulder.end),
  );
  const rightWorkRangeHtml = formatNeedleRangeHtml(
    formatNeedleRangeThrough(layout.rightShoulder.start, layout.rightShoulder.end),
  );
  const completeRc = Math.max(0, Math.floor(rc.shoulderCompleteRc));
  const rightFinished = Math.max(0, counts.rightShoulder - aligned.rightGroups.reduce((sum, n) => sum + n, 0));
  const leftFinished = Math.max(0, counts.leftShoulder - aligned.leftGroups.reduce((sum, n) => sum + n, 0));

  return [
    inlineSubheadingLine("RIGHT SIDE"),
    "",
    "Place the carriage at the shoulder edge.",
    `Put needles ${formatFirstSideHoldPhraseHtml(layout)} into hold${formatStitchCountValidation(counts.firstSideHold)}.`,
    ...sideHoldLines(aligned.rightGroups, counts.rightShoulder, rightWorkRangeHtml, completeRc),
    "",
    inlineRcHeadingLine(formatRcLabel(completeRc)),
    `${rightFinished} ${stitchWord(rightFinished)} remaining.`,
    "The first shoulder is complete.",
    "Scrap off or bind off the remaining shoulder stitches.",
    "Break yarn and move the carriage to the opposite side.",
    "",
    inlineSubheadingLine("LEFT SIDE"),
    "",
    "Reset the row counter to RC: 000.",
    "Place the carriage at the shoulder edge.",
    `Return needles ${leftWorkRangeHtml} to working position${formatStitchCountValidation(counts.leftShoulder)}.`,
    `Leave center neckline needles ${centerRangeHtml} in hold${formatStitchCountValidation(counts.center)}.`,
    ...sideHoldLines(aligned.leftGroups, counts.leftShoulder, leftWorkRangeHtml, completeRc),
    "",
    inlineRcHeadingLine(formatRcLabel(completeRc)),
    `${leftFinished} ${stitchWord(leftFinished)} remaining.`,
    "The second shoulder is complete.",
    "Scrap off or bind off the remaining shoulder stitches.",
    "Scrap off or bind off the center neckline stitches left in hold.",
  ];
}

/** Shaping notation: two plain rows, then the existing every-two-rows hold groups. */
export function straightShoulderBackShortRowNotationLines(
  plan: RoundNecklinePlanResult | RoundNecklineShapingResult,
): string[] {
  const edge = roundNeckPlanOneSideBackNeckEdgeJpLines(plan, "right");
  if (straightShoulderBackShortRowActionCount(plan) <= 0) return edge;
  return ["2r", ...edge];
}

type StraightShoulderBackShortRowMapSchedule = {
  shoulderMode: string;
  startRow: number;
  endRow: number;
  neckOps: readonly { kind: string; startRow: number; endRow: number }[];
};

/**
 * The shaping map draws the knit rows after the last hold when this schedule is
 * a straight-shoulder back short-row neck: holds begin two rows after the reset
 * and the shoulder row is two rows after the last hold.
 * Shaped shoulders, and holds that share the shoulder row, stay on the previous path.
 */
export function straightShoulderBackShortRowMapLeadsWithEvenRows(
  schedule: StraightShoulderBackShortRowMapSchedule,
): boolean {
  if (schedule.shoulderMode !== "straight") return false;
  if (schedule.neckOps.length === 0) return false;
  if (!schedule.neckOps.every((op) => op.kind === "hold")) return false;
  const firstHold = Math.min(...schedule.neckOps.map((op) => op.startRow));
  const lastHold = Math.max(...schedule.neckOps.map((op) => op.endRow));
  const setup = STRAIGHT_SHOULDER_BACK_SHORT_ROW_SETUP_ROWS;
  return (
    firstHold - schedule.startRow === setup && schedule.endRow - lastHold === setup
  );
}
