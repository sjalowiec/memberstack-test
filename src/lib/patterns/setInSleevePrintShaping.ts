/**
 * Instructions-only neckline and shoulder prose for Set-In Sleeve.
 * Built from the same checklist rows the on-screen chart renders.
 * The chart stays on screen and in Charts / Complete pattern.
 */

import {
  armholeLocalRcActiveShoulderChecklistStart,
  armholeLocalRcFirstActiveSideNecklineShapingAction,
  buildActiveSideInstructionTableRows,
  buildHeldSideInstructionTableRows,
  buildSecondShoulderInstructionTableRows,
  isCenterNecklineSetupChecklistRow,
  type ActiveSideInstructionTableRow,
} from "./neckShoulderActiveSideChecklist";
import { CARDIGAN_FRONT_OPPOSITE_FRONT_SENTENCE } from "./neckShoulderActiveIntroCopy";
import {
  isSleevelessCardiganFrontNeckShoulderChart,
  NECK_SHOULDER_PRINT_KNIT_EVEN_LABEL,
  usesVNeckHeldSideChecklist,
  type NeckShoulderShapingChart,
} from "./neckShoulderShapingChart";
import {
  compactActiveSideInstructionRowsForPrint,
  renderActiveShoulderChartIntroHtml,
  checklistHoldFinishLines,
  renderNeckShoulderShapingChartTableOnlyHtml,
  SET_IN_HELD_NECKLINE_FINISH_SENTENCE,
  SET_IN_SHOULDER_HOLD_FINISH_SENTENCE,
} from "./neckShoulderShapingChartHtml";
import { setInNecklineChartCounterNote } from "./chartCounterHeader";
import { resolveFrontVNeckRowCounterDisplayPolicy } from "./frontArmholeNecklineComposition";
import { centerBindOffStitchesFromNeckShoulderChart } from "./sleevelessPatternOutput";
import { isPatternPrintChecklistPointer } from "./patternPrintWrittenShaping";
import {
  formatRcColon,
  formatShoulderBindoffRemainingInstruction,
  type SleevelessPatternDisplayRow,
} from "./sleevelessPatternOutput";

export { SET_IN_HELD_NECKLINE_FINISH_SENTENCE };

export const SET_IN_PRINT_CARRIAGE_DEFINITION =
  "COR means carriage on the right. COL means carriage on the left. Before each shaping row, put the carriage on the side named for that row.";

export const SET_IN_PRINT_INTERVENING_ROWS =
  "After a shaping row, knit the next row in pattern when that row has no shaping. When the next row shapes the other edge, work that shaping. Do not add an extra knit row.";

export const SET_IN_NECKLINE_TECHNIQUE_NOTE =
  "A decrease moves the stated number of stitches in at the edge. Do not bind those stitches off. A bind-off takes the stitches off the needle. Hold leaves the stitches on the machine.";

export const SET_IN_REVERSE_CARRIAGE_SWAP =
  "Swap Left and Right. Carriage on the right becomes carriage on the left, and carriage on the left becomes carriage on the right.";

/**
 * Operating sequence for bind-off and hold. The holding-cam control is named
 * only as “for your machine”: Knit it Now uses the automatic wrap that happens
 * when the next held needle is on the carriage side.
 */
export const SET_IN_HOLD_OPERATING_LINES = [
  "Before each row, put the carriage on the side named for that row. The working yarn stays in the feeder on that side. Do not break the yarn.",
  "To bind off, take the stated stitches off the needle at the carriage side. Then knit across to the side named for the next row. Do not add a plain row.",
  "To hold, set the carriage to hold for your machine. With the carriage and working yarn on the named side, put the stated needles into hold. Pull the needle beside the working stitches into hold while the yarn is on that side so it wraps. Then knit across to the side named for the next row. Do not add a plain row.",
  "Finish the two edges separately. Bind off held shoulder stitches from the shoulder edge. Scrap off or bind off held neck stitches from the neck edge. Return only the needles for the edge you are finishing.",
  "Shoulder rows marked bo/hold, or written Bind off OR hold, are one choice. Use that same choice on every shoulder row of the piece.",
  "On the mirrored piece, follow the carriage side named on that piece. Left and right are swapped.",
] as const;

