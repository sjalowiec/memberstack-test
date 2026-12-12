/**
 * Drop Shoulder back neckline, worked as short rows with needles in hold.
 *
 * The carriage starts at the shoulder. Two setup rows knit the full shoulder
 * section and bring the carriage back to the shoulder. Each additional hold is
 * then worked opposite the carriage, followed by two knit rows, including after
 * the last hold. Stitch groups stay on the measured-depth plan. The row span is
 * derived from the number of those groups: 2 setup rows + 2 rows per hold.
 */

import type {
  RoundNecklinePlanResult,
  RoundNecklineShapingResult,
} from "./legoBlocks/roundNeckline";
import {
  computeShallowBackNeckNeedleLayout,
  formatCenterNeedleHoldPhraseHtml,
  formatFirstSideHoldPhraseHtml,
  formatNeedleRangeHtml,
  formatNeedleRangeThrough,
  formatStitchCountValidation,
} from "./legoBlocks/shallowBackNeckNeedleLayout";
import { roundNeckPlanOneSideBackNeckEdgeJpLines } from "./roundNeckPlanPresentation";
import { alignShallowHoldGroupsToShoulderSections } from "./straightShoulderShallowRoundNeck";
import { inlineRcHeadingLine, inlineSubheadingLine } from "./inlineRcHeading";

export function dropShoulderBackShortRowActionCount(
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
export function dropShoulderBackShortRowExecutionRows(actionCount: number): number {
  const actions = Math.max(0, Math.floor(actionCount));
  if (actions <= 0) return 0;
  return 2 * (actions + 1);
}

/**
 * Garment RC where the back neckline reset begins.
 * Straight-shoulder short rows start early enough that the longer sequence still
 * ends on the existing shoulder row. The armhole marker does not move.
 * Short-row shoulders keep the measured depth.
 */
export function dropShoulderBackNecklineStartRc(args: {
  totalRows: number;
  armholeMarkerRc: number;
  measuredDepthRows: number;
  plan: RoundNecklinePlanResult | RoundNecklineShapingResult | null | undefined;
  shortRowShoulders?: boolean;
}): number {
  const totalRows = Math.max(0, Math.floor(args.totalRows));
  const marker = Math.max(0, Math.floor(args.armholeMarkerRc));
  const measured = Math.max(0, Math.floor(args.measuredDepthRows));
  const span = args.shortRowShoulders
    ? 0
    : dropShoulderBackShortRowExecutionRows(dropShoulderBackShortRowActionCount(args.plan));
  const shapingRows = span > 0 ? span : measured;
  if (totalRows <= 0 || shapingRows <= 0) return totalRows;
  return Math.max(marker, totalRows - shapingRows);
}

/** Local RC of each additional hold: 2, 4, 6, … while the carriage is at the shoulder. */
export function dropShoulderBackShortRowHoldLocalRcs(actionCount: number): number[] {
  const actions = Math.max(0, Math.floor(actionCount));
  return Array.from({ length: actions }, (_, index) => 2 * (index + 1));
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
    const holdRc = 2 * (actionIndex + 1);
    actionIndex += 1;
    if (holdRc + 2 > shoulderCompleteRc) break;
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
 * RIGHT SIDE / LEFT SIDE short-row instructions for a straight-shoulder Drop Shoulder back.
 * Both shoulders use the same row counters after the second shoulder resets to RC: 000.
 */
export function dropShoulderBackShortRowNeckWrittenLines(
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
export function dropShoulderBackShortRowNotationLines(
  plan: RoundNecklinePlanResult | RoundNecklineShapingResult,
): string[] {
  const edge = roundNeckPlanOneSideBackNeckEdgeJpLines(plan, "right");
  if (dropShoulderBackShortRowActionCount(plan) <= 0) return edge;
  return ["2r", ...edge];
}
