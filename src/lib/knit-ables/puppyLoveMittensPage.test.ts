import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { KNIT_ABLE_AFFILIATE_REL } from "./links";
import { KNIT_ABLES_CARDS } from "./knitAblesLanding";
import { KNIT_ABLE_INITIAL_PUBLISH_DATES } from "./schedule";
import {
  PUPPY_LOVE_MITTENS_AFFILIATE_DISCLOSURE,
  PUPPY_LOVE_MITTENS_AFFILIATE_REL,
  PUPPY_LOVE_MITTENS_BUILDER_HREF,
  PUPPY_LOVE_MITTENS_BUILDER_LINK_LABEL,
  PUPPY_LOVE_MITTENS_CANONICAL_URL,
  PUPPY_LOVE_MITTENS_CARD_COPY,
  PUPPY_LOVE_MITTENS_CTA,
  PUPPY_LOVE_MITTENS_CTA_LABEL,
  PUPPY_LOVE_MITTENS_DESCRIPTION,
  PUPPY_LOVE_MITTENS_EYEBROW,
  PUPPY_LOVE_MITTENS_IMAGES,
  PUPPY_LOVE_MITTENS_INSPIRED_COPY,
  PUPPY_LOVE_MITTENS_INSPIRED_HEADING,
  PUPPY_LOVE_MITTENS_INTRO,
  PUPPY_LOVE_MITTENS_MACHINE_FOLLOW,
  PUPPY_LOVE_MITTENS_MACHINE_HEADING,
  PUPPY_LOVE_MITTENS_MACHINE_INTRO,
  PUPPY_LOVE_MITTENS_MACHINE_LEAD,
  PUPPY_LOVE_MITTENS_OWN_HEADING,
  PUPPY_LOVE_MITTENS_PATH,
  PUPPY_LOVE_MITTENS_PATTERN_COPY,
  PUPPY_LOVE_MITTENS_PATTERN_LINK_LABEL,
  PUPPY_LOVE_MITTENS_PATTERN_URL,
  PUPPY_LOVE_MITTENS_TAGLINE,
  PUPPY_LOVE_MITTENS_TITLE,
  PUPPY_LOVE_MITTENS_YARN,
  PUPPY_LOVE_MITTENS_YARN_HEADING,
  PUPPY_LOVE_MITTENS_YARN_URL,
} from "./puppyLoveMittens";

const pageSource = readFileSync(
  resolve("src/pages/knit-ables/puppy-love-mittens.astro"),
  "utf8",
);
const niftySource = readFileSync(
  resolve("src/pages/knit-ables/nifty-gifty-stocking.astro"),
  "utf8",
);