export function setInChecklistTimingSentence(positionRc: number, shapingRc: number): string {
  const position = formatRcColon(positionRc);
  const shaping = formatRcColon(shapingRc);
  return `When the row counter shows ${position}, the row named ${position} has not been knitted. Knit that row in pattern. That pass positions the carriage for the next row. The first neckline action is at ${shaping}. Do not mark ${position} complete before that pass.`;
}

function escapeOperatingHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

export function setInHoldOperatingSequenceHtml(): string {
  return `<div class="set-in-operating-sequence">${SET_IN_HOLD_OPERATING_LINES.map(
    (line) => `<p>${escapeOperatingHtml(line)}</p>`,
  ).join("")}</div>`;
}

export { SET_IN_SHOULDER_HOLD_FINISH_SENTENCE };

/** Closing lines for a checklist that offers hold instead of an immediate bind-off. */
export function centerSeamChecklistFinishLines(rows: readonly { action: string }[]): string[] {
  return checklistHoldFinishLines(rows);
}

export type SetInNecklinePrintShapingOptions = {
  /** Passed to the checklist builder. The row-counter start is always computed with the center row included. */
  includeCenterNecklineSetupRow: boolean;
  hideCenterNecklineSetupRow: boolean;
  resetRowCounterForSecondShoulder: boolean;
  finishHeldNecklineAfterSecondShoulder: boolean;
  /** One piece. No mirrored shoulder list. */
  singleSide: boolean;
  /** Left pieces: center edge is on the right, so neckline carriage labels are mirrored. */
  invertCarriageParity?: boolean;
};

export type SetInNecklinePrintShaping = {
  paragraphs: string[];
  firstRows: ActiveSideInstructionTableRow[];
  secondRows: ActiveSideInstructionTableRow[];
};

const CENTER_SETUP_RC_OPTIONS = { includeCenterNecklineSetupRow: true as const };

export function setInBackPrintShapingOptions(args: {
  centerSeamHalf: boolean;
  shallowRound: boolean;
  invertCarriageParity?: boolean;
}): SetInNecklinePrintShapingOptions {
  if (args.centerSeamHalf) {
    return {
      includeCenterNecklineSetupRow: false,
      hideCenterNecklineSetupRow: true,
      resetRowCounterForSecondShoulder: false,
      finishHeldNecklineAfterSecondShoulder: false,
      singleSide: true,
      invertCarriageParity: args.invertCarriageParity === true,
    };
  }
  return {
    includeCenterNecklineSetupRow: true,
    hideCenterNecklineSetupRow: true,
    resetRowCounterForSecondShoulder: true,
    finishHeldNecklineAfterSecondShoulder: args.shallowRound,
    singleSide: false,
  };
}

export function setInFrontPrintShapingOptions(args: {
  splitFront: boolean;
  roundNeck: boolean;
  centerBindOff: number;
  invertCarriageParity?: boolean;
}): SetInNecklinePrintShapingOptions {
  const split = args.splitFront;
  return {
    includeCenterNecklineSetupRow: true,
    hideCenterNecklineSetupRow: false,
    resetRowCounterForSecondShoulder: !split,
    finishHeldNecklineAfterSecondShoulder: !split && args.roundNeck && args.centerBindOff > 0,
    singleSide: split,
    invertCarriageParity: args.invertCarriageParity === true,
  };
}

function checklistBuildOptions(options: SetInNecklinePrintShapingOptions) {
  return {
    ...(options.includeCenterNecklineSetupRow ? CENTER_SETUP_RC_OPTIONS : {}),
    ...(options.invertCarriageParity ? { invertCarriageParity: true } : {}),
  };
}

