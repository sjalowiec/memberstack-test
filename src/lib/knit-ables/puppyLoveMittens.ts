import { glossarySlugForId } from "../glossary/glossaryTooltipHydrate";
import { PATTERNS_LANDING_BECOME_MEMBER_HREF } from "../patterns/patternsLandingCta";
import { getStitchCatalogItems } from "../stitch-data";
import { KNIT_ABLE_AFFILIATE_REL } from "./links";

export const PUPPY_LOVE_MITTENS_PATH = "/knit-ables/puppy-love-mittens";

export const PUPPY_LOVE_MITTENS_CANONICAL_URL =
  "https://knititnow.com/knit-ables/puppy-love-mittens";

export const PUPPY_LOVE_MITTENS_TITLE = "Puppy Love Mittens";

/** Public label above the title. Routes and Watson keep the Knit-ables name. */
export const PUPPY_LOVE_MITTENS_EYEBROW = "Hand to Machine Inspiration";

export const PUPPY_LOVE_MITTENS_TAGLINE =
  "A little pair of mittens for a little dog lover.";

export const PUPPY_LOVE_MITTENS_INTRO =
  "These tiny mittens by Ashleigh Wempe have a puppy motif, two-color ribbing, and an I-cord edge. The hand-knitting pattern comes in 6-, 12-, and 18-month sizes and calls for Knit Picks Palette, a fingering-weight wool.";

export const PUPPY_LOVE_MITTENS_DESCRIPTION =
  "Knit a pair of mittens by machine, then add a puppy motif with duplicate stitch.";

/** Knit Picks Puppy Love Mittens pattern. Awin affiliate link. */
export const PUPPY_LOVE_MITTENS_PATTERN_URL =
  "https://www.awin1.com/cread.php?awinmid=89047&awinaffid=2040643&ued=https%3A%2F%2Fwww.knitpicks.com%2Fpuppy-love-mittens-knitting-pattern%2Fp%2FN1988";

/** Knit Picks Palette shop page. Awin affiliate link. */
export const PUPPY_LOVE_MITTENS_YARN_URL =
  "https://www.awin1.com/cread.php?awinmid=89047&awinaffid=2040643&ued=https%3A%2F%2Fwww.knitpicks.com%2Fyarn%2Fpalette-yarn%2Fc%2F5420132";

export const PUPPY_LOVE_MITTENS_AFFILIATE_REL = KNIT_ABLE_AFFILIATE_REL;

/** Public Mitten Pattern Builder sales page. */
export const PUPPY_LOVE_MITTENS_BUILDER_HREF = "/patterns/mittens/";

const IMAGE_DIR = "/images/knit-ables/puppy-love";

export const PUPPY_LOVE_MITTENS_IMAGES = {
  hero: {
    src: `${IMAGE_DIR}/puppy-love.jpg`,
    alt: "Cream mittens with dark brown vertical stripes, dark ribbed cuffs, and a knitted puppy, worn over gray sleeves and resting on a wooden railing, with a Knit Picks logo in the corner.",
    width: 501,
    height: 560,
    fileName: "puppy-love.jpg",
  },
} as const;

export const PUPPY_LOVE_MITTENS_OWN_HEADING = "Make It Your Own";

export const PUPPY_LOVE_MITTENS_MACHINE_HEADING = "How would you knit it by machine?";

export const PUPPY_STITCH_TITLE = "Puppy";
export const PUPPY_STITCH_REPEAT = "24x27";

const puppyStitch = getStitchCatalogItems().find(
  (item) =>
    item.title === PUPPY_STITCH_TITLE &&
    item.stitchMultiple.replace(/\s+/g, "") === PUPPY_STITCH_REPEAT,
);
if (!puppyStitch?.swatchSrc) {
  throw new Error("Puppy stitch library entry is missing.");
}

export const PUPPY_LOVE_MITTENS_STITCH = puppyStitch;
export const PUPPY_LOVE_MITTENS_STITCH_HREF = `/stitch/${puppyStitch.id}`;
export const PUPPY_LOVE_MITTENS_STITCH_THUMB = puppyStitch.swatchSrc;

export const PUPPY_LOVE_MITTENS_OWN_BEFORE =
  "Follow the puppy chart and instructions in the ";
export const PUPPY_LOVE_MITTENS_OWN_PATTERN_LABEL = "original Knit Picks pattern";
export const PUPPY_LOVE_MITTENS_OWN_MIDDLE = ", or try our ";
export const PUPPY_LOVE_MITTENS_OWN_STITCH_LABEL = "Puppy stitch pattern";
export const PUPPY_LOVE_MITTENS_OWN_AFTER =
  ". Our puppy is 24 stitches wide and 27 rows tall.";

