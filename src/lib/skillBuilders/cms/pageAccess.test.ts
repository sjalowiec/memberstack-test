import { describe, expect, it, vi } from "vitest";

import type { EvaluatedMemberAccess } from "../../memberAccessServer";
import {
  applySkillBuilderPageCacheHeaders,
  decideSkillBuilderLessonDelivery,
  loadSkillBuilderLessonAccess,
} from "./pageAccess";

function evaluated(overrides: Partial<EvaluatedMemberAccess> = {}): EvaluatedMemberAccess {
  return {
    hasMemberAccess: false,
    viewerAccessState: "loggedInNoAccess",
    legacyPaidThroughYmd: null,
    complimentaryThroughYmd: null,
    legacyLookupFailed: false,
    ...overrides,
  };
}

describe("Skill Builder lesson delivery", () => {
  it("gives the lesson to verified members and staff preview only", () => {
    expect(decideSkillBuilderLessonDelivery({ staffPreview: false, hasMemberAccess: false })).toBe(
      "preview",
    );
    expect(decideSkillBuilderLessonDelivery({ staffPreview: false, hasMemberAccess: true })).toBe(
      "lesson",
    );
    expect(decideSkillBuilderLessonDelivery({ staffPreview: true, hasMemberAccess: false })).toBe(
      "lesson",
    );
  });

  it("keeps the personalized page out of shared caches", () => {
    const headers = new Headers();
    applySkillBuilderPageCacheHeaders(headers);
    expect(headers.get("Cache-Control")).toBe("private, no-store");
    expect(headers.get("CDN-Cache-Control")).toBe("no-store");
    expect(headers.get("Netlify-CDN-Cache-Control")).toBe("no-store");
  });

  it("withholds the lesson when membership is missing, unconfirmed, or only a dev bypass", async () => {
    const request = new Request("https://kin-dev.netlify.app/learn/skill-builders/mock-ribbing");

    await expect(
      loadSkillBuilderLessonAccess(
        { request },
        {
          verify: async () => ({ ok: false, status: 401, error: "Sign in required." }),
          loadRecord: async () => {
            throw new Error("should not look up a signed-out visitor");
          },
          evaluate: async () => evaluated({ hasMemberAccess: true }),
        },
      ),
    ).resolves.toEqual({ signedIn: false, hasMemberAccess: false, unconfirmed: false });

    await expect(
      loadSkillBuilderLessonAccess(
        { request },
        {
          verify: async () => ({
            ok: true,
            mode: "dev",
            member: { id: "dev", email: null },
          }),
          loadRecord: async () => ({ id: "dev" }),
          evaluate: async () => evaluated({ hasMemberAccess: true }),
        },
      ),
    ).resolves.toEqual({ signedIn: false, hasMemberAccess: false, unconfirmed: false });

    await expect(
      loadSkillBuilderLessonAccess(
        { request },
        {
          verify: async () => ({
            ok: true,
            mode: "verified",
            member: { id: "mem_sb_1", email: "member@example.com" },
          }),
          loadRecord: async () => {
            throw new Error("lookup failed");
          },
          evaluate: async () => evaluated({ hasMemberAccess: true }),
        },
      ),
    ).resolves.toEqual({ signedIn: true, hasMemberAccess: false, unconfirmed: true });

    await expect(
      loadSkillBuilderLessonAccess(
        { request },
        {
          verify: async () => ({
            ok: true,
            mode: "verified",
            member: { id: "mem_sb_1", email: "member@example.com" },
          }),
          loadRecord: async () => ({ id: "mem_sb_1" }),
          evaluate: async () => evaluated({ legacyLookupFailed: true }),
        },
      ),
    ).resolves.toEqual({ signedIn: true, hasMemberAccess: false, unconfirmed: true });

    await expect(
      loadSkillBuilderLessonAccess(
        { request },
        {
          verify: async () => ({
            ok: true,
            mode: "verified",
            member: { id: "mem_sb_1", email: "member@example.com" },
          }),
          loadRecord: async () => ({ id: "mem_sb_1" }),
          evaluate: async () =>
            evaluated({ hasMemberAccess: true, viewerAccessState: "memberAccess" }),
        },
      ),
    ).resolves.toEqual({ signedIn: true, hasMemberAccess: true, unconfirmed: false });
  });

  it("does not treat a thrown verifier as member access", async () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => undefined);
    const access = await loadSkillBuilderLessonAccess(
      { request: new Request("https://kin-dev.netlify.app/learn/skill-builders/mock-ribbing") },
      {
        verify: async () => {
          throw new Error("memberstack down");
        },
        loadRecord: async () => ({ id: "mem_sb_1" }),
        evaluate: async () => evaluated({ hasMemberAccess: true }),
      },
    );
    expect(access).toEqual({ signedIn: false, hasMemberAccess: false, unconfirmed: false });
    error.mockRestore();
  });
});