function displayRowsForChecklist(
  rows: readonly ActiveSideInstructionTableRow[],
  invertCarriageParity: boolean,
): ActiveSideInstructionTableRow[] {
  return compactActiveSideInstructionRowsForPrint(rows, { invertCarriageParity });
}

function carriagePhrase(carriage: string): string {
  const value = carriage.trim();
  if (/alternating/i.test(value)) return "carriage alternating left and right";
  if (/^right$/i.test(value)) return "carriage on the right";
  if (/^left$/i.test(value)) return "carriage on the left";
  return value ? `carriage ${value.toLowerCase()}` : "";
}

function edgePhrase(edge: string): string {
  const value = edge.trim();
  if (!value) return "";
  if (/^center$/i.test(value)) return "center";
  if (/alternating/i.test(value)) return "alternating neck and armhole edges";
  return `${value.toLowerCase()} edge`;
}

function remainPhrase(row: ActiveSideInstructionTableRow): string {
  const display = row.stitchesRemainingDisplay?.trim() ?? "";
  if (display) return display.endsWith(".") ? display.slice(0, -1) : display;
  const count = Math.max(0, Math.floor(row.stitchesRemaining));
  return count === 1 ? "1 stitch remains" : `${count} stitches remain`;
}

function rcLabel(row: ActiveSideInstructionTableRow): string {
  if (row.rcEnd !== undefined && row.rcEnd !== row.rc) {
    const end = String(Math.max(0, Math.floor(row.rcEnd))).padStart(3, "0");
    return `${formatRcColon(row.rc)}–${end}`;
  }
  return formatRcColon(row.rc);
}

function joinAnd(parts: readonly string[]): string {
  if (parts.length <= 1) return parts[0] ?? "";
  if (parts.length === 2) return `${parts[0]} and ${parts[1]}`;
  return `${parts.slice(0, -1).join(", ")}, and ${parts[parts.length - 1]}`;
}

function canGroup(row: ActiveSideInstructionTableRow): boolean {
  if (row.passNote || row.rowCounterReset || row.rcEnd !== undefined) return false;
  if (row.edge === "Center") return false;
  if (row.action === NECK_SHOULDER_PRINT_KNIT_EVEN_LABEL) return false;
  return /^(Hold|Decrease|Bind off)\b/.test(row.action);
}

function sameGroup(a: ActiveSideInstructionTableRow, b: ActiveSideInstructionTableRow): boolean {
  return canGroup(b) && a.action === b.action && a.edge === b.edge && a.carriagePosition === b.carriagePosition;
}

function frequencyPhrase(interval: number, times: number): string {
  if (interval <= 1) return ` every row ${times} times`;
  if (interval === 2) return ` every other row ${times} times`;
  return ` every ${interval} rows ${times} times`;
}

function carriageBefore(code: string): string {
  if (code === "COR") return "with the carriage on the right (COR)";
  if (code === "COL") return "with the carriage on the left (COL)";
  return "with the carriage at the named edge";
}

function techniqueAfter(action: string): string {
  const verb = action.trim().toLowerCase();
  const decrease = verb.match(/^decrease (\d+) stitch/);
  if (decrease) {
    const count = Number(decrease[1]);
    if (count === 1) return " This is a decrease: move 1 stitch in. Do not bind it off.";
    return ` This is a decrease of ${count} stitches: move ${count} stitches in. Do not bind them off.`;
  }
  if (verb.startsWith("bind off or hold")) {
    return " Bind off takes the stitches off the needle. Hold leaves them on the machine.";
  }
  if (verb.startsWith("bind off")) return " Take those stitches off the needle.";
  if (verb.startsWith("hold")) return " Leave those stitches on the machine.";
  return "";
}

function nextShapingAtom(atoms: readonly Atom[], afterRc: number): Atom | undefined {
  return atoms.find((atom) => atom.rc > afterRc && atom.kind !== "knit");
}

