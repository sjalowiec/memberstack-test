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

describe("machine-knitting landing welcome video", () => {
  it("shows the still image above the play button", () => {
    const welcome = welcomeBlock();
    expect(pageSource).toContain("mountWelcomeVideo");
    expect(welcome).toContain("WELCOME_STILL_SRC");
    expect(welcome).toContain("WELCOME_PLAY_LABEL");
    expect(welcome).toContain("<img");
    expect(welcome).not.toContain("<video");
    expect(welcome).not.toContain("autoplay");
    expect(welcome).not.toContain("welcome-carriage-preview");

    const stage = welcome.slice(welcome.indexOf("data-welcome-stage"), welcome.indexOf("data-welcome-play"));
    const button = welcome.slice(welcome.indexOf("data-welcome-play"));
    expect(stage).toContain("fts-welcome__still");
    expect(stage).not.toContain("data-welcome-play");
    expect(welcome.indexOf("data-welcome-stage")).toBeLessThan(welcome.indexOf("data-welcome-play"));
    expect(button).toContain("WELCOME_PLAY_LABEL");
  });
});
