/**
 * Mitten Pattern Builder public landing-page copy.
 * Presentation lives in the shared Pattern Builder landing components.
 *
 * Copy is limited to options the current mitten builder actually supports:
 * a chart size, a slotted or gored thumb, and the knitter's stitch and row gauge.
 */

import { PATTERNS_LANDING_BECOME_MEMBER_HREF } from "./patternsLandingCta";
import type { PatternBuilderLandingContent } from "./patternBuilderLanding";
import { MITTEN_BUILDER_HREF } from "./mitten/mittenDraft";

export const MITTEN_PATTERN_LANDING_PATH = "/patterns/mittens";
export const MITTEN_PATTERN_LANDING_CANONICAL_URL = "https://knititnow.com/patterns/mittens";

export const MITTEN_PATTERN_LANDING_IMAGE_SRC = "/images/patterns/mittens.png";

export const MITTEN_PATTERN_LANDING_MEMBER_CTA_LABEL = "Build Your Mittens";
export const MITTEN_PATTERN_LANDING_SIGN_IN_LABEL = "Already a member? Sign in";

export const MITTEN_INSPIRATION_CARD_TITLE = "Inspiration";
export const MITTEN_INSPIRATION_HEADING = "Mitten Inspiration";
export const MITTEN_INSPIRATION_COPY =
  "Browse my Pinterest board for ideas for colors, cuffs, and finishing touches.";
export const MITTEN_INSPIRATION_PINTEREST_ID = "161566705365773615";
export const MITTEN_INSPIRATION_EMBED_SRC =
  `https://assets.pinterest.com/ext/embed.html?id=${MITTEN_INSPIRATION_PINTEREST_ID}`;
export const MITTEN_INSPIRATION_PINTEREST_URL =
  `https://www.pinterest.com/pin/${MITTEN_INSPIRATION_PINTEREST_ID}/`;
export const MITTEN_INSPIRATION_VIEW_LABEL = "View on Pinterest";
export const MITTEN_INSPIRATION_IMAGE_SRC = "/images/patterns/mittens/red-snowflake-mittens.png";
export const MITTEN_INSPIRATION_DIALOG_ID = "mitten-inspiration-dialog";

export const MITTEN_PATTERN_BUILDER_LANDING: PatternBuilderLandingContent = {
  patternName: "Mitten Pattern Builder",
  headline: "Create a Custom Mitten Pattern",
  intro:
    "Choose a child or adult size and a slotted or gored thumb. Enter your stitch and row gauge, and the builder creates printable mitten instructions for your yarn and your machine.",
  image: {
    src: MITTEN_PATTERN_LANDING_IMAGE_SRC,
    alt: "A pair of machine-knit mittens",
    width: 1312,
    height: 1199,
  },
  seo: {
    title: "Mitten Pattern Builder | Knit it Now",
    description:
      "Create a custom mitten pattern for child and adult sizes. Choose a slotted or gored thumb, enter your stitch and row gauge, and print the instructions. Included with Knit It Now membership.",
    canonicalUrl: MITTEN_PATTERN_LANDING_CANONICAL_URL,
  },
  choices: {
    heading: "What you choose",
    items: [
      {
        title: "Child or adult size",
        description:
          "Choose a starting size for a child or an adult, from Child 2–4 through Man Large.",
      },
      {
        title: "Slotted or gored thumb",
        description: "Choose a slotted thumb or a gored thumb.",
      },
      {
        title: "Your stitch and row gauge",
        description:
          "Enter the gauge from your swatch over 4 inches / 10 cm. The pattern is calculated from the fabric you actually knit.",
      },
    ],
  },
  howItWorks: {
    heading: "How it works",
    body: [
      "Choose a child or adult size, then choose a slotted or gored thumb.",
      "Enter the stitch and row gauge from your swatch. The builder calculates the stitch and row counts and creates instructions you can follow on screen or print to use at your machine.",
    ],
  },
  creates: {
    heading: "What the builder creates",
    body: [
      "The builder creates a mitten pattern with the stitch counts, row counts, and knitting instructions for the size and thumb you choose.",
      "Knit from the screen or print the instructions to use at your machine.",
    ],
  },
  anyYarn: {
    heading: "Any yarn. Any machine.",
    body: [
      "A practical mitten, calculated for your gauge and the size you choose.",
      "Use any suitable yarn on any knitting machine. Enter the gauge you achieved, and the builder calculates the pattern for you.",
    ],
  },
  cta: {
    memberLabel: MITTEN_PATTERN_LANDING_MEMBER_CTA_LABEL,
    memberHref: MITTEN_BUILDER_HREF,
    prospectLabel: "Become a Member",
    prospectHref: PATTERNS_LANDING_BECOME_MEMBER_HREF,
    signInLabel: MITTEN_PATTERN_LANDING_SIGN_IN_LABEL,
    membershipHeading: "Included with Knit It Now membership",
    membershipBody:
      "The Mitten Pattern Builder is included with a paid Knit It Now membership. There is nothing extra to buy for this pattern.",
    membershipNote:
      "Patterns you create remain in your account. If your membership ends, you can still view, print, and download them, but editing, recalculating, and creating new patterns require an active membership.",
    checkingLabel: "Checking membership…",
  },
};
