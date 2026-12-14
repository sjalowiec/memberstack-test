/**
 * Fill-in-the-blanks Skill Builder document.
 * Stored as JSON in Watson. Staff edit fields, never this shape directly.
 */
import {
  emptySkillBuilderPromotion,
  type CmsSkillBuilderPromotion,
} from "./promotion";
import { cmsPlainText, cmsRichTextIsEmpty, sanitizeCmsMachineStep, sanitizeCmsRichText } from "./richText";
import {
  isReservedSkillBuilderSlug,
  isValidSkillBuilderSlug,
  slugFromTitle,
} from "./slug";

export const CMS_SKILL_BUILDER_LIMITS = {
  title: 160,
  catalogDescription: 400,
  alt: 200,
  bullet: 400,
  bullets: 20,
  question: 400,
  questions: 20,
  step: 2000,
  steps: 40,
  videos: 12,
  links: 12,
  rich: 8000,
  button: 80,
  heading: 140,
  href: 500,
  promoHeadline: 120,
  promoSubheadline: 240,
  promoBullet: 200,
  promoBullets: 12,
} as const;

export type CmsVideoRef = {
  contentId: string;
  introHtml: string;
};

export type CmsResourceLink = {
  label: string;
  href: string;
};

export type CmsSkillBuilderDocument = {
  title: string;
  slug: string;
  catalogDescription: string;
  introductionHtml: string;
  thumbnailUrl: string;
  thumbnailAlt: string;
  practice: {
    descriptionHtml: string;
    bullets: string[];
  };
  videos: CmsVideoRef[];
  atYourMachine: {
    introHtml: string;
    steps: string[];
  };
  sueTipHtml: string;
  experiment: {
    heading: string;
    instructionsHtml: string;
    questions: string[];
  };
  further: {
    videos: CmsVideoRef[];
    links: CmsResourceLink[];
  };
  putToWork: {
    href: string;
    buttonText: string;
  };
  /** Sales page for visitors. Empty until a Skill Builder has its own public preview. */
  promotion: CmsSkillBuilderPromotion;
};

export type CmsSkillBuilderIntent = "draft" | "publish" | "unpublish";

export type CmsFieldError = {
  ok: false;
  error: string;
  field?: string;
};

export function emptySkillBuilderDocument(): CmsSkillBuilderDocument {
  return {
    title: "",
    slug: "",
    catalogDescription: "",
    introductionHtml: "",
    thumbnailUrl: "",
    thumbnailAlt: "",
    practice: { descriptionHtml: "", bullets: [] },
    videos: [],
    atYourMachine: { introHtml: "", steps: [] },
    sueTipHtml: "",
    experiment: { heading: "", instructionsHtml: "", questions: [] },
    further: { videos: [], links: [] },
    putToWork: { href: "", buttonText: "" },
    promotion: emptySkillBuilderPromotion(),
  };
}

export function isSafeSkillBuilderThumbnail(url: string): boolean {
  const value = url.trim();
  if (!value.startsWith("/") || value.startsWith("//") || value.includes("..")) return false;
  return /^\/(?:media\/help-hub|images)\//.test(value);
}

export function isSafeSkillBuilderHref(href: string): boolean {
  const value = href.trim();
  if (!value || value.length > CMS_SKILL_BUILDER_LIMITS.href) return false;
  if (value.startsWith("/") && !value.startsWith("//") && !value.includes("\\")) return true;
  try {
    const url = new URL(value);
    return url.protocol === "https:";
  } catch {
    return false;
  }
}

function asRecord(value: unknown): Record<string, unknown> | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  return value as Record<string, unknown>;
}

function plain(value: unknown, max: number): string {
  return cmsPlainText(typeof value === "string" ? value : "").slice(0, max);
}

function rich(value: unknown): { ok: true; html: string } | CmsFieldError {
  const html = sanitizeCmsRichText(typeof value === "string" ? value : "");
  if (html.length > CMS_SKILL_BUILDER_LIMITS.rich) {
    return { ok: false, error: "That text is too long. Shorten it and save again." };
  }
  return { ok: true, html };
}

function stringList(value: unknown, maxItems: number, maxLen: number): string[] {
  if (!Array.isArray(value)) return [];
  const items: string[] = [];
  for (const entry of value) {
    const text = plain(entry, maxLen);
    if (!text) continue;
    items.push(text);
    if (items.length >= maxItems) break;
  }
  return items;
}

function readVideos(
  value: unknown,
  field: string,
): { ok: true; videos: CmsVideoRef[] } | CmsFieldError {
  if (value == null) return { ok: true, videos: [] };
  if (!Array.isArray(value)) {
    return { ok: false, error: "Videos need to be added one at a time.", field };
  }
  const videos: CmsVideoRef[] = [];
  for (const entry of value) {
    const record = asRecord(entry);
    if (!record) continue;
    const contentId = plain(record.contentId, 12);
    const intro = rich(record.introHtml);
    if (!intro.ok) return { ...intro, field };
    if (!contentId && cmsRichTextIsEmpty(intro.html)) continue;
    if (!contentId) {
      return {
        ok: false,
        error: "Each video needs a Knit it Now video ID, or clear the introductory text.",
        field,
      };
    }
    if (!/^\d{1,12}$/.test(contentId)) {
      return {
        ok: false,
        error: `Video ID ${contentId} should be the number from the Learning Library.`,
        field,
      };
    }
    videos.push({ contentId, introHtml: intro.html });
    if (videos.length > CMS_SKILL_BUILDER_LIMITS.videos) {
      return { ok: false, error: "Use 12 videos or fewer in this section.", field };
    }
  }
  return { ok: true, videos };
}

