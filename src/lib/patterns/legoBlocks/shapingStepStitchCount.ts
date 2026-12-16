/**
 * Shared wording for a shaping stitch count that is read before the action.
 *
 * The number beside a shaping step is the stitches in work when the knitter
 * reaches that row-counter reading, before the bind-off or decrease. Other
 * pattern builders can use this once their displayed counts follow the same rule.
 */

export const SHAPING_STEP_STITCH_COUNT_NOTE =
  "The stitch count shown for each shaping step is the number of stitches you should have in work before you begin that step.";

/** Instruction block for the first place a piece shows shaping stitch counts. */
export function shapingStepStitchCountNoteBlock(): {
  kind: "block";
  paragraphs: string[];
} {
  return {
    kind: "block",
    paragraphs: [SHAPING_STEP_STITCH_COUNT_NOTE],
  };
}
