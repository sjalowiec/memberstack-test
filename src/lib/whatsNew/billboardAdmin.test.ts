import { describe, expect, it } from "vitest";

import type { WhatsNewBillboardSettings } from "./types";
import type { WhatsNewPopupAnnouncement } from "./popupAnnouncement";
import {
  firstBillboardImageSrc,
  pageBillboardStatusLabel,
  pageSaveEffect,
  siteBillboardStatusLabel,
  siteEnableEffect,
  siteSaveEffect,
} from "./billboardAdmin";

function popup(
  overrides: Partial<WhatsNewPopupAnnouncement> = {},
): WhatsNewPopupAnnouncement {
  return {
    id: "announcement-1",
    sourceCardId: null,
    title: "Spring class",
    introductionHtml: "<p>Hello</p>",
    buttonText: "Look",
    buttonDestinationUrl: "/classes",
    href: "/classes",
    audience: "everyone",
    expiresAt: null,
    expiresAtLocal: "",
    enabled: true,
    updatedAt: "2026-01-01T00:00:00.000Z",
    ...overrides,
  };
}

function pageBillboard(
  overrides: Partial<WhatsNewBillboardSettings> = {},
): WhatsNewBillboardSettings {
  return {
    key: "featured_video",
    headline: "New swatch",
    message: "<p>Try this</p>",
    originalVideoUrl: null,
    safeVimeoEmbedUrl: null,
    buttonText: "Open",
    buttonDestinationUrl: "/swatch",
    startDate: null,
    endDate: null,
    publishDate: null,
    enabled: true,
    updatedAt: "2026-01-01T00:00:00.000Z",
    ...overrides,
  };
}

describe("billboard admin labels", () => {
  it("reads a local or https thumbnail and ignores other image sources", () => {
    expect(firstBillboardImageSrc('<p>Hi</p><img src="/images/swatch.jpg" alt="">')).toBe(
      "/images/swatch.jpg",
    );
    expect(firstBillboardImageSrc('<img src="https://cdn.test/a.jpg" alt="">')).toBe(
      "https://cdn.test/a.jpg",
    );
    expect(firstBillboardImageSrc('<img src="javascript:alert(1)" alt="">')).toBeNull();
    expect(firstBillboardImageSrc("<p>No photo</p>")).toBeNull();
  });

  it("names the site billboard Live, Not showing, or Disabled", () => {
    expect(siteBillboardStatusLabel(popup())).toBe("Live");
    expect(siteBillboardStatusLabel(popup({ enabled: false }))).toBe("Disabled");
    expect(
      siteBillboardStatusLabel(popup({ expiresAt: "2000-01-01T00:00:00.000Z" })),
    ).toBe("Not showing");
    expect(siteBillboardStatusLabel(null)).toBe("Not saved");
  });

  it("names the page billboard from the same public visibility rules", () => {
    expect(pageBillboardStatusLabel(pageBillboard())).toBe("Live");
    expect(pageBillboardStatusLabel(pageBillboard({ enabled: false }))).toBe("Disabled");
    expect(pageBillboardStatusLabel(pageBillboard({ startDate: "2999-01-01" }))).toBe(
      "Scheduled",
    );
    expect(pageBillboardStatusLabel(pageBillboard({ endDate: "2000-01-01" }))).toBe("Ended");
    expect(pageBillboardStatusLabel(pageBillboard({ headline: "  " }))).toBe("Not showing");
    expect(pageBillboardStatusLabel(null)).toBe("Not saved");
  });

  it("says when publishing replaces the current billboard", () => {
    expect(siteSaveEffect({ enabled: true, live: true })).toMatch(/replaces the live billboard/);
    expect(siteSaveEffect({ enabled: false, live: false })).toMatch(/leaves it off the site/);
    expect(siteEnableEffect("Spring class")).toMatch(/replaces “Spring class”/);
    expect(siteEnableEffect(null)).toMatch(/Nothing is live/);
    expect(pageSaveEffect({ enabledChecked: true, liveTitle: "New swatch" })).toMatch(
      /replaces “New swatch”/,
    );
    expect(pageSaveEffect({ enabledChecked: false, liveTitle: "New swatch" })).toMatch(/hides/);
    expect(pageSaveEffect({ enabledChecked: true, liveTitle: null })).toMatch(/shows this/);
  });
});
