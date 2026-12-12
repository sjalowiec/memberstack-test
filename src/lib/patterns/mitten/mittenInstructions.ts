/**
 * Mitten instructions for a slotted thumb and a gored thumb.
 * Online and print both use {@link buildMittenPatternHtml}.
 * Fingertip steps come from the shared sock short-row builder.
 * The finished page uses the sweater instruction blocks and Garment Dimensions panel.
 */

import { buildGlossaryTooltipPlaceholderHtml } from "../../glossary/glossaryTooltipPrint";
import { inlineRcHeadingLine } from "../inlineRcHeading";
import {
  formatRowCounterResetGarmentRcLabel,
  rowCounterStopBlockHtml,
} from "../rowCounterReset";
import type { SleevelessPatternDisplayRow } from "../sleevelessPatternOutput";
import {
  renderPatternDisplayBlockHtml,
  renderPatternDisplayRowsHtml,
} from "../sleevelessPatternDisplayHtml";
import { buildPatternQuickTipInnerHtml } from "../patternQuickTip";
import type { PublicVideoRow } from "../../lessonVideo";
import { catalogVideoIsPublic } from "../../videoPublic";
import {
  findPublicVideoByContentId,
  sleevelessHelpVideoFromCatalog,
} from "../sleevelessCatalogHelpVideo";
import {
  buildSingleShortRowShapingMap,
  MITTEN_TOP_SHAPING_MAP_TITLE,
  renderHeelToeShapingMapHtml,
} from "../heelToeShapingMap";
import {
  sockHoldOrientation,
  type SockInstructionSection,
  type SockInstructionStep,
  type SockOfPair,
} from "../sock/sockInstructionModel";
import {
  KITCHENER_STITCH_GLOSSARY_ID,
  KITCHENER_STITCH_GLOSSARY_TERM,
  sockEnsureCarriageInstruction,
} from "../sock/sockInstructionRender";
import { buildSockShortRowInstructionSection } from "../sock/sockShortRowInstructions";
import type { PatternInpageNavItem } from "../patternInpageNav";
import type { MeasurementDisplayUnit } from "../patternMeasurementDisplayUnit";
import { mittenStitchMarkerInlineHtml } from "./mittenDiagramSvg";
import { buildMittenDiagramTabsHtml } from "./mittenPatternDiagramTabs";
import {
  MITTEN_INCREASE_EVENLY_GLOSSARY_ID,
  MITTEN_INCREASE_EVENLY_GLOSSARY_TERM,
} from "./mittenShapingNotation";
import {
  formatMittenLengthInches,
  goredMarkerPlacement,
  mittenPhysicalLengths,
  type GoreThumbPlan,
  type GoredMarkerPlacement,
  type MittenCalc,
} from "./mittenMath";

/** “Slotted Thumbs for Mittens”. Shown beside the slot instructions. */
export const MITTEN_SLOT_VIDEO_CONTENT_ID = 950;

/** “Gathered Top for Mittens and Hats”. Shown beside the gathered thumb finish. */
export const MITTEN_GATHERED_THUMB_VIDEO_CONTENT_ID = 587;

/** “Mitten Cuff Options”. Shown in the cuff section. */
export const MITTEN_CUFF_OPTIONS_VIDEO_CONTENT_ID = 5009;

/** “Mitten Top: Short-Row Shaping”. Shown at the start of fingertip shaping. */
export const MITTEN_TOP_VIDEO_CONTENT_ID = 5008;

/** “Mitten Gore Thumb”. Gored pickup only, shown as “Knitting the Gored Thumb”. */
export const MITTEN_GORED_THUMB_VIDEO_CONTENT_ID = 586;

export const MITTEN_GORED_THUMB_VIDEO_TITLE = "Knitting the Gored Thumb";

export type MittenSlotEdge = "right" | "left";

export type MittenInstructionSide = {
  id: "right-edge" | "left-edge";
  title: string;
  slotEdge: MittenSlotEdge;
  sock: SockOfPair;
};

/**
 * Preview pairing: right-edge slot uses the sock's right working half,
 * left-edge slot uses the left working half. Which physical hand each
 * mitten fits, and which face is the palm, is not decided.
 */
export const MITTEN_INSTRUCTION_SIDES: readonly MittenInstructionSide[] = [
  {
    id: "right-edge",
    title: "Right-edge slot",
    slotEdge: "right",
    sock: 1,
  },
  {
    id: "left-edge",
    title: "Left-edge slot",
    slotEdge: "left",
    sock: 2,
  },
];

export const MITTEN_CUFF_START_CARRIAGE =
  "At RC: 000, the carriage is on the RIGHT.";

export const MITTEN_SECOND_MITTEN_INTRO =
  "Knit the second mitten the same way, working the slot at the opposite edge and the fingertip shaping on the opposite side.";

