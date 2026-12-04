import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { KNIT_ABLE_INITIAL_PUBLISH_DATES } from "./schedule";

const pageSource = readFileSync(resolve("src/pages/knit-ables/quick-hand-warmers.astro"), "utf8");

describe("Quick Hand Warmers free-pattern labels", () => {
  it("marks the stockinette pattern as free and keeps signed-out access unpublished", () => {
    expect(pageSource).toContain('badge="Free Pattern"');
    expect(pageSource).toContain("Enter your gauge to customize this free pattern.");
    expect(pageSource).not.toContain("No sign-in required to build or print.");
    expect(KNIT_ABLE_INITIAL_PUBLISH_DATES["quick-hand-warmers"]).toBeUndefined();
    expect(pageSource).toContain("hideMembershipCorner={true}");
  });

  it("places the ribbed video and mitten builder note below the generated instructions", () => {
    const instructions = pageSource.indexOf('id="hand-warmers-instructions"');
    const ribbed = pageSource.indexOf("A ribbed variation");
    const video = pageSource.indexOf("Ribbed cuff video (members only)");
    const mitten = pageSource.indexOf("Explore the Mitten Builder");
    expect(instructions).toBeGreaterThan(-1);
    expect(ribbed).toBeGreaterThan(instructions);
    expect(video).toBeGreaterThan(ribbed);
    expect(mitten).toBeGreaterThan(instructions);
    expect(pageSource).toContain('href="/patterns/mittens/"');
    expect(pageSource).toContain("members-only Mitten Builder");
    expect(pageSource).not.toContain("hand-warmer-lesson__label");
  });
});
