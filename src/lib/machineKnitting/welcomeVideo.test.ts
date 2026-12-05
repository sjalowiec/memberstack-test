import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { WELCOME_PLAY_LABEL, WELCOME_STILL_SRC, WELCOME_VIMEO_ID, welcomeVideoPlayerUrl } from "./welcomeVideo";

const source = readFileSync(join(dirname(fileURLToPath(import.meta.url)), "welcomeVideo.ts"), "utf8");

describe("Fit to Stitch welcome video", () => {
  it("uses the still image and opens the full video from the beginning", () => {
    expect(WELCOME_STILL_SRC).toBe("/welcome-static.webp");
    expect(WELCOME_VIMEO_ID).toBe("1252839588");
    expect(WELCOME_PLAY_LABEL).toBe("Play welcome video");
    expect(welcomeVideoPlayerUrl()).toBe(
      "https://player.vimeo.com/video/1252839588?autoplay=1&byline=0&portrait=0",
    );
    expect(welcomeVideoPlayerUrl()).not.toContain("muted");
    expect(welcomeVideoPlayerUrl()).not.toContain("#t=");
  });

  it("keeps the play button in place while swapping only the still", () => {
    expect(source).toContain("stage.replaceChildren(iframe)");
    expect(source).toContain("position:absolute;inset:0;width:100%;height:100%");
    expect(source).not.toContain("HTMLVideoElement");
    expect(source).not.toContain(".play()");
    expect(source).not.toContain("play.hidden");
    expect(source).not.toContain("play.remove(");
  });
});
