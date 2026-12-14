import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import {
  KNIT_ABLES_CANONICAL_URL,
  KNIT_ABLES_CARDS,
  KNIT_ABLES_LOGO,
  KNIT_ABLES_PATH,
  knitAbleCardHasFreePatternBadge,
} from "./knitAblesLanding";
import { MILE_A_MINUTE_HATS_PATH } from "./mileAMinuteHats";
import { QUICK_HAND_WARMERS_PATH } from "./quickHandWarmers";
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
  COCO_LOCO_TANK_CARD_COPY,
  COCO_LOCO_TANK_IMAGES,
  COCO_LOCO_TANK_PATH,
  COCO_LOCO_TANK_TITLE,
} from "./cocoLocoTank";
import { TEENAGE_KICKS_IMAGES, TEENAGE_KICKS_SOCKS_PATH } from "./teenageKicksSocks";
import {
  RHYTHMIC_COLOUR_TOP_CARD_COPY,
  RHYTHMIC_COLOUR_TOP_IMAGES,
  RHYTHMIC_COLOUR_TOP_PATH,
  RHYTHMIC_COLOUR_TOP_TITLE,
} from "./rhythmicColourTop";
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

const landingSource = readFileSync(
  resolve("src/pages/knit-ables/index.astro"),
  "utf8",
);
const inspirationSource = readFileSync(
  resolve("src/pages/knit-ables/teenage-kicks-socks.astro"),
  "utf8",
);
const headerSource = readFileSync(resolve("src/components/Header.astro"), "utf8");

describe("Knit-ables landing page logo", () => {
  it("is the public /knit-ables landing page", () => {
    expect(KNIT_ABLES_PATH).toBe("/knit-ables");
    expect(KNIT_ABLES_CANONICAL_URL).toBe("https://knititnow.com/knit-ables");
    expect(landingSource).toContain("export const prerender = false");
    expect(landingSource).toContain("listPublicKnitAbleCards");
    expect(landingSource).toContain("applyKnitAbleCacheHeaders");
    expect(landingSource).not.toContain("KNIT_ABLES_LOGO");
    expect(landingSource).not.toContain("knit-ables-logo");
    expect(landingSource).toContain('id="knit-ables-heading"');
    expect(landingSource).toContain(">Hand → Machine</h1>");
    expect(landingSource).not.toContain(">Hand to Machine</h1>");
    expect(landingSource).toContain('src="/icons/hand-machine.svg"');
    expect(landingSource).toContain("width: min(125px, 100%)");
    expect(landingSource).toContain("width: min(84px, 100%)");
    expect(landingSource).toContain("aspect-ratio: 1 / 1");
    expect(landingSource).toContain("height: auto");
    expect(landingSource).toContain(">Choose a project</h2>");
    expect(landingSource).toContain(
      "Hand-knitting designs provide inspiration for machine-knitting projects.",
    );
    expect(landingSource).not.toContain("Machine Knit-ables");
    expect(landingSource).not.toContain("Start with a Knit-able");
    expect(landingSource).not.toContain("Knit-able");
  });

  it("uses the supplied Machine Knit-ables logo with CLS-safe sizing", () => {
    expect(KNIT_ABLES_LOGO.src).toBe("/images/knit-ables/machine-knit-ables-logo.png");
    expect(KNIT_ABLES_LOGO.alt).toBe("Machine Knit-ables knitted puzzle pieces");
    expect(KNIT_ABLES_LOGO.width).toBe(1200);
    expect(KNIT_ABLES_LOGO.height).toBe(1200);
    expect(existsSync(resolve("public/images/knit-ables/machine-knit-ables-logo.png"))).toBe(
      true,
    );
    expect(landingSource).toContain("object-fit: contain");
    expect(landingSource).toContain("overflow-x: hidden");
    expect(landingSource).toContain("max-width: 40rem");
  });

  it("does not add the logo to the site Header", () => {
    expect(headerSource).not.toContain("machine-knit-ables-logo.png");
    expect(headerSource).toContain("Hand → Machine");
    expect(headerSource).not.toContain("Hand to Machine");
    expect(inspirationSource).toContain("KnitAblePageHeader");
  });
});

