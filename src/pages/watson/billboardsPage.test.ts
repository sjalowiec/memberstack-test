import fs from "fs";
import path from "path";

import { describe, expect, it } from "vitest";

describe("Watson Billboards page", () => {
  const page = fs.readFileSync(path.resolve("src/pages/watson/billboards.astro"), "utf8");
  const preview = fs.readFileSync(path.resolve("src/scripts/watsonBillboardPreview.ts"), "utf8");
  const face = fs.readFileSync(
    path.resolve("src/components/whatsNew/WhatsNewAnnouncementFace.astro"),
    "utf8",
  );
  const stage = fs.readFileSync(
    path.resolve("src/components/watson/WatsonBillboardPreviewStage.astro"),
    "utf8",
  );
  const shell = fs.readFileSync(
    path.resolve("src/components/watson/WatsonPageShell.astro"),
    "utf8",
  );

  it("is its own Watson page, separate from What’s New", () => {
    expect(page).toContain('export const prerender = false');
    expect(page).toContain('heading="Billboards"');
    expect(page).not.toContain("Add Update");
    expect(page).not.toContain("data-wn-card-form");
    expect(shell).toContain('href="/watson/billboards"');
    expect(shell.indexOf("/watson/billboards")).toBeLessThan(shell.indexOf("/watson/whats-new"));
  });

  it("shows the current billboard with the member pop-up, or says none is live", () => {
    expect(page).toContain("No live billboard right now.");
    expect(page).toContain("Edit billboard");
    expect(page).toContain("WhatsNewAnnouncementFace");
    expect(stage).toContain("Live billboard");
    expect(page).toContain("data-billboard-eligible");
    expect(page).toContain("does not rotate");
    expect(face).toContain("wn-announce__dialog");
    expect(face).toContain("data-wn-announcement-read");
  });

  it("lists each billboard with a title, thumbnail, status, dates, and Edit", () => {
    expect(page).toContain('data-billboard-row="site"');
    expect(page).toContain('data-billboard-row="page"');
    expect(page).toContain("data-billboard-title");
    expect(page).toContain("data-billboard-status");
    expect(page).toContain("data-billboard-schedule");
    expect(page).toContain("firstBillboardImageSrc");
    expect(page).toContain("No image");
    expect(page).toContain("siteBillboardStatusLabel");
    expect(page).toContain("pageBillboardStatusLabel");
  });

  it("previews unsaved edits with the member components at desktop and mobile widths", () => {
    expect(stage).toContain("Draft preview");
    expect(page).toContain('kind="draft"');
    expect(page).toContain("WhatsNewPageBillboard");
    expect(stage).toContain("data-preview-width");
    expect(stage).toContain("Desktop");
    expect(stage).toContain("Mobile");
    expect(stage).toContain("Full-width preview");
    expect(stage).toContain("Unsaved edits show here");
    expect(preview).toContain("initWatsonBillboardPreview");
    expect(preview).not.toContain("fetch(");
    expect(preview).toContain("sanitizeCardDescriptionHtml");
    expect(preview).toContain("sanitizeBillboardHtml");
    expect(preview).toContain('data-width", width');
  });

  it("keeps the existing publish actions and says when they replace the live billboard", () => {
    expect(page).toContain("Make this the live billboard");
    expect(page).toContain("data-wn-popup-enable");
    expect(page).toContain("data-wn-popup-disable");
    expect(page).toContain("data-wn-video-form");
    expect(page).toContain("siteSaveEffect");
    expect(page).toContain("siteEnableEffect");
    expect(page).toContain("pageSaveEffect");
    expect(page).toContain("data-page-publish-effect");
    expect(page).toContain("use as billboard");
    expect(page).toContain("Leave the button text blank");
    expect(page).toContain("Leave the button destination blank");
    const popupScript = fs.readFileSync(
      path.resolve("src/scripts/watsonPopupAnnouncement.ts"),
      "utf8",
    );
    expect(popupScript).toContain("/api/watson/whats-new/announcement");
    expect(popupScript).toContain("Making it the live billboard does not publish it.");
  });
});