function oppositeEdgeBetween(group: ShapingGroup, atoms: readonly Atom[]): boolean {
  const edge = group.members[0]!.edge;
  for (let index = 0; index < group.members.length - 1; index += 1) {
    const from = group.members[index]!.rc;
    const to = group.members[index + 1]!.rc;
    if (atoms.some((atom) => atom.kind === "shaping" && atom.edge !== edge && atom.rc > from && atom.rc < to)) {
      return true;
    }
  }
  return false;
}

function knitAfterward(group: ShapingGroup, atoms: readonly Atom[]): string {
  const last = group.members[group.members.length - 1]!;
  const next = nextShapingAtom(atoms, last.rc);
  const oppositeNext =
    next !== undefined && next.kind === "shaping" && next.edge !== last.edge && next.rc === last.rc + 1;
  const oppositeBetween = group.atSameTime || oppositeEdgeBetween(group, atoms);
  const parts: string[] = [];
  if (group.members.length > 1 && group.interval === 2 && oppositeBetween) {
    parts.push(
      oppositeNext && last.stitchesRemaining > 0
        ? "After each of these rows, the next row shapes the opposite edge. Knit across by working that shaping. Do not add a plain row."
        : "After each of these rows except the last, the next row shapes the opposite edge. Knit across by working that shaping. Do not add a plain row.",
    );
  } else if (group.members.length > 1 && group.interval === 2) {
    parts.push("After each of these rows, knit 1 row across in pattern before shaping this edge again.");
  } else if (group.members.length > 1 && group.interval > 2) {
    parts.push("Knit across in pattern on the rows between these shaping rows.");
  }
  if (last.stitchesRemaining <= 0) {
    parts.push("After the last row, no stitches remain. Do not knit another row.");
  } else if (oppositeNext && !oppositeBetween) {
    parts.push("The next row shapes the opposite edge. Knit across by working that shaping. Do not add a plain row.");
  } else if (!oppositeBetween && next) {
    parts.push("Then knit across in pattern before the next shaping row.");
  } else if (!oppositeBetween) {
    parts.push("Then knit across in pattern.");
  }
  return ` ${parts.join(" ")}`;
}

function groupLine(group: ShapingGroup, atoms: readonly Atom[]): string {
  const first = group.members[0]!;
  const last = group.members[group.members.length - 1]!;
  const times = group.members.length;
  const action = writtenAction(first.action);
  const edge = edgePhrase(first.edge);
  const prefix = group.atSameTime ? "At the same time, " : "";
  const remain = `${remainText(last.stitchesRemaining)} at ${formatRcColon(last.rc)}.`;
  const detail = `${techniqueAfter(action)}${knitAfterward(group, atoms)}`;
  if (times === 1) {
    const lead = group.atSameTime ? "At the same time, at" : "At";
    return `${lead} ${formatRcColon(first.rc)}, ${carriageBefore(first.carriage)}, ${action} at the ${edge}.${detail} ${remain}`;
  }
  const beginning = group.atSameTime ? "beginning" : "Beginning";
  return `${prefix}${beginning} at ${formatRcColon(first.rc)}, ${carriageBefore(first.carriage)}, ${action} at the ${edge}${frequencyPhrase(group.interval, times)}.${detail} ${remain}`;
}

function specialLine(atom: Atom, atoms: readonly Atom[]): string {
  const action = lowerFirst(writtenAction(atom.action).replace(/\.$/, ""));
  const where = atom.carriage ? `${carriageBefore(atom.carriage)}, ` : "";
  const afterward =
    atom.stitchesRemaining <= 0
      ? " Do not knit another row."
      : nextShapingAtom(atoms, atom.rc)?.edge !== atom.edge &&
          nextShapingAtom(atoms, atom.rc)?.rc === atom.rc + 1
        ? " The next row shapes the opposite edge. Knit across by working that shaping. Do not add a plain row."
        : " Then knit across in pattern before the next shaping row.";
  let sentence = `At ${formatRcColon(atom.rc)}, ${where}${action}.${techniqueAfter(action)}${afterward}`;
  if (atom.rowCounterReset) {
    const garment =
      row.rowCounterResetGarmentRc !== undefined
        ? ` The garment row counter was ${formatRcColon(row.rowCounterResetGarmentRc)}.`
        : "";
    sentence = `Reset the row counter to ${formatRcColon(0)}.${garment} ${sentence}`;
  }
  const remain = remainPhrase(row);
  if (remain && !sentence.includes(remain)) sentence = `${sentence} ${remain}.`;
  if (row.passNote) sentence = `${sentence} ${row.passNote.trim()}`;
  return sentence.replace(/\s+/g, " ").trim();
}