export const MITTEN_GORED_SECOND_MITTEN_INTRO =
  "Knit the second mitten the same way, working the thumb markers at the opposite edge and the fingertip shaping on the opposite side.";

/** Shared Quick Tip shown once on each mitten, immediately before Fingertips. */
export const MITTEN_FINGERLESS_MITTS_TIP_ID = "mitten-fingerless-mitts";

export const MITTEN_FINGERLESS_MITTS_TIP_TITLE = "Prefer fingerless mitts?";

export const MITTEN_FINGERLESS_MITTS_TIP_PARAGRAPHS = [
  "Instead of shaping the fingertips, knit to your desired hand length and bind off. For a more finished edge, end with a few rows of ribbing.",
  "You can also shorten the thumb and bind off instead of gathering the stitches at the tip.",
  "Continue with the seaming instructions.",
] as const;

const SIDE_LABEL = { left: "LEFT", right: "RIGHT" } as const;

/** Section id produced by the shared pattern renderer for one mitten. */
export function mittenPatternSectionId(sideId: MittenInstructionSide["id"], slug: string): string {
  return `sg-${sideId}-${slug}`;
}

/** Sticky section links for the mitten currently on screen. */
export function mittenPatternInpageNavItems(
  sideId: MittenInstructionSide["id"],
  thumbStyle: MittenCalc["thumbStyle"],
): PatternInpageNavItem[] {
  const sections = [
    { label: "Cuff", slug: "cast-on-and-cuff" },
    { label: "Hand", slug: "hand-below-the-thumb" },
    { label: "Fingertips", slug: "fingertips" },
    { label: "Thumb", slug: thumbStyle === "gored" ? "rehang-the-thumb" : "rehang-and-knit-the-thumb" },
    { label: "Finishing", slug: "seaming" },
  ];
  return sections.map((section) => ({
    label: section.label,
    ids: [mittenPatternSectionId(sideId, section.slug)],
  }));
}

type InstructionBlock = Extract<SleevelessPatternDisplayRow, { kind: "block" }>;

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function fingertipSetupInstruction(side: "left" | "right"): string {
  return sockEnsureCarriageInstruction("heel", side).replace("the heel", "the fingertips");
}

function needleWord(count: number): string {
  return count === 1 ? "needle" : "needles";
}

/** One extra stitch shares the center needle, so the stitch count is the needle count plus one. */
function goredRehangInstruction(pickupNeedles: number): string {
  const stitches = pickupNeedles + 1;
  const stitchWord = stitches === 1 ? "stitch" : "stitches";
  return `Rehang ${stitches} ${stitchWord} across ${pickupNeedles} ${needleWord(pickupNeedles)}, with 2 stitches on the center needle to prevent a hole.`;
}

function blockMarker(name: string): string {
  return `<div data-block="${name}" hidden></div>`;
}

function rcLine(rows: number): string {
  return inlineRcHeadingLine(formatRowCounterResetGarmentRcLabel(rows));
}

function instructionBlock(args: {
  lines: string[];
  stitchCount?: number;
  stitchCensus?: { working: number; held: number; total: number };
  reset?: boolean;
}): InstructionBlock {
  return {
    kind: "block",
    trustedParagraphs: args.lines,
    ...(args.stitchCount !== undefined ? { stitchCount: args.stitchCount } : {}),
    ...(args.stitchCensus && args.stitchCensus.held > 0 ? { stitchCensus: args.stitchCensus } : {}),
    ...(args.reset ? { rowCounterReset: true, rowCounterResetGarmentRc: 0 } : {}),
  };
}

function section(
  title: string,
  blocks: InstructionBlock[],
  sectionClassName?: string,
): SleevelessPatternDisplayRow[] {
  return [
    {
      kind: "section",
      title,
      ...(sectionClassName ? { sectionClassName } : {}),
    },
    ...blocks,
  ];
}

function stepList(items: readonly string[]): string {
  return `<ul class="sleeveless-pattern-steps">${items
    .map((item) => `<li>${escapeHtml(item)}</li>`)
    .join("")}</ul>`;
}

function techniqueNote(text: string): string {
  return `<div class="sleeveless-pattern-note"><p class="sleeveless-pattern-line"><strong>Note:</strong> ${escapeHtml(text)}</p></div>`;
}

function kitchenerStitchLink(): string {
  return buildGlossaryTooltipPlaceholderHtml(
    KITCHENER_STITCH_GLOSSARY_ID,
    "Kitchener stitch",
    escapeHtml,
    escapeHtml,
    { ariaLabel: KITCHENER_STITCH_GLOSSARY_TERM },
  );
}

