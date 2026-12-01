import { beforeEach, describe, expect, it, vi } from "vitest";

const featuredTipVideoContentId = vi.hoisted(() => vi.fn(async () => null as string | null));
const loadParagraphs = vi.hoisted(() => vi.fn());

vi.mock("../../../src/lib/videos/featuredTipPlayback", async () => {
  const actual = await vi.importActual<typeof import("../../../src/lib/videos/featuredTipPlayback")>(
    "../../../src/lib/videos/featuredTipPlayback",
  );
  return { ...actual, loadCurrentFeaturedTipVideoContentId: featuredTipVideoContentId };
});

vi.mock("../lib/member-auth.js", () => ({
  requireMember: vi.fn(),
}));

vi.mock("../lib/memberstack-admin.js", () => ({
  getMemberstackAdminClient: vi.fn(),
}));

vi.mock("../../../src/lib/memberAccessServer", () => ({
  evaluateMemberAccessForRecord: vi.fn(),
}));

vi.mock("../../../src/lib/videos/videoTranscriptStore", () => ({
  loadDisplayedTranscriptParagraphs: loadParagraphs,
}));

import handler from "../catalog-video-embed";
import { requireMember } from "../lib/member-auth.js";
import { getMemberstackAdminClient } from "../lib/memberstack-admin.js";
import { evaluateMemberAccessForRecord } from "../../../src/lib/memberAccessServer";

const sentence = "Pinwheel short rows make the circle.";

function makeRequest(contentId: string, init?: RequestInit) {
  return new Request(
    `https://example.com/.netlify/functions/catalog-video-embed?contentId=${encodeURIComponent(contentId)}`,
    { method: "GET", ...init },
  );
}

describe("stored member transcripts", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    featuredTipVideoContentId.mockResolvedValue(null);
    loadParagraphs.mockImplementation(async (kind: string, vimeoId: string, bundled: string[]) => {
      if (kind !== "member" || vimeoId !== "151859578") return bundled;
      return [sentence];
    });
    vi.mocked(requireMember).mockResolvedValue({
      ok: true,
      member: { id: "mem_from_jwt", email: "member@example.com" },
      mode: "verified",
    });
    vi.mocked(getMemberstackAdminClient).mockReturnValue({
      getMember: vi.fn(async () => ({ id: "mem_from_jwt", planConnections: [] })),
    } as ReturnType<typeof getMemberstackAdminClient>);
    vi.mocked(evaluateMemberAccessForRecord).mockResolvedValue({
      hasMemberAccess: false,
      viewerAccessState: "loggedInNoAccess",
      legacyPaidThroughYmd: null,
    });
  });

  it("does not return the stored transcript until membership is confirmed", async () => {
    const denied = await handler(makeRequest("658", { headers: { Authorization: "Bearer good-token" } }));
    expect(denied.status).toBe(403);
    expect(JSON.stringify(await denied.json())).not.toContain(sentence);
    expect(loadParagraphs).not.toHaveBeenCalled();

    vi.mocked(evaluateMemberAccessForRecord).mockResolvedValue({
      hasMemberAccess: true,
      viewerAccessState: "memberAccess",
      legacyPaidThroughYmd: "2026-12-01",
    });
    const allowed = await handler(makeRequest("658", { headers: { Authorization: "Bearer good-token" } }));
    expect(allowed.status).toBe(200);
    const body = await allowed.json();
    expect(body.transcript.join(" ")).toContain(sentence);
    expect(JSON.stringify(body.transcript)).not.toContain("WEBVTT");
    expect(loadParagraphs).toHaveBeenCalledTimes(1);
    expect(loadParagraphs).toHaveBeenCalledWith("member", "151859578", expect.any(Array));
  });

  it("does not put a stored member transcript on an open video", async () => {
    const res = await handler(makeRequest("2189"));
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body).not.toHaveProperty("transcript");
    expect(JSON.stringify(body)).not.toContain(sentence);
    expect(requireMember).not.toHaveBeenCalled();
    expect(loadParagraphs).not.toHaveBeenCalled();
  });
});
