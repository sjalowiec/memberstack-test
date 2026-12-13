import videosPublic from "../../data/videos-public.json";
import { findPublicCatalogVideoByContentId } from "../videoPublic";
import { QUICK_HAND_WARMER_DEFAULT_SIZE } from "./quickHandWarmersMath";

export const QUICK_HAND_WARMERS_PATH = "/knit-ables/quick-hand-warmers";

export const QUICK_HAND_WARMERS_CANONICAL_URL =
  "https://knititnow.com/knit-ables/quick-hand-warmers";

export const QUICK_HAND_WARMERS_TITLE = "Quick Hand Warmers";

export const QUICK_HAND_WARMERS_EYEBROW = "Hand → Machine";

export const QUICK_HAND_WARMERS_COPY =
  "Knit a pair of hand warmers from two simple rectangles. Place yarn markers at both edges to show where the thumb opening begins and ends. When you sew the side seam, leave the space between the markers open for your thumb.";

export const QUICK_HAND_WARMERS_CARD_COPY =
  "Knit a pair of hand warmers from two simple rectangles.";

export const QUICK_HAND_WARMERS_DESCRIPTION = QUICK_HAND_WARMERS_COPY;

const IMAGE_DIR = "/images/knit-ables/quick-hand-warmers";

export const QUICK_HAND_WARMERS_IMAGES = {
  hero: {
    src: `${IMAGE_DIR}/quick-hand-warmers-soft-seams.webp`,
    alt: "Striped fingerless hand warmers with rolled cuffs, worn while holding a mug.",
    width: 800,
    height: 533,
    fileName: "quick-hand-warmers-soft-seams.webp",
  },
} as const;

/**
 * Catalog video for the no-gore fingerless mittens demonstration.
 * The transcript file is 1024807662.vtt. There is no file named no-gore.vtt.
 * Playback stays on the member catalog. This page does not host the video.
 */
export const QUICK_HAND_WARMERS_VIDEO_CONTENT_ID = 2182;

export const QUICK_HAND_WARMERS_VIDEO_VIMEO_ID = 1024807662;

export const QUICK_HAND_WARMERS_VIDEO_TRANSCRIPT = "1024807662.vtt";

const catalogVideo = findPublicCatalogVideoByContentId(
  videosPublic as Array<{
    content_id?: number;
    slug?: string;
    title?: string;
    access_level?: string;
    vimeo_id?: number;
  }>,
  QUICK_HAND_WARMERS_VIDEO_CONTENT_ID,
);

if (
  !catalogVideo ||
  catalogVideo.vimeo_id !== QUICK_HAND_WARMERS_VIDEO_VIMEO_ID ||
  catalogVideo.slug !== "machine-knit-quick-no-gore-fingerless-mittens" ||
  catalogVideo.access_level !== "member" ||
  !catalogVideo.title
) {
  throw new Error("Quick Hand Warmers video record is missing or does not match the no-gore transcript.");
}

export const QUICK_HAND_WARMERS_VIDEO = {
  contentId: QUICK_HAND_WARMERS_VIDEO_CONTENT_ID,
  href: `/videos/${QUICK_HAND_WARMERS_VIDEO_CONTENT_ID}`,
  title: catalogVideo.title,
  accessLabel: "Members",
} as const;

export const QUICK_HAND_WARMERS_VARIATION =
  "The video shows a variation with a long 1×1 ribbed cuff, a stockinette hand, and a rolled finish. The stockinette version shown in the photo is the sample. Knit any stitch pattern, including Fair Isle, and enter the gauge from a swatch in that stitch pattern.";

export const QUICK_HAND_WARMERS_BUILDER_HEADING = "Quick Hand Warmers";

export const QUICK_HAND_WARMERS_GAUGE_INTRO =
  "Use any stitch pattern, including Fair Isle. Enter the gauge from a swatch in that stitch pattern, measured over 4 inches / 10 cm.";

export const QUICK_HAND_WARMERS_PRINT_GAUGE_MESSAGE =
  "Enter your stitch and row gauge to build your pattern before printing.";

export const QUICK_HAND_WARMERS_SIZE_INTRO =
  "Choose a mitten chart size, then adjust the finished measurements.";

export const QUICK_HAND_WARMERS_DEFAULT_SIZE = QUICK_HAND_WARMER_DEFAULT_SIZE;

export const QUICK_HAND_WARMERS_MEASUREMENT_FIELDS = [
  {
    id: "hand-warmers-hand-circ",
    chip: "hand-circ",
    key: "handCircumferenceInches",
    label: "Finished hand circumference",
    hint: "Full measurement around the hand",
    readOnly: false,
  },
  {
    id: "hand-warmers-thumb-start",
    chip: "thumb-start",
    key: "thumbStartInches",
    label: "Cast-on to thumb opening",
    hint: "",
    readOnly: false,
  },
  {
    id: "hand-warmers-thumb-opening",
    chip: "thumb-opening",
    key: "thumbOpeningInches",
    label: "Thumb opening length",
    hint: "",
    readOnly: false,
  },
  {
    id: "hand-warmers-finger-top",
    chip: "finger-top",
    key: "fingerTopInches",
    label: "Top of thumb opening to finger edge",
    hint: "",
    readOnly: false,
  },
  {
    id: "hand-warmers-total-length",
    chip: "total-length",
    key: "fingerEdgeInches",
    label: "Total length",
    hint: "",
    readOnly: true,
  },
] as const;
