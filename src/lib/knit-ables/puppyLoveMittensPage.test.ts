import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import glossaryData from "../../data/glossary.json";
import videosPublic from "../../data/videos-public.json";
import { resolveGlossaryCatalogVideos } from "../glossary/glossaryCatalogVideos";
import { getFilesForPattern, getPatternById, stitchDownloadAccess } from "../stitch-data";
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
  PUPPY_LOVE_MITTENS_DUPLICATE_STITCH_GLOSSARY_ID,
  PUPPY_LOVE_MITTENS_DUPLICATE_STITCH_HREF,
  PUPPY_LOVE_MITTENS_EYEBROW,
  PUPPY_LOVE_MITTENS_IMAGES,
  PUPPY_LOVE_MITTENS_INSPIRED_COPY,
  PUPPY_LOVE_MITTENS_INSPIRED_HEADING,
  PUPPY_LOVE_MITTENS_INTRO,
  PUPPY_LOVE_MITTENS_MACHINE_FOLLOW,
  PUPPY_LOVE_MITTENS_MACHINE_HEADING,
  PUPPY_LOVE_MITTENS_MACHINE_INTRO,
  PUPPY_LOVE_MITTENS_MACHINE_LEAD,
  PUPPY_LOVE_MITTENS_OWN_GLOSSARY_LABEL,
  PUPPY_LOVE_MITTENS_OWN_SECOND,
  PUPPY_LOVE_MITTENS_OWN_STITCH_LABEL,
  PUPPY_LOVE_MITTENS_STITCH_HREF,
  PUPPY_LOVE_MITTENS_STITCH_THUMB,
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
      "Cute-as-can-be mittens for a dog lover",
    );
    expect(PUPPY_LOVE_MITTENS_INTRO).toBe(
      "These special mittens by Ashleigh Wempe feature a puppy motif. The hand-knitting pattern comes in 6-, 12-, and 18-month sizes and calls for Knit Picks Palette, a fingering-weight wool.",
    );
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
    expect(PUPPY_LOVE_MITTENS_MACHINE_INTRO).toBe(
      "Follow the puppy chart and instructions in the original Knit Picks pattern, or try our Puppy stitch pattern. Our puppy is 24 stitches wide and 27 rows tall.",
    );
    expect(PUPPY_LOVE_MITTENS_OWN_SECOND).toBe(
      "I’d knit the mittens in a solid color, then add the puppy to the back of each mitten with duplicate stitch. Before you start, count the stitches across the back of your mitten to make sure the puppy you choose will fit.",
    );
    expect(PUPPY_LOVE_MITTENS_OWN_HEADING).toBe("Make It Your Own");
    expect(PUPPY_LOVE_MITTENS_OWN_STITCH_LABEL).toBe("Puppy stitch pattern");
    expect(PUPPY_LOVE_MITTENS_OWN_GLOSSARY_LABEL).toBe("duplicate stitch");
    expect(PUPPY_LOVE_MITTENS_DUPLICATE_STITCH_GLOSSARY_ID).toBe(1795984552361);
    expect(PUPPY_LOVE_MITTENS_DUPLICATE_STITCH_HREF).toBe("/glossary/duplicate-stitch/");
    expect(pageSource).toContain('class="glossary-link"');
    expect(pageSource).toContain("href={PUPPY_LOVE_MITTENS_DUPLICATE_STITCH_HREF}");
    expect(pageSource).toContain("GlossaryTermModal");
    const glossaryEntry = (glossaryData as Array<Record<string, unknown>>).find(
      (row) => row.glossaryId === PUPPY_LOVE_MITTENS_DUPLICATE_STITCH_GLOSSARY_ID,
    );
    expect(glossaryEntry?.english).toBe("Duplicate Stitch");
    expect(glossaryEntry?.active).toBe(true);
    expect(glossaryEntry?.videoIds).toEqual(["425"]);
    expect(glossaryEntry?.vimeoIds).toEqual([]);
    const catalogVideo = (
      videosPublic as Array<{ content_id?: number; access_level?: string; vimeo_id?: number }>
    ).find((row) => row.content_id === 425);
    expect(catalogVideo?.access_level).toBe("member");
    expect(
      resolveGlossaryCatalogVideos(glossaryEntry ?? {}, videosPublic as never).map((row) => ({
        contentId: row.contentId,
        access: row.access,
        useModal: row.useModal,
      })),
    ).toEqual([{ contentId: "425", access: "member", useModal: false }]);
    expect(PUPPY_LOVE_MITTENS_STITCH_HREF).toBe("/stitch/1317");
    expect(PUPPY_LOVE_MITTENS_STITCH_THUMB).toBe("/stitch-patterns/swatches/11/puppy.png");
    expect(pageSource).toContain("href={PUPPY_LOVE_MITTENS_STITCH_HREF}");
    expect(pageSource).toContain("src={PUPPY_LOVE_MITTENS_STITCH_THUMB}");
    expect(pageSource).toContain("object-fit: contain");
    expect(pageSource).toContain("href={PUPPY_LOVE_MITTENS_PATTERN_URL}");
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

  it("registers the Puppy stitch with its chart and public downloads", () => {
    const pattern = getPatternById(1317);
    expect(pattern?.title).toBe("Puppy");
    expect(pattern?.stitchMultiple).toBe("24x27");
    expect(pattern?.punchcard).toBe(true);
    expect(pattern?.techniqueId).toBe(11);
    expect(stitchDownloadAccess(pattern)).toBe("public");
    const filenames = getFilesForPattern(1317).map((file) => file.filename);
    expect(filenames).toEqual(["puppy.stp", "puppy_punchcard.pdf"]);
    expect(existsSync(resolve("public/stitch-patterns/swatches/11/puppy.png"))).toBe(true);
    expect(existsSync(resolve("public/stitch-patterns/swatches/11/puppy.stp"))).toBe(true);
    expect(existsSync(resolve("public/stitch-patterns/swatches/11/puppy_punchcard.pdf"))).toBe(true);
  });
});
