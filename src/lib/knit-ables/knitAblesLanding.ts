import {
  MILE_A_MINUTE_HATS_CARD_COPY,
  MILE_A_MINUTE_HATS_IMAGES,
  MILE_A_MINUTE_HATS_PATH,
  MILE_A_MINUTE_HATS_TITLE,
} from "./mileAMinuteHats";
import {
  QUICK_HAND_WARMERS_CARD_COPY,
  QUICK_HAND_WARMERS_IMAGES,
  QUICK_HAND_WARMERS_PATH,
  QUICK_HAND_WARMERS_TITLE,
} from "./quickHandWarmers";
import {
  PUPPY_LOVE_MITTENS_CARD_COPY,
  PUPPY_LOVE_MITTENS_IMAGES,
  PUPPY_LOVE_MITTENS_PATH,
  PUPPY_LOVE_MITTENS_TITLE,
} from "./puppyLoveMittens";
import {
  CAP_SLEEVE_TANK_CARD_COPY,
  CAP_SLEEVE_TANK_IMAGES,
  CAP_SLEEVE_TANK_PATH,
  CAP_SLEEVE_TANK_TITLE,
} from "./capSleeveTank";
import {
  CHRISTMAS_STOCKINGS_YOUR_WAY_CARD_COPY,
  CHRISTMAS_STOCKINGS_YOUR_WAY_IMAGES,
  CHRISTMAS_STOCKINGS_YOUR_WAY_PATH,
  CHRISTMAS_STOCKINGS_YOUR_WAY_TITLE,
} from "./christmasStockingsYourWay";
import {
  NIFTY_GIFTY_STOCKING_CARD_COPY,
  NIFTY_GIFTY_STOCKING_IMAGES,
  NIFTY_GIFTY_STOCKING_PATH,
  NIFTY_GIFTY_STOCKING_TITLE,
} from "./niftyGiftyStocking";
import {
  RHYTHMIC_COLOUR_TOP_CARD_COPY,
  RHYTHMIC_COLOUR_TOP_IMAGES,
  RHYTHMIC_COLOUR_TOP_PATH,
  RHYTHMIC_COLOUR_TOP_TITLE,
} from "./rhythmicColourTop";
import {
  COCO_LOCO_TANK_CARD_COPY,
  COCO_LOCO_TANK_IMAGES,
  COCO_LOCO_TANK_PATH,
  COCO_LOCO_TANK_TITLE,
} from "./cocoLocoTank";
import {
  TEENAGE_KICKS_IMAGES,
  TEENAGE_KICKS_SOCKS_PATH,
} from "./teenageKicksSocks";
import {
  VEST_IN_SHOW_CARD_COPY,
  VEST_IN_SHOW_IMAGES,
  VEST_IN_SHOW_PATH,
  VEST_IN_SHOW_TITLE,
} from "./vestInShow";
import {
  WORSTED_COLOR_BLOCK_SOCKS_CARD_COPY,
  WORSTED_COLOR_BLOCK_SOCKS_IMAGES,
  WORSTED_COLOR_BLOCK_SOCKS_PATH,
  WORSTED_COLOR_BLOCK_SOCKS_TITLE,
} from "./worstedColorBlockSocks";

export const KNIT_ABLES_PATH = "/knit-ables";

export const KNIT_ABLES_CANONICAL_URL = "https://knititnow.com/knit-ables";

export const KNIT_ABLES_LOGO = {
  src: "/images/knit-ables/machine-knit-ables-logo.png",
  alt: "Machine Knit-ables knitted puzzle pieces",
  width: 1200,
  height: 1200,
} as const;

/** Compact alt text for the logo beside a Knit-able page title. */
export const KNIT_ABLES_PAGE_LOGO_ALT = "Machine Knit-ables";

export type KnitAbleLandingCard = {
  href: string;
  title: string;
  description: string;
  image: {
    src: string;
    alt: string;
    width: number;
    height: number;
  };
};

/** Landing-card badge for free embedded patterns. Other Knit-ables stay unlabeled. */
export function knitAbleCardHasFreePatternBadge(href: string): boolean {
  return href === QUICK_HAND_WARMERS_PATH || href === MILE_A_MINUTE_HATS_PATH;
}

export const KNIT_ABLES_CARDS: readonly KnitAbleLandingCard[] = [
  {
    href: QUICK_HAND_WARMERS_PATH,
    title: QUICK_HAND_WARMERS_TITLE,
    description: QUICK_HAND_WARMERS_CARD_COPY,
    image: QUICK_HAND_WARMERS_IMAGES.hero,
  },
  {
    href: PUPPY_LOVE_MITTENS_PATH,
    title: PUPPY_LOVE_MITTENS_TITLE,
    description: PUPPY_LOVE_MITTENS_CARD_COPY,
    image: PUPPY_LOVE_MITTENS_IMAGES.hero,
  },
  {
    href: CHRISTMAS_STOCKINGS_YOUR_WAY_PATH,
    title: CHRISTMAS_STOCKINGS_YOUR_WAY_TITLE,
    description: CHRISTMAS_STOCKINGS_YOUR_WAY_CARD_COPY,
    image: CHRISTMAS_STOCKINGS_YOUR_WAY_IMAGES.hero,
  },
  {
    href: NIFTY_GIFTY_STOCKING_PATH,
    title: NIFTY_GIFTY_STOCKING_TITLE,
    description: NIFTY_GIFTY_STOCKING_CARD_COPY,
    image: NIFTY_GIFTY_STOCKING_IMAGES.hero,
  },
  {
    href: RHYTHMIC_COLOUR_TOP_PATH,
    title: RHYTHMIC_COLOUR_TOP_TITLE,
    description: RHYTHMIC_COLOUR_TOP_CARD_COPY,
    image: RHYTHMIC_COLOUR_TOP_IMAGES.hero,
  },
  {
    href: VEST_IN_SHOW_PATH,
    title: VEST_IN_SHOW_TITLE,
    description: VEST_IN_SHOW_CARD_COPY,
    image: VEST_IN_SHOW_IMAGES.hero,
  },
  {
    href: COCO_LOCO_TANK_PATH,
    title: COCO_LOCO_TANK_TITLE,
    description: COCO_LOCO_TANK_CARD_COPY,
    image: COCO_LOCO_TANK_IMAGES.hero,
  },
  {
    href: CAP_SLEEVE_TANK_PATH,
    title: CAP_SLEEVE_TANK_TITLE,
    description: CAP_SLEEVE_TANK_CARD_COPY,
    image: CAP_SLEEVE_TANK_IMAGES.hero,
  },
  {
    href: TEENAGE_KICKS_SOCKS_PATH,
    title: "Colorful Self-Striping Socks",
    description:
      "Bright stripes from self-striping yarn, using the Basic Socks Pattern Builder.",
    image: TEENAGE_KICKS_IMAGES.hero,
  },
  {
    href: WORSTED_COLOR_BLOCK_SOCKS_PATH,
    title: WORSTED_COLOR_BLOCK_SOCKS_TITLE,
    description: WORSTED_COLOR_BLOCK_SOCKS_CARD_COPY,
    image: WORSTED_COLOR_BLOCK_SOCKS_IMAGES.hero,
  },
  {
    href: MILE_A_MINUTE_HATS_PATH,
    title: MILE_A_MINUTE_HATS_TITLE,
    description: MILE_A_MINUTE_HATS_CARD_COPY,
    image: MILE_A_MINUTE_HATS_IMAGES.hero,
  },
];
