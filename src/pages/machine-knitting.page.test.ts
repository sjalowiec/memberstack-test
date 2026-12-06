import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const pageSource = readFileSync(join(dirname(fileURLToPath(import.meta.url)), "machine-knitting.astro"), "utf8");

function welcomeBlock(): string {
  const start = pageSource.indexOf('class="fts-welcome"');
  const end = pageSource.indexOf("What knitters say");
  expect(start).toBeGreaterThan(-1);
  expect(end).toBeGreaterThan(start);
  return pageSource.slice(start, end);
}

describe("machine-knitting landing hero", () => {
  it("keeps the headline and the paragraph directly under it", () => {
    expect(pageSource).toContain(
      '<h1 id="fts-hero-heading">Knit a whole row in seconds with a home knitting machine</h1>',
    );
    expect(pageSource).toContain(
      "A knitting machine sits on your table with a long row of hooked needles. Slide the carriage across, and it knits a full row, up to 200 stitches in a single pass. You choose the yarn, stitch, and fit to make custom sweater pieces or knit fabric for sewing patterns.",
    );
  });
});

describe("machine-knitting landing title and icon", () => {
  it("uses the MachineKnitting.com title and the page favicon only", () => {
    expect(pageSource).toContain('const pageTitle = "MachineKnitting.com"');
    expect(pageSource).toContain("Welcome, Fit to Stitch viewers!");
    expect(pageSource).toContain('iconHref="/images/machine-knitting/favicon.svg"');
    expect(pageSource).not.toContain("Fit to Stitch | Knit it Now");
  });
});

describe("machine-knitting landing welcome video", () => {
  it("makes the still the play button and keeps both links under the video", () => {
    const welcome = welcomeBlock();
    expect(pageSource).toContain("mountWelcomeVideo");
    expect(welcome).toContain("WELCOME_STILL_SRC");
    expect(welcome).toContain("aria-label={WELCOME_PLAY_LABEL}");
    expect(welcome).toContain("<img");
    expect(welcome).not.toContain("<video");
    expect(welcome).not.toContain("autoplay");
    expect(welcome).not.toContain("welcome-carriage-preview");

    const stage = welcome.slice(welcome.indexOf("data-welcome-stage"), welcome.indexOf("fts-welcome__links"));
    const links = welcome.slice(welcome.indexOf("fts-welcome__links"));
    expect(stage).toContain("fts-welcome__still");
    expect(stage).toContain("data-welcome-play");
    expect(stage.indexOf("data-welcome-play")).toBeLessThan(stage.indexOf("fts-welcome__still"));
    expect(welcome.indexOf("data-welcome-stage")).toBeLessThan(welcome.indexOf("fts-welcome__links"));
    expect(links).toContain("Is Machine Knitting for You?");
    expect(links).toContain("Getting Started Guide");
    expect(links).toContain("href={ASSESSMENT_PATH}");
    expect(links).toContain("href={GETTING_STARTED_GUIDE_HREF}");
    expect(links.indexOf("Is Machine Knitting for You?")).toBeLessThan(links.indexOf("Getting Started Guide"));
  });
});
