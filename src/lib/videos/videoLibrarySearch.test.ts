import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

import videosPublic from "../../data/videos-public.json";
import { catalogVideoPlaybackAccess } from "./catalogVideoPlaybackAccess";
import { libraryVideoHaystack, videoLibrarySearchRank, type LibrarySearchVideo } from "./videoLibrarySearch";
import { filterPublicCatalogVideos, type VideoCatalogRecord } from "../videoPublic";

const catalog = videosPublic as Array<VideoCatalogRecord & { access_level?: string; vimeo_id?: number }>;
const published = filterPublicCatalogVideos(catalog);

function matches(video: LibrarySearchVideo, query: string): boolean {
  return videoLibrarySearchRank(video, libraryVideoHaystack(video), query) > 0;
}

describe("member Video Library search", () => {
  it("includes published video 520 and finds its exact title", () => {
    const video = published.find((row) => String(row.content_id) === "520");
    expect(video).toMatchObject({
      title: "Seaming - Putting It All Together",
      access_level: "member",
    });
    expect(libraryVideoHaystack(video).includes("520")).toBe(false);
    expect(matches(video!, "Seaming - Putting It All Together")).toBe(true);
    expect(published.filter((row) => matches(row, "Seaming - Putting It All Together")).map((row) => row.content_id)).toEqual([
      520,
    ]);
  });

  it("matches the exact KIN video number and not a partial number or the Vimeo id", () => {
    expect(published.filter((row) => matches(row, "520")).map((row) => row.content_id)).toEqual([520]);
    expect(published.some((row) => String(row.content_id) === "520" && matches(row, "52"))).toBe(false);
    expect(published.some((row) => String(row.content_id) === "520" && matches(row, "151858422"))).toBe(false);
    expect(videoLibrarySearchRank(published.find((row) => String(row.content_id) === "520"), "", "520")).toBe(3);
  });

  it("keeps draft videos out and still lists a published member video outside the free filter", () => {
    const draft = {
      content_id: 520,
      title: "Hidden seam",
      status: "draft",
      access_level: "member",
    };
    const live = {
      content_id: 520,
      title: "Seaming - Putting It All Together",
      access_level: "member",
    };
    const visible = filterPublicCatalogVideos([draft, live]);
    expect(visible).toEqual([live]);
    expect(catalogVideoPlaybackAccess(visible[0]!)).toBe("member");
    const free = visible.filter((row) => catalogVideoPlaybackAccess(row) === "open");
    expect(free.filter((row) => matches(row, "520"))).toEqual([]);
    expect(visible.filter((row) => matches(row, "520")).map((row) => row.title)).toEqual([
      "Seaming - Putting It All Together",
    ]);
  });

  it("matches a suffixed video number only as a whole id", () => {
    const parent = { content_id: 249, title: "Parent" };
    const clip = { content_id: "249-1", title: "Clip" };
    expect(matches(clip, "249-1")).toBe(true);
    expect(matches(parent, "249-1")).toBe(false);
    expect(matches(clip, "249")).toBe(false);
    expect(videoLibrarySearchRank(clip, "nope", "249-1")).toBe(3);
  });

  it("keeps title and synonym ranking when the query is not a video number", () => {
    const video = { content_id: 100, title: "Bind off Basics", description: "A chain bind off." };
    expect(videoLibrarySearchRank(video, libraryVideoHaystack(video), "Bind off Basics")).toBe(2);
    expect(videoLibrarySearchRank(video, libraryVideoHaystack(video), "cast off")).toBe(1);
    expect(videoLibrarySearchRank(video, libraryVideoHaystack(video), "520")).toBe(0);
  });

  it("uses the shared rank on the Video Library page", () => {
    const page = readFileSync(
      join(dirname(fileURLToPath(import.meta.url)), "../../pages/videos/index.astro"),
      "utf8",
    );
    expect(page).toContain("videoLibrarySearchRank");
    expect(page).toContain("libraryVideoHaystack");
    expect(page).toContain("filterPublicCatalogVideos");
    expect(page).not.toContain("rankSearchText(videoCatalogHaystack");
  });
});