function increaseLines(calc: MittenCalc): string[] {
  if (calc.increaseSts === 0) {
    return [`The cuff and hand stitch counts match. Continue on ${calc.handSts} stitches.`];
  }
  const increaseEvenly = buildGlossaryTooltipPlaceholderHtml(
    MITTEN_INCREASE_EVENLY_GLOSSARY_ID,
    "Increase evenly",
    escapeHtml,
    escapeHtml,
    { ariaLabel: MITTEN_INCREASE_EVENLY_GLOSSARY_TERM },
  );
  return [
    `${increaseEvenly} ${calc.increaseSts} stitches across the row. ` +
      `Transfer stitches outward to create the required number of empty needles, spaced evenly across the work. ` +
      `Bring each empty needle into working position and fill it by picking up the strand from the row below. ` +
      `(${calc.handSts} stitches)`,
  ];
}

function stepWrap(step: string, inner: string): string {
  return `<div data-step="${step}">${inner}</div>`;
}

function stepLine(step: string, text: string): string {
  return stepWrap(step, `<p class="sleeveless-pattern-line">${escapeHtml(text)}</p>`);
}

function vimeoIdNumber(row: PublicVideoRow): number | null {
  const numeric = vimeoIdText(row.vimeo_id) ?? vimeoIdText(row.vimeo_id_public);
  return numeric == null ? null : Number(numeric);
}

function vimeoIdText(value: unknown): string | null {
  if (typeof value === "number" && Number.isFinite(value)) return String(Math.trunc(value));
  if (typeof value === "string" && /^\d+$/.test(value.trim())) return value.trim();
  return null;
}

/**
 * Catalog rows for the cuff, fingertip, and gored-thumb lessons.
 * The pattern stores KIN content ids. Player ids come from the catalog row.
 * A missing or unpublished row is omitted, so another video is never substituted.
 */
export function mittenLearningVideoRows(catalog: readonly unknown[]): PublicVideoRow[] {
  const rows = catalog as PublicVideoRow[];
  const out: PublicVideoRow[] = [];
  for (const contentId of [
    MITTEN_CUFF_OPTIONS_VIDEO_CONTENT_ID,
    MITTEN_TOP_VIDEO_CONTENT_ID,
    MITTEN_GORED_THUMB_VIDEO_CONTENT_ID,
  ]) {
    const row = findPublicVideoByContentId(rows, contentId);
    if (!row || !catalogVideoIsPublic(row)) continue;
    const vimeoId = vimeoIdNumber(row);
    const title = typeof row.title === "string" ? row.title.trim() : "";
    if (vimeoId == null || !title) continue;
    const hash = typeof row.vimeo_hash === "string" ? row.vimeo_hash.trim() : "";
    out.push({
      content_id: contentId,
      title,
      ...(typeof row.slug === "string" && row.slug.trim() ? { slug: row.slug.trim() } : {}),
      ...(typeof row.status === "string" && row.status.trim() ? { status: row.status.trim() } : {}),
      vimeo_id: vimeoId,
      ...(hash && /^[a-zA-Z0-9]+$/.test(hash) ? { vimeo_hash: hash } : {}),
      ...(row.jumpLinks ? { jumpLinks: row.jumpLinks } : {}),
      ...(row.chapters ? { chapters: row.chapters } : {}),
    });
  }
  return out;
}

function resolveMittenVideo(contentId: number, videoCatalog?: readonly PublicVideoRow[]) {
  if (videoCatalog) {
    const fromPage = sleevelessHelpVideoFromCatalog(contentId, [...videoCatalog]);
    if (fromPage) return fromPage;
  }
  return sleevelessHelpVideoFromCatalog(contentId);
}

function mittenVideoButton(
  contentId: number,
  hook: string,
  videoCatalog?: readonly PublicVideoRow[],
  label?: string,
): string {
  const video = resolveMittenVideo(contentId, videoCatalog);
  if (!video) return "";
  const title = label?.trim() || video.title;
  const hash = video.privacyHash
    ? ` data-vimeo-hash="${escapeHtml(video.privacyHash)}"`
    : "";
  return (
    `<div class="pattern-help-link no-print">` +
    `<button type="button" class="video-button kbm-kin-catalog-video pattern-help-link__button"` +
    ` data-vimeo-id="${escapeHtml(video.id)}"` +
    ` data-video-title="${escapeHtml(title)}"` +
    ` data-content-id="${contentId}"` +
    `${hash}` +
    ` data-video-autoplay="false"` +
    ` data-vimeo-defer` +
    ` ${hook}` +
    ` aria-haspopup="dialog">` +
    `<i class="fa-solid fa-play" aria-hidden="true"></i> Watch: ${escapeHtml(title)}</button></div>`
  );
}

