import { beforeEach, describe, expect, it, vi } from "vitest";

import memberCatalogTranscripts from "../../../../data/transcripts/generated/member.json";
import videos from "../../../../data/videos-public.json";

const requireAdminForRequest = vi.hoisted(() => vi.fn());
const loadParagraphs = vi.hoisted(() => vi.fn());

vi.mock("../../../../lib/admin/requireAdminRequest", async (importOriginal) => {
  const actual = await importOriginal<typeof import("../../../../lib/admin/requireAdminRequest")>();
  return { ...actual, requireAdminForRequest };
});

vi.mock("../../../../lib/videos/videoTranscriptStore", () => ({
  loadDisplayedTranscriptParagraphs: loadParagraphs,
}));

import { GET as videoStatus } from "./status";

const cookies = { get: () => undefined };

describe("video admin transcript status", () => {
  beforeEach(() => {
    requireAdminForRequest.mockReset();
    requireAdminForRequest.mockResolvedValue({
      ok: true,
      member: { id: "mem_admin", email: "sue@example.com" },
      mode: "verified",
    });
    loadParagraphs.mockImplementation(async (_kind: string, _vimeoId: string, bundled: string[]) => bundled);
  });

  it("reports video 658 live in the catalog without reading a transcript body", async () => {
    loadParagraphs.mockResolvedValue([]);
    const response = await videoStatus({
      request: new Request("https://kin-dev.netlify.app/api/admin/videos/status?content_id=658"),
      cookies,
      url: new URL("https://kin-dev.netlify.app/api/admin/videos/status?content_id=658"),
    } as never);
    expect(response.status).toBe(200);
    const body = await response.json();
    expect(body).toMatchObject({ ok: true, contentId: "658", record: "live", live: true, transcriptLive: false });
    expect(JSON.stringify(body)).not.toContain("WEBVTT");
    expect(loadParagraphs).toHaveBeenCalledTimes(1);
    expect(loadParagraphs).toHaveBeenCalledWith("member", "151859578", expect.any(Array));
  });

  it("reports transcriptLive only when stored paragraphs are available to the right audience", async () => {
    const withTranscript = (videos as Array<{ content_id?: unknown; vimeo_id?: unknown; access_level?: unknown; status?: unknown }>).find(
      (video) => {
        const id = String(video.vimeo_id ?? "");
        return memberCatalogTranscripts.records.some((record) => record.vimeoId === id && record.paragraphs.length > 0);
      },
    );
    expect(withTranscript?.content_id).toBeTruthy();
    const response = await videoStatus({
      request: new Request(
        `https://kin-dev.netlify.app/api/admin/videos/status?content_id=${withTranscript!.content_id}`,
      ),
      cookies,
      url: new URL(
        `https://kin-dev.netlify.app/api/admin/videos/status?content_id=${withTranscript!.content_id}`,
      ),
    } as never);
    const body = await response.json();
    expect(body.transcriptLive).toBe(true);

    loadParagraphs.mockImplementation(async (kind: string, vimeoId: string, bundled: string[]) => {
      if (kind !== "member" || vimeoId !== "151859578") return bundled;
      return ["Pinwheel short rows make the circle."];
    });
    const stored = await videoStatus({
      request: new Request("https://kin-dev.netlify.app/api/admin/videos/status?content_id=658"),
      cookies,
      url: new URL("https://kin-dev.netlify.app/api/admin/videos/status?content_id=658"),
    } as never);
    expect((await stored.json()).transcriptLive).toBe(true);

    loadParagraphs.mockImplementation(async (kind: string, vimeoId: string, bundled: string[]) => {
      if (kind === "member" && vimeoId === "151859578") return [];
      if (kind === "public" && vimeoId === "151859578") {
        return ["This public copy must not make a member video live."];
      }
      return bundled;
    });
    const wrongAudience = await videoStatus({
      request: new Request("https://kin-dev.netlify.app/api/admin/videos/status?content_id=658"),
      cookies,
      url: new URL("https://kin-dev.netlify.app/api/admin/videos/status?content_id=658"),
    } as never);
    const wrongBody = await wrongAudience.json();
    expect(wrongBody.transcriptLive).toBe(false);
    expect(JSON.stringify(wrongBody)).not.toContain("This public copy must not make a member video live.");
    expect(loadParagraphs).toHaveBeenLastCalledWith("member", "151859578", expect.any(Array));
  });
});
