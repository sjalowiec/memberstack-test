/**
 * Fit to Stitch events for the GA4 tag already in BaseLayout.
 *
 * Production custom domains only, matching Help Hub and Tip of the Week.
 * Local review, the dev server, and *.netlify.app do not send these events.
 *
 * No event carries a name, an email address, a visitor id, or a member id.
 * Answers are the fixed choice values from the assessment, never free text.
 * Every send is wrapped so a blocked or missing tag never breaks the page.
 *
 * GA4 reports can break results down by these parameters only after they are
 * registered as event-scoped custom dimensions:
 *   fts_cta
 *   fts_page
 *   question_number
 *   answer_value
 *   lead_source
 */

import { detectSiteEnvironment } from "../env/siteEnvironment";
import { assessmentQuestions } from "../machineKnitting/assessmentEmail";

export const FTS_CTA_CLICK_EVENT = "fts_cta_click";
export const FTS_VIDEO_PLAY_EVENT = "fts_video_play";
export const ASSESSMENT_START_EVENT = "assessment_start";
export const ASSESSMENT_ANSWER_EVENT = "assessment_answer";
export const ASSESSMENT_COMPLETE_EVENT = "assessment_complete";
export const GENERATE_LEAD_EVENT = "generate_lead";

export const FTS_LEAD_SOURCE = "fit_to_stitch_assessment";

/** Every call-to-action link on the two pages, by where it sits. */
export const FTS_CTAS = [
  "header_getting_started_guide",
  "hero_assessment",
  "hero_already_have_machine",
  "video_assessment",
  "video_getting_started_guide",
  "closet_getting_started_guide",
  "closet_assessment",
] as const;

export type FitToStitchCta = (typeof FTS_CTAS)[number];
export type FitToStitchPage = "landing" | "assessment";

type GtagEvent = (
  command: "event",
  name: string,
  params: Record<string, string>,
) => void;

export type FitToStitchGaContext = {
  gtag?: GtagEvent;
  hostname?: string | null;
  isViteDev?: boolean;
  publicSiteEnv?: string | null;
  measurementIdConfigured?: boolean;
};

const QUESTION_NAMES = ["q1", "q2", "q3", "q4"] as const;
const PAGES: readonly FitToStitchPage[] = ["landing", "assessment"];

let assessmentStarted = false;

export function resetFitToStitchGaForTests(): void {
  assessmentStarted = false;
}

/**
 * The layout installs gtag inside its own script, so window.gtag is not set.
 * Push to the same dataLayer that script uses (gtag.js reads arguments objects).
 */
function gtagFromPage(page: { gtag?: GtagEvent; dataLayer?: unknown[] } | undefined): GtagEvent | undefined {
  if (!page) return undefined;
  if (typeof page.gtag === "function") return page.gtag;
  if (!Array.isArray(page.dataLayer)) return undefined;
  const dataLayer = page.dataLayer;
  return function fitToStitchGtag(_command: "event", _name: string, _params: Record<string, string>) {
    dataLayer.push(arguments);
  };
}

function browserContext(): FitToStitchGaContext {
  const page =
    typeof window !== "undefined"
      ? (window as Window & { gtag?: GtagEvent; dataLayer?: unknown[] })
      : undefined;
  return {
    gtag: gtagFromPage(page),
    hostname: typeof window !== "undefined" ? window.location.hostname : "",
    isViteDev: import.meta.env.DEV === true,
    publicSiteEnv: import.meta.env.PUBLIC_SITE_ENV,
    measurementIdConfigured: Boolean(import.meta.env.PUBLIC_GA4_ID),
  };
}

function send(
  name: string,
  params: Record<string, string>,
  context?: FitToStitchGaContext,
): boolean {
  try {
    const ctx = context ?? browserContext();
    if (
      detectSiteEnvironment(ctx.hostname, {
        isViteDev: ctx.isViteDev,
        publicSiteEnv: ctx.publicSiteEnv,
      }) !== "production"
    ) {
      return false;
    }
    if (!ctx.measurementIdConfigured || typeof ctx.gtag !== "function") return false;
    ctx.gtag("event", name, { ...params, transport_type: "beacon" });
    return true;
  } catch {
    return false;
  }
}

export function reportFitToStitchCta(
  cta: string,
  page: FitToStitchPage,
  context?: FitToStitchGaContext,
): boolean {
  if (!(FTS_CTAS as readonly string[]).includes(cta)) return false;
  if (!PAGES.includes(page)) return false;
  return send(FTS_CTA_CLICK_EVENT, { fts_cta: cta, fts_page: page }, context);
}

export function reportFitToStitchVideoPlay(context?: FitToStitchGaContext): boolean {
  return send(FTS_VIDEO_PLAY_EVENT, { fts_page: "landing" }, context);
}

/** Once per page load, when the first answer is chosen. */
export function reportAssessmentStart(context?: FitToStitchGaContext): boolean {
  if (assessmentStarted) return false;
  const sent = send(ASSESSMENT_START_EVENT, { fts_page: "assessment" }, context);
  if (sent) assessmentStarted = true;
  return sent;
}

/** The answer kept when the visitor moves past a question. Fixed values only. */
export function reportAssessmentAnswer(
  questionName: string,
  value: string,
  context?: FitToStitchGaContext,
): boolean {
  const questionIndex = (QUESTION_NAMES as readonly string[]).indexOf(questionName);
  if (questionIndex < 0) return false;
  const question = assessmentQuestions.find((item) => item.name === questionName);
  if (!question?.choices.some((choice) => choice.value === value)) return false;
  return send(
    ASSESSMENT_ANSWER_EVENT,
    { question_number: String(questionIndex + 1), answer_value: value },
    context,
  );
}

export function reportAssessmentComplete(context?: FitToStitchGaContext): boolean {
  return send(ASSESSMENT_COMPLETE_EVENT, { fts_page: "assessment" }, context);
}

/** After the sign-up route answers ok. Never includes the name or email. */
export function reportAssessmentLead(context?: FitToStitchGaContext): boolean {
  return send(GENERATE_LEAD_EVENT, { lead_source: FTS_LEAD_SOURCE }, context);
}
