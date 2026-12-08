import { describe, expect, it } from "vitest";
import { calculateHandWarmer, handWarmerInstructionLines } from "./quickHandWarmersMath";
import {
  HAND_WARMER_BIND_OFF_VIDEO_ID,
  HAND_WARMER_CAST_ON_VIDEO_ID,
  HAND_WARMER_PLACE_MARKER_GLOSSARY_ID,
  handWarmerInstructionListHtml,
} from "./quickHandWarmersInstructionHtml";

describe("Quick Hand Warmers technique links", () => {
  const result = calculateHandWarmer(
    {
      handCircumferenceInches: 7,
      fingerEdgeInches: 6.1,
      thumbStartInches: 2.91,
      thumbOpeningInches: 1.38,
      fingerTopInches: 1.81,
    },
    { stitchGaugePerInch: 7, rowGaugePerInch: 10 },
  );

  it("links cast on, the first place-a-marker, and bind off", () => {
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    const lines = handWarmerInstructionLines(result.instructions);
    const html = handWarmerInstructionListHtml(lines);

    expect(html).toContain(`data-video-id="${HAND_WARMER_CAST_ON_VIDEO_ID}"`);
    expect(html).toContain(`data-content-id="${HAND_WARMER_CAST_ON_VIDEO_ID}"`);
    expect(html).toContain(`href="/videos/${HAND_WARMER_CAST_ON_VIDEO_ID}"`);
    expect(html).not.toContain("/pages/videos/modal/");
    expect(html).toContain("pattern-video-modal-link");
    expect(html).toContain("cast on</a>");

    expect(html).toContain(`data-glossary-id="${HAND_WARMER_PLACE_MARKER_GLOSSARY_ID}"`);
    expect(html).toContain('data-term="Place a marker"');
    expect(html.match(/data-glossary-id=/g)).toHaveLength(1);
    expect(html.match(/Place a marker/g)?.length).toBeGreaterThanOrEqual(2);

    expect(html).toContain(`data-video-id="${HAND_WARMER_BIND_OFF_VIDEO_ID}"`);
    expect(html).toContain(`href="/videos/${HAND_WARMER_BIND_OFF_VIDEO_ID}"`);
    expect(HAND_WARMER_PLACE_MARKER_GLOSSARY_ID).toBe(310);
    expect(html).toContain("Bind off</a>");
    expect(html).toContain("The bind-off adds no knitted row.");
    expect(html).toContain("49 stitches");
    expect(html).not.toContain("Place a removable yarn marker");
  });
});