function requireGoredMarkerPlacement(calc: MittenCalc): GoredMarkerPlacement {
  const placement = goredMarkerPlacement(calc);
  if (!placement) throw new Error("Gored marker placement requires a gored thumb.");
  return placement;
}

function fingertipBlock(step: SockInstructionStep, calc: MittenCalc, lead: string[]): InstructionBlock {
  switch (step.type) {
    case "stop-rc":
      return instructionBlock({
        lines: [...lead, stepWrap("stop-rc", rowCounterStopBlockHtml(step.garmentRc ?? calc.handEndRc))],
        stitchCount: calc.handSts,
      });
    case "ensure-carriage":
      return instructionBlock({
        lines: [...lead, stepLine("ensure-carriage", fingertipSetupInstruction(step.side))],
        stitchCount: calc.handSts,
      });
    case "place-hold":
      return instructionBlock({
        lines: [
          ...lead,
          stepLine(
            "place-hold",
            `Begin with the carriage on the ${SIDE_LABEL[step.orientation.carriageStartSide]}. ` +
              `Put the ${SIDE_LABEL[step.orientation.holdHalf]} half of the needles (${step.holdStitches} stitches), opposite the carriage, into hold. ` +
              `The ${SIDE_LABEL[step.orientation.workHalf]} half (${step.workStitches} stitches) remains in work. Set the carriage to HOLD.`,
          ),
        ],
        stitchCensus: {
          working: step.workStitches,
          held: step.holdStitches,
          total: step.workStitches + step.holdStitches,
        },
      });
    case "short-row-in":
      return instructionBlock({
        lines: [
          ...lead,
          stepLine(
            "short-row-in",
            `On the carriage side, put 1 needle into hold, automatic wrap, and knit across. ` +
              `Repeat every row until ${step.remainingStitches} center stitches remain.`,
          ),
        ],
        stitchCensus: {
          working: step.remainingStitches,
          held: calc.handSts - step.remainingStitches,
          total: calc.handSts,
        },
      });
    case "short-row-out":
      return instructionBlock({
        lines: [
          ...lead,
          stepLine(
            "short-row-out",
            `Opposite the carriage, return 1 needle to work and knit across. ` +
              `Repeat every row until all ${step.endWorkingStitches} working stitches are back in work.`,
          ),
        ],
        stitchCensus: {
          working: step.endWorkingStitches,
          held: calc.handSts - step.endWorkingStitches,
          total: calc.handSts,
        },
      });
    case "cancel-hold-return":
      return instructionBlock({
        lines: [
          ...lead,
          stepLine(
            "cancel-hold-return",
            `Cancel HOLD. Return the previously held half (${step.heldStitches} stitches) to working position. ` +
              `(${step.tubeStitches} stitches)`,
          ),
        ],
        stitchCount: step.tubeStitches,
      });
    default:
      throw new Error(`Mitten fingertips received an unexpected shared step: ${step.type}`);
  }
}

function fingertipSection(calc: MittenCalc, side: MittenInstructionSide): SockInstructionSection {
  return buildSockShortRowInstructionSection({
    part: "heel",
    shaping: calc.fingertip,
    orientation: sockHoldOrientation(side.sock, "heel"),
    tubeStitches: calc.handSts,
    constructionDirection: "cuff-to-toe",
    sock: side.sock,
    // Slotted hand-above rows start from a reset, so the stop reading is those
    // rows. Gored keeps the continuous hand counter.
    arriveRc: calc.gore ? calc.handEndRc : calc.straightRows,
  });
}

function mittenTopShapingMapHtml(section: SockInstructionSection): string {
  const built = buildSingleShortRowShapingMap(section, {
    title: MITTEN_TOP_SHAPING_MAP_TITLE,
    marker: "mitten-top",
  });
  return built.ok ? renderHeelToeShapingMapHtml(built.map) : "";
}

function fingerlessMittsHelpTip(): InstructionBlock {
  return {
    kind: "block",
    paragraphs: [],
    tipHtml: buildPatternQuickTipInnerHtml({
      summaryLabel: MITTEN_FINGERLESS_MITTS_TIP_TITLE,
      bodyHtml: MITTEN_FINGERLESS_MITTS_TIP_PARAGRAPHS.map((paragraph) => `<p>${paragraph}</p>`).join(""),
    }),
    tipHtmlIsFull: true,
    tipPresentation: "quick-tip",
    tipId: MITTEN_FINGERLESS_MITTS_TIP_ID,
  };
}

/**
 * The shared section renderer keeps a block inside the section that is still open.
 * This tip belongs between Hand above the thumb and Fingertips, so it is rendered on its own.
 */
