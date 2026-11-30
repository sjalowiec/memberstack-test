import { beforeEach, describe, expect, it, vi } from "vitest";

const requireAdminForRequest = vi.hoisted(() => vi.fn());
const updateKnitAblePublishDate = vi.hoisted(() => vi.fn());
const updateEverydayEmailTracking = vi.hoisted(() => vi.fn());
const setEverydayHomepageFeature = vi.hoisted(() => vi.fn());

vi.mock("../../../../lib/admin/requireAdminRequest", async (importOriginal) => {
  const actual = await importOriginal<typeof import("../../../../lib/admin/requireAdminRequest")>();
  return { ...actual, requireAdminForRequest };
});

vi.mock("../../../../lib/knit-ables/scheduleStore", () => ({
  updateKnitAblePublishDate,
}));

vi.mock("../../../../lib/knit-ables/everydayStore", () => ({
  updateEverydayEmailTracking,
  setEverydayHomepageFeature,
}));

import { PATCH } from "./knit-ables/[slug]";
import { POST } from "./knit-ables/featured";

const cookies = { get: () => undefined };
const admin = {
  ok: true as const,
  member: { id: "mem_admin", email: "sue@knititnow.com" },
  mode: "verified" as const,
};

describe("Everyday Admin Knit-able API", () => {
  beforeEach(() => {
    requireAdminForRequest.mockReset();
    updateKnitAblePublishDate.mockReset();
    updateEverydayEmailTracking.mockReset();
    setEverydayHomepageFeature.mockReset();
  });

  it("rejects a signed-out publish change", async () => {
    requireAdminForRequest.mockResolvedValue({ ok: false, status: 401, error: "Sign in required." });
    const response = await PATCH({
      request: new Request("https://kin-dev.netlify.app/api/admin/everyday/knit-ables/puppy-love-mittens", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ publishDate: "2026-11-01" }),
      }),
      cookies,
      params: { slug: "puppy-love-mittens" },
    } as never);
    expect(response.status).toBe(401);
    expect(updateKnitAblePublishDate).not.toHaveBeenCalled();
  });

  it("saves a publish date through the existing schedule store", async () => {
    requireAdminForRequest.mockResolvedValue(admin);
    updateKnitAblePublishDate.mockResolvedValue({
      ok: true,
      value: {
        slug: "puppy-love-mittens",
        title: "Puppy Love Mittens",
        path: "/knit-ables/puppy-love-mittens",
        publishDate: "2026-11-01",
        status: "published",
        statusLabel: "Published",
        previewPath: "/knit-ables/puppy-love-mittens?preview=1",
        message: "Saved. Puppy Love Mittens is published.",
      },
    });
    const response = await PATCH({
      request: new Request("https://kin-dev.netlify.app/api/admin/everyday/knit-ables/puppy-love-mittens", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ publishDate: "2026-11-01" }),
      }),
      cookies,
      params: { slug: "puppy-love-mittens" },
    } as never);
    expect(response.status).toBe(200);
    const body = await response.json();
    expect(body.knitAble.previewPath).toBe("/knit-ables/puppy-love-mittens?preview=1");
    expect(updateKnitAblePublishDate).toHaveBeenCalledWith("puppy-love-mittens", "2026-11-01");
    expect(updateEverydayEmailTracking).not.toHaveBeenCalled();
  });

  it("saves the manual email record separately from the publish date", async () => {
    requireAdminForRequest.mockResolvedValue(admin);
    updateEverydayEmailTracking.mockResolvedValue({
      ok: true,
      value: {
        slug: "puppy-love-mittens",
        emailSendDate: null,
        emailCampaignUrl: null,
        emailSendDateLabel: "No send date recorded.",
        campaignHref: null,
      },
    });
    const response = await PATCH({
      request: new Request("https://kin-dev.netlify.app/api/admin/everyday/knit-ables/puppy-love-mittens", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ emailSendDate: null, emailCampaignUrl: null }),
      }),
      cookies,
      params: { slug: "puppy-love-mittens" },
    } as never);
    expect(response.status).toBe(200);
    const body = await response.json();
    expect(body.email.emailSendDateLabel).toBe("No send date recorded.");
    expect(updateEverydayEmailTracking).toHaveBeenCalledWith("puppy-love-mittens", null, null);
    expect(updateKnitAblePublishDate).not.toHaveBeenCalled();
  });

  it("features a Knit-able for an admin and refuses a signed-out request", async () => {
    requireAdminForRequest.mockResolvedValue({ ok: false, status: 401, error: "Sign in required." });
    const denied = await POST({
      request: new Request("https://kin-dev.netlify.app/api/admin/everyday/knit-ables/featured", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ slug: "puppy-love-mittens" }),
      }),
      cookies,
    } as never);
    expect(denied.status).toBe(401);
    expect(setEverydayHomepageFeature).not.toHaveBeenCalled();

    requireAdminForRequest.mockResolvedValue(admin);
    setEverydayHomepageFeature.mockResolvedValue({
      ok: true,
      value: { slug: "puppy-love-mittens", title: "Puppy Love Mittens", source: "saved" },
    });
    const saved = await POST({
      request: new Request("https://kin-dev.netlify.app/api/admin/everyday/knit-ables/featured", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ slug: "puppy-love-mittens" }),
      }),
      cookies,
    } as never);
    expect(saved.status).toBe(200);
    expect(setEverydayHomepageFeature).toHaveBeenCalledWith("puppy-love-mittens");
  });
});
