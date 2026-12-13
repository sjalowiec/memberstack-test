import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import videosPublic from "../../data/videos-public.json";
import { canCreatePatternForSystem } from "../patterns/sleevelessPatternSystemAccess";
import { getOpenPatternHrefForProject } from "../patterns/customPatternProjectNavigation";
import { findPublicCatalogVideoByContentId } from "../videoPublic";
import { KNIT_ABLES_CARDS, knitAbleCardHasFreePatternBadge } from "./knitAblesLanding";
import { KNIT_ABLE_INITIAL_PUBLISH_DATES } from "./schedule";
import {
  MILE_A_MINUTE_HATS_CARD_COPY,
  MILE_A_MINUTE_HATS_IMAGES,
  MILE_A_MINUTE_HATS_INSTRUCTIONS,
  MILE_A_MINUTE_HATS_INTRO,
  MILE_A_MINUTE_HATS_PATH,
  MILE_A_MINUTE_HATS_PATTERN_COPY,
  MILE_A_MINUTE_HATS_PRIMARY_BUTTON,
  MILE_A_MINUTE_HATS_TITLE,
  MILE_A_MINUTE_HATS_VIDEO,
  MILE_A_MINUTE_HATS_VIDEO_HEADING,
  mileAMinuteHatsPlaybackVideo,
} from "./mileAMinuteHats";
import {
  MILE_A_MINUTE_HATS_SIGNUP_COPY,
  MILE_A_MINUTE_HATS_SIGNUP_LOGIN_LABEL,
  mileAMinuteHatsSaveRequest,
} from "./mileAMinuteHatsProject";

const pageSource = readFileSync(resolve("src/pages/knit-ables/mile-a-minute-hats.astro"), "utf8");
const scriptSource = readFileSync(resolve("src/scripts/mile-a-minute-hats-page.ts"), "utf8");

