import { describe, expect, it } from "vitest";

import {
  isKinDevSkillBuilderDebugHost,
  membershipCookieOnRequest,
  skillBuilderDebugRequested,
  skillBuilderSalesPageReason,
} from "./lessonDebug";

const JWT = "eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiJtZW1fc3VlIn0.signature-value";

describe("Skill Builder debug panel", () => {
  it("opens only on the DEV host with ?debug=1", () => {
    expect(isKinDevSkillBuilderDebugHost("kin-dev.netlify.app")).toBe(true);
    expect(isKinDevSkillBuilderDebugHost("deploy-preview--kin-dev.netlify.app")).toBe(true);
    expect(isKinDevSkillBuilderDebugHost("knititnow.com")).toBe(false);
    expect(isKinDevSkillBuilderDebugHost("www.knititnow.com")).toBe(false);
    expect(
      skillBuilderDebugRequested(new URL("https://kin-dev.netlify.app/learn/skill-builders/mock-ribbing?debug=1")),
    ).toBe(true);
    expect(
      skillBuilderDebugRequested(new URL("https://kin-dev.netlify.app/learn/skill-builders/mock-ribbing")),
    ).toBe(false);
    expect(
      skillBuilderDebugRequested(new URL("https://knititnow.com/learn/skill-builders/mock-ribbing?debug=1")),
    ).toBe(false);
  });

  it("reports a cookie without returning its value", () => {
    expect(membershipCookieOnRequest(null)).toBe(false);
    expect(membershipCookieOnRequest(`_ms_cookie=${encodeURIComponent(JWT)}`)).toBe(true);
    expect(membershipCookieOnRequest("_ms_cookie=mem_not_a_jwt")).toBe(false);
  });

  it("explains why the sales page is showing", () => {
    expect(
      skillBuilderSalesPageReason({
        lessonIncluded: false,
        staffPreview: false,
        cookieOnRequest: false,
        verification: "Session was not verified.",
      }),
    ).toBe("Sales page because this request had no membership cookie.");
    expect(
      skillBuilderSalesPageReason({
        lessonIncluded: false,
        staffPreview: false,
        cookieOnRequest: true,
        verification: "Session verified. No active membership.",
      }),
    ).toContain("No active membership");
    expect(
      skillBuilderSalesPageReason({
        lessonIncluded: true,
        staffPreview: false,
        cookieOnRequest: true,
        verification: "Active membership verified.",
      }),
    ).toContain("includes the lesson");
  });
});
