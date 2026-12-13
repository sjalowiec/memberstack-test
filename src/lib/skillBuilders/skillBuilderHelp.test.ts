import { describe, expect, it } from "vitest";

import {
  absoluteSkillBuilderHelpUrl,
  appendSkillBuilderHelpDetails,
  catalogSkillBuilderHelpTarget,
  cmsSkillBuilderHelpTarget,
  skillBuilderHelpIdentityKey,
  skillBuilderHelpMessage,
  skillBuilderHelpNoticeKey,
  skillBuilderHelpPagePath,
  skillBuilderHelpSubject,
  SKILL_BUILDER_HELP_SOURCE,
  SKILL_BUILDER_HELP_STORE,
} from "./skillBuilderHelp";
import { SKILL_BUILDER_REACTION_BLOB_STORE } from "./skillBuilderReactionsAggregate";

describe("skill builder help messages", () => {
  it("uses the contact-message subject, source, and a direct practice URL", () => {
    const target = catalogSkillBuilderHelpTarget("skill-builder-round-neckline-shaped-shoulders");
    expect(target?.title).toBe("Round Neckline with Shaped Shoulders");
    expect(skillBuilderHelpSubject(target?.title || "")).toBe(
      "Skill Builder Help - Round Neckline with Shaped Shoulders",
    );
    expect(SKILL_BUILDER_HELP_SOURCE).toBe("Skill Builder");
    const path = skillBuilderHelpPagePath(
      target?.path || "",
      "/learn/skill-builders/round-necklines-shaped-shoulders/shallow-back?preview=1",
    );
    expect(absoluteSkillBuilderHelpUrl("https://kin-dev.netlify.app", path)).toBe(
      "https://kin-dev.netlify.app/learn/skill-builders/round-necklines-shaped-shoulders/shallow-back",
    );
  });

  it("keeps help notices out of the reaction totals store", () => {
    expect(SKILL_BUILDER_HELP_STORE).not.toBe(SKILL_BUILDER_REACTION_BLOB_STORE);
    expect(skillBuilderHelpNoticeKey("skill-builder-short-rows", skillBuilderHelpIdentityKey({
      memberId: "mem_abc",
    }))).toMatch(/^notices\//);
  });

  it("resolves Watson-created Skill Builders by reaction id", () => {
    expect(
      cmsSkillBuilderHelpTarget({
        reactionId: "skill-builder-cms-123",
        title: "Mock Ribbing",
        slug: "mock-ribbing",
      }),
    ).toEqual({
      id: "skill-builder-cms-123",
      title: "Mock Ribbing",
      path: "/learn/skill-builders/mock-ribbing",
    });
  });

  it("appends details onto the original message", () => {
    const original = skillBuilderHelpMessage({
      name: "Test Knitter",
      email: "tester@example.com",
      title: "Short Rows",
      pageUrl: "https://kin-dev.netlify.app/learn/skill-builders/short-rows",
      dateLabel: "Saturday, December 13, 2026 at 10:00 AM PT",
      identityLabel: "Verified Memberstack session. The member id was not taken from the page.",
    });
    const appended = appendSkillBuilderHelpDetails(original, "The wrap confused me.", "later");
    expect(appended.ok).toBe(true);
    if (appended.ok) {
      expect(appended.message).toContain("No additional details yet.");
      expect(appended.message).toContain("Additional details (later):");
      expect(appended.message).toContain("The wrap confused me.");
    }
  });
});