function plainSpans(atoms: readonly Atom[], intervening: readonly number[]): { rc: number; rcEnd: number }[] {
  const skip = new Set(intervening);
  const rcs: number[] = [];
  for (const atom of atoms) {
    if (atom.kind !== "knit" || atom.stitchesRemaining <= 0) continue;
    for (let rc = atom.rc; rc <= atom.rcEnd; rc += 1) {
      if (!skip.has(rc)) rcs.push(rc);
    }
  }
  const spans: { rc: number; rcEnd: number }[] = [];
  for (const rc of rcs) {
    const last = spans[spans.length - 1];
    if (last && last.rcEnd + 1 === rc) last.rcEnd = rc;
    else spans.push({ rc, rcEnd: rc });
  }
  return spans;
}

export function condenseChecklistRows(rows: readonly ActiveSideInstructionTableRow[]): CondensedChecklist {
  const atoms = atomsFromRows(rows);
  const groups = groupShapingAtoms(atoms);
  const intervening = interveningKnitRcs(atoms, groups);
  const plains = plainSpans(atoms, intervening);
  const described: CondensedShapingGroup[] = groups.map((group) => ({
    action: group.members[0]!.action,
    edge: group.members[0]!.edge,
    carriage: group.members[0]!.carriage,
    times: group.members.length,
    interval: group.interval,
    rcs: group.members.map((member) => member.rc),
    line: groupLine(group, atoms),
  }));
  const events: { rc: number; line: string }[] = [
    ...plains.map((span) => ({
      rc: span.rc,
      line: `Knit in pattern to ${formatRcColon(span.rcEnd)}.`,
    })),
    ...described.map((group) => ({ rc: group.rcs[0]!, line: group.line })),
    ...atoms
      .filter((atom) => atom.kind === "special")
      .map((atom) => ({ rc: atom.rc, line: specialLine(atom, atoms) })),
  ];
  events.sort((a, b) => a.rc - b.rc);
  const shapingRcs = [
    ...described.flatMap((group) => group.rcs),
    ...atoms.filter((atom) => atom.kind === "special").map((atom) => atom.rc),
  ].sort((a, b) => a - b);
  return {
    lines: events.map((event) => event.line),
    groups: described,
    shapingRcs,
    interveningKnitRcs: intervening,
    plainKnitRcs: plains.flatMap((span) => {
      const rcs: number[] = [];
      for (let rc = span.rc; rc <= span.rcEnd; rc += 1) rcs.push(rc);
      return rcs;
    }),
  };
}

export function writtenLinesFromChecklistRows(rows: readonly ActiveSideInstructionTableRow[]): string[] {
  const lines: string[] = [];
  let index = 0;
  while (index < rows.length) {
    const row = rows[index]!;
    if (!canGroup(row)) {
      lines.push(singleRowSentence(row));
      index += 1;
      continue;
    }
    let end = index;
    while (end + 1 < rows.length && sameGroup(row, rows[end + 1]!)) end += 1;
    lines.push(end === index ? singleRowSentence(row) : groupedSentence(rows.slice(index, end + 1)));
    index = end + 1;
  }
  return lines;
}

function heldShoulderStitches(chart: NeckShoulderShapingChart, heldSide: boolean): number {
  const fromComposition = heldSide ? chart.frontVNeckArmholeComposition?.heldAfterDivideRow : undefined;
  const count = fromComposition ?? chart.rows[0]?.leftStitchCount ?? 0;
  return Math.max(0, Math.floor(Number(count) || 0));
}