/** Glossary entry “Duplicate Stitch”. Video 425 stays a member video on that entry. */
export const PUPPY_LOVE_MITTENS_DUPLICATE_STITCH_GLOSSARY_ID = 1795984552361;

const duplicateStitchSlug = glossarySlugForId(PUPPY_LOVE_MITTENS_DUPLICATE_STITCH_GLOSSARY_ID);
if (!duplicateStitchSlug) {
  throw new Error("Duplicate Stitch glossary entry is missing.");
}

export const PUPPY_LOVE_MITTENS_DUPLICATE_STITCH_HREF = `/glossary/${duplicateStitchSlug}/`;

export const PUPPY_LOVE_MITTENS_OWN_SECOND_BEFORE =
  "I’d knit the mittens in a solid color, then add the puppy to the back of each mitten with ";
export const PUPPY_LOVE_MITTENS_OWN_GLOSSARY_LABEL = "duplicate stitch";
export const PUPPY_LOVE_MITTENS_OWN_SECOND_AFTER =
  ". Before you start, count the stitches across the back of your mitten to make sure the puppy you choose will fit.";

export const PUPPY_LOVE_MITTENS_MACHINE_INTRO = `${PUPPY_LOVE_MITTENS_OWN_BEFORE}${PUPPY_LOVE_MITTENS_OWN_PATTERN_LABEL}${PUPPY_LOVE_MITTENS_OWN_MIDDLE}${PUPPY_LOVE_MITTENS_OWN_STITCH_LABEL}${PUPPY_LOVE_MITTENS_OWN_AFTER}`;

export const PUPPY_LOVE_MITTENS_OWN_SECOND = `${PUPPY_LOVE_MITTENS_OWN_SECOND_BEFORE}${PUPPY_LOVE_MITTENS_OWN_GLOSSARY_LABEL}${PUPPY_LOVE_MITTENS_OWN_SECOND_AFTER}`;

export const PUPPY_LOVE_MITTENS_MACHINE_FOLLOW =
  "Use the Knit It Now Mitten Pattern Builder to get stitch and row counts for your size and gauge. If you’re knitting for a baby, check the finished measurements in the Knit Picks pattern against the sizes available in the builder before you start.";

/** Words inside the machine-knitting paragraph that open the mitten page. */
export const PUPPY_LOVE_MITTENS_BUILDER_LINK_LABEL = "Mitten Pattern Builder";

export const PUPPY_LOVE_MITTENS_CTA_LABEL = "Explore the Mitten Pattern Builder";

export const PUPPY_LOVE_MITTENS_CTA = {
  checkingLabel: "Checking membership…",
  memberLabel: PUPPY_LOVE_MITTENS_CTA_LABEL,
  memberHref: PUPPY_LOVE_MITTENS_BUILDER_HREF,
  prospectLabel: "Become a Member",
  prospectHref: PATTERNS_LANDING_BECOME_MEMBER_HREF,
  signInLabel: "Already a member? Sign in",
} as const;

export const PUPPY_LOVE_MITTENS_INSPIRED_HEADING = "Inspired by Puppy Love Mittens";

export const PUPPY_LOVE_MITTENS_PATTERN_COPY =
  "The Knit Picks pattern supplies the puppy chart.";

export const PUPPY_LOVE_MITTENS_MACHINE_LEAD =
  "The Knit It Now builder supplies the machine-knitting instructions for the mitten itself.";

export const PUPPY_LOVE_MITTENS_INSPIRED_COPY = `${PUPPY_LOVE_MITTENS_PATTERN_COPY} ${PUPPY_LOVE_MITTENS_MACHINE_LEAD}`;

export const PUPPY_LOVE_MITTENS_PATTERN_LINK_LABEL = "Get the Puppy Love Mittens pattern";

export const PUPPY_LOVE_MITTENS_YARN_HEADING = "Yarn Inspiration";

export const PUPPY_LOVE_MITTENS_YARN = {
  heading: "Knit Picks Palette",
  paragraphs: [
    "The hand-knitting pattern calls for Knit Picks Palette, a fingering-weight wool.",
  ],
  buttonLabel: "Shop Knit Picks Palette yarn",
  href: PUPPY_LOVE_MITTENS_YARN_URL,
} as const;

export const PUPPY_LOVE_MITTENS_AFFILIATE_DISCLOSURE =
  "The Knit Picks links below are affiliate links. I may earn a commission if you buy through them.";

export const PUPPY_LOVE_MITTENS_CARD_COPY = PUPPY_LOVE_MITTENS_DESCRIPTION;
