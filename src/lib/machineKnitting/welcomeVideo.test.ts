import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import {
  WELCOME_PLAY_LABEL,
  WELCOME_PREVIEW_SRC,
  WELCOME_VIMEO_ID,
  welcomePreviewHoldTime,
  welcomeVideoPlayerUrl,
} from "./welcomeVideo";

const source = readFileSync(join(dirname(fileURLToPath(import.meta.url)), "welcomeVideo.ts"), "utf8");

describe("Fit to Stitch welcome video", () => {
  it("points the silent preview and the full video at the requested media", () => {
    expect(WELCOME_PREVIEW_SRC).toBe("/welcome-carriage-preview.mp4");
    expect(WELCOME_VIMEO_ID).toBe("1252839588");
    expect(WELCOME_PLAY_LABEL).toBe("Play welcome video");
    expect(welcomeVideoPlayerUrl()).toBe(
      "https://player.vimeo.com/video/1252839588?autoplay=1&byline=0&portrait=0",
    );
    expect(welcomeVideoPlayerUrl()).not.toContain("muted");
    expect(welcomeVideoPlayerUrl()).not.toContain("#t=");
  });

  it("holds a once-through preview on the last moment", () => {
    expect(welcomePreviewHoldTime(8)).toBeCloseTo(7.95);
    expect(welcomePreviewHoldTime(0.01)).toBe(0);
    expect(welcomePreviewHoldTime(Number.NaN)).toBeNull();
    expect(welcomePreviewHoldTime(0)).toBeNull();
  });

  it("keeps the play button in place while swapping only the preview", () => {
    expect(source).toContain('preview.loop = false');
    expect(source).toContain('addEventListener("ended"');
    expect(source).toContain("stage.replaceChildren(iframe)");
    expect(source).toContain("position:absolute;inset:0;width:100%;height:100%");
    expect(source).not.toContain("play.hidden");
    expect(source).not.toContain("play.remove(");
    expect(source).not.toContain("button.hidden");
  });
});