export function validateSkillBuilderDocument(
  input: unknown,
  options: {
    intent: CmsSkillBuilderIntent;
    takenSlugs?: ReadonlyMap<string, string>;
    currentId?: string;
    /** When true, a draft with a title and no slug receives one. Reads leave the stored slug alone. */
    assignSlug?: boolean;
  },
): { ok: true; document: CmsSkillBuilderDocument } | CmsFieldError {
  const record = asRecord(input);
  if (!record) return { ok: false, error: "Skill Builder could not be read." };

  const publishing = options.intent === "publish";
  const title = plain(record.title, CMS_SKILL_BUILDER_LIMITS.title);
  const catalogDescription = plain(
    record.catalogDescription,
    CMS_SKILL_BUILDER_LIMITS.catalogDescription,
  );
  let slug = plain(record.slug, 80).toLowerCase();
  if (!slug && options.assignSlug && title && !publishing) {
    const generated = slugFromTitle(title);
    if (
      generated &&
      isValidSkillBuilderSlug(generated) &&
      !isReservedSkillBuilderSlug(generated) &&
      !slugTaken(generated, options)
    ) {
      slug = generated;
    }
  }
  if (slug && !isValidSkillBuilderSlug(slug)) {
    return {
      ok: false,
      field: "slug",
      error: "Use lowercase letters, numbers, and hyphens for the URL slug.",
    };
  }
  if (slug && (isReservedSkillBuilderSlug(slug) || slugTaken(slug, options))) {
    return {
      ok: false,
      field: "slug",
      error: "That address is already used by an existing Skill Builder. Choose a different URL slug.",
    };
  }

  const introduction = rich(record.introductionHtml);
  if (!introduction.ok) return { ...introduction, field: "introductionHtml" };

  const thumbnailUrl = plain(record.thumbnailUrl, 300);
  if (thumbnailUrl && !isSafeSkillBuilderThumbnail(thumbnailUrl)) {
    return {
      ok: false,
      field: "thumbnailUrl",
      error: "Choose an image with the image button. Paste a site image path only if it is already on Knit it Now.",
    };
  }
  const thumbnailAlt = plain(record.thumbnailAlt, CMS_SKILL_BUILDER_LIMITS.alt);

  const practice = asRecord(record.practice) ?? {};
  const practiceDescription = rich(practice.descriptionHtml);
  if (!practiceDescription.ok) return { ...practiceDescription, field: "practice.descriptionHtml" };
  const bullets = stringList(practice.bullets, CMS_SKILL_BUILDER_LIMITS.bullets, CMS_SKILL_BUILDER_LIMITS.bullet);

  const videos = readVideos(record.videos, "videos");
  if (!videos.ok) return videos;

  const machine = asRecord(record.atYourMachine) ?? {};
  const machineIntro = rich(machine.introHtml);
  if (!machineIntro.ok) return { ...machineIntro, field: "atYourMachine.introHtml" };
  const stepsResult = readSteps(machine.steps);
  if (!stepsResult.ok) return stepsResult;

  const sueTip = rich(record.sueTipHtml);
  if (!sueTip.ok) return { ...sueTip, field: "sueTipHtml" };

  const experiment = asRecord(record.experiment) ?? {};
  const experimentHeading = plain(experiment.heading, CMS_SKILL_BUILDER_LIMITS.heading);
  const experimentInstructions = rich(experiment.instructionsHtml);
  if (!experimentInstructions.ok) {
    return { ...experimentInstructions, field: "experiment.instructionsHtml" };
  }
  const questions = stringList(
    experiment.questions,
    CMS_SKILL_BUILDER_LIMITS.questions,
    CMS_SKILL_BUILDER_LIMITS.question,
  );

  const further = asRecord(record.further) ?? {};
  const furtherVideos = readVideos(further.videos, "further.videos");
  if (!furtherVideos.ok) return furtherVideos;
  const links = readLinks(further.links);
  if (!links.ok) return links;

  const promotion = readPromotion(record.promotion);
  if (!promotion.ok) return promotion;

  const project = asRecord(record.putToWork) ?? {};
  const projectHref = typeof project.href === "string" ? project.href.trim() : "";
  const projectButton = plain(project.buttonText, CMS_SKILL_BUILDER_LIMITS.button);
  if (projectHref || projectButton) {
    if (!projectHref || !projectButton) {
      return {
        ok: false,
        field: "putToWork",
        error: "Put your skills to work needs both a link and button text, or leave both blank.",
      };
    }
    if (!isSafeSkillBuilderHref(projectHref)) {
      return {
        ok: false,
        field: "putToWork.href",
        error: "Use a site path such as /patterns/… or a full https link.",
      };
    }
  }

  if (publishing) {
    if (!title) return { ok: false, field: "title", error: "Add a title before publishing." };
    if (!catalogDescription) {
      return {
        ok: false,
        field: "catalogDescription",
        error: "Add the short description that appears on the catalog card before publishing.",
      };
    }
    if (!slug) return { ok: false, field: "slug", error: "Add a URL slug before publishing." };
    if (cmsRichTextIsEmpty(introduction.html)) {
      return {
        ok: false,
        field: "introductionHtml",
        error: "Add an introduction before publishing.",
      };
    }
  }

  return {
    ok: true,
    document: {
      title,
      slug,
      catalogDescription,
      introductionHtml: introduction.html,
      thumbnailUrl,
      thumbnailAlt,
      practice: { descriptionHtml: practiceDescription.html, bullets },
      videos: videos.videos,
      atYourMachine: { introHtml: machineIntro.html, steps: stepsResult.steps },
      sueTipHtml: sueTip.html,
      experiment: {
        heading: experimentHeading,
        instructionsHtml: experimentInstructions.html,
        questions,
      },
      further: { videos: furtherVideos.videos, links: links.links },
      putToWork: {
        href: projectHref,
        buttonText: projectButton,
      },
      promotion: promotion.promotion,
    },
  };
}

