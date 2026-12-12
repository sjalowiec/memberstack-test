import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import patterns from "../../data/stitch/patterns.json";
import {
  getPatternById,
  stitchDownloadAccess,
  stitchDownloadsArePublic,
} from "../stitch-data";

const pageSource = readFileSync(resolve("src/pages/stitch/[id].astro"), "utf8");

describe("stitch download access", () => {
  it("opens downloads only for a pattern marked public or free", () => {
    expect(stitchDownloadAccess({ downloadAccess: "public" })).toBe("public");
    expect(stitchDownloadAccess({ downloadAccess: " free " })).toBe("public");
    expect(stitchDownloadsArePublic({ downloadAccess: "public" })).toBe(true);
    expect(stitchDownloadAccess(undefined)).toBe("member");
    expect(stitchDownloadAccess({})).toBe("member");
    expect(stitchDownloadAccess({ downloadAccess: "member" })).toBe("member");
    expect(stitchDownloadsArePublic({ downloadAccess: "member" })).toBe(false);
  });

  it("marks only the Puppy stitch public and leaves every other pattern as a member download", () => {
    const publicIds = (patterns as Array<{ id: number; downloadAccess?: string }>)
      .filter((pattern) => stitchDownloadsArePublic(pattern))
      .map((pattern) => pattern.id);

    expect(publicIds).toEqual([1317]);
    expect(stitchDownloadAccess(getPatternById(1317))).toBe("public");
    expect(getPatternById(1317)?.title).toBe("Puppy");
    expect(stitchDownloadAccess(getPatternById(11))).toBe("member");
    expect(stitchDownloadAccess(getPatternById(1315))).toBe("member");
    expect(stitchDownloadAccess(getPatternById(1316))).toBe("member");
  });

  it("uses that per-pattern rule on the stitch page for both the first render and the member gate", () => {
    expect(pageSource).toContain("stitchDownloadsArePublic(pattern)");
    expect(pageSource).toContain('data-stitch-downloads={downloadsArePublic ? "public" : "member"}');
    expect(pageSource).toContain("hidden={downloadsArePublic}");
    expect(pageSource).toContain("hidden={!downloadsArePublic}");
    expect(pageSource).toContain(
      'vault.getAttribute("data-stitch-downloads") === "public"',
    );
    expect(pageSource).toContain("const open = stitchDownloadsArePublic() || hasFullAccess;");
  });
});
