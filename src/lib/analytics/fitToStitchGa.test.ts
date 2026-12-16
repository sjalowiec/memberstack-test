import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { beforeEach, describe, expect, it } from "vitest";
import {
  ASSESSMENT_ANSWER_EVENT,
  ASSESSMENT_COMPLETE_EVENT,
  ASSESSMENT_START_EVENT,
  FTS_CTAS,
  FTS_CTA_CLICK_EVENT,
  FTS_LEAD_SOURCE,
  FTS_VIDEO_PLAY_EVENT,
  GENERATE_LEAD_EVENT,
  reportAssessmentAnswer,
  reportAssessmentComplete,
  reportAssessmentLead,
  reportAssessmentStart,
  reportFitToStitchCta,
  reportFitToStitchVideoPlay,
  resetFitToStitchGaForTests,
  type FitToStitchGaContext,
} from "./fitToStitchGa";

const here = dirname(fileURLToPath(import.meta.url));
const landingSource = readFileSync(join(here, "../../pages/machine-knitting.astro"), "utf8");
const assessmentSource = readFileSync(
  join(here, "../../pages/machine-knitting/assessment.astro"),
  "utf8",
);

function productionContext(): { calls: unknown[][]; context: FitToStitchGaContext } {
  const calls: unknown[][] = [];
  return {
    calls,
    context: {
      hostname: "knititnow.com",
      isViteDev: false,
      publicSiteEnv: "production",
      measurementIdConfigured: true,
      gtag: (...args: unknown[]) => {
        calls.push(args);
      },
    },
  };
}

beforeEach(() => {
  resetFitToStitchGaForTests();
});

describe("Fit to Stitch GA environment", () => {
  it("sends nothing on kin-dev, deploy previews, localhost, or without the tag", () => {
    for (const hostname of ["kin-dev.netlify.app", "deploy-preview-1--knititnow.netlify.app", "localhost"]) {
      const { calls, context } = productionContext();
      expect(reportAssessmentComplete({ ...context, hostname })).toBe(false);
      expect(calls).toHaveLength(0);
    }
    const { calls, context } = productionContext();
    expect(reportAssessmentComplete({ ...context, measurementIdConfigured: false })).toBe(false);
    expect(reportAssessmentComplete({ ...context, gtag: undefined })).toBe(false);
    expect(calls).toHaveLength(0);
  });

  it("never throws when the tag throws", () => {
    const { context } = productionContext();
    const broken: FitToStitchGaContext = {
      ...context,
      gtag: () => {
        throw new Error("blocked");
      },
    };
    expect(() => reportAssessmentLead(broken)).not.toThrow();
    expect(reportAssessmentLead(broken)).toBe(false);
  });
});

describe("Fit to Stitch GA events", () => {
  it("records which call to action was used, and only known ones", () => {
    const { calls, context } = productionContext();
    expect(reportFitToStitchCta("hero_assessment", "landing", context)).toBe(true);
    expect(reportFitToStitchCta("someone@example.com", "landing", context)).toBe(false);
    expect(calls).toEqual([
      ["event", FTS_CTA_CLICK_EVENT, { fts_cta: "hero_assessment", fts_page: "landing", transport_type: "beacon" }],
    ]);
  });

  it("records the video play, the start once, each answer, and the results", () => {
    const { calls, context } = productionContext();
    reportFitToStitchVideoPlay(context);
    expect(reportAssessmentStart(context)).toBe(true);
    expect(reportAssessmentStart(context)).toBe(false);
    expect(reportAssessmentAnswer("q1", "machine", context)).toBe(true);
    expect(reportAssessmentAnswer("q4", "small", context)).toBe(true);
    expect(reportAssessmentAnswer("q1", "free text", context)).toBe(false);
    expect(reportAssessmentAnswer("q5", "machine", context)).toBe(false);
    reportAssessmentComplete(context);
    expect(calls.map((call) => call[1])).toEqual([
      FTS_VIDEO_PLAY_EVENT,
      ASSESSMENT_START_EVENT,
      ASSESSMENT_ANSWER_EVENT,
      ASSESSMENT_ANSWER_EVENT,
      ASSESSMENT_COMPLETE_EVENT,
    ]);
    expect(calls[2]?.[2]).toEqual({ question_number: "1", answer_value: "machine", transport_type: "beacon" });
    expect(calls[3]?.[2]).toEqual({ question_number: "4", answer_value: "small", transport_type: "beacon" });
  });

  it("sends the lead with its source and nothing personal", () => {
    const { calls, context } = productionContext();
    expect(reportAssessmentLead(context)).toBe(true);
    expect(calls).toEqual([
      ["event", GENERATE_LEAD_EVENT, { lead_source: FTS_LEAD_SOURCE, transport_type: "beacon" }],
    ]);
    expect(JSON.stringify(calls)).not.toMatch(/@|firstName|email/i);
  });
});

describe("Fit to Stitch pages", () => {
  it("labels every landing call to action and wires the video play", () => {
    for (const cta of FTS_CTAS.filter((item) => item !== "header_getting_started_guide")) {
      expect(landingSource).toContain(`data-fts-cta="${cta}"`);
    }
    expect(landingSource).toContain("reportFitToStitchCta(cta, \"landing\")");
    expect(landingSource).toContain("reportFitToStitchVideoPlay()");
  });

  it("reports the assessment start, answers, results and lead, after the sign-up succeeds", () => {
    expect(assessmentSource).toContain("reportAssessmentStart()");
    expect(assessmentSource).toContain("reportAssessmentAnswer(names[index], selected(names[index]))");
    expect(assessmentSource.indexOf("show(steps.length);")).toBeLessThan(
      assessmentSource.indexOf("reportAssessmentComplete();"),
    );
    expect(assessmentSource.indexOf("signupThanks.hidden = false;")).toBeLessThan(
      assessmentSource.indexOf("reportAssessmentLead();"),
    );
    expect(assessmentSource).not.toMatch(/reportAssessmentLead\([^)]+\)/);
  });
});