function renderMittenInstructionRows(
  rows: readonly SleevelessPatternDisplayRow[],
  pieceSectionId: string,
): string {
  const tipAt = rows.findIndex(
    (row) => row.kind === "block" && row.tipId === MITTEN_FINGERLESS_MITTS_TIP_ID,
  );
  if (tipAt < 0) return renderPatternDisplayRowsHtml(rows, { pieceSectionId });
  const tip = rows[tipAt];
  if (!tip || tip.kind !== "block") return renderPatternDisplayRowsHtml(rows, { pieceSectionId });
  return (
    renderPatternDisplayRowsHtml(rows.slice(0, tipAt), { pieceSectionId }) +
    renderPatternDisplayBlockHtml(tip, { pieceSectionId }) +
    renderPatternDisplayRowsHtml(rows.slice(tipAt + 1), { pieceSectionId })
  );
}

function fingertipRows(
  calc: MittenCalc,
  side: MittenInstructionSide,
  videoCatalog?: readonly PublicVideoRow[],
): SleevelessPatternDisplayRow[] {
  const sectionSteps = fingertipSection(calc, side);
  const mapHtml = mittenTopShapingMapHtml(sectionSteps);
  const topVideo = mittenVideoButton(MITTEN_TOP_VIDEO_CONTENT_ID, "data-mitten-top-video", videoCatalog);
  const blocks: InstructionBlock[] = [];
  sectionSteps.steps.forEach((step, index) => {
    const lead = index === 0 ? [blockMarker("fingertips"), ...(topVideo ? [topVideo] : [])] : [];
    blocks.push(fingertipBlock(step, calc, lead));
    if (step.type === "ensure-carriage" && mapHtml) {
      blocks.push(instructionBlock({ lines: [mapHtml] }));
    }
  });
  return section("Fingertips", blocks);
}

function goredHandBelowLines(calc: MittenCalc): string[] {
  const place = requireGoredMarkerPlacement(calc);
  if (place.rowsFromCuff === 0) {
    return [
      blockMarker("hand-1"),
      "Place the lower thumb marker on each edge at the top of the cuff. This marker is nearest the cuff.",
      rcLine(0),
    ];
  }
  return [
    blockMarker("hand-1"),
    `Knit ${place.rowsFromCuff} rows. (${calc.handSts} stitches)`,
    "Place the lower thumb marker on each edge. This marker is nearest the cuff.",
    rcLine(place.lowerAt),
  ];
}

function markerRows(calc: MittenCalc, gore: GoreThumbPlan): SleevelessPatternDisplayRow[] {
  const place = requireGoredMarkerPlacement(calc);
  return section("Thumb markers", [
    instructionBlock({
      lines: [
        blockMarker("markers"),
        `Knit ${gore.markerRows} rows across all ${calc.handSts} stitches, then place the upper thumb marker on each edge.`,
        `On each hand edge, the lower and upper markers are ${gore.markerRows} rows apart. That distance is half the thumb circumference.`,
        rcLine(place.upperAt),
      ],
      stitchCount: calc.handSts,
    }),
  ]);
}

function straightRows(calc: MittenCalc, gore: GoreThumbPlan | null): SleevelessPatternDisplayRow[] {
  if (!gore) {
    return section("Hand above the thumb", [
      {
        kind: "block",
        rowCounterReset: true,
        rowCounterResetGarmentRc: calc.hand1Rows,
        paragraphs: [],
        trustedParagraphs: [blockMarker("hand-above-reset")],
      },
      instructionBlock({
        lines: [
          blockMarker("straight"),
          `Knit ${calc.straightRows} rows across all ${calc.handSts} stitches with the main yarn.`,
          rcLine(calc.straightRows),
        ],
        stitchCount: calc.handSts,
      }),
    ]);
  }
  const place = requireGoredMarkerPlacement(calc);
  const lines = [blockMarker("straight")];
  if (place.straightRowsAfterUpper > 0) {
    lines.push(
      `Knit ${place.straightRowsAfterUpper} rows across all ${calc.handSts} stitches.`,
    );
  } else {
    lines.push("The upper thumb marker is at the start of the fingertip shaping.");
  }
  lines.push(rcLine(calc.handEndRc));
  return section("Hand above the thumb", [
    instructionBlock({ lines, stitchCount: calc.handSts }),
  ]);
}

const GORED_THUMB_STEP_CLASS = "mitten-thumb-step";

