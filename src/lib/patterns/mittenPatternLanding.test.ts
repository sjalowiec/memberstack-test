import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { MITTEN_BUILDER_HREF } from "./mitten/mittenDraft";
import {
  MITTEN_INSPIRATION_CARD_TITLE,
  MITTEN_INSPIRATION_COPY,
  MITTEN_INSPIRATION_HEADING,
  MITTEN_INSPIRATION_IMAGE_SRC,
  MITTEN_INSPIRATION_PINTEREST_URL,
  MITTEN_INSPIRATION_VIEW_LABEL,
  MITTEN_PATTERN_BUILDER_LANDING,
  MITTEN_PATTERN_LANDING_CANONICAL_URL,
  MITTEN_PATTERN_LANDING_IMAGE_SRC,
  MITTEN_PATTERN_LANDING_MEMBER_CTA_LABEL,
  MITTEN_PATTERN_LANDING_PATH,
  MITTEN_PATTERN_LANDING_SIGN_IN_LABEL,
} from "./mittenPatternLanding";

const landingPage = readFileSync(resolve("src/pages/patterns/mittens/index.astro"), "utf8");
const inspiration = readFileSync(
  resolve("src/components/patterns/MittenInspiration.astro"),
  "utf8",
);
const inspirationCard = readFileSync(
  resolve("src/components/patterns/MittenInspirationCard.astro"),
  "utf8",
);
const catalog = readFileSync(resolve("src/pages/patterns/index.astro"), "utf8");
const builderPage = readFileSync(resolve("src/pages/patterns/mittens/builder.astro"), "utf8");