function readPromotion(
  value: unknown,
): { ok: true; promotion: CmsSkillBuilderPromotion } | CmsFieldError {
  const record = asRecord(value) ?? {};
  const headline = plain(record.headline, CMS_SKILL_BUILDER_LIMITS.promoHeadline);
  const subheadline = plain(record.subheadline, CMS_SKILL_BUILDER_LIMITS.promoSubheadline);
  const introduction = rich(record.introductionHtml);
  if (!introduction.ok) return { ...introduction, field: "promotion.introductionHtml" };
  const learnBullets = stringList(
    record.learnBullets,
    CMS_SKILL_BUILDER_LIMITS.promoBullets,
    CMS_SKILL_BUILDER_LIMITS.promoBullet,
  );
  const includesBullets = stringList(
    record.includesBullets,
    CMS_SKILL_BUILDER_LIMITS.promoBullets,
    CMS_SKILL_BUILDER_LIMITS.promoBullet,
  );
  return {
    ok: true,
    promotion: {
      headline,
      subheadline,
      introductionHtml: introduction.html,
      learnBullets,
      includesBullets,
    },
  };
}

function slugTaken(
  slug: string,
  options: { takenSlugs?: ReadonlyMap<string, string>; currentId?: string },
): boolean {
  const owner = options.takenSlugs?.get(slug);
  return Boolean(owner && owner !== options.currentId);
}

function readSteps(value: unknown): { ok: true; steps: string[] } | CmsFieldError {
  if (value == null) return { ok: true, steps: [] };
  if (!Array.isArray(value)) {
    return { ok: false, field: "atYourMachine.steps", error: "Practice steps need to be added one at a time." };
  }
  const steps: string[] = [];
  for (const entry of value) {
    const html = sanitizeCmsMachineStep(typeof entry === "string" ? entry : "");
    if (html.length > CMS_SKILL_BUILDER_LIMITS.rich) {
      return { ok: false, field: "atYourMachine.steps", error: "That text is too long. Shorten it and save again." };
    }
    if (cmsRichTextIsEmpty(html)) continue;
    steps.push(html);
    if (steps.length > CMS_SKILL_BUILDER_LIMITS.steps) {
      return { ok: false, field: "atYourMachine.steps", error: "Use 40 practice steps or fewer." };
    }
  }
  return { ok: true, steps };
}

function readLinks(value: unknown): { ok: true; links: CmsResourceLink[] } | CmsFieldError {
  if (value == null) return { ok: true, links: [] };
  if (!Array.isArray(value)) {
    return { ok: false, field: "further.links", error: "Links need to be added one at a time." };
  }
  const links: CmsResourceLink[] = [];
  for (const entry of value) {
    const record = asRecord(entry);
    if (!record) continue;
    const label = plain(record.label, CMS_SKILL_BUILDER_LIMITS.button);
    const href = typeof record.href === "string" ? record.href.trim() : "";
    if (!label && !href) continue;
    if (!label || !href) {
      return {
        ok: false,
        field: "further.links",
        error: "Each related link needs a label and a web address, or clear that row.",
      };
    }
    if (!isSafeSkillBuilderHref(href)) {
      return {
        ok: false,
        field: "further.links",
        error: "Related links must be a site path or a full https address.",
      };
    }
    links.push({ label, href });
    if (links.length > CMS_SKILL_BUILDER_LIMITS.links) {
      return { ok: false, field: "further.links", error: "Use 12 related links or fewer." };
    }
  }
  return { ok: true, links };
}

export function skillBuilderMetaDescription(document: CmsSkillBuilderDocument): string {
  return (
    document.catalogDescription ||
    cmsPlainText(document.introductionHtml) ||
    "Practice one machine-knitting skill at a time."
  ).slice(0, 300);
}
