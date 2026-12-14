/**
 * What the public Skill Builder page shows.
 * Empty optional sections are omitted.
 */
import { resolveSkillBuilderPromotion, type CmsSkillBuilderPromotion } from "./promotion";
import { cmsRichTextIsEmpty, sanitizeCmsRichText } from "./richText";
import { practiceStepKey } from "./practiceChecks";
import { isSafeSkillBuilderHref, isSafeSkillBuilderThumbnail, skillBuilderMetaDescription, type CmsSkillBuilderDocument } from "./document";
import { resolveCmsVideoRefs, type CmsResolvedVideo } from "./videos";
import type { PublicVideoRow } from "../../lessonVideo";

export type CmsSkillBuilderView = {
  id: string;
  reactionId: string;
  title: string;
  description: string;
  introductionHtml: string;
  thumbnailUrl: string;
  thumbnailAlt: string;
  practiceDescriptionHtml: string;
  practiceBullets: string[];
  videos: CmsResolvedVideo[];
  machineIntroHtml: string;
  steps: Array<{ html: string; key: string }>;
  sueTipHtml: string;
  experimentHeading: string;
  experimentInstructionsHtml: string;
  experimentQuestions: string[];
  furtherVideos: CmsResolvedVideo[];
  furtherLinks: Array<{ label: string; href: string }>;
  projectHref: string;
  projectButtonText: string;
  showPractice: boolean;
  showWatch: boolean;
  showMachine: boolean;
  showSueTip: boolean;
  showExperiment: boolean;
  showFurther: boolean;
  showProject: boolean;
};

/** Drafts stay private. Staff preview is the only way to open an unpublished Skill Builder. */
export function canViewCmsSkillBuilder(input: {
  status: "draft" | "published";
  previewRequested: boolean;
  staff: boolean;
}): { visible: boolean; staffPreview: boolean } {
  const staffPreview = input.previewRequested && input.staff;
  return {
    visible: input.status === "published" || staffPreview,
    staffPreview,
  };
}

export function buildCmsSkillBuilderView(input: {
  id: string;
  reactionId: string;
  document: CmsSkillBuilderDocument;
  catalog?: PublicVideoRow[];
}): CmsSkillBuilderView {
  const document = input.document;
  const introductionHtml = cmsRichTextIsEmpty(document.introductionHtml)
    ? ""
    : document.introductionHtml;
  const thumbnailUrl = isSafeSkillBuilderThumbnail(document.thumbnailUrl)
    ? document.thumbnailUrl
    : "";
  const practiceDescriptionHtml = cmsRichTextIsEmpty(document.practice.descriptionHtml)
    ? ""
    : document.practice.descriptionHtml;
  const practiceBullets = document.practice.bullets.filter((item) => item.trim());
  const videos = resolveCmsVideoRefs(document.videos, input.catalog);
  const machineIntroHtml = cmsRichTextIsEmpty(document.atYourMachine.introHtml)
    ? ""
    : document.atYourMachine.introHtml;
  const steps = document.atYourMachine.steps
    .filter((html) => !cmsRichTextIsEmpty(html))
    .map((html) => ({ html, key: practiceStepKey(html) }));
  const sueTipHtml = cmsRichTextIsEmpty(document.sueTipHtml) ? "" : document.sueTipHtml;
  const experimentInstructionsHtml = cmsRichTextIsEmpty(document.experiment.instructionsHtml)
    ? ""
    : document.experiment.instructionsHtml;
  const experimentQuestions = document.experiment.questions.filter((item) => item.trim());
  const showExperiment = Boolean(
    document.experiment.heading.trim() || experimentInstructionsHtml || experimentQuestions.length,
  );
  const furtherVideos = resolveCmsVideoRefs(document.further.videos, input.catalog);
  const furtherLinks = document.further.links.filter(
    (link) => link.label.trim() && isSafeSkillBuilderHref(link.href),
  );
  const showProject = Boolean(
    document.putToWork.buttonText.trim() && isSafeSkillBuilderHref(document.putToWork.href),
  );

  return {
    id: input.id,
    reactionId: input.reactionId,
    title: document.title.trim() || "Untitled Skill Builder",
    description: skillBuilderMetaDescription(document),
    introductionHtml,
    thumbnailUrl,
    thumbnailAlt: document.thumbnailAlt.trim(),
    practiceDescriptionHtml,
    practiceBullets,
    videos,
    machineIntroHtml,
    steps,
    sueTipHtml,
    experimentHeading: document.experiment.heading.trim() || "Experiment",
    experimentInstructionsHtml,
    experimentQuestions,
    furtherVideos,
    furtherLinks,
    projectHref: document.putToWork.href.trim(),
    projectButtonText: document.putToWork.buttonText.trim(),
    showPractice: Boolean(practiceDescriptionHtml || practiceBullets.length),
    showWatch: videos.length > 0,
    showMachine: Boolean(machineIntroHtml || steps.length),
    showSueTip: Boolean(sueTipHtml),
    showExperiment,
    showFurther: furtherVideos.length > 0 || furtherLinks.length > 0,
    showProject,
  };
}

