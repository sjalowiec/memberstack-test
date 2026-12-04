import { describe, expect, it, vi } from "vitest";
import {
  isIsolatedDevPublishedHandWarmerRequest,
  loadKnitAblePageAccess,
} from "./pageAccess";

const PREVIEW = "https://deploy-preview-247--kin-dev.netlify.app";

function request(host: string) {
  return {
    headers: {
      get(name: string) {
        if (name === "x-forwarded-host") return host;
        return null;
      },
    },
  };
}

function cookies() {
  return { get: () => undefined };
}

describe("isolated kin-dev published hand warmer test", () => {
  it("serves the page from the deploy preview URL even when the request host is the primary site", () => {
    expect(
      isIsolatedDevPublishedHandWarmerRequest({
        path: "/knit-ables/quick-hand-warmers",
        url: new URL("https://kin-dev.netlify.app/knit-ables/quick-hand-warmers"),
        request: request("kin-dev.netlify.app"),
        env: { DEPLOY_PRIME_URL: PREVIEW },
      }),
    ).toBe(true);
  });

  it("keeps the real kin-dev draft and production unpublished", () => {
    const path = "/knit-ables/quick-hand-warmers";
    expect(
      isIsolatedDevPublishedHandWarmerRequest({
        path,
        url: new URL("https://kin-dev.netlify.app/knit-ables/quick-hand-warmers"),
        request: request("kin-dev.netlify.app"),
        env: { DEPLOY_PRIME_URL: "https://kin-dev.netlify.app", CONTEXT: "production" },
      }),
    ).toBe(false);
    expect(
      isIsolatedDevPublishedHandWarmerRequest({
        path,
        url: new URL("https://knititnow.com/knit-ables/quick-hand-warmers"),
        request: request("knititnow.com"),
        env: { DEPLOY_PRIME_URL: PREVIEW },
      }),
    ).toBe(false);
    expect(
      isIsolatedDevPublishedHandWarmerRequest({
        path: "/knit-ables/puppy-love-mittens",
        url: new URL(`${PREVIEW}/knit-ables/puppy-love-mittens`),
        request: request("deploy-preview-247--kin-dev.netlify.app"),
        env: { DEPLOY_PRIME_URL: PREVIEW },
      }),
    ).toBe(false);
  });

  it("does not read or change the schedule when the isolated test matches", async () => {
    const queryFn = vi.fn(async () => {
      throw new Error("schedule should stay untouched");
    });
    const access = await loadKnitAblePageAccess({
      path: "/knit-ables/quick-hand-warmers",
      url: new URL("https://kin-dev.netlify.app/knit-ables/quick-hand-warmers"),
      cookies: cookies(),
      request: request("kin-dev.netlify.app"),
      env: { DEPLOY_PRIME_URL: PREVIEW },
      queryFn,
    });
    expect(queryFn).not.toHaveBeenCalled();
    expect(access).toMatchObject({
      visible: true,
      preview: false,
      status: "published",
      httpStatus: 200,
    });
  });

  it("still hides the draft on the real kin-dev host when the schedule has no date", async () => {
    const access = await loadKnitAblePageAccess({
      path: "/knit-ables/quick-hand-warmers",
      url: new URL("https://kin-dev.netlify.app/knit-ables/quick-hand-warmers"),
      cookies: cookies(),
      request: request("kin-dev.netlify.app"),
      env: { DEPLOY_PRIME_URL: "https://kin-dev.netlify.app", CONTEXT: "production" },
      queryFn: async () => [],
    });
    expect(access.visible).toBe(false);
    expect(access.httpStatus).toBe(404);
  });
});
