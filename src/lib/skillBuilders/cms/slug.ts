/** URL slugs for Skill Builders created in Watson. */

export const SKILL_BUILDER_SLUG_MAX = 80;

/**
 * Public paths already shipped as pages. A Watson Skill Builder must not reuse them.
 */
export const RESERVED_SKILL_BUILDER_SLUGS = [
  "e-wrap-cast-on-basics",
  "short-rows",
  "join-beautiful-shoulder-seams",
  "round-neckline-basics",
  "round-necklines-shaped-shoulders",
  "preview",
] as const;

const RESERVED = new Set<string>(RESERVED_SKILL_BUILDER_SLUGS);

export function isReservedSkillBuilderSlug(slug: string): boolean {
  return RESERVED.has(slug.trim().toLowerCase());
}

export function slugFromTitle(title: string): string {
  const slug = String(title || "")
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .replace(/-{2,}/g, "-")
    .slice(0, SKILL_BUILDER_SLUG_MAX)
    .replace(/-+$/g, "");
  return slug;
}

export function isValidSkillBuilderSlug(slug: string): boolean {
  return /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) && slug.length <= SKILL_BUILDER_SLUG_MAX;
}

export function duplicateSkillBuilderSlug(slug: string, taken: ReadonlySet<string>): string {
  const base = isValidSkillBuilderSlug(slug) ? slug : "skill-builder";
  const candidates = [`${base}-copy`];
  for (let n = 2; n < 50; n += 1) candidates.push(`${base}-copy-${n}`);
  for (const candidate of candidates) {
    const trimmed = candidate.slice(0, SKILL_BUILDER_SLUG_MAX).replace(/-+$/g, "");
    if (!trimmed || taken.has(trimmed) || isReservedSkillBuilderSlug(trimmed)) continue;
    if (!isValidSkillBuilderSlug(trimmed)) continue;
    return trimmed;
  }
  return `skill-builder-${Date.now().toString(36)}`.slice(0, SKILL_BUILDER_SLUG_MAX);
}