function secondShoulderLead(
  chart: NeckShoulderShapingChart,
  startRc: number | undefined,
  options: SetInNecklinePrintShapingOptions,
  heldSide: boolean,
): string {
  if (heldSide) {
    const reset =
      options.resetRowCounterForSecondShoulder && startRc !== undefined
        ? `Free Pass the carriage to the side with the working yarn. This does not add a knitted row. Set the row counter to ${formatRcColon(startRc)} before beginning the Second Side. `
        : "";
    return `${reset}${SET_IN_REVERSE_CARRIAGE_SWAP} Neckline shaping remains at the neck edge and shoulder shaping remains at the shoulder edge.`;
  }
  const held = heldShoulderStitches(chart, false);
  const reset =
    options.resetRowCounterForSecondShoulder && startRc !== undefined
      ? ` Free Pass the carriage to the side with the working yarn. This does not add a knitted row. Set the row counter to ${formatRcColon(startRc)} before beginning the Second Shoulder.`
      : "";
  return `Once this side is complete, cut yarn and return the ${held} held stitches for the second shoulder to working position.${reset} Work the second shoulder with the steps below. ${SET_IN_REVERSE_CARRIAGE_SWAP} Neckline shaping stays on the neck edge and shoulder shaping stays on the shoulder edge.`;
}

function bindOffLine(rows: readonly ActiveSideInstructionTableRow[]): string | null {
  const last = rows.length > 0 ? rows[rows.length - 1] : undefined;
  if (!last) return null;
  return formatShoulderBindoffRemainingInstruction(last.stitchesRemaining);
}

export function setInNecklinePrintShaping(
  chart: NeckShoulderShapingChart | null | undefined,
  armholeStartRow: number | null | undefined,
  options: SetInNecklinePrintShapingOptions,
): SetInNecklinePrintShaping {
  if (!chart?.rows?.length) return { paragraphs: [], firstRows: [], secondRows: [] };
  const rcStart = armholeLocalRcActiveShoulderChecklistStart(chart, armholeStartRow, CENTER_SETUP_RC_OPTIONS);
  const buildOptions = checklistBuildOptions(options);
  let active = buildActiveSideInstructionTableRows(chart, rcStart, buildOptions);
  if (options.hideCenterNecklineSetupRow) {
    active = active.filter((row) => !isCenterNecklineSetupChecklistRow(row));
  }
  const firstRows = displayRowsForChecklist(active, false);
  const cardigan = isSleevelessCardiganFrontNeckShoulderChart(chart);
  const singleSide = options.singleSide || cardigan;
  const heldSide = !singleSide && usesVNeckHeldSideChecklist(chart);
  let opposite: ActiveSideInstructionTableRow[] = [];
  if (!singleSide) {
    opposite = heldSide
      ? buildHeldSideInstructionTableRows(chart, rcStart, buildOptions)
      : buildSecondShoulderInstructionTableRows(active);
    if (options.hideCenterNecklineSetupRow) {
      opposite = opposite.filter((row) => !isCenterNecklineSetupChecklistRow(row));
    }
  }
  const secondRows = singleSide ? [] : displayRowsForChecklist(opposite, !heldSide);
  const firstCondensed = condenseChecklistRows(firstRows);
  const secondCondensed = condenseChecklistRows(secondRows);
  const shapingRc = armholeLocalRcFirstActiveSideNecklineShapingAction(chart, armholeStartRow);
  const paragraphs = [
    SET_IN_PRINT_CARRIAGE_DEFINITION,
    SET_IN_PRINT_INTERVENING_ROWS,
    SET_IN_NECKLINE_TECHNIQUE_NOTE,
    ...SET_IN_HOLD_OPERATING_LINES,
  ];
  if (rcStart !== undefined && shapingRc !== undefined && shapingRc !== rcStart) {
    paragraphs.push(setInChecklistTimingSentence(rcStart, shapingRc));
  }
  if (!singleSide) paragraphs.push("First shoulder.");
  paragraphs.push(...firstCondensed.lines);
  const firstBindOff = bindOffLine(active);
  if (firstBindOff) paragraphs.push(firstBindOff);

  if (options.singleSide || cardigan) {
    if (cardigan && !options.singleSide) {
      paragraphs.push(
        `${CARDIGAN_FRONT_OPPOSITE_FRONT_SENTENCE} Use the same row numbers. Keep neckline shaping on the neck edge and shoulder shaping on the shoulder edge, with the carriage on the opposite side. ${SET_IN_REVERSE_CARRIAGE_SWAP}`,
      );
    }
    if (options.singleSide) paragraphs.push(...centerSeamChecklistFinishLines(active));
    return { paragraphs, firstRows, secondRows: [] };
  }

  if (secondRows.length > 0) {
    const startRc = options.resetRowCounterForSecondShoulder ? secondRows[0]?.rc : undefined;
    paragraphs.push(secondShoulderLead(chart, startRc, options, heldSide));
    paragraphs.push(heldSide ? "Second side." : "Second shoulder.");
    paragraphs.push(...secondCondensed.lines);
    const secondBindOff = bindOffLine(opposite);
    if (secondBindOff) paragraphs.push(secondBindOff);
  }
  for (const line of centerSeamChecklistFinishLines([...active, ...opposite])) {
    if (!paragraphs.includes(line)) paragraphs.push(line);
  }
  if (
    options.finishHeldNecklineAfterSecondShoulder &&
    !paragraphs.includes(SET_IN_HELD_NECKLINE_FINISH_SENTENCE)
  ) {
    paragraphs.push(SET_IN_HELD_NECKLINE_FINISH_SENTENCE);
  }
  return { paragraphs, firstRows, secondRows };
}