function goredThumbRows(
  calc: MittenCalc,
  gore: GoreThumbPlan,
  videoCatalog?: readonly PublicVideoRow[],
): SleevelessPatternDisplayRow[] {
  const shape = [
    "Put all needles into hold and set the carriage to HOLD.",
    gore.heldEachSide === 0
      ? `Return ${gore.startWorkingNeedles} center ${needleWord(gore.startWorkingNeedles)} to working position. All ${gore.pickupNeedles} needles are working.`
      : `Return ${gore.startWorkingNeedles} center ${needleWord(gore.startWorkingNeedles)} to working position. (${gore.heldEachSide} ${needleWord(gore.heldEachSide)} in hold on each side)`,
  ];
  if (gore.heldEachSide > 0) {
    const returnGroup = gore.returnNeedles;
    const repeat =
      returnGroup === 1
        ? "Repeat, alternating sides, until all needles are working."
        : `Repeat, alternating sides, until all needles are working. If fewer than ${returnGroup} needles remain, return only the remaining needles.`;
    shape.push(
      "Knit across and wrap the first held needle.",
      `Opposite the carriage, return ${returnGroup} ${needleWord(returnGroup)} to working position.`,
      "Knit across and wrap the first held needle, if one remains.",
      repeat,
    );
  }
  const video = mittenVideoButton(
    MITTEN_GATHERED_THUMB_VIDEO_CONTENT_ID,
    "data-mitten-gathered-thumb-video",
    videoCatalog,
  );
  const goreVideo = mittenVideoButton(
    MITTEN_GORED_THUMB_VIDEO_CONTENT_ID,
    "data-mitten-gored-thumb-video",
    videoCatalog,
    MITTEN_GORED_THUMB_VIDEO_TITLE,
  );
  const closeLines = [
    blockMarker("thumb-close"),
    stepList([
      "Transfer every other stitch to its neighboring needle.",
      "Knit 1 row.",
      "Break the yarn, thread the tail through the remaining stitches and gather.",
    ]),
  ];
  if (video) closeLines.push(video);
  return [
    ...section(
      "Rehang the thumb",
      [
        instructionBlock({
          lines: [
            blockMarker("thumb"),
            ...(goreVideo ? [goreVideo] : []),
            stepList([goredRehangInstruction(gore.pickupNeedles)]),
            techniqueNote(
              "Distribute the stitches evenly between the markers. Do not pick up one stitch for every row.",
            ),
          ],
          stitchCount: gore.pickupNeedles,
        }),
      ],
      GORED_THUMB_STEP_CLASS,
    ),
    ...section(
      "Shape the thumb gore",
      [
        instructionBlock({
          lines: [
            blockMarker("thumb-gore"),
            "Rethread the carriage with the main yarn.",
            stepList(shape),
          ],
          stitchCount: gore.pickupNeedles,
        }),
      ],
      GORED_THUMB_STEP_CLASS,
    ),
    ...section(
      "Knit the thumb",
      [
        instructionBlock({
          lines: [
            blockMarker("thumb-knit"),
            stepList(["Cancel HOLD.", `Knit ${calc.thumbRows} rows.`]),
            rcLine(calc.thumbRows),
          ],
          stitchCount: gore.pickupNeedles,
        }),
      ],
      GORED_THUMB_STEP_CLASS,
    ),
    ...section(
      "Close the thumb",
      [instructionBlock({ lines: closeLines, stitchCount: gore.pickupNeedles })],
      GORED_THUMB_STEP_CLASS,
    ),
  ];
}

function slottedThumbRows(
  calc: MittenCalc,
  videoCatalog?: readonly PublicVideoRow[],
): SleevelessPatternDisplayRow[] {
  const video = mittenVideoButton(
    MITTEN_GATHERED_THUMB_VIDEO_CONTENT_ID,
    "data-mitten-gathered-thumb-video",
    videoCatalog,
  );
  return section("Rehang and knit the thumb", [
    instructionBlock({
      lines: [
        blockMarker("thumb"),
        `Remove the ravel cord and rehang the waste yarn stitches with the wrong side facing. Leave one empty needle in the center, with ${calc.slotSts} stitches on each side of it.`,
        "Unknit the waste yarn.",
        `Pick up two purl bumps from the row below and place both on the center needle. (${calc.thumbSts} stitches)`,
        "Continue knitting the thumb.",
      ],
      stitchCount: calc.thumbSts,
    }),
    instructionBlock({
      lines: [
        `Knit ${calc.thumbRows} rows.`,
        rcLine(calc.thumbRows),
        `Break the yarn, leaving a 12" tail. Thread the tail through the remaining ${calc.thumbSts} stitches and remove the stitches from the machine. Pull the tail firmly to gather the top of the thumb and secure.`,
        ...(video ? [video] : []),
      ],
      stitchCount: calc.thumbSts,
      reset: true,
    }),
  ]);
}

