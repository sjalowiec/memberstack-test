import { describe, expect, it } from "vitest";
import { MEMBERSHIPS } from "../../config/memberships";
import { getViewerAccessState, hasMemberAccess } from "../memberAccess";
import {
  quickHandWarmerBuilderAllowed,
  quickHandWarmerPageVisibility,
} from "./quickHandWarmersAccount";

const PAID = MEMBERSHIPS.membership.memberstackPlanId;

function member(id: string, planId?: string) {
  return {
    data: {
      id,
      planConnections: planId
        ? [{ planId, status: "ACTIVE", active: true }]
        : [],
    },
  };
}

describe("Quick Hand Warmers account access", () => {
  it("lets a free account and a paid member use the builder", () => {
    const free = member("mem_free");
    const paid = member("mem_paid", PAID);

    expect(hasMemberAccess(free)).toBe(false);
    expect(getViewerAccessState(free)).toBe("loggedInNoAccess");
    expect(quickHandWarmerBuilderAllowed(free)).toBe(true);

    expect(hasMemberAccess(paid)).toBe(true);
    expect(getViewerAccessState(paid)).toBe("memberAccess");
    expect(quickHandWarmerBuilderAllowed(paid)).toBe(true);
  });

  it("asks a signed-out visitor to sign in", () => {
    expect(quickHandWarmerBuilderAllowed(null)).toBe(false);
    expect(quickHandWarmerBuilderAllowed({ data: null })).toBe(false);
    expect(quickHandWarmerBuilderAllowed({ data: { planConnections: [] } })).toBe(false);
  });

  it("keeps an unpublished page hidden unless this is a localhost dev check", () => {
    expect(
      quickHandWarmerPageVisibility({
        dev: false,
        localhost: false,
        accountCheck: "published",
        visible: false,
        preview: false,
      }),
    ).toEqual({ visible: false, preview: false });
    expect(
      quickHandWarmerPageVisibility({
        dev: true,
        localhost: false,
        accountCheck: "published",
        visible: false,
        preview: false,
      }),
    ).toEqual({ visible: false, preview: false });
    expect(
      quickHandWarmerPageVisibility({
        dev: true,
        localhost: true,
        accountCheck: "published",
        visible: false,
        preview: false,
      }),
    ).toEqual({ visible: true, preview: false });
    expect(
      quickHandWarmerPageVisibility({
        dev: false,
        localhost: true,
        accountCheck: null,
        visible: true,
        preview: true,
      }),
    ).toEqual({ visible: true, preview: true });
  });
});