/**
 * Fields a signed-out visitor may receive.
 * Videos, machine steps, tips, experiments, and project links are removed.
 */
export type CmsSkillBuilderPublicPage = {
  id: string;
  title: string;
  description: string;
  thumbnailUrl: string;
  thumbnailAlt: string;
  catalogDescription: string;
  headline: string;
  subheadline: string;
  introductionHtml: string;
  learnBullets: string[];
  includesBullets: string[];
};

/** Saved public preview, or the Mock Ribbing example when that record has none yet. */
export function skillBuilderPromotionForPublic(
  document: CmsSkillBuilderDocument,
): CmsSkillBuilderPromotion {
  return resolveSkillBuilderPromotion(document.slug, document.promotion);
}

/**
 * The only Skill Builder fields a non-member response may include.
 * Lesson text, videos, steps, tips, and experiments are not copied.
 */
export function buildCmsSkillBuilderPublicPage(input: {
  id: string;
  document: CmsSkillBuilderDocument;
}): CmsSkillBuilderPublicPage {
  const document = input.document;
  const promotion = skillBuilderPromotionForPublic(document);
  const thumbnailUrl = isSafeSkillBuilderThumbnail(document.thumbnailUrl)
    ? document.thumbnailUrl
    : "";
  const headline = promotion.headline.trim() || document.title.trim() || "Skill Builder";
  const subheadline = promotion.subheadline.trim();
  const introductionHtml = cmsRichTextIsEmpty(promotion.introductionHtml)
    ? ""
    : sanitizeCmsRichText(promotion.introductionHtml);
  const description = (
    subheadline ||
    document.catalogDescription.trim() ||
    "Practice one machine-knitting skill at a time."
  ).slice(0, 300);

  return {
    id: input.id,
    title: document.title.trim() || headline,
    description,
    thumbnailUrl,
    thumbnailAlt: document.thumbnailAlt.trim() || headline,
    catalogDescription: document.catalogDescription.trim(),
    headline,
    subheadline,
    introductionHtml,
    learnBullets: promotion.learnBullets.map((item) => item.trim()).filter(Boolean),
    includesBullets: promotion.includesBullets.map((item) => item.trim()).filter(Boolean),
  };
}

export function toCmsSkillBuilderPublicPreview(view: CmsSkillBuilderView): CmsSkillBuilderView {
  return {
    ...view,
    videos: [],
    machineIntroHtml: "",
    steps: [],
    sueTipHtml: "",
    experimentHeading: "",
    experimentInstructionsHtml: "",
    experimentQuestions: [],
    furtherVideos: [],
    furtherLinks: [],
    projectHref: "",
    projectButtonText: "",
    showWatch: false,
    showMachine: false,
    showSueTip: false,
    showExperiment: false,
    showFurther: false,
    showProject: false,
  };
}