function seamRows(calc: MittenCalc): SleevelessPatternDisplayRow[] {
  const items = calc.gore
    ? `<ol class="sleeveless-pattern-line">
      <li>Seam from the cast-on edge through the cuff and the hand below the thumb to the lower thumb marker.</li>
      <li>The gore joins the edges between the markers as those stitches are rehung.</li>
      <li>Use the thumb tail to seam the thumb. If you see any small gaps where the thumb meets the hand seam, close them with a stitch or two.</li>
      <li>Seam from the upper thumb marker to the closed fingertips.</li>
    </ol>`
    : `<ol class="sleeveless-pattern-line">
      <li>Seam from the cast-on edge through the cuff and the hand below the thumb to the thumb opening.</li>
      <li>Seam the thumb edges.</li>
      <li>Seam the hand above the thumb from the thumb opening to the closed fingertips.</li>
    </ol>`;
  return section("Seaming", [
    instructionBlock({
      lines: [blockMarker("seam"), "Using mattress stitch or your preferred method:", items],
    }),
  ]);
}

function mittenRows(
  calc: MittenCalc,
  side: MittenInstructionSide,
  videoCatalog?: readonly PublicVideoRow[],
): SleevelessPatternDisplayRow[] {
  const slotLabel = SIDE_LABEL[side.slotEdge];
  const gore = calc.gore;
  const title = gore ? (side.slotEdge === "right" ? "Right-edge thumb" : "Left-edge thumb") : side.title;
  const slotVideo = mittenVideoButton(MITTEN_SLOT_VIDEO_CONTENT_ID, "data-mitten-slot-video", videoCatalog);
  const cuffVideo = mittenVideoButton(
    MITTEN_CUFF_OPTIONS_VIDEO_CONTENT_ID,
    "data-mitten-cuff-video",
    videoCatalog,
  );
  const handAbove = gore
    ? [...markerRows(calc, gore), ...straightRows(calc, gore)]
    : [
        ...section("Thumb slot", [
          instructionBlock({
            lines: [
              blockMarker("slot"),
              `${mittenStitchMarkerInlineHtml()} Starting at the outermost needle on the ${slotLabel}, work the ${calc.slotSts} slot stitches by hand: knit 1 row with waste yarn, 1 row with ravel cord, then 1 row with waste yarn.`,
              "These hand-worked rows do not count on the row counter.",
              ...(slotVideo ? [slotVideo] : []),
            ],
            stitchCount: calc.slotSts,
          }),
        ]),
        ...straightRows(calc, null),
      ];
  return [
    { kind: "piece", title },
    ...section("Cast on and cuff", [
      instructionBlock({
        lines: [
          blockMarker("cast-on"),
          `Cast on ${calc.cuffSts} stitches.`,
        ],
        stitchCount: calc.cuffSts,
      }),
      instructionBlock({
        lines: [
          MITTEN_CUFF_START_CARRIAGE,
          `Knit ${calc.cuffRows} rows in your choice of cuff pattern.`,
          rcLine(calc.cuffRows),
          ...(cuffVideo ? [cuffVideo] : []),
        ],
        stitchCount: calc.cuffSts,
        reset: true,
      }),
    ]),
    ...section("Transfer", [
      instructionBlock({
        lines: [blockMarker("transfer"), "If needed, transfer the ribber stitches to the main bed."],
        stitchCount: calc.cuffSts,
      }),
    ]),
    ...section("Increase to hand width", [
      instructionBlock({
        lines: [blockMarker("increase"), ...increaseLines(calc)],
        stitchCount: calc.handSts,
      }),
    ]),
    ...section("Hand below the thumb", [
      instructionBlock({
        lines: gore ? goredHandBelowLines(calc) : [
          blockMarker("hand-1"),
          `Knit ${calc.hand1Rows} rows. (${calc.handSts} stitches)`,
          rcLine(calc.hand1Rows),
        ],
        stitchCount: calc.handSts,
        reset: true,
      }),
    ]),
    ...handAbove,
    fingerlessMittsHelpTip(),
    ...fingertipRows(calc, side, videoCatalog),
    ...section("Close the top", [
      instructionBlock({
        lines: [
          blockMarker("close"),
          `Scrap all ${calc.handSts} stitches off the machine with contrasting waste yarn and remove the work from the machine.`,
          `Join the ${calc.fingertip.workingStitches} stitches of the shaped half to the ${calc.fingertip.heldStitches} stitches of the other half using ${kitchenerStitchLink()}, by hand or on the machine.`,
        ],
        stitchCount: calc.handSts,
      }),
    ]),
    ...(gore ? goredThumbRows(calc, gore, videoCatalog) : slottedThumbRows(calc, videoCatalog)),
    ...seamRows(calc),
  ];
}

function readingLayout(instructionsHtml: string, diagramHtml: string): string {
  return `<div class="sleeveless-piece-layout">
  <div class="pattern-layout pattern-layout--garment-columns sleeveless-piece-split sleeveless-pattern-reading-layout" data-sleeveless-pattern-reading-layout>
  <div class="pattern-layout__content sleeveless-piece-split__text sleeveless-pattern-reading-layout__instructions">${instructionsHtml}</div>
  <aside class="pattern-layout__sidebar sleeveless-piece-split__diagram sleeveless-pattern-reading-layout__diagram" aria-label="Garment dimensions">
    <div class="sleeveless-piece-split__diagram-inner sleeveless-pattern-diagram-panel sleeveless-piece-split__diagram-inner--back-panel">
      <h3 class="sleeveless-pattern-diagram-panel__title no-print">Garment Dimensions</h3>
      ${diagramHtml}
    </div>
  </aside>
</div>
</div>`;
}

