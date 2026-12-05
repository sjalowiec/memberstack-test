import { readFileSync } from "node:fs";
import { describe, expect, it, vi } from "vitest";
import { LEAD_RECOGNITION_TTL_MS } from "../leads/leadRecognitionHint";
import {
  decideGettingStartedGuideAccess,
  guideSignupUnlock,
  readGettingStartedGuideMember,
  resolveGettingStartedGuideAccess,
  signedInGuideMemberCanContinue,
  signedInMemberFromAccessSnapshot,
} from "./guideLead";
import {
  GETTING_STARTED_GUIDE_TTL_MS,
  isGettingStartedGuideRecognized,
  markGettingStartedGuideRecognized,
} from "./guideLeadHint";
import { GETTING_STARTED_GUIDE_STORAGE_KEY } from "./guideLeadShared";

function memoryStorage(): Storage {
  const data = new Map<string, string>();
  return {
    get length() {
      return data.size;
    },
    clear: () => data.clear(),
    getItem: (key) => data.get(key) ?? null,
    key: (index) => [...data.keys()][index] ?? null,
    removeItem: (key) => data.delete(key),
    setItem: (key, value) => data.set(key, String(value)),
  };
}

describe("Getting Started Guide access", () => {
  it("keeps the guide behind the form until recognition or a signed-in account email", () => {
    expect(
      decideGettingStartedGuideAccess({ recognized: false, memberLoggedIn: false }),
    ).toBe("show-form");
    expect(
      decideGettingStartedGuideAccess({ recognized: true, memberLoggedIn: false }),
    ).toBe("show-guide");
    expect(
      decideGettingStartedGuideAccess({
        recognized: false,
        memberLoggedIn: true,
        memberEmail: "free@example.com",
      }),
    ).toBe("show-guide");
    expect(
      decideGettingStartedGuideAccess({
        recognized: false,
        memberLoggedIn: true,
        memberEmail: null,
      }),
    ).toBe("show-form");
    expect(signedInGuideMemberCanContinue({ loggedIn: true, email: "paid@example.com" })).toBe(
      true,
    );
    expect(signedInGuideMemberCanContinue({ loggedIn: true, email: "  " })).toBe(false);
    expect(signedInGuideMemberCanContinue({ loggedIn: false, email: "guest@example.com" })).toBe(
      false,
    );
  });

  it("treats any signed-in Memberstack state as a bypass and guests as the form", () => {
    expect(signedInMemberFromAccessSnapshot({ viewerAccessState: "memberAccess" })).toBe(true);
    expect(signedInMemberFromAccessSnapshot({ viewerAccessState: "loggedInNoAccess" })).toBe(
      true,
    );
    expect(signedInMemberFromAccessSnapshot({ viewerAccessState: "loggedOut" })).toBe(false);
    expect(signedInMemberFromAccessSnapshot(null)).toBeNull();
  });

  it("does not call ActiveCampaign when a signed-in account email bypasses the form", async () => {
    const fetchImpl = vi.fn();
    vi.stubGlobal("fetch", fetchImpl);
    const readMember = vi.fn(async () => ({
      loggedIn: true,
      email: "free@example.com",
    }));

    await expect(
      resolveGettingStartedGuideAccess({ recognized: false, readMember }),
    ).resolves.toBe("show-guide");

    expect(fetchImpl).not.toHaveBeenCalled();
    vi.unstubAllGlobals();
  });

  it("reads a free account email from getAppAndMember and does not require a paid plan", async () => {
    const fetchImpl = vi.fn();
    vi.stubGlobal("fetch", fetchImpl);

    await expect(
      readGettingStartedGuideMember({
        getMember: async () => ({
          data: {
            member: {
              id: "mem_free",
              auth: { email: " Free@Example.com " },
              planConnections: [],
            },
          },
        }),
      }),
    ).resolves.toEqual({ loggedIn: true, email: "Free@Example.com" });

    await expect(
      readGettingStartedGuideMember({
        getMember: async () => ({
          data: {
            member: {
              id: "mem_paid",
              auth: { email: "paid@example.com" },
              planConnections: [{ planId: "pln_paid", status: "ACTIVE" }],
            },
          },
        }),
      }),
    ).resolves.toEqual({ loggedIn: true, email: "paid@example.com" });

    await expect(
      readGettingStartedGuideMember({
        getMember: async () => ({
          data: { member: { id: "mem_no_email", planConnections: [] } },
        }),
      }),
    ).resolves.toEqual({ loggedIn: true, email: null });

    expect(fetchImpl).not.toHaveBeenCalled();
    vi.unstubAllGlobals();
  });

  it("does not unlock when signup fails", () => {
    expect(guideSignupUnlock({ ok: false, error: "try again" })).toEqual({
      unlock: false,
      error: "try again",
    });
    expect(guideSignupUnlock({ ok: true })).toEqual({ unlock: true });
  });

  it("remembers a successful signup for one year and not the email", () => {
    const storage = memoryStorage();
    const now = Date.parse("2026-10-28T12:00:00Z");
    expect(GETTING_STARTED_GUIDE_TTL_MS).toBe(LEAD_RECOGNITION_TTL_MS);
    expect(markGettingStartedGuideRecognized(now, storage)).toBe(true);
    expect(storage.getItem(GETTING_STARTED_GUIDE_STORAGE_KEY)).toBe(String(now));
    expect(storage.getItem(GETTING_STARTED_GUIDE_STORAGE_KEY)).not.toMatch(/@/);
    expect(isGettingStartedGuideRecognized(now + GETTING_STARTED_GUIDE_TTL_MS - 1, storage)).toBe(
      true,
    );
    expect(isGettingStartedGuideRecognized(now + GETTING_STARTED_GUIDE_TTL_MS + 1, storage)).toBe(
      false,
    );
  });

  it("does not render the guide sections outside the inert template", () => {
    const source = readFileSync(
      new URL("../../pages/getting-started-guide.astro", import.meta.url),
      "utf8",
    );
    const visible = source.replace(/<template\b[\s\S]*?<\/template>/g, "");
    expect(source).toContain("Identify your machine");
    expect(source).toContain("Do you have your machine’s manual?");
    expect(source).toContain("Check your sponge bar");
    expect(source).toContain("Choose a suitable yarn");
    expect(source).toContain("Knit Your First Practice Swatch");
    expect(source).toContain("Get Personal Help");
    const step5 = source.indexOf("Knit Your First Practice Swatch");
    const workshop = source.indexOf("Get comfortable with the basics");
    const step6 = source.indexOf("Get Personal Help");
    const thumbnail = source.indexOf('src="/images/courses/beginner.webp"');
    expect(thumbnail).toBeGreaterThan(step5);
    expect(thumbnail).toBeLessThan(workshop);
    expect(workshop).toBeGreaterThan(step5);
    expect(workshop).toBeLessThan(step6);
    expect(source.match(/src="\/images\/courses\/beginner\.webp"/g)).toHaveLength(1);
    expect(source).toContain('alt="Beginner Workshop"');
    expect(source.match(/Get comfortable with the basics/g)).toHaveLength(1);
    expect(source).toContain(
      "Join Knit It Now for access to the Beginner Workshop, with demonstrations to help you thread your machine, get started knitting, and practice the basics at your own pace.",
    );
    expect(source).toContain(
      '<a class="kbm-btn kbm-btn-primary" href="/courses/33">Explore the Beginner Workshop</a>',
    );
    expect(source).toContain(
      '<p class="gsg-invite__access">Beginner Workshop included with membership</p>',
    );
    expect(source).not.toContain("Members only");
    expect(source).not.toContain('href="/courses/33?');
    expect(source).toContain('class="gsg-step__badge">1</span>');
    expect(source).toContain('class="gsg-step__badge">5</span>');
    expect(source).toContain('class="gsg-step__badge">6</span>');
    expect(source).not.toContain('gsg-step__badge">7</span>');
    expect(visible).not.toContain("Identify your machine");
    expect(visible).not.toContain("Do you have your machine’s manual?");
    expect(visible).not.toContain("Check your sponge bar");
    expect(visible).not.toContain("Get Personal Help");
    expect(visible).not.toContain("Get comfortable with the basics");
    expect(visible).not.toContain("/images/courses/beginner.webp");
    expect(visible).not.toContain("Explore the Beginner Workshop");
    expect(source).toContain(
      '<a href="/reference/machine-brands" target="_blank" rel="noopener noreferrer">',
    );
    expect(source).toContain(
      '<a href="https://mkmanuals.com" target="_blank" rel="noopener noreferrer">',
    );
    expect(visible).toContain("Enter your first name and email to open the Getting Started Guide");
    expect(visible).toContain("helpful follow-up emails from Knit It Now");
    expect(source).toContain("data-gsg-gate hidden");
  });
});
