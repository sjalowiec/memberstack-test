import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { KNIT_ABLE_AFFILIATE_REL } from "./links";
import { KNIT_ABLES_CARDS } from "./knitAblesLanding";
import { KNIT_ABLE_INITIAL_PUBLISH_DATES } from "./schedule";
import { RHYTHMIC_COLOUR_TOP_PAGE } from "./rhythmicColourTop";
import {
  PUPPY_LOVE_MITTENS_AFFILIATE_DISCLOSURE,
  PUPPY_LOVE_MITTENS_BUILDER_HREF,
  PUPPY_LOVE_MITTENS_CANONICAL_URL,
  PUPPY_LOVE_MITTENS_CARD_COPY,
  PUPPY_LOVE_MITTENS_CTA,
  PUPPY_LOVE_MITTENS_CTA_LABEL,
  PUPPY_LOVE_MITTENS_DESCRIPTION,
  PUPPY_LOVE_MITTENS_IMAGES,
  PUPPY_LOVE_MITTENS_INSPIRED_COPY,
  PUPPY_LOVE_MITTENS_INSPIRED_HEADING,
  PUPPY_LOVE_MITTENS_INTRO,
  PUPPY_LOVE_MITTENS_MACHINE_FOLLOW,
  PUPPY_LOVE_MITTENS_MACHINE_HEADING,
  PUPPY_LOVE_MITTENS_MACHINE_INTRO,
  PUPPY_LOVE_MITTENS_PAGE,
  PUPPY_LOVE_MITTENS_PATH,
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
const templateSource = [
  readFileSync(resolve("src/components/knit-ables/KnitAbleInspirationPage.astro"), "utf8"),
  readFileSync(resolve("src/components/knit-ables/KnitAbleInspirationBuilder.astro"), "utf8"),
].join("\n");
const rhythmicPage = readFileSync(
  resolve("src/pages/knit-ables/rhythmic-colour-top.astro"),
  "utf8",
);

describe("Puppy Love Mittens Knit-able page", () => {
  it("is an unpublished server-rendered inspiration page", () => {
    expect(PUPPY_LOVE_MITTENS_PATH).toBe("/knit-ables/puppy-love-mittens");
    expect(pageSource).toContain("export const prerender = false");
    expect(pageSource).toContain("loadKnitAblePageAccess");
    expect(pageSource).toContain("path: PUPPY_LOVE_MITTENS_PATH");
    expect(pageSource).toContain("knitAbleAccess.visible");
    expect(pageSource).toContain("applyKnitAbleCacheHeaders");
    expect(pageSource).toContain("KnitAbleInspirationPage");
    expect(pageSource).toContain("content={PUPPY_LOVE_MITTENS_PAGE}");
    expect(pageSource).not.toContain("awin1.com");
    expect(PUPPY_LOVE_MITTENS_PAGE.canonicalUrl).toBe(PUPPY_LOVE_MITTENS_CANONICAL_URL);
    expect(PUPPY_LOVE_MITTENS_CANONICAL_URL).toBe(
      "https://knititnow.com/knit-ables/puppy-love-mittens",
    );
    expect(PUPPY_LOVE_MITTENS_TITLE).toBe("Puppy Love Mittens");
    expect(PUPPY_LOVE_MITTENS_PAGE.title).toBe(PUPPY_LOVE_MITTENS_TITLE);
    expect(PUPPY_LOVE_MITTENS_PAGE.description).toBe(PUPPY_LOVE_MITTENS_DESCRIPTION);
    expect(PUPPY_LOVE_MITTENS_DESCRIPTION).toBe(PUPPY_LOVE_MITTENS_CARD_COPY);
    expect(templateSource).toContain("`${content.title} | Knit it Now`");
    expect(KNIT_ABLE_INITIAL_PUBLISH_DATES["puppy-love-mittens"]).toBeUndefined();
    expect(PUPPY_LOVE_MITTENS_PAGE.lessons).toBeUndefined();
    expect(PUPPY_LOVE_MITTENS_PAGE.palette).toBeUndefined();
    expect(PUPPY_LOVE_MITTENS_PAGE.perspective).toBeUndefined();
    expect(KNIT_ABLES_CARDS[0]?.href).toBe(PUPPY_LOVE_MITTENS_PATH);
    expect(KNIT_ABLES_CARDS[0]?.title).toBe(PUPPY_LOVE_MITTENS_TITLE);
    expect(KNIT_ABLES_CARDS[0]?.description).toBe(PUPPY_LOVE_MITTENS_CARD_COPY);
    expect(KNIT_ABLES_CARDS[0]?.image.src).toBe(PUPPY_LOVE_MITTENS_IMAGES.hero.src);
  });

  it("uses the approved puppy photo in the shared hero slot", () => {
    expect(PUPPY_LOVE_MITTENS_IMAGES.hero.src).toBe("/images/knit-ables/puppy-love/puppy-love.jpg");
    expect(PUPPY_LOVE_MITTENS_IMAGES.hero.fileName).toBe("puppy-love.jpg");
    expect(PUPPY_LOVE_MITTENS_IMAGES.hero.alt).toContain("Knit Picks logo");
    expect(PUPPY_LOVE_MITTENS_IMAGES.hero.width).toBe(501);
    expect(PUPPY_LOVE_MITTENS_IMAGES.hero.height).toBe(560);
    expect(PUPPY_LOVE_MITTENS_IMAGES.hero.alt).toContain("knitted puppy");
    expect(PUPPY_LOVE_MITTENS_PAGE.hero.src).toBe(PUPPY_LOVE_MITTENS_IMAGES.hero.src);
    expect(PUPPY_LOVE_MITTENS_PAGE.hero.alt).toBe(PUPPY_LOVE_MITTENS_IMAGES.hero.alt);
    expect(PUPPY_LOVE_MITTENS_PAGE.hero.href).toBe(PUPPY_LOVE_MITTENS_PATTERN_URL);
    expect(existsSync(resolve(`public${PUPPY_LOVE_MITTENS_IMAGES.hero.src}`))).toBe(true);
    expect(PUPPY_LOVE_MITTENS_IMAGES.hero.src).not.toMatch(/^https?:/);
    expect(pageSource).not.toContain("knitpicks.com");
    expect(templateSource).not.toContain("puppy-love");
  });

  it("keeps the machine-knitting copy in the shared builder panel", () => {
    expect(PUPPY_LOVE_MITTENS_TAGLINE).toBe(
      "A little pair of mittens for a little dog lover.",
    );
    expect(PUPPY_LOVE_MITTENS_PAGE.tagline).toBe(PUPPY_LOVE_MITTENS_TAGLINE);
    expect(PUPPY_LOVE_MITTENS_INTRO).toBe(
      "These tiny mittens by Ashleigh Wempe have a puppy motif, two-color ribbing, and an I-cord edge. The hand-knitting pattern comes in 6-, 12-, and 18-month sizes and calls for Knit Picks Palette, a fingering-weight wool.",
    );
    expect(PUPPY_LOVE_MITTENS_PAGE.intro).toBe(PUPPY_LOVE_MITTENS_INTRO);
    expect(PUPPY_LOVE_MITTENS_MACHINE_HEADING).toBe("How would you knit it by machine?");
    expect(PUPPY_LOVE_MITTENS_PAGE.builder.heading).toBe(PUPPY_LOVE_MITTENS_MACHINE_HEADING);
    expect(PUPPY_LOVE_MITTENS_PAGE.builder.introduction).toEqual({
      before: PUPPY_LOVE_MITTENS_MACHINE_INTRO,
    });
    expect(PUPPY_LOVE_MITTENS_MACHINE_INTRO).toBe(
      "I’d knit the mittens in a solid color, then add a puppy to the back of each hand with duplicate stitch. Before you start, count the stitches across the puppy chart and make sure the design fits between the mitten edges.",
    );
    expect(PUPPY_LOVE_MITTENS_PAGE.builder.steps).toEqual([]);
    expect(PUPPY_LOVE_MITTENS_PAGE.builder.closing).toEqual([
      { text: PUPPY_LOVE_MITTENS_MACHINE_FOLLOW },
    ]);
    expect(PUPPY_LOVE_MITTENS_MACHINE_FOLLOW).toContain("Knit It Now Mitten Pattern Builder");
    expect(PUPPY_LOVE_MITTENS_CTA_LABEL).toBe("Explore the Mitten Pattern Builder");
    expect(PUPPY_LOVE_MITTENS_BUILDER_HREF).toBe("/patterns/mittens/");
    expect(PUPPY_LOVE_MITTENS_CTA.memberLabel).toBe(PUPPY_LOVE_MITTENS_CTA_LABEL);
    expect(PUPPY_LOVE_MITTENS_CTA.memberHref).toBe(PUPPY_LOVE_MITTENS_BUILDER_HREF);
    expect(PUPPY_LOVE_MITTENS_PAGE.builder.cta).toBe(PUPPY_LOVE_MITTENS_CTA);
    expect(templateSource).toContain("initPatternBuilderLandingCta");
    expect(templateSource).toContain("kbm-btn kbm-btn-accent");
  });

  it("opens the Knit Picks pattern and yarn pages through the supplied Awin links", () => {
    expect(PUPPY_LOVE_MITTENS_PATTERN_URL).toBe(
      "https://www.awin1.com/cread.php?awinmid=89047&awinaffid=2040643&ued=https%3A%2F%2Fwww.knitpicks.com%2Fpuppy-love-mittens-knitting-pattern%2Fp%2FN1988",
    );
    expect(PUPPY_LOVE_MITTENS_YARN_URL).toBe(
      "https://www.awin1.com/cread.php?awinmid=89047&awinaffid=2040643&ued=https%3A%2F%2Fwww.knitpicks.com%2Fyarn%2Fpalette-yarn%2Fc%2F5420132",
    );
    expect(PUPPY_LOVE_MITTENS_PATTERN_LINK_LABEL).toBe("Get the Puppy Love Mittens pattern");
    expect(PUPPY_LOVE_MITTENS_INSPIRED_HEADING).toBe("Inspired by Puppy Love Mittens");
    expect(PUPPY_LOVE_MITTENS_INSPIRED_COPY).toBe(
      "The Knit Picks pattern supplies the puppy chart. The Knit It Now builder supplies the machine-knitting instructions for the mitten itself.",
    );
    expect(PUPPY_LOVE_MITTENS_PAGE.pattern).toMatchObject({
      heading: PUPPY_LOVE_MITTENS_INSPIRED_HEADING,
      copy: PUPPY_LOVE_MITTENS_INSPIRED_COPY,
      linkLabel: PUPPY_LOVE_MITTENS_PATTERN_LINK_LABEL,
      href: PUPPY_LOVE_MITTENS_PATTERN_URL,
    });
    expect(PUPPY_LOVE_MITTENS_YARN_HEADING).toBe("Yarn Inspiration");
    expect(PUPPY_LOVE_MITTENS_YARN.heading).toBe("Knit Picks Palette");
    expect(PUPPY_LOVE_MITTENS_YARN.buttonLabel).toBe("Shop Knit Picks Palette yarn");
    expect(PUPPY_LOVE_MITTENS_YARN.href).toBe(PUPPY_LOVE_MITTENS_YARN_URL);
    expect(PUPPY_LOVE_MITTENS_PAGE.yarn).toMatchObject({
      heading: PUPPY_LOVE_MITTENS_YARN_HEADING,
      cardHeading: PUPPY_LOVE_MITTENS_YARN.heading,
      paragraphs: PUPPY_LOVE_MITTENS_YARN.paragraphs,
      buttonLabel: PUPPY_LOVE_MITTENS_YARN.buttonLabel,
      href: PUPPY_LOVE_MITTENS_YARN_URL,
    });
    expect(PUPPY_LOVE_MITTENS_PAGE.yarn.image).toBeUndefined();
    expect(PUPPY_LOVE_MITTENS_AFFILIATE_DISCLOSURE).toBe(
      "The Knit Picks links below are affiliate links. I may earn a commission if you buy through them.",
    );
    expect(PUPPY_LOVE_MITTENS_PAGE.affiliateDisclosure).toBe(
      PUPPY_LOVE_MITTENS_AFFILIATE_DISCLOSURE,
    );
    expect(PUPPY_LOVE_MITTENS_PAGE.affiliateDisclosureBeforeLinks).toBe(true);
    expect(RHYTHMIC_COLOUR_TOP_PAGE.affiliateDisclosureBeforeLinks).toBeUndefined();
    const noteBeforeLinks = templateSource.indexOf("content.affiliateDisclosureBeforeLinks");
    const pairAt = templateSource.indexOf('class="knit-able-pair"');
    const noteAtEnd = templateSource.lastIndexOf("knit-able-affiliate");
    expect(noteBeforeLinks).toBeGreaterThan(-1);
    expect(noteBeforeLinks).toBeLessThan(pairAt);
    expect(noteAtEnd).toBeGreaterThan(pairAt);
    expect(KNIT_ABLE_AFFILIATE_REL).toBe("sponsored noopener noreferrer");
    expect(templateSource).toContain("KNIT_ABLE_AFFILIATE_REL");
    expect(templateSource).toContain('target="_blank"');
    expect(rhythmicPage).toContain("KnitAbleInspirationPage");
    expect(templateSource).not.toContain("Puppy Love");
    expect(templateSource).not.toContain("Palette");
  });
});