function oneMittenHtml(
  calc: MittenCalc,
  side: MittenInstructionSide,
  intro: string,
  hidden: boolean,
  unit: MeasurementDisplayUnit,
  videoCatalog?: readonly PublicVideoRow[],
): string {
  const introHtml = intro
    ? `<p class="sleeveless-pattern-line" data-block-line="second-mitten">${escapeHtml(intro)}</p>`
    : "";
  const instructions = renderMittenInstructionRows(mittenRows(calc, side, videoCatalog), side.id);
  return `<section class="mitten-panel" data-mitten="${side.id}" data-testid="mitten-${side.id}"${hidden ? " hidden" : ""}>
  ${readingLayout(`${introHtml}${instructions}`, buildMittenDiagramTabsHtml(calc, side.slotEdge, unit))}
</section>`;
}

/** One instruction document for the screen and for print. */
export function buildMittenPatternHtml(
  calc: MittenCalc,
  unit: MeasurementDisplayUnit = "in",
  videoCatalog?: readonly PublicVideoRow[],
): string {
  const secondIntro = calc.gore ? MITTEN_GORED_SECOND_MITTEN_INTRO : MITTEN_SECOND_MITTEN_INTRO;
  const panels = MITTEN_INSTRUCTION_SIDES.map((side, index) =>
    oneMittenHtml(calc, side, index === 1 ? secondIntro : "", index > 0, unit, videoCatalog),
  ).join("\n");
  return `<div class="mitten-instructions" data-testid="mitten-instructions" data-print-source="mitten-instructions" data-thumb-style="${calc.thumbStyle}">
  ${panels}
</div>`;
}

export function mittenCountSummary(calc: MittenCalc): Array<{ label: string; value: string }> {
  const gauge = calc.stitchGaugePerInch;
  const knittedThumbInches = calc.thumbSts / gauge;
  const seamedThumbInches = (calc.thumbSts - 2) / gauge;
  const formatInches = (inches: number) => `${Math.round(inches * 100) / 100} in`;
  const lengths = mittenPhysicalLengths(calc);
  const length = (inches: number) => `${formatMittenLengthInches(inches)} in`;
  return [
    { label: "Calculated cuff length", value: length(lengths.cuffLengthIn) },
    { label: "Calculated hand below the thumb length", value: length(lengths.hand1LengthIn) },
    { label: "Calculated hand above the thumb length", value: length(lengths.hand2LengthIn) },
    { label: "Calculated mitten length", value: length(lengths.totalLengthIn) },
    { label: "Fingertip setup row", value: length(lengths.setupRowIn) },
    { label: "Cuff stitches", value: String(calc.cuffSts) },
    { label: "Cuff rows", value: String(calc.cuffRows) },
    { label: "Hand stitches", value: String(calc.handSts) },
    { label: "Increases", value: String(calc.increaseSts) },
    { label: "Hand below the thumb rows", value: String(calc.hand1Rows) },
    { label: "Straight rows", value: String(calc.straightRows) },
    { label: "Fingertip depth rows", value: String(calc.fingertip.shortRowDepthRows) },
    { label: "Fingertip knitted rows", value: String(calc.fingertip.shortRowKnittingRows) },
    ...(calc.gore
      ? [
          { label: "Thumb pickup needles", value: String(calc.gore.pickupNeedles) },
          {
            label: "Stitches from each edge",
            value: `${calc.gore.firstEdgeStitches} and ${calc.gore.otherEdgeStitches}`,
          },
          { label: "Marker rows on each edge", value: String(calc.gore.markerRows) },
          { label: "Gored thumb starting needles", value: String(calc.gore.startWorkingNeedles) },
          { label: "Held needles on each side", value: String(calc.gore.heldEachSide) },
        ]
      : [{ label: "Slot stitches", value: String(calc.slotSts) }]),
    { label: "Thumb stitches", value: String(calc.thumbSts) },
    { label: "Thumb rows", value: String(calc.thumbRows) },
    {
      label: "Target knitted thumb stitches",
      value: String(Math.round(calc.targetKnittedThumbStitches * 100) / 100),
    },
    { label: "Thumb knitted width", value: formatInches(knittedThumbInches) },
    { label: "Thumb width after 2-stitch seam", value: formatInches(seamedThumbInches) },
  ];
}
