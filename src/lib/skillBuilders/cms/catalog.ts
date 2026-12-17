import { isSafeSkillBuilderThumbnail } from "./document";
import { isReservedSkillBuilderSlug } from "./slug";
import { publicSkillBuilderHref, type SkillBuilderRecord } from "./store";

export type PublicSkillBuilderCatalogItem = {
  title: string;
  subtitle: string;
  href: string;
  image: string;
};

/** Listing card for Mock Ribbing. The lesson page keeps its saved photo. */
export const MOCK_RIBBING_CARD_IMAGE = "/images/skill-builders/mock-rib-thumbnail.gif";

function catalogCardImage(record: SkillBuilderRecord): string {
  if (record.slug.trim().toLowerCase() === "mock-ribbing") return MOCK_RIBBING_CARD_IMAGE;
  return isSafeSkillBuilderThumbnail(record.document.thumbnailUrl)
    ? record.document.thumbnailUrl
    : "";
}

/** Published Watson Skill Builders only. Drafts never appear here. */
export function toPublicSkillBuilderCatalogItems(
  records: readonly SkillBuilderRecord[],
): PublicSkillBuilderCatalogItem[] {
  const items: PublicSkillBuilderCatalogItem[] = [];
  for (const record of records) {
    if (record.status !== "published") continue;
    if (!record.slug || isReservedSkillBuilderSlug(record.slug)) continue;
    if (!record.title.trim()) continue;
    items.push({
      title: record.title.trim(),
      subtitle: record.catalogDescription.trim(),
      href: publicSkillBuilderHref(record.slug),
      image: catalogCardImage(record),
    });
  }
  return items;
}