describe("Mitten Pattern Builder landing page", () => {
  it("is a public landing page at /patterns/mittens", () => {
    expect(MITTEN_PATTERN_LANDING_PATH).toBe("/patterns/mittens");
    expect(landingPage).toContain("export const prerender = true");
    expect(landingPage).toContain("MITTEN_PATTERN_BUILDER_LANDING");
    expect(landingPage).toContain("PatternBuilderLandingPage");
    expect(landingPage).toContain("MittenInspirationCard");
    expect(landingPage).toContain('slot="choices-extra"');
    expect(landingPage).toContain("<MittenInspiration />");
    expect(landingPage).not.toContain("socksSavedPatternRedirect");
    expect(landingPage).not.toContain("SleevelessPatternMemberGate");
    expect(landingPage).not.toContain("noindex");
    expect(MITTEN_PATTERN_BUILDER_LANDING.seo.title).toBe(
      "Mitten Pattern Builder | Knit it Now",
    );
    expect(MITTEN_PATTERN_BUILDER_LANDING.seo.canonicalUrl).toBe(
      MITTEN_PATTERN_LANDING_CANONICAL_URL,
    );
    expect(MITTEN_PATTERN_LANDING_CANONICAL_URL).toBe("https://knititnow.com/patterns/mittens");
    expect(existsSync(resolve(`public${MITTEN_PATTERN_LANDING_IMAGE_SRC}`))).toBe(true);
  });

  it("describes child and adult sizes, thumb choice, gauge, and printable instructions", () => {
    const copy = JSON.stringify(MITTEN_PATTERN_BUILDER_LANDING);
    expect(copy).toMatch(/child or adult size/i);
    expect(copy).toMatch(/Child 2–4 through Man Large/);
    expect(copy).toMatch(/slotted or gored thumb/i);
    expect(copy).toMatch(/stitch and row gauge/i);
    expect(copy).toMatch(/print/i);
    expect(MITTEN_PATTERN_BUILDER_LANDING.choices?.items.map((item) => item.title)).toEqual([
      "Child or adult size",
      "Slotted or gored thumb",
      "Your stitch and row gauge",
    ]);
    expect(builderPage).toContain("Slotted thumb");
    expect(builderPage).toContain("Gored thumb");
    expect(builderPage).toContain("Enter your gauge");
  });

  it("uses the Drop Shoulder membership wording and a Build Your Mittens button", () => {
    expect(MITTEN_PATTERN_LANDING_MEMBER_CTA_LABEL).toBe("Build Your Mittens");
    expect(MITTEN_PATTERN_BUILDER_LANDING.cta.memberLabel).toBe(
      MITTEN_PATTERN_LANDING_MEMBER_CTA_LABEL,
    );
    expect(MITTEN_BUILDER_HREF).toBe("/patterns/mittens/builder");
    expect(MITTEN_PATTERN_BUILDER_LANDING.cta.memberHref).toBe("/patterns/mittens/builder");
    expect(MITTEN_PATTERN_BUILDER_LANDING.cta.prospectLabel).toBe("Become a Member");
    expect(MITTEN_PATTERN_BUILDER_LANDING.cta.prospectHref).toBe("/membership");
    expect(MITTEN_PATTERN_BUILDER_LANDING.cta.signInLabel).toBe(
      MITTEN_PATTERN_LANDING_SIGN_IN_LABEL,
    );
    expect(MITTEN_PATTERN_LANDING_SIGN_IN_LABEL).toBe("Already a member? Sign in");
    expect(MITTEN_PATTERN_BUILDER_LANDING.cta.membershipHeading).toBe(
      "Included with Knit It Now membership",
    );
    expect(MITTEN_PATTERN_BUILDER_LANDING.cta.membershipBody).toBe(
      "The Mitten Pattern Builder is included with a paid Knit It Now membership. There is nothing extra to buy for this pattern.",
    );
    expect(MITTEN_PATTERN_BUILDER_LANDING.cta.membershipNote).toBe(
      "Patterns you create remain in your account. If your membership ends, you can still view, print, and download them, but editing, recalculating, and creating new patterns require an active membership.",
    );
  });

  it("adds an Inspiration card that opens the Pinterest board in a dialog", () => {
    expect(MITTEN_INSPIRATION_CARD_TITLE).toBe("Inspiration");
    expect(MITTEN_INSPIRATION_HEADING).toBe("Mitten Inspiration");
    expect(MITTEN_INSPIRATION_COPY).toBe(
      "Browse my Pinterest board for ideas for colors, cuffs, and finishing touches.",
    );
    expect(inspirationCard).toContain("{MITTEN_INSPIRATION_CARD_TITLE}");
    expect(inspirationCard).toContain("{MITTEN_INSPIRATION_COPY}");
    expect(inspirationCard).toContain("See more mittens →");
    expect(inspirationCard).not.toContain("<a");
    expect(inspirationCard).toContain('type="button"');
    expect(inspirationCard).toContain('aria-haspopup="dialog"');
    expect(inspirationCard).toContain("aria-controls={MITTEN_INSPIRATION_DIALOG_ID}");
    expect(inspirationCard).toContain("src={MITTEN_INSPIRATION_IMAGE_SRC}");
    expect(inspirationCard).toContain("width: 30%");
    expect(inspirationCard).toContain("height: auto");
    expect(inspirationCard).toContain("object-fit: contain");
    expect(inspirationCard).toContain("background: transparent");
    expect(existsSync(resolve(`public${MITTEN_INSPIRATION_IMAGE_SRC}`))).toBe(true);
    expect(inspiration).toContain("<dialog");
    expect(inspiration).toContain("{MITTEN_INSPIRATION_HEADING}");
    expect(inspiration).toContain("{MITTEN_INSPIRATION_COPY}");
    expect(inspiration).toContain("src={MITTEN_INSPIRATION_IMAGE_SRC}");
    expect(inspiration).not.toContain("assets.pinterest.com/ext/embed.html");
    expect(MITTEN_INSPIRATION_PINTEREST_URL).toBe(
      "https://www.pinterest.com/knititnow/machine-knit-mittens/",
    );
    expect(MITTEN_INSPIRATION_VIEW_LABEL).toBe("View on Pinterest");
    expect(inspiration).toContain("href={MITTEN_INSPIRATION_PINTEREST_URL}");
    expect(inspiration).toContain("{MITTEN_INSPIRATION_VIEW_LABEL}");
    expect(inspiration).toContain("dialog.showModal()");
    expect(inspiration).toContain('event.target === dialog');
    expect(inspiration).toContain("width: 345px");
    expect(inspiration).toContain("height: 350px");
    expect(inspiration).toContain("object-fit: contain");
    expect(landingPage).not.toContain('slot="below"');
  });

  it("opens the same inspiration dialog from the builder and keeps the member route", () => {
    expect(builderPage).toContain("MittenInspiration");
    expect(builderPage).toContain("Get inspired for your next pair");
    expect(builderPage).toContain("fa-solid fa-lightbulb");
    expect(builderPage).not.toContain("See more mittens");
    expect(builderPage).toContain("data-mitten-inspiration-open");
    expect(builderPage).toContain("aria-controls={MITTEN_INSPIRATION_DIALOG_ID}");
    expect(builderPage.indexOf("Get inspired for your next pair")).toBeLessThan(
      builderPage.indexOf('data-express-step="1"'),
    );
    expect(builderPage).toContain("SleevelessPatternMemberGate");
    expect(MITTEN_PATTERN_BUILDER_LANDING.cta.memberHref).toBe("/patterns/mittens/builder");
  });

  it("links the Mittens catalog card to the sales page", () => {
    expect(catalog).toContain("title: 'Mittens'");
    expect(catalog).toContain("href: '/patterns/mittens/'");
    expect(catalog).toContain("image: '/images/patterns/mittens.png'");
    expect(catalog).toContain(
      "copy: 'A mirrored pair of mittens, with a slotted or gored thumb, from your gauge and hand measurements.'",
    );
    const comingSoon = catalog.slice(
      catalog.indexOf("const comingSoonPatterns"),
      catalog.indexOf("];", catalog.indexOf("const comingSoonPatterns")),
    );
    expect(comingSoon).not.toContain("Mittens");
  });
});
