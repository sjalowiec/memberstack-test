import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import videosPublic from "../../data/videos-public.json";
import { findPublicCatalogVideoByContentId } from "../videoPublic";
import { KNIT_ABLES_CARDS } from "./knitAblesLanding";
import { KNIT_ABLE_INITIAL_PUBLISH_DATES } from "./schedule";
import {
  QUICK_HAND_WARMERS_CARD_COPY,
  QUICK_HAND_WARMERS_COPY,
  QUICK_HAND_WARMERS_IMAGES,
  QUICK_HAND_WARMERS_MEASUREMENT_FIELDS,
  QUICK_HAND_WARMERS_PATH,
  QUICK_HAND_WARMERS_TITLE,
  QUICK_HAND_WARMERS_VARIATION,
  QUICK_HAND_WARMERS_VIDEO,
  QUICK_HAND_WARMERS_VIDEO_TRANSCRIPT,
  QUICK_HAND_WARMERS_VIDEO_VIMEO_ID,
} from "./quickHandWarmers";

const pageSource = readFileSync(resolve("src/pages/knit-ables/quick-hand-warmers.astro"), "utf8");

describe("Quick Hand Warmers page", () => {
  it("uses the Knit-able access shell, photo, and approved copy", () => {
    expect(QUICK_HAND_WARMERS_PATH).toBe("/knit-ables/quick-hand-warmers");
    expect(QUICK_HAND_WARMERS_TITLE).toBe("Quick Hand Warmers");
    expect(QUICK_HAND_WARMERS_COPY).toBe(
      "Knit a pair of hand warmers from two simple rectangles. Place yarn markers at both edges to show where the thumb opening begins and ends. When you sew the side seam, leave the space between the markers open for your thumb.",
    );
    expect(KNIT_ABLE_INITIAL_PUBLISH_DATES["quick-hand-warmers"]).toBeUndefined();
    expect(pageSource).toContain("loadKnitAblePageAccess");
    expect(pageSource).toContain("KnitAblePreviewBanner");
    expect(pageSource).toContain("SiteNotFound");
    expect(pageSource).toContain("alt={heroImage.alt}");
    expect(pageSource).toContain("object-fit: contain");
    expect(pageSource).not.toContain("object-fit: cover");
    expect(pageSource).toContain("height: auto");
    expect(QUICK_HAND_WARMERS_IMAGES.hero.alt).toBe(
      "Cream and gray striped fingerless hand warmers holding a blue mug.",
    );
    expect(QUICK_HAND_WARMERS_IMAGES.hero.width).toBe(1024);
    expect(QUICK_HAND_WARMERS_IMAGES.hero.height).toBe(682);
    expect(existsSync(resolve(`public${QUICK_HAND_WARMERS_IMAGES.hero.src}`))).toBe(true);
    expect(KNIT_ABLES_CARDS[0]?.href).toBe(QUICK_HAND_WARMERS_PATH);
    expect(KNIT_ABLES_CARDS[0]?.title).toBe(QUICK_HAND_WARMERS_TITLE);
    expect(KNIT_ABLES_CARDS[0]?.description).toBe(QUICK_HAND_WARMERS_CARD_COPY);
    expect(KNIT_ABLES_CARDS[0]?.image).toMatchObject(QUICK_HAND_WARMERS_IMAGES.hero);
  });

  it("introduces the verified no-gore video and builds instructions on the page", () => {
    expect(QUICK_HAND_WARMERS_VARIATION).toContain("long 1×1 ribbed cuff");
    expect(QUICK_HAND_WARMERS_VARIATION).toContain("stockinette hand");
    expect(QUICK_HAND_WARMERS_VARIATION).toContain("rolled finish");
    expect(QUICK_HAND_WARMERS_VARIATION).toContain("stockinette version shown in the photo");
    expect(QUICK_HAND_WARMERS_VIDEO.href).toBe("/videos/2182");
    expect(QUICK_HAND_WARMERS_VIDEO.accessLabel).toBe("Members");
    expect(QUICK_HAND_WARMERS_VIDEO_TRANSCRIPT).toBe("1024807662.vtt");
    expect(pageSource).toContain("data-help-hub-lesson-open");
    expect(pageSource).toContain("data-content-id={QUICK_HAND_WARMERS_VIDEO.contentId}");
    expect(pageSource).toContain("bootHelpHubMemberLessonGates");
    expect(pageSource).not.toContain(String(QUICK_HAND_WARMERS_VIDEO_VIMEO_ID));
    expect(pageSource).toContain("GaugeInput");
    expect(pageSource).toContain('toggleId="hand-warmers"');
    expect(pageSource).toContain("formFields={true}");
    expect(pageSource).toContain("bootQuickHandWarmersAccount");
    expect(pageSource).toContain("Sign in to build your hand warmers");
    expect(pageSource).toContain("any signed-in Knit it Now account");
    expect(pageSource).toContain('data-hand-warmer-account={knitAblePreview ? "preview" : "signed-in"}');
    expect(pageSource).toContain("hidden={!knitAblePreview}");
    expect(pageSource).toContain("Stitches &amp; Rows");
    expect(pageSource).toContain("data-hand-warmer-diagram");
    expect(pageSource).toContain("hand-warmer-result");
    expect(pageSource).toContain("align-items: start");
    expect(pageSource).toContain("flex-direction: column");
    expect(pageSource).toContain("{measure.label}");
    expect(QUICK_HAND_WARMERS_MEASUREMENT_FIELDS.map((field) => field.label)).toEqual([
      "Finished hand circumference",
      "Cast-on to finger edge",
      "Cast-on to thumb opening",
      "Thumb opening length",
    ]);

    const video = findPublicCatalogVideoByContentId(
      videosPublic as Array<{
        content_id?: number;
        slug?: string;
        title?: string;
        access_level?: string;
        vimeo_id?: number;
      }>,
      QUICK_HAND_WARMERS_VIDEO.contentId,
    );
    expect(video?.title).toBe(QUICK_HAND_WARMERS_VIDEO.title);
    expect(video?.slug).toBe("machine-knit-quick-no-gore-fingerless-mittens");
    expect(video?.access_level).toBe("member");
    expect(video?.vimeo_id).toBe(QUICK_HAND_WARMERS_VIDEO_VIMEO_ID);
    expect(existsSync(resolve(`src/data/transcripts/en/${QUICK_HAND_WARMERS_VIDEO_TRANSCRIPT}`))).toBe(
      true,
    );
  });
});
