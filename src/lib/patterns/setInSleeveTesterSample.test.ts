import { afterEach, describe, expect, it, vi } from "vitest";
import { buildSleevelessFinishingPrintListHtml } from "./sleevelessPatternFinishingHtml";
import { sleevelessFinishingFromPattern } from "./sleevelessPatternFinishing";
import { buildSleevelessScreenBasicsSummaryDlHtml } from "./sleevelessPrintBasicsSummaryHtml";
import { validatePatternBuilderRequired } from "./patternBuilderValidation";
import { mergedPatternForDisplayFromSources } from "./sleevelessPatternBuilderMerge";
import {
  generateSetInSleevePattern,
  SET_IN_RIGHT_BACK_REVERSE_TITLE,
} from "./setInSleevePatternOutput";
import {
  buildSetInSleeveTesterSampleDraft,
  buildSetInSleeveTesterSampleGeneratorInput,
  SET_IN_SLEEVE_TESTER_SAMPLE_PATH,
} from "./setInSleeveTesterSample";
import {
  clearSetInSleeveTesterSampleLock,
  engageSetInSleeveTesterSampleLock,
} from "./setInSleeveTesterSampleLock";
import { isSetInSleeveTesterSamplePath } from "./setInSleeveTesterSamplePath";
import { clearCurrentPattern, getCurrentPattern, getPatternData, saveCurrentPattern } from "./patternStorage";
import { resolvePatternMembershipGateDecision } from "./patternMembershipPageGate";
import { invalidateSleevelessUserAccessCache } from "./sleevelessPatternSystemAccessClient";

afterEach(() => {
  clearSetInSleeveTesterSampleLock();
  vi.unstubAllGlobals();
});