export function setInNecklinePrintShapingParagraphs(
  chart: NeckShoulderShapingChart | null | undefined,
  armholeStartRow: number | null | undefined,
  options: SetInNecklinePrintShapingOptions,
): string[] {
  return setInNecklinePrintShaping(chart, armholeStartRow, options).paragraphs;
}

/**
 * Put the written shaping on the neckline block that points at the checklist.
 * Pass `match` when that block has no checklist sentence, such as a V-neck half.
 */
export function attachSetInNecklinePrintShaping(
  rows: readonly SleevelessPatternDisplayRow[],
  paragraphs: readonly string[],
  match?: RegExp,
): SleevelessPatternDisplayRow[] {
  if (paragraphs.length === 0) return [...rows];
  let section = "";
  let attached = false;
  return rows.map((row) => {
    if (row.kind === "section") {
      section = row.title ?? "";
      return row;
    }
    if (attached || row.kind !== "block" || !/neckline|shoulder/i.test(section)) return row;
    const text = [...(row.paragraphs ?? []), ...(row.trustedParagraphs ?? [])].join("\n");
    const hits = match ? match.test(text) : isPatternPrintChecklistPointer(text);
    if (!hits) return row;
    attached = true;
    return { ...row, printInstructionParagraphs: [...paragraphs] };
  });
}

export const SET_IN_CENTER_SEAM_CHART_PIECES = [
  "left-back",
  "right-back",
  "left-front",
  "right-front",
] as const;

export type SetInCenterSeamChartPiece = (typeof SET_IN_CENTER_SEAM_CHART_PIECES)[number];

const SET_IN_CENTER_SEAM_CHART_COPY: Record<
  SetInCenterSeamChartPiece,
  { title: string; invertCarriageParity: boolean }
> = {
  "left-back": { title: "Left back neckline and shoulder", invertCarriageParity: true },
  "right-back": { title: "Right back neckline and shoulder", invertCarriageParity: false },
  "left-front": { title: "Left front neckline and shoulder", invertCarriageParity: true },
  "right-front": { title: "Right front neckline and shoulder", invertCarriageParity: false },
};