describe("Knit-ables landing page cards", () => {
  it("keeps the earlier Knit-ables and adds the cap-sleeve tank", () => {
    expect(landingSource).toContain("publicCards.map");
    expect(landingSource).toContain("knit-ables-card-list");
    expect(landingSource).toContain("knit-ables-feature-card");
    expect(KNIT_ABLES_CARDS).toHaveLength(11);

    const quickHandWarmers = KNIT_ABLES_CARDS[0];
    expect(quickHandWarmers?.href).toBe("/knit-ables/quick-hand-warmers");
    expect(quickHandWarmers?.title).toBe("Quick Hand Warmers");
    expect(quickHandWarmers?.image.src).toBe(
      "/images/knit-ables/quick-hand-warmers/quick-hand-warmers-mug.webp",
    );
    expect(quickHandWarmers?.image.alt).toBe(
      "Striped fingerless hand warmers with rolled cuffs, worn while holding a mug.",
    );
    expect(landingSource).toContain("knitAbleCardHasFreePatternBadge(card.href)");
    expect(knitAbleCardHasFreePatternBadge(QUICK_HAND_WARMERS_PATH)).toBe(true);
    expect(knitAbleCardHasFreePatternBadge(MILE_A_MINUTE_HATS_PATH)).toBe(true);
    expect(knitAbleCardHasFreePatternBadge("/knit-ables/puppy-love-mittens")).toBe(false);
    expect(landingSource).toContain('class="knit-ables-feature-card__free-pattern">Free Pattern');
    expect(landingSource.split(">Free Pattern<").length - 1).toBe(1);

    const puppyLoveMittens = KNIT_ABLES_CARDS[1];
    expect(puppyLoveMittens?.href).toBe(PUPPY_LOVE_MITTENS_PATH);
    expect(puppyLoveMittens?.href).toBe("/knit-ables/puppy-love-mittens");
    expect(puppyLoveMittens?.title).toBe(PUPPY_LOVE_MITTENS_TITLE);
    expect(puppyLoveMittens?.title).toBe("Puppy Love Mittens");
    expect(puppyLoveMittens?.description).toBe(PUPPY_LOVE_MITTENS_CARD_COPY);
    expect(puppyLoveMittens?.image.src).toBe(PUPPY_LOVE_MITTENS_IMAGES.hero.src);
    expect(puppyLoveMittens?.image.src).toBe("/images/knit-ables/puppy-love/puppy-love.jpg");
    expect(existsSync(resolve(`public${PUPPY_LOVE_MITTENS_IMAGES.hero.src}`))).toBe(true);

    const christmasStockings = KNIT_ABLES_CARDS[2];
    expect(christmasStockings?.href).toBe(CHRISTMAS_STOCKINGS_YOUR_WAY_PATH);
    expect(christmasStockings?.href).toBe("/knit-ables/christmas-stockings-your-way");
    expect(christmasStockings?.title).toBe(CHRISTMAS_STOCKINGS_YOUR_WAY_TITLE);
    expect(christmasStockings?.title).toBe("Christmas Stockings, Your Way");
    expect(christmasStockings?.description).toBe(CHRISTMAS_STOCKINGS_YOUR_WAY_CARD_COPY);
    expect(christmasStockings?.image.src).toBe(CHRISTMAS_STOCKINGS_YOUR_WAY_IMAGES.hero.src);
    expect(christmasStockings?.image.src).toBe(
      "/images/knit-ables/christmas-stockings/christmas-stockings.png",
    );
    expect(existsSync(resolve(`public${CHRISTMAS_STOCKINGS_YOUR_WAY_IMAGES.hero.src}`))).toBe(
      true,
    );

    const niftyGiftyStocking = KNIT_ABLES_CARDS[3];
    expect(niftyGiftyStocking?.href).toBe(NIFTY_GIFTY_STOCKING_PATH);
    expect(niftyGiftyStocking?.href).toBe("/knit-ables/nifty-gifty-stocking");
    expect(niftyGiftyStocking?.title).toBe(NIFTY_GIFTY_STOCKING_TITLE);
    expect(niftyGiftyStocking?.title).toBe("Nifty Gifty Stocking");
    expect(niftyGiftyStocking?.description).toBe(NIFTY_GIFTY_STOCKING_CARD_COPY);
    expect(niftyGiftyStocking?.image.src).toBe(NIFTY_GIFTY_STOCKING_IMAGES.hero.src);
    expect(niftyGiftyStocking?.image.src).toBe(
      "/images/knit-ables/christmas-stockings/nifty-grifty-stocking.png",
    );
    expect(existsSync(resolve(`public${NIFTY_GIFTY_STOCKING_IMAGES.hero.src}`))).toBe(true);

    const rhythmicColourTop = KNIT_ABLES_CARDS[4];
    expect(rhythmicColourTop?.href).toBe(RHYTHMIC_COLOUR_TOP_PATH);
    expect(rhythmicColourTop?.href).toBe("/knit-ables/rhythmic-colour-top");
    expect(rhythmicColourTop?.title).toBe(RHYTHMIC_COLOUR_TOP_TITLE);
    expect(rhythmicColourTop?.title).toBe("Rhythmic Colour Top");
    expect(rhythmicColourTop?.description).toBe(RHYTHMIC_COLOUR_TOP_CARD_COPY);
    expect(rhythmicColourTop?.image.src).toBe(RHYTHMIC_COLOUR_TOP_IMAGES.hero.src);
    expect(rhythmicColourTop?.image.src).toBe("/images/knit-ables/rhythmic-color.jpg");
    expect(existsSync(resolve(`public${RHYTHMIC_COLOUR_TOP_IMAGES.hero.src}`))).toBe(true);

    const vestInShow = KNIT_ABLES_CARDS[5];
    expect(vestInShow?.href).toBe(VEST_IN_SHOW_PATH);
    expect(vestInShow?.href).toBe("/knit-ables/vest-in-show");
    expect(vestInShow?.title).toBe(VEST_IN_SHOW_TITLE);
    expect(vestInShow?.title).toBe("Vest in Show");
    expect(vestInShow?.description).toBe(VEST_IN_SHOW_CARD_COPY);
    expect(vestInShow?.image.src).toBe(VEST_IN_SHOW_IMAGES.hero.src);
    expect(existsSync(resolve(`public${VEST_IN_SHOW_IMAGES.hero.src}`))).toBe(true);

    const cocoLocoTank = KNIT_ABLES_CARDS[6];
    expect(cocoLocoTank?.href).toBe(COCO_LOCO_TANK_PATH);
    expect(cocoLocoTank?.href).toBe("/knit-ables/coco-loco-tank");
    expect(cocoLocoTank?.title).toBe(COCO_LOCO_TANK_TITLE);
    expect(cocoLocoTank?.title).toBe("Coco Loco Tank");
    expect(cocoLocoTank?.description).toBe(COCO_LOCO_TANK_CARD_COPY);
    expect(cocoLocoTank?.image.src).toBe(COCO_LOCO_TANK_IMAGES.hero.src);
    expect(cocoLocoTank?.image.src).toBe("/images/knit-ables/coco-loco-tank.jpg");
    expect(existsSync(resolve(`public${COCO_LOCO_TANK_IMAGES.hero.src}`))).toBe(true);

    const capSleeveTank = KNIT_ABLES_CARDS[7];
    expect(capSleeveTank?.href).toBe(CAP_SLEEVE_TANK_PATH);
    expect(capSleeveTank?.href).toBe("/knit-ables/cap-sleeve-tank");
    expect(capSleeveTank?.title).toBe(CAP_SLEEVE_TANK_TITLE);
    expect(capSleeveTank?.description).toBe(CAP_SLEEVE_TANK_CARD_COPY);
    expect(capSleeveTank?.image.src).toBe(CAP_SLEEVE_TANK_IMAGES.hero.src);
    expect(existsSync(resolve(`public${CAP_SLEEVE_TANK_IMAGES.hero.src}`))).toBe(true);

    const teenageKicks = KNIT_ABLES_CARDS[8];
    expect(teenageKicks?.href).toBe(TEENAGE_KICKS_SOCKS_PATH);
    expect(teenageKicks?.href).toBe("/knit-ables/teenage-kicks-socks");
    expect(teenageKicks?.title).toBe("Colorful Self-Striping Socks");
    expect(teenageKicks?.description).toBe(
      "Bright stripes from self-striping yarn, using the Basic Socks Pattern Builder.",
    );
    expect(teenageKicks?.image.src).toBe(TEENAGE_KICKS_IMAGES.hero.src);
    expect(existsSync(resolve(`public${TEENAGE_KICKS_IMAGES.hero.src}`))).toBe(true);

    const worstedSocks = KNIT_ABLES_CARDS[9];
    expect(worstedSocks?.href).toBe(WORSTED_COLOR_BLOCK_SOCKS_PATH);
    expect(worstedSocks?.href).toBe("/knit-ables/worsted-color-block-socks");
    expect(worstedSocks?.title).toBe(WORSTED_COLOR_BLOCK_SOCKS_TITLE);
    expect(worstedSocks?.title).toBe("Worsted Color-Block Socks");
    expect(worstedSocks?.description).toBe(WORSTED_COLOR_BLOCK_SOCKS_CARD_COPY);
    expect(worstedSocks?.image.src).toBe(WORSTED_COLOR_BLOCK_SOCKS_IMAGES.hero.src);
    expect(worstedSocks?.image.alt).toBe(WORSTED_COLOR_BLOCK_SOCKS_IMAGES.hero.alt);
    expect(existsSync(resolve(`public${WORSTED_COLOR_BLOCK_SOCKS_IMAGES.hero.src}`))).toBe(
      true,
    );

    const mileAMinuteHats = KNIT_ABLES_CARDS[10];
    expect(mileAMinuteHats?.href).toBe("/knit-ables/mile-a-minute-hats");
    expect(mileAMinuteHats?.title).toBe("Mile-a-Minute Hats");
  });
});
