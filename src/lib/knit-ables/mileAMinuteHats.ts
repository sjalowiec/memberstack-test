import videosPublic from "../../data/videos-public.json";
import { findPublicCatalogVideoByContentId } from "../videoPublic";

export const MILE_A_MINUTE_HATS_PATH = "/knit-ables/mile-a-minute-hats";

export const MILE_A_MINUTE_HATS_CANONICAL_URL =
  "https://knititnow.com/knit-ables/mile-a-minute-hats";

export const MILE_A_MINUTE_HATS_TITLE = "Mile-a-Minute Hats";

export const MILE_A_MINUTE_HATS_EYEBROW = "Hand → Machine";

export const MILE_A_MINUTE_HATS_INTRO =
  "Knit a whole string of hats without taking each one off the machine. Each hat starts as a simple rectangle. Gather the top, sew the side seam, and you're done.";

export const MILE_A_MINUTE_HATS_CARD_COPY =
  "Knit a whole string of hats without taking each one off the machine.";

export const MILE_A_MINUTE_HATS_DESCRIPTION = MILE_A_MINUTE_HATS_INTRO;

export const MILE_A_MINUTE_HATS_PATTERN_COPY =
  "Choose a size and enter your gauge. The free pattern tells you how many stitches to cast on and how many rows to knit. Use any yarn, any machine.";

export const MILE_A_MINUTE_HATS_PRIMARY_BUTTON = "Build Your Free Hat Pattern";

export const MILE_A_MINUTE_HATS_INSTRUCTIONS = [
  "Cast on and knit the first hat in your main yarn.",
  "Knit a few rows of scrap yarn, then knit one row of ravel cord.",
  "Cast on for the next hat while the knitting is still on the machine. Knit the next hat and repeat for as many hats as you want to make.",
  "Take the batch off the machine. Separate the hats at the ravel cord, gather the top of each hat, and sew the side seams.",
  "Embellish the top of the hat with a pompom following the suggestions in the video.",
] as const;

export const MILE_A_MINUTE_HATS_VIDEO_HEADING = "Watch how to knit several hats in a batch";

export const MILE_A_MINUTE_HATS_HAT_BUILDER_LEAD = "Want a shaped crown? Try the";

export const MILE_A_MINUTE_HATS_HAT_BUILDER_LABEL = "Knit It Now Hat Builder";

export const MILE_A_MINUTE_HATS_HAT_BUILDER_HREF = "/patterns/hat/builder";

export const MILE_A_MINUTE_HATS_VIDEO_CONTENT_ID = 263;

export const MILE_A_MINUTE_HATS_VIDEO_SLUG = "mile-a-minute-hats";

export const MILE_A_MINUTE_HATS_VIDEO_VIMEO_ID = 151856654;

export const MILE_A_MINUTE_HATS_VIDEO_PAGE_URL = "https://knititnow.com/videos/263";

const IMAGE_DIR = "/images/knit-ables/mile-a-minute-hats";

export const MILE_A_MINUTE_HATS_IMAGES = {
  /** Finished hats for the Knit-able card and the page header. */
  hero: {
    src: `${IMAGE_DIR}/gathered-hats.webp`,
    alt: "Three finished hats with gathered crowns, in blue, gray, and multicolored yarn.",
    width: 642,
    height: 430,
    fileName: "gathered-hats.webp",
  },
  /** The batch still hanging on the machine, beside the written instructions. */
  machine: {
    src: `${IMAGE_DIR}/mile-a-minute-hats.webp`,
    alt: "Three hat rectangles in different colors hanging from a knitting machine.",
    width: 310,
    height: 471,
    fileName: "mile-a-minute-hats.webp",
  },
} as const;

const catalogVideo = findPublicCatalogVideoByContentId(
  videosPublic as Array<{
    content_id?: number;
    slug?: string;
    title?: string;
    access_level?: string;
    vimeo_id?: number;
    posterUrl?: string;
  }>,
  MILE_A_MINUTE_HATS_VIDEO_CONTENT_ID,
);

if (
  !catalogVideo ||
  catalogVideo.vimeo_id !== MILE_A_MINUTE_HATS_VIDEO_VIMEO_ID ||
  catalogVideo.slug !== MILE_A_MINUTE_HATS_VIDEO_SLUG ||
  !catalogVideo.title
) {
  throw new Error("Mile-a-Minute Hats video 263 is missing or does not match the catalog row.");
}

export const MILE_A_MINUTE_HATS_VIDEO = {
  contentId: MILE_A_MINUTE_HATS_VIDEO_CONTENT_ID,
  href: `/videos/${MILE_A_MINUTE_HATS_VIDEO_CONTENT_ID}`,
  pageUrl: MILE_A_MINUTE_HATS_VIDEO_PAGE_URL,
  title: catalogVideo.title,
  vimeoId: String(catalogVideo.vimeo_id),
  /** Bundled catalog access. The page prefers the saved catalog when one is loaded. */
  accessLevel: catalogVideo.access_level ?? "member",
  posterUrl: typeof catalogVideo.posterUrl === "string" ? catalogVideo.posterUrl : "",
} as const;

function catalogText(value: unknown, fallback: string): string {
  return typeof value === "string" && value.trim() ? value.trim() : fallback;
}

/**
 * Playback fields for video 263.
 * A saved catalog row replaces the bundled file, so Free for everyone plays without a code edit.
 */
export function mileAMinuteHatsPlaybackVideo(catalog: readonly unknown[]): {
  title: string;
  vimeoId: string;
  accessLevel: string;
  posterUrl: string;
} {
  const live = findPublicCatalogVideoByContentId(
    catalog as Array<{
      content_id?: number;
      title?: string;
      access_level?: string;
      vimeo_id?: number;
      posterUrl?: string;
    }>,
    MILE_A_MINUTE_HATS_VIDEO_CONTENT_ID,
  );
  return {
    title: catalogText(live?.title, MILE_A_MINUTE_HATS_VIDEO.title),
    vimeoId: live?.vimeo_id ? String(live.vimeo_id) : MILE_A_MINUTE_HATS_VIDEO.vimeoId,
    accessLevel: catalogText(live?.access_level, MILE_A_MINUTE_HATS_VIDEO.accessLevel),
    posterUrl: catalogText(live?.posterUrl, MILE_A_MINUTE_HATS_VIDEO.posterUrl),
  };
}
