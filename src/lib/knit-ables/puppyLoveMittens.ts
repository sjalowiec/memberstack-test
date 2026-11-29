import { PATTERNS_LANDING_BECOME_MEMBER_HREF } from "../patterns/patternsLandingCta";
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

export const PUPPY_LOVE_MITTENS_MACHINE_INTRO =
  "I’d knit the mittens in a solid color, then add a puppy to the back of each hand with duplicate stitch. Before you start, count the stitches across the puppy chart and make sure the design fits between the mitten edges.";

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