describe("Puppy Love Mittens Knit-able page", () => {
  it("stays unpublished and keeps its listing registration", () => {
    expect(PUPPY_LOVE_MITTENS_PATH).toBe("/knit-ables/puppy-love-mittens");
    expect(pageSource).toContain("export const prerender = false");
    expect(pageSource).toContain("loadKnitAblePageAccess");
    expect(pageSource).toContain("path: PUPPY_LOVE_MITTENS_PATH");
    expect(pageSource).toContain("knitAbleAccess.visible");
    expect(pageSource).toContain("applyKnitAbleCacheHeaders");
    expect(pageSource).toContain("`${PUPPY_LOVE_MITTENS_TITLE} | Knit it Now`");
    expect(pageSource).not.toContain("KnitAbleInspirationPage");
    expect(pageSource).not.toContain("awin1.com");
    expect(PUPPY_LOVE_MITTENS_CANONICAL_URL).toBe(
      "https://knititnow.com/knit-ables/puppy-love-mittens",
    );
    expect(PUPPY_LOVE_MITTENS_TITLE).toBe("Puppy Love Mittens");
    expect(PUPPY_LOVE_MITTENS_DESCRIPTION).toBe(PUPPY_LOVE_MITTENS_CARD_COPY);
    expect(KNIT_ABLE_INITIAL_PUBLISH_DATES["puppy-love-mittens"]).toBeUndefined();
    expect(KNIT_ABLES_CARDS[0]?.href).toBe(PUPPY_LOVE_MITTENS_PATH);
    expect(KNIT_ABLES_CARDS[0]?.title).toBe(PUPPY_LOVE_MITTENS_TITLE);
    expect(KNIT_ABLES_CARDS[0]?.description).toBe(PUPPY_LOVE_MITTENS_CARD_COPY);
    expect(KNIT_ABLES_CARDS[0]?.image.src).toBe(PUPPY_LOVE_MITTENS_IMAGES.hero.src);
  });

  it("uses the Hand to Machine Inspiration layout without the puzzle logo", () => {
    expect(PUPPY_LOVE_MITTENS_EYEBROW).toBe("Hand to Machine Inspiration");
    expect(pageSource).toContain("eyebrow={PUPPY_LOVE_MITTENS_EYEBROW}");
    expect(pageSource).toContain("showLogo={false}");
    expect(pageSource).toContain("KnitAblePageHeader");
    expect(pageSource).toContain('"photo intro"');
    expect(pageSource).toContain('"photo offers"');
    expect(pageSource).toContain("height: auto");
    expect(pageSource).toContain("object-fit: contain");
    expect(niftySource).toContain("showLogo={false}");
    expect(niftySource).toContain('"photo intro"');
    const markup = pageSource.slice(pageSource.indexOf("<article>"));
    const intro = markup.indexOf("knit-able-hero__intro");
    const photo = markup.indexOf("knit-able-hero__figure");
    const offers = markup.indexOf("knit-able-hero__offers");
    const disclosure = markup.indexOf("PUPPY_LOVE_MITTENS_AFFILIATE_DISCLOSURE");
    const pattern = markup.indexOf("PUPPY_LOVE_MITTENS_PATTERN_COPY");
    const patternLink = markup.indexOf("PUPPY_LOVE_MITTENS_PATTERN_URL");
    const yarn = markup.indexOf("knit-able-yarn-heading");
    const machine = markup.indexOf("data-puppy-love-builder");
    const own = markup.indexOf("knit-able-motif-heading");
    expect(photo).toBeGreaterThan(intro);
    expect(offers).toBeGreaterThan(photo);
    expect(disclosure).toBeGreaterThan(offers);
    expect(pattern).toBeGreaterThan(disclosure);
    expect(patternLink).toBeGreaterThan(pattern);
    expect(yarn).toBeGreaterThan(patternLink);
    expect(machine).toBeGreaterThan(yarn);
    expect(own).toBeGreaterThan(machine);
    expect(markup).not.toContain("knit-able-trees");
    expect(markup).not.toContain("knit-able-perspective");
  });

  it("keeps the approved photo, project copy, and mitten link", () => {
    expect(PUPPY_LOVE_MITTENS_IMAGES.hero.src).toBe("/images/knit-ables/puppy-love/puppy-love.jpg");
    expect(PUPPY_LOVE_MITTENS_IMAGES.hero.fileName).toBe("puppy-love.jpg");
    expect(PUPPY_LOVE_MITTENS_IMAGES.hero.width).toBe(501);
    expect(PUPPY_LOVE_MITTENS_IMAGES.hero.height).toBe(560);
    expect(PUPPY_LOVE_MITTENS_IMAGES.hero.alt).toContain("knitted puppy");
    expect(PUPPY_LOVE_MITTENS_IMAGES.hero.alt).toContain("Knit Picks logo");
    expect(existsSync(resolve(`public${PUPPY_LOVE_MITTENS_IMAGES.hero.src}`))).toBe(true);
    expect(pageSource).toContain("alt={heroImage.alt}");
    expect(pageSource).not.toContain("knitpicks.com");
    expect(PUPPY_LOVE_MITTENS_TAGLINE).toBe(
      "A little pair of mittens for a little dog lover.",
    );
    expect(PUPPY_LOVE_MITTENS_INTRO).toContain("Ashleigh Wempe");
    expect(PUPPY_LOVE_MITTENS_PATTERN_COPY).toBe(
      "The Knit Picks pattern supplies the puppy chart.",
    );
    expect(PUPPY_LOVE_MITTENS_MACHINE_LEAD).toBe(
      "The Knit It Now builder supplies the machine-knitting instructions for the mitten itself.",
    );
    expect(PUPPY_LOVE_MITTENS_INSPIRED_COPY).toBe(
      `${PUPPY_LOVE_MITTENS_PATTERN_COPY} ${PUPPY_LOVE_MITTENS_MACHINE_LEAD}`,
    );
    expect(PUPPY_LOVE_MITTENS_MACHINE_HEADING).toBe("How would you knit it by machine?");
    expect(PUPPY_LOVE_MITTENS_MACHINE_INTRO).toContain("duplicate stitch");
    expect(PUPPY_LOVE_MITTENS_OWN_HEADING).toBe("Make It Your Own");
    expect(pageSource).toContain("PUPPY_LOVE_MITTENS_MACHINE_INTRO");
    expect(PUPPY_LOVE_MITTENS_MACHINE_FOLLOW).toContain(PUPPY_LOVE_MITTENS_BUILDER_LINK_LABEL);
    expect(PUPPY_LOVE_MITTENS_BUILDER_LINK_LABEL).toBe("Mitten Pattern Builder");
    expect(PUPPY_LOVE_MITTENS_BUILDER_HREF).toBe("/patterns/mittens/");
    expect(PUPPY_LOVE_MITTENS_CTA_LABEL).toBe("Explore the Mitten Pattern Builder");
    expect(PUPPY_LOVE_MITTENS_CTA.memberHref).toBe(PUPPY_LOVE_MITTENS_BUILDER_HREF);
    expect(pageSource).toContain("href={PUPPY_LOVE_MITTENS_BUILDER_HREF}");
    expect(pageSource).toContain("href={PUPPY_LOVE_MITTENS_CTA.memberHref}");
    expect(pageSource).toContain("initPatternBuilderLandingCta");
  });

  it("keeps both Awin links and places the disclosure before them", () => {
    expect(PUPPY_LOVE_MITTENS_PATTERN_URL).toBe(
      "https://www.awin1.com/cread.php?awinmid=89047&awinaffid=2040643&ued=https%3A%2F%2Fwww.knitpicks.com%2Fpuppy-love-mittens-knitting-pattern%2Fp%2FN1988",
    );
    expect(PUPPY_LOVE_MITTENS_YARN_URL).toBe(
      "https://www.awin1.com/cread.php?awinmid=89047&awinaffid=2040643&ued=https%3A%2F%2Fwww.knitpicks.com%2Fyarn%2Fpalette-yarn%2Fc%2F5420132",
    );
    expect(PUPPY_LOVE_MITTENS_PATTERN_LINK_LABEL).toBe("Get the Puppy Love Mittens pattern");
    expect(PUPPY_LOVE_MITTENS_INSPIRED_HEADING).toBe("Inspired by Puppy Love Mittens");
    expect(PUPPY_LOVE_MITTENS_YARN_HEADING).toBe("Yarn Inspiration");
    expect(PUPPY_LOVE_MITTENS_YARN.heading).toBe("Knit Picks Palette");
    expect(PUPPY_LOVE_MITTENS_YARN.buttonLabel).toBe("Shop Knit Picks Palette yarn");
    expect(PUPPY_LOVE_MITTENS_YARN.href).toBe(PUPPY_LOVE_MITTENS_YARN_URL);
    expect(PUPPY_LOVE_MITTENS_AFFILIATE_DISCLOSURE).toBe(
      "The Knit Picks links below are affiliate links. I may earn a commission if you buy through them.",
    );
    expect(PUPPY_LOVE_MITTENS_AFFILIATE_REL).toBe(KNIT_ABLE_AFFILIATE_REL);
    expect(KNIT_ABLE_AFFILIATE_REL).toBe("sponsored noopener noreferrer");
    expect(pageSource).toContain('target="_blank"');
    expect(pageSource).toContain("rel={PUPPY_LOVE_MITTENS_AFFILIATE_REL}");
    expect(pageSource).toContain("KnitAbleYarnCard");
  });
});