describe("Mile-a-Minute Hats page", () => {
  it("registers an unpublished free pattern with the supplied copy", () => {
    expect(MILE_A_MINUTE_HATS_PATH).toBe("/knit-ables/mile-a-minute-hats");
    expect(MILE_A_MINUTE_HATS_TITLE).toBe("Mile-a-Minute Hats");
    expect(MILE_A_MINUTE_HATS_INTRO).toContain("simple rectangle");
    expect(MILE_A_MINUTE_HATS_PATTERN_COPY).toContain("Use any yarn, any machine.");
    expect(MILE_A_MINUTE_HATS_PRIMARY_BUTTON).toBe("Build Your Free Hat Pattern");
    expect(MILE_A_MINUTE_HATS_INSTRUCTIONS).toEqual([
      "Cast on and knit the first hat in your main yarn.",
      "Knit a few rows of scrap yarn, then knit one row of ravel cord.",
      "Cast on for the next hat while the knitting is still on the machine. Knit the next hat and repeat for as many hats as you want to make.",
      "Take the batch off the machine. Separate the hats at the ravel cord, gather the top of each hat, and sew the side seams.",
      "Embellish the top of the hat with a pompom following the suggestions in the video.",
    ]);
    expect(KNIT_ABLE_INITIAL_PUBLISH_DATES["mile-a-minute-hats"]).toBeUndefined();
    expect(pageSource).toContain("loadKnitAblePageAccess");
    expect(pageSource).toContain("KnitAblePreviewBanner");
    expect(pageSource).toContain('badge="Free Pattern"');
    expect(pageSource).toContain("hideMembershipCorner={true}");
    expect(pageSource).toContain("{MILE_A_MINUTE_HATS_PRIMARY_BUTTON}");
    expect(knitAbleCardHasFreePatternBadge(MILE_A_MINUTE_HATS_PATH)).toBe(true);

    const card = KNIT_ABLES_CARDS.find((entry) => entry.href === MILE_A_MINUTE_HATS_PATH);
    expect(card?.title).toBe(MILE_A_MINUTE_HATS_TITLE);
    expect(card?.description).toBe(MILE_A_MINUTE_HATS_CARD_COPY);
    expect(card?.image.alt).toBe(MILE_A_MINUTE_HATS_IMAGES.hero.alt);
    expect(card?.image.src).toBe("/images/knit-ables/mile-a-minute-hats/gathered-hats.webp");
    expect(pageSource).toContain("data-mile-a-minute-photo");
    expect(MILE_A_MINUTE_HATS_IMAGES.hero.alt).toBe(
      "Three finished hats with gathered crowns, in blue, gray, and multicolored yarn.",
    );
    expect(MILE_A_MINUTE_HATS_IMAGES.machine.src).toBe(
      "/images/knit-ables/mile-a-minute-hats/mile-a-minute-hats.webp",
    );
    expect(MILE_A_MINUTE_HATS_IMAGES.machine.alt).toBe(
      "Three hat rectangles in different colors hanging from a knitting machine.",
    );
  });

  it("places the video between the written steps and the Hat Builder link", () => {
    const steps = pageSource.indexOf("Knitting instructions");
    const machine = pageSource.indexOf("data-mile-a-minute-machine-photo");
    const video = pageSource.indexOf("{MILE_A_MINUTE_HATS_VIDEO_HEADING}");
    const hat = pageSource.indexOf("{MILE_A_MINUTE_HATS_HAT_BUILDER_HREF}");
    expect(MILE_A_MINUTE_HATS_VIDEO_HEADING).toBe("Watch how to knit several hats in a batch");
    expect(steps).toBeGreaterThan(-1);
    expect(machine).toBeGreaterThan(steps);
    expect(video).toBeGreaterThan(machine);
    expect(hat).toBeGreaterThan(video);
    expect(pageSource).toContain('href={MILE_A_MINUTE_HATS_HAT_BUILDER_HREF}');
    expect(pageSource).toContain("GatedVimeoEmbed");
    expect(pageSource).toContain("loadMergedVideoCatalog");
    expect(pageSource).toContain("access_level={playbackVideo.accessLevel}");
    expect(pageSource).not.toContain('access_level="public"');
    expect(pageSource).not.toContain('access_level="open"');
    expect(MILE_A_MINUTE_HATS_VIDEO.href).toBe("/videos/263");
    expect(MILE_A_MINUTE_HATS_VIDEO.accessLevel).toBe("member");
    expect(
      mileAMinuteHatsPlaybackVideo([
        {
          content_id: 263,
          slug: "mile-a-minute-hats",
          title: "Mile-a-Minute Hats",
          access_level: "public",
          vimeo_id: 151856654,
          posterUrl: "https://example.test/mile-a-minute-hats.jpg",
        },
      ]).accessLevel,
    ).toBe("public");

    const catalogVideo = findPublicCatalogVideoByContentId(
      videosPublic as Array<{ content_id?: number; slug?: string; access_level?: string; vimeo_id?: number }>,
      263,
    );
    expect(catalogVideo?.slug).toBe("mile-a-minute-hats");
    expect(catalogVideo?.access_level).toBe("member");
    expect(catalogVideo?.vimeo_id).toBe(151856654);
  });

  it("lets a free account save and asks a signed-out visitor to create an account", () => {
    expect(pageSource).toContain("Save to My Patterns");
    expect(pageSource).toContain("<PublicSignupModal />");
    expect(scriptSource).toContain("stitchGaugeDisplay: snapshot.stitchGauge");
    expect(scriptSource).toContain("rowGaugeDisplay: snapshot.rowGauge");
    expect(scriptSource).toContain("showPublicSignupModal");
    expect(scriptSource).toContain("MILE_A_MINUTE_HATS_SIGNUP_COPY");
    expect(MILE_A_MINUTE_HATS_SIGNUP_COPY).toContain("free Knit It Now account");
    expect(MILE_A_MINUTE_HATS_SIGNUP_LOGIN_LABEL).toBe("Already have an account? Log in.");
    expect(pageSource).not.toContain("data-mile-a-minute-signin");
    const freeAccount = {
      loggedIn: true,
      activePlanIds: [],
      hasSystemAccess: false,
      freeClaimsBySystem: {},
    };
    expect(canCreatePatternForSystem(freeAccount, "mile-a-minute-hats")).toBe(true);
    expect(canCreatePatternForSystem({ ...freeAccount, loggedIn: false }, "mile-a-minute-hats")).toBe(
      false,
    );
    const request = mileAMinuteHatsSaveRequest({
      size: "adult_woman",
      unit: "in",
      stitchGauge: 28,
      rowGauge: 40,
    });
    expect(request.pattern.patternType).toBe("mile-a-minute-hats");
    expect(
      getOpenPatternHrefForProject({
        pattern: request.pattern,
        customOverrides: {},
      }),
    ).toBe(MILE_A_MINUTE_HATS_PATH);
  });
});
