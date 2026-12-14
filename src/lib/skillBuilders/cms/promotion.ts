/**
 * Public sales copy for a member-only Skill Builder.
 * This is what a non-member may receive. It never includes the lesson.
 */
import { cmsRichTextIsEmpty } from "./richText";

export type CmsSkillBuilderPromotion = {
  headline: string;
  subheadline: string;
  introductionHtml: string;
  learnBullets: string[];
  includesBullets: string[];
};

export const SKILL_BUILDER_JOIN_HEADING = "Ready to try it at your machine?";
export const SKILL_BUILDER_JOIN_BODY =
  "Join Knit It Now and get access to this Skill Builder and our growing collection of hands-on machine knitting practice.";
export const SKILL_BUILDER_JOIN_BUTTON = "Join Knit It Now";

export function emptySkillBuilderPromotion(): CmsSkillBuilderPromotion {
  return {
    headline: "",
    subheadline: "",
    introductionHtml: "",
    learnBullets: [],
    includesBullets: [],
  };
}

/** First example. Used when Mock Ribbing has not saved its own public preview yet. */
export function mockRibbingPromotion(): CmsSkillBuilderPromotion {
  return {
    headline: "No Ribber? No Problem!",
    subheadline: "Add the look of ribbing to your knitting using just your main bed.",
    introductionHtml:
      "<p>Want a neat, finished edge for your sweaters, hats and other projects?</p><p>Mock ribbing is a quick and easy way to imitate the look of ribbing without a ribber or the tedious job of reforming individual stitches.</p>",
    learnBullets: [
      "Create a neat, professional-looking hem",
      "Avoid common mock ribbing mistakes",
      "Explore variations for different looks",
      "Decide when mock ribbing is a good choice for your project",
    ],
    includesBullets: [
      "4 instructional videos",
      "Step-by-step practice at your machine",
      "Sue's personal tips",
      "Ideas for experimenting on your own",
    ],
  };
}

export function promotionHasCopy(promotion: CmsSkillBuilderPromotion): boolean {
  return Boolean(
    promotion.headline.trim() ||
      promotion.subheadline.trim() ||
      !cmsRichTextIsEmpty(promotion.introductionHtml) ||
      promotion.learnBullets.length ||
      promotion.includesBullets.length,
  );
}

export function defaultSkillBuilderPromotion(slug: string): CmsSkillBuilderPromotion {
  if (slug.trim().toLowerCase() === "mock-ribbing") return mockRibbingPromotion();
  return emptySkillBuilderPromotion();
}

/** Saved public preview wins. Mock Ribbing still has its example until one is saved. */
export function resolveSkillBuilderPromotion(
  slug: string,
  stored: CmsSkillBuilderPromotion | null | undefined,
): CmsSkillBuilderPromotion {
  if (stored && promotionHasCopy(stored)) return stored;
  return defaultSkillBuilderPromotion(slug);
}
