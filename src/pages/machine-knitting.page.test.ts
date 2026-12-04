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
  it("plays the carriage preview once and leaves the play button outside the preview", () => {
    const welcome = welcomeBlock();
    expect(pageSource).toContain("mountWelcomeVideo");
    expect(welcome).toContain("WELCOME_PREVIEW_SRC");
    expect(welcome).toContain("WELCOME_PLAY_LABEL");
    expect(welcome).toContain("muted");
    expect(welcome).toContain("playsinline");
    expect(welcome).toContain("autoplay");
    expect(welcome).not.toContain("loop");
    expect(welcome).not.toContain("Placeholder");

    const stage = welcome.slice(welcome.indexOf("data-welcome-stage"), welcome.indexOf("data-welcome-play"));
    expect(stage).toContain("data-welcome-preview");
    expect(stage).not.toContain("data-welcome-play");
  });
});
