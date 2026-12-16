/**
 * Neckline helpers shared by the on-screen checklist.
 * The pattern PDF prints those screen instructions, diagrams, and checklists.
 * It does not attach a second written-shaping essay.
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

function checklistBuildOptions(
  options: SetInNecklinePrintShapingOptions,
  chart?: NeckShoulderShapingChart | null,
) {
  return {
    ...(options.includeCenterNecklineSetupRow ? CENTER_SETUP_RC_OPTIONS : {}),
    ...(options.invertCarriageParity ? { invertCarriageParity: true } : {}),
    ...(chart?.shapingCountsAtStart ? { countsAtStart: true as const } : {}),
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

type AtomKind = "knit" | "shaping" | "special";

type Atom = {
  index: number;
  rc: number;
  rcEnd: number;
  kind: AtomKind;
  action: string;
  edge: string;
  carriage: string;
  stitchesRemaining: number;
  stitchesAtStart?: number;
  stitchesAtStartLabel?: string;
  passNote?: string;
  rowCounterReset?: boolean;
  rowCounterResetGarmentRc?: number;
  key: string;
};

type ShapingGroup = {
  members: Atom[];
  interval: number;
  atSameTime: boolean;
};

export type CondensedShapingGroup = {
  action: string;
  edge: string;
  carriage: string;
  times: number;
  interval: number;
  rcs: number[];
  line: string;
};

export type CondensedChecklist = {
  lines: string[];
  groups: CondensedShapingGroup[];
  shapingRcs: number[];
  interveningKnitRcs: number[];
  plainKnitRcs: number[];
};

function carriageCode(position: string): string {
  if (/^right$/i.test(position.trim())) return "COR";
  if (/^left$/i.test(position.trim())) return "COL";
  return "";
}

function stitchWord(count: number): string {
  return count === 1 ? "1 stitch" : `${count} stitches`;
}

function writtenAction(action: string): string {
  const text = action.trim().replace(/\.$/, "");
  const shaped = text.match(/^(Hold|Decrease|Bind off OR hold|Bind off remaining|Bind off) (\d+) sts?$/i);
  if (!shaped) {
    return text.replace(/\bsts\b/gi, "stitches").replace(/\bst\b/gi, "stitch");
  }
  const count = stitchWord(Number(shaped[2]));
  const verb = shaped[1]!.toLowerCase();
  if (verb === "bind off or hold") return `bind off or hold ${count}`;
  if (verb === "bind off remaining") return `bind off the remaining ${count}`;
  if (verb === "bind off") return `bind off ${count}`;
  if (verb === "hold") return `hold ${count}`;
  return `decrease ${count}`;
}

function remainText(count: number): string {
  return count === 1 ? "1 stitch remains" : `${count} stitches remain`;
}

function lowerFirst(text: string): string {
  return text ? text.charAt(0).toLowerCase() + text.slice(1) : text;
}

function atomKind(row: ActiveSideInstructionTableRow): AtomKind {
  if (row.action === NECK_SHOULDER_PRINT_KNIT_EVEN_LABEL) return "knit";
  if (row.passNote || row.rowCounterReset || row.rcEnd !== undefined) return "special";
  if (row.edge === "Center") return "special";
  if (/^Return to the held/i.test(row.action)) return "special";
  if (/^Bind off remaining\b/i.test(row.action)) return "special";
  if (/^(Hold|Decrease|Bind off)\b/.test(row.action) && carriageCode(row.carriagePosition)) return "shaping";
  return "special";
}

function atomsFromRows(rows: readonly ActiveSideInstructionTableRow[]): Atom[] {
  return rows.map((row, index) => {
    const kind = atomKind(row);
    const carriage = carriageCode(row.carriagePosition);
    return {
      index,
      rc: row.rc,
      rcEnd: row.rcEnd !== undefined && row.rcEnd > row.rc ? row.rcEnd : row.rc,
      kind,
      action: row.action,
      edge: row.edge,
      carriage,
      stitchesRemaining: Math.max(0, Math.floor(row.stitchesRemaining)),
      ...(row.stitchesAtStart !== undefined
        ? { stitchesAtStart: Math.max(0, Math.floor(row.stitchesAtStart)) }
        : {}),
      ...(row.stitchesRemainingDisplay?.trim()
        ? { stitchesAtStartLabel: row.stitchesRemainingDisplay.trim() }
        : {}),
      ...(row.passNote ? { passNote: row.passNote } : {}),
      ...(row.rowCounterReset ? { rowCounterReset: true } : {}),
      ...(row.rowCounterResetGarmentRc !== undefined
        ? { rowCounterResetGarmentRc: row.rowCounterResetGarmentRc }
        : {}),
      key: `${row.action}|${row.edge}|${carriage}`,
    };
  });
}

function rcsCoveredBy(atoms: readonly Atom[]): number[] {
  const covered: number[] = [];
  for (const atom of atoms) {
    for (let rc = atom.rc; rc <= atom.rcEnd; rc += 1) covered.push(rc);
  }
  return covered;
}

function gapAllowsRepeat(between: readonly Atom[], fromRc: number, toRc: number, edge: string): boolean {
  const expected: number[] = [];
  for (let rc = fromRc + 1; rc < toRc; rc += 1) expected.push(rc);
  if (between.some((atom) => atom.kind === "special")) return false;
  if (between.some((atom) => atom.kind === "shaping" && atom.edge === edge)) return false;
  const covered = rcsCoveredBy(between);
  if (covered.join(",") !== expected.join(",")) return false;
  const knitRows = between
    .filter((atom) => atom.kind === "knit")
    .reduce((sum, atom) => sum + (atom.rcEnd - atom.rc + 1), 0);
  const otherShaping = between.filter((atom) => atom.kind === "shaping").length;
  if (otherShaping > 0 && knitRows > 0) return false;
  return true;
}

function groupShapingAtoms(atoms: readonly Atom[]): ShapingGroup[] {
  const groups: ShapingGroup[] = [];
  const used = new Set<number>();
  for (let index = 0; index < atoms.length; index += 1) {
    const start = atoms[index]!;
    if (start.kind !== "shaping" || used.has(index)) continue;
    const members = [start];
    used.add(index);
    let interval = 0;
    let last = start;
    let lastIndex = index;
    for (let cursor = index + 1; cursor < atoms.length; cursor += 1) {
      const next = atoms[cursor]!;
      if (next.kind === "special") break;
      if (next.kind === "knit") continue;
      if (next.kind === "shaping" && next.edge === start.edge && next.key !== start.key) break;
      if (next.kind !== "shaping" || next.key !== start.key || used.has(cursor)) continue;
      const gap = next.rc - last.rc;
      if (interval !== 0 && gap !== interval) break;
      const between = atoms.slice(lastIndex + 1, cursor);
      if (!gapAllowsRepeat(between, last.rc, next.rc, start.edge)) break;
      interval = gap;
      members.push(next);
      used.add(cursor);
      last = next;
      lastIndex = cursor;
    }
    if (members.length === 2 && interval > 2) {
      const between = atoms.slice(members[0]!.index + 1, members[1]!.index);
      if (between.some((atom) => atom.kind === "knit")) {
        used.delete(members[1]!.index);
        members.pop();
        interval = 0;
      }
    }
    groups.push({ members, interval, atSameTime: false });
  }
  for (const group of groups) {
    const start = group.members[0]!.rc;
    group.atSameTime = groups.some((other) => {
      if (other === group) return false;
      const otherStart = other.members[0]!.rc;
      const otherEnd = other.members[other.members.length - 1]!.rc;
      return otherStart < start && start < otherEnd;
    });
  }
  return groups;
}

function interveningKnitRcs(atoms: readonly Atom[], groups: readonly ShapingGroup[]): number[] {
  const memberRcs = new Set(groups.flatMap((group) => group.members.map((member) => member.rc)));
  const rcs: number[] = [];
  for (const group of groups) {
    for (let index = 0; index < group.members.length - 1; index += 1) {
      const from = group.members[index]!.rc;
      const to = group.members[index + 1]!.rc;
      for (const atom of atoms) {
        if (atom.kind !== "knit") continue;
        for (let rc = atom.rc; rc <= atom.rcEnd; rc += 1) {
          if (rc > from && rc < to && !memberRcs.has(rc)) rcs.push(rc);
        }
      }
    }
  }
  return [...new Set(rcs)];
}

function startingCountClause(atom: Atom): string {
  if (atom.stitchesAtStart === undefined) return "";
  const label = atom.stitchesAtStartLabel?.trim();
  if (label) return ` with ${label}`;
  const count = atom.stitchesAtStart;
  return ` with ${count} ${count === 1 ? "stitch" : "stitches"}`;
}

function resultAfterGroup(first: Atom, last: Atom, times: number): string {
  if (first.stitchesAtStart === undefined) {
    return ` ${remainText(last.stitchesRemaining)} at ${formatRcColon(last.rc)}.`;
  }
  if (last.stitchesRemaining <= 0) return "";
  const when = times === 1 ? "After this row" : "After these rows";
  return ` ${when}, ${remainText(last.stitchesRemaining)}.`;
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
  const start = startingCountClause(first);
  const detail = `${techniqueAfter(action)}${knitAfterward(group, atoms)}`;
  const result = resultAfterGroup(first, last, times);
  if (times === 1) {
    const lead = group.atSameTime ? "At the same time, at" : "At";
    return `${lead} ${formatRcColon(first.rc)}${start}, ${carriageBefore(first.carriage)}, ${action} at the ${edge}.${detail}${result}`;
  }
  const beginning = group.atSameTime ? "beginning" : "Beginning";
  return `${prefix}${beginning} at ${formatRcColon(first.rc)}${start}, ${carriageBefore(first.carriage)}, ${action} at the ${edge}${frequencyPhrase(group.interval, times)}.${detail}${result}`;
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
  const begin =
    atom.stitchesAtStart === undefined
      ? ""
      : atom.stitchesAtStartLabel
        ? `begin with ${atom.stitchesAtStartLabel}, `
        : `begin with ${atom.stitchesAtStart} ${atom.stitchesAtStart === 1 ? "stitch" : "stitches"}, `;
  let sentence = `At ${formatRcColon(atom.rc)}, ${where}${begin}${action}.${techniqueAfter(action)}${afterward}`;
  if (atom.rowCounterReset) {
    const garment =
      atom.rowCounterResetGarmentRc !== undefined
        ? ` The garment row counter was ${formatRcColon(atom.rowCounterResetGarmentRc)}.`
        : "";
    sentence = `Reset the row counter to ${formatRcColon(0)}.${garment} ${sentence}`;
  }
  const remain = remainText(atom.stitchesRemaining);
  const statesResult =
    /remaining|on (the )?active|needles in work|on this shoulder|active shoulder/i.test(atom.action);
  if (atom.stitchesAtStart === undefined) {
    if (remain && !sentence.includes(remain)) sentence = `${sentence} ${remain}.`;
  } else if (!statesResult && atom.stitchesRemaining !== atom.stitchesAtStart && !sentence.includes(remain)) {
    sentence = `${sentence} After this step, ${remain}.`;
  }
  if (atom.passNote) sentence = `${sentence} ${atom.passNote.trim()}`;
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

function singleRowSentence(row: ActiveSideInstructionTableRow): string {
  const carriage = carriagePhrase(row.carriagePosition);
  const where = carriage ? `${carriage}, ` : "";
  const start =
    row.stitchesAtStart === undefined
      ? ""
      : `begin with ${row.stitchesAtStart} ${row.stitchesAtStart === 1 ? "stitch" : "stitches"}, `;
  const action = row.action.trim().replace(/\.$/, "");
  let sentence = `At ${rcLabel(row)}, ${where}${start}${action}.`;
  const after = remainText(row.stitchesRemaining);
  if (row.stitchesAtStart !== undefined && row.stitchesRemaining !== row.stitchesAtStart && !sentence.includes(after)) {
    sentence = `${sentence} After this step, ${after}.`;
  } else {
    const remain = remainPhrase(row);
    if (remain && !sentence.includes(remain)) sentence = `${sentence} ${remain}.`;
  }
  if (row.passNote) sentence = `${sentence} ${row.passNote.trim()}`;
  return sentence.replace(/\s+/g, " ").trim();
}

function groupedSentence(rows: readonly ActiveSideInstructionTableRow[]): string {
  const first = rows[0]!;
  const last = rows[rows.length - 1]!;
  const carriage = carriagePhrase(first.carriagePosition);
  const where = carriage ? `, ${carriage}` : "";
  const start =
    first.stitchesAtStart === undefined
      ? ""
      : ` with ${first.stitchesAtStart} ${first.stitchesAtStart === 1 ? "stitch" : "stitches"}`;
  const action = first.action.trim().replace(/\.$/, "");
  const edge = edgePhrase(first.edge);
  const interval = rows.length > 1 ? rows[1]!.rc - first.rc : 0;
  const result =
    first.stitchesAtStart === undefined
      ? ` ${remainText(last.stitchesRemaining)} at ${rcLabel(last)}.`
      : ` After these rows, ${remainText(last.stitchesRemaining)}.`;
  return `Beginning at ${rcLabel(first)}${start}${where}, ${action} at the ${edge}${frequencyPhrase(interval, rows.length)}.${result}`
    .replace(/\s+/g, " ")
    .trim();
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
  const buildOptions = checklistBuildOptions(options, chart);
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
  const continuousGarmentRc =
    overlap != null && resolveFrontVNeckRowCounterDisplayPolicy(overlap) === "continuous-garment-rc";
  const startingRc = continuousGarmentRc
    ? firstGarmentRow
    : necklineStartLocalRc !== undefined && necklineStartLocalRc >= 0
      ? necklineStartLocalRc
      : undefined;
  const counterNote = setInNecklineChartCounterNote({
    necklineStartLocalRc,
    continuousGarmentRc,
    startingRc,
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