export function isSetInCenterSeamChartPiece(value: string): value is SetInCenterSeamChartPiece {
  return (SET_IN_CENTER_SEAM_CHART_PIECES as readonly string[]).includes(value);
}

/**
 * Checklist for one center-seam half. The intro row is the first neckline action in this
 * piece's own chart, and the carriage matches that piece's center edge.
 */
export function renderSetInCenterSeamNeckChartHtml(args: {
  piece: SetInCenterSeamChartPiece;
  chart: NeckShoulderShapingChart;
  armholeStartRow: number | null | undefined;
  helpCardHtml?: string;
}): string {
  const copy = SET_IN_CENTER_SEAM_CHART_COPY[args.piece];
  const overlap = args.chart.frontVNeckArmholeComposition;
  const timelineRows = args.chart.timeline?.map((entry) => entry.row) ?? [];
  const garmentRows = timelineRows.length > 0 ? timelineRows : args.chart.rows.map((row) => row.row);
  const firstGarmentRow = garmentRows.length > 0 ? Math.min(...garmentRows) : undefined;
  const necklineStartLocalRc =
    firstGarmentRow !== undefined && typeof args.armholeStartRow === "number"
      ? firstGarmentRow - args.armholeStartRow
      : undefined;
  const counterNote = setInNecklineChartCounterNote({
    necklineStartLocalRc,
    continuousGarmentRc:
      overlap != null && resolveFrontVNeckRowCounterDisplayPolicy(overlap) === "continuous-garment-rc",
  });
  const neckRc = armholeLocalRcFirstActiveSideNecklineShapingAction(args.chart, args.armholeStartRow);
  const label = `RC:${String(Math.max(0, Math.floor(neckRc ?? 0))).padStart(3, "0")}`;
  const rcStartForTiming = armholeLocalRcActiveShoulderChecklistStart(
    args.chart,
    args.armholeStartRow,
    CENTER_SETUP_RC_OPTIONS,
  );
  const timing =
    rcStartForTiming !== undefined && neckRc !== undefined && neckRc !== rcStartForTiming
      ? `<p class="set-in-checklist-timing">${escapeOperatingHtml(setInChecklistTimingSentence(rcStartForTiming, neckRc))}</p>`
      : "";
  const intro = `${renderActiveShoulderChartIntroHtml({
    localStartRcLabel: label,
    centerBindOffStitches: centerBindOffStitchesFromNeckShoulderChart(args.chart),
    chart: args.chart,
    necklineEdgePhrase: "center edge",
    omitRepeatedNecklineSetup: true,
    wrapperClass: "pattern-shaping-intro",
    layout: "labeled",
    includeWorkflowSteps: true,
  })}${timing}${setInHoldOperatingSequenceHtml()}`;
  const help = typeof args.helpCardHtml === "string" && args.helpCardHtml.trim() ? `\n${args.helpCardHtml}` : "";
  const rcStart = armholeLocalRcActiveShoulderChecklistStart(args.chart, args.armholeStartRow, CENTER_SETUP_RC_OPTIONS);
  const closingParagraphs = centerSeamChecklistFinishLines(
    buildActiveSideInstructionTableRows(args.chart, rcStart, {
      includeCenterNecklineSetupRow: false,
      invertCarriageParity: copy.invertCarriageParity,
    }),
  );
  return renderNeckShoulderShapingChartTableOnlyHtml(
    args.chart,
    `ns-shaping-chart-${args.piece}`,
    `${intro}${help}`,
    {
      activeSideOnly: true,
      activeSideRcStart: rcStart,
      includeCenterNecklineSetupRow: false,
      hideCenterNecklineSetupRow: true,
      tableHeading: copy.title,
      omitOppositePieceNote: true,
      invertCarriageParity: copy.invertCarriageParity,
      collapsible: false,
      counterNote,
      closingParagraphs,
    },
  );
}