describe("Women's 6X set-in sleeve tester sample", () => {
  it("accepts only the fixed sample path", () => {
    expect(isSetInSleeveTesterSamplePath(SET_IN_SLEEVE_TESTER_SAMPLE_PATH)).toBe(true);
    expect(isSetInSleeveTesterSamplePath(`${SET_IN_SLEEVE_TESTER_SAMPLE_PATH}/`)).toBe(true);
    expect(isSetInSleeveTesterSamplePath("/patterns/set-in-sleeve/pattern/")).toBe(false);
    expect(isSetInSleeveTesterSamplePath("/patterns/set-in-sleeve/builder")).toBe(false);
    expect(isSetInSleeveTesterSamplePath("/patterns/set-in-sleeve/sample/other")).toBe(false);
  });

  it("uses the DEV 6X cardigan inputs and generates both back halves", () => {
    const input = buildSetInSleeveTesterSampleGeneratorInput();
    const style = input.style as Record<string, unknown>;
    const fit = input.fit as Record<string, unknown>;
    const gauge = input.yarnGaugeMachine as Record<string, unknown>;
    expect(style.garmentStyle).toBe("cardigan");
    expect(style.centerSeams).toBe(true);
    expect(style.neckline).toBe("round");
    expect(style.bodyShape).toBe("straight");
    expect(style.sleeveLength).toBe("long");
    expect(fit.sizingChart).toBe("plus");
    expect(fit.easeChoice).toBe("standard");
    expect(gauge.gaugeStitchesPerInch).toBe(5);
    expect(gauge.gaugeRowsPerInch).toBe(7);
    expect(gauge.availableNeedles).toBe(200);

    const result = generateSetInSleevePattern(input);
    const text = [...result.displayRows, ...result.overviewRows]
      .map((row) => (row.kind === "block" ? (row.paragraphs ?? []).join(" ") : row.title ?? ""))
      .join("\n");
    expect(result.centerSeams?.applied).toBe(true);
    expect(result.centerSeams?.splitBack).toBe(true);
    expect(result.centerSeams?.splitFront).toBe(false);
    expect(text.indexOf("LEFT BACK")).toBeGreaterThan(-1);
    expect(text.indexOf("LEFT BACK")).toBeLessThan(text.indexOf(SET_IN_RIGHT_BACK_REVERSE_TITLE));
    expect(text).toContain("The right back uses the same stitch counts and row numbers as the left back.");
    expect(text).toContain("Swap Left and Right.");
    const finishing = sleevelessFinishingFromPattern(input, result.debug);
    const html = buildSleevelessFinishingPrintListHtml(finishing);
    expect(html).toContain("center-back seam");
    expect(html).not.toContain("center-front seam");
  });

  it("shows Women's 6X, cardigan, the 4-inch gauge, and the center-back seam", () => {
    const draft = buildSetInSleeveTesterSampleDraft();
    const merged = mergedPatternForDisplayFromSources(
      draft.record as unknown as Record<string, unknown>,
      draft.builderData,
    );
    const html = buildSleevelessScreenBasicsSummaryDlHtml(merged, draft.builderData);
    expect(html).toContain("Women's");
    expect(html).toContain("Chart size 6X");
    expect(html).toContain("Cardigan");
    expect(html).toContain('20 sts / 28 rows over 4"');
    expect(html).toContain("Center back seam");
    expect(html).toContain("On");
    expect(validatePatternBuilderRequired(merged).ok).toBe(true);
  });

  it("keeps a signed-out visitor on this preset and does not write their draft", () => {
    const store = new Map<string, string>();
    store.set("kbm_current_pattern", JSON.stringify({ id: "visitor-draft", style: { garmentStyle: "pullover" } }));
    viLikeLocalStorage(store);
    engageSetInSleeveTesterSampleLock(buildSetInSleeveTesterSampleDraft());
    expect(getCurrentPattern().patternProject?.title).toBe("Women's 6X set-in sleeve cardigan");
    expect((getCurrentPattern().style as { centerSeams?: boolean }).centerSeams).toBe(true);
    expect(getPatternData().yarnGaugeMachine).toMatchObject({
      gaugeStitchesPerInch: 5,
      gaugeRowsPerInch: 7,
    });
    saveCurrentPattern({ style: { centerSeams: false, garmentStyle: "pullover" } });
    expect((getCurrentPattern().style as { centerSeams?: boolean }).centerSeams).toBe(true);
    expect(store.get("kbm_current_pattern")).toContain("visitor-draft");
  });

  it("does not create or replace a working draft before the sample lock is filled", () => {
    const store = new Map<string, string>();
    store.set("kbm_current_pattern", JSON.stringify({ id: "visitor-draft", style: { garmentStyle: "pullover" } }));
    store.set("patternBuilderData", JSON.stringify({ style: { garmentStyle: "pullover" } }));
    viLikeLocalStorage(store);
    vi.stubGlobal("window", {
      location: { pathname: SET_IN_SLEEVE_TESTER_SAMPLE_PATH, search: "?gauge=9" },
    });
    clearSetInSleeveTesterSampleLock();
    expect(getCurrentPattern().id).toBe("set-in-sleeve-tester-sample-womens-6x-cardigan");
    saveCurrentPattern({ style: { garmentStyle: "pullover", centerSeams: false } });
    clearCurrentPattern();
    expect(store.get("kbm_current_pattern")).toContain("visitor-draft");
    expect(store.get("patternBuilderData")).toContain("pullover");
  });

  it("opens the sample without membership and leaves the builder locked", async () => {
    const signedOut = {
      getCurrentMember: async () => ({ data: null }),
      getAppAndMember: async () => ({ data: { app: {}, member: null } }),
    };
    vi.stubGlobal("window", {
      location: { hostname: "kin-dev.netlify.app", pathname: SET_IN_SLEEVE_TESTER_SAMPLE_PATH, search: "" },
      $memberstackDom: signedOut,
    });
    invalidateSleevelessUserAccessCache();
    await expect(resolvePatternMembershipGateDecision()).resolves.toMatchObject({ state: "sample" });

    vi.stubGlobal("window", {
      location: { hostname: "knititnow.com", pathname: SET_IN_SLEEVE_TESTER_SAMPLE_PATH, search: "?gauge=9" },
      $memberstackDom: signedOut,
    });
    invalidateSleevelessUserAccessCache();
    await expect(resolvePatternMembershipGateDecision()).resolves.toMatchObject({ state: "sample" });

    vi.stubGlobal("window", {
      location: { hostname: "kin-dev.netlify.app", pathname: "/patterns/set-in-sleeve/builder", search: "" },
      $memberstackDom: signedOut,
    });
    invalidateSleevelessUserAccessCache();
    await expect(resolvePatternMembershipGateDecision()).resolves.toMatchObject({ state: "locked" });
    vi.unstubAllGlobals();
  });
});

function viLikeLocalStorage(store: Map<string, string>): void {
  vi.stubGlobal("localStorage", {
    getItem: (key: string) => store.get(key) ?? null,
    setItem: (key: string, value: string) => {
      store.set(key, value);
    },
    removeItem: (key: string) => {
      store.delete(key);
    },
  });
}
