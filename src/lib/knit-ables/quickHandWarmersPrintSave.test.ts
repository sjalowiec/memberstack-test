import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { decideKnitAbleVisibility } from "./pageAccess";
import { handWarmerPrintFactLines } from "./quickHandWarmersPrint";
import {
  QUICK_HAND_WARMERS_SIGNUP_COPY,
  QUICK_HAND_WARMERS_SIGNUP_LOGIN_LABEL,
  markQuickHandWarmersSavePending,
  quickHandWarmersPatternRecord,
  quickHandWarmersSaveRequest,
  quickHandWarmersSnapshotFromPattern,
  readQuickHandWarmersDraft,
  readQuickHandWarmersSavePending,
  rememberQuickHandWarmersProject,
  writeQuickHandWarmersDraft,
  type QuickHandWarmersSnapshot,
} from "./quickHandWarmersProject";
import {
  QUICK_HAND_WARMERS_BUILDER_HEADING,
  QUICK_HAND_WARMERS_GAUGE_INTRO,
  QUICK_HAND_WARMERS_PATH,
  QUICK_HAND_WARMERS_PRINT_GAUGE_MESSAGE,
  QUICK_HAND_WARMERS_VARIATION,
} from "./quickHandWarmers";
import {
  calculateHandWarmer,
  displayedHandWarmerMeasurementsForSize,
  firstInvalidHandWarmerSwatchGauge,
  handWarmerInstructionLines,
  handWarmerPerInchFromSwatch,
  quickHandWarmerSizeOptions,
} from "./quickHandWarmersMath";
import { KNIT_ABLE_INITIAL_PUBLISH_DATES } from "./schedule";
import { canCreatePatternForSystem } from "../patterns/sleevelessPatternSystemAccess";
import { getOpenPatternHrefForProject } from "../patterns/customPatternProjectNavigation";
import { withSavedPatternProjectId } from "../patterns/savedPatternViewUrl";

const pageSource = readFileSync(resolve("src/pages/knit-ables/quick-hand-warmers.astro"), "utf8");
const scriptSource = readFileSync(resolve("src/scripts/quick-hand-warmers-page.ts"), "utf8");
const signupSource = readFileSync(resolve("src/components/PublicSignupModal.astro"), "utf8");
const saveSource = readFileSync(resolve("netlify/functions/custom-pattern-project-save.js"), "utf8");

function memoryStore() {
  const values = new Map<string, string>();
  return {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => {
      values.set(key, value);
    },
    removeItem: (key: string) => {
      values.delete(key);
    },
  };
}

function womanSmallSnapshot(): QuickHandWarmersSnapshot {
  const measurements = displayedHandWarmerMeasurementsForSize("woman_sm");
  if (!measurements) throw new Error("Woman Small measurements are missing.");
  return {
    size: "woman_sm",
    unit: "in",
    stitchGauge: 28,
    rowGauge: 40,
    measurements,
  };
}

describe("Quick Hand Warmers print and save", () => {
  it("names the pattern and keeps the photo's stockinette sample", () => {
    expect(QUICK_HAND_WARMERS_BUILDER_HEADING).toBe("Quick Hand Warmers");
    expect(pageSource).toContain("{QUICK_HAND_WARMERS_BUILDER_HEADING}");
    expect(pageSource).not.toContain("Knit the stockinette pair");
    expect(QUICK_HAND_WARMERS_GAUGE_INTRO).toContain("any stitch pattern, including Fair Isle");
    expect(QUICK_HAND_WARMERS_GAUGE_INTRO).toContain("swatch in that stitch pattern");
    expect(QUICK_HAND_WARMERS_VARIATION).toContain("stockinette version shown in the photo");
    expect(QUICK_HAND_WARMERS_VARIATION).toContain("including Fair Isle");
  });

  it("keeps print available and shows save only with the generated instructions", () => {
    expect(pageSource).toContain("Print Pattern");
    expect(pageSource).toContain("Save to My Patterns");
    expect(pageSource).toContain('data-hand-warmer-save hidden');
    expect(pageSource).not.toContain("data-hand-warmer-actions hidden");
    expect(pageSource).toContain("<PublicSignupModal />");
    expect(pageSource).not.toContain("data-hand-warmer-save-prompt");
    expect(pageSource).not.toContain("No sign-in required to build or print.");
    expect(QUICK_HAND_WARMERS_SIGNUP_COPY).toBe(
      "Create a free Knit It Now account to save your hand warmers. You’ll also receive Knit It Now emails and can unsubscribe anytime.",
    );
    expect(QUICK_HAND_WARMERS_SIGNUP_LOGIN_LABEL).toBe("Already have an account? Log in.");
    expect(scriptSource).toContain("showPublicSignupModal");
    expect(scriptSource).toContain('getElementById("public-signup-email")');
    expect(scriptSource).toContain("QUICK_HAND_WARMERS_SIGNUP_COPY");
    expect(signupSource).toContain('data-ms-form="signup"');
    expect(signupSource).toContain("data-public-signup-login");
    expect(scriptSource).toContain("applyPatternPrintLayout");
    expect(scriptSource).toContain('applyPatternPrintLayout(document, "instructions")');
    expect(scriptSource).toContain("createCustomPatternProject");
    expect(scriptSource).toContain("loadCustomPatternProject");
    expect(scriptSource).not.toContain("hasPatternSystemAccess");
    expect(KNIT_ABLE_INITIAL_PUBLISH_DATES["quick-hand-warmers"]).toBeUndefined();
    expect(
      decideKnitAbleVisibility({
        status: "unpublished",
        previewRequested: false,
        authenticated: false,
      }),
    ).toBe("not-found");
    expect(
      decideKnitAbleVisibility({
        status: "unpublished",
        previewRequested: true,
        authenticated: false,
      }),
    ).toBe("not-found");
    expect(
      decideKnitAbleVisibility({
        status: "unpublished",
        previewRequested: true,
        authenticated: true,
      }),
    ).toBe("preview");
  });

  it("stops print until the builder accepts both swatch gauges", () => {
    expect(QUICK_HAND_WARMERS_PRINT_GAUGE_MESSAGE).toBe(
      "Enter your stitch and row gauge to build your pattern before printing.",
    );
    expect(firstInvalidHandWarmerSwatchGauge(Number(""), Number(""))).toBe("stitch");
    expect(firstInvalidHandWarmerSwatchGauge(Number(""), 40)).toBe("stitch");
    expect(firstInvalidHandWarmerSwatchGauge(28, Number(""))).toBe("row");
    expect(firstInvalidHandWarmerSwatchGauge(0, 40)).toBe("stitch");
    expect(firstInvalidHandWarmerSwatchGauge(28, -1)).toBe("row");
    expect(firstInvalidHandWarmerSwatchGauge(28, 40)).toBeNull();
    expect(pageSource).toContain('id="hand-warmers-gauge-print-message"');
    expect(pageSource).toContain("data-hand-warmer-gauge-print-message");
    const printFn = scriptSource.slice(scriptSource.indexOf("function printHandWarmers"));
    const printCall = printFn.indexOf("window.print()");
    expect(printFn.indexOf("paintPrintGaugePrompt")).toBeGreaterThan(-1);
    expect(printFn.indexOf("focusGaugeField")).toBeGreaterThan(-1);
    expect(printFn.indexOf("return")).toBeGreaterThan(-1);
    expect(printFn.indexOf("return")).toBeLessThan(printCall);
    expect(scriptSource).toContain("QUICK_HAND_WARMERS_PRINT_GAUGE_MESSAGE");
  });

  it("builds and prints Woman Small without a signed-in session", () => {
    const snapshot = womanSmallSnapshot();
    const calculated = calculateHandWarmer(
      snapshot.measurements,
      handWarmerPerInchFromSwatch(snapshot.stitchGauge, snapshot.rowGauge, snapshot.unit),
    );
    expect(calculated.ok).toBe(true);
    if (!calculated.ok) return;
    const lines = handWarmerInstructionLines(calculated.instructions);
    expect(lines.join("\n")).toContain("cast on 49 stitches");
    expect(lines.join("\n")).toContain("RC 029");
    expect(lines.join("\n")).toContain("RC 043");
    expect(lines.join("\n")).toContain("RC 061");
    const label = quickHandWarmerSizeOptions().find((size) => size.size === "woman_sm")?.label ?? "";
    const facts = handWarmerPrintFactLines(snapshot, label);
    expect(facts[0]).toBe(`Size: ${label}`);
    expect(facts.some((line) => line.startsWith("Gauge: 28 stitches and 40 rows"))).toBe(true);
    expect(facts.some((line) => line.startsWith("Finished hand circumference:"))).toBe(true);
    expect(facts).toContain("Cast-on to thumb opening: 2.91 in");
    expect(facts).toContain("Thumb opening length: 1.38 in");
    expect(facts).toContain("Top of thumb opening to finger edge: 1.81 in");
    expect(facts).toContain("Total length: 6.1 in");
    expect(facts.some((line) => line.includes("Cast-on to finger edge"))).toBe(false);
    expect(facts.some((line) => line.includes("Fair Isle"))).toBe(true);
  });

  it("derives the top section from a saved total that has no third section", () => {
    const legacy = {
      patternType: "quick-hand-warmers",
      patternSystem: "quick-hand-warmers",
      version: 1,
      size: "woman_sm",
      unit: "in",
      stitchGauge: 28,
      rowGauge: 40,
      measurements: {
        handCircumferenceInches: 7,
        fingerEdgeInches: 6.1,
        thumbStartInches: 2.91,
        thumbOpeningInches: 1.38,
      },
    };
    const restored = quickHandWarmersSnapshotFromPattern(legacy);
    expect(restored?.measurements.fingerTopInches).toBe(1.81);
    expect(restored?.measurements.fingerEdgeInches).toBe(6.1);
    const calculated = calculateHandWarmer(
      restored!.measurements,
      handWarmerPerInchFromSwatch(28, 40, "in"),
    );
    expect(calculated.ok).toBe(true);
    if (!calculated.ok) return;
    expect(calculated.instructions).toMatchObject({
      lowerMarkerRow: 29,
      upperMarkerRow: 43,
      totalRows: 61,
    });
  });

  it("keeps gauge and measurements through sign-in and restores a saved pair", () => {
    const snapshot = womanSmallSnapshot();
    const store = memoryStore();
    writeQuickHandWarmersDraft(snapshot, store);
    markQuickHandWarmersSavePending(store);
    expect(readQuickHandWarmersDraft(store)).toEqual(snapshot);
    expect(readQuickHandWarmersSavePending(store)).toBe(true);

    const pattern = quickHandWarmersPatternRecord(snapshot);
    const request = quickHandWarmersSaveRequest(snapshot);
    expect(request.family).toBe("sleeveless");
    expect(request.name).toBe("Quick Hand Warmers");
    const restored = quickHandWarmersSnapshotFromPattern(pattern);
    expect(restored).toEqual(snapshot);
    const project = rememberQuickHandWarmersProject(
      { id: "project-1", version: 2, pattern },
      store,
    );
    expect(project).toEqual(snapshot);
    const href = withSavedPatternProjectId(
      getOpenPatternHrefForProject({
        pattern: pattern as never,
        customOverrides: {},
      }),
      "project-1",
    );
    expect(href).toBe(`${QUICK_HAND_WARMERS_PATH}?project=project-1`);
    const calculated = calculateHandWarmer(
      restored!.measurements,
      handWarmerPerInchFromSwatch(restored!.stitchGauge, restored!.rowGauge, restored!.unit),
    );
    expect(calculated.ok).toBe(true);
    if (!calculated.ok) return;
    expect(handWarmerInstructionLines(calculated.instructions).join("\n")).toContain("cast on 49 stitches");
  });

  it("lets a free signed-in account save this pair and still requires membership for a sweater", () => {
    const freeAccount = {
      loggedIn: true,
      activePlanIds: [],
      hasSystemAccess: false,
      freeClaimsBySystem: {},
    };
    expect(canCreatePatternForSystem(freeAccount, "quick-hand-warmers")).toBe(true);
    expect(canCreatePatternForSystem(freeAccount, "sleeveless")).toBe(false);
    expect(
      canCreatePatternForSystem({ ...freeAccount, loggedIn: false }, "quick-hand-warmers"),
    ).toBe(false);
    const identityBranch = saveSource.indexOf("isQuickHandWarmersPattern");
    const memberBranch = saveSource.indexOf("requirePatternProjectAccess");
    expect(identityBranch).toBeGreaterThan(-1);
    expect(saveSource).toContain("requirePatternProjectIdentity");
    expect(memberBranch).toBeGreaterThan(identityBranch);
  });
});
