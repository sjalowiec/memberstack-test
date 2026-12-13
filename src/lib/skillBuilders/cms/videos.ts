/**
 * Resolve a Knit it Now Learning Library video by content_id.
 * Title, thumbnail, and membership access come from the public catalog.
 */
import videosPublic from "../../../data/videos-public.json";
import { vimeoNumericIdFromPublicVideo, type PublicVideoRow } from "../../lessonVideo";
import { findPublicVideoByContentId } from "../../patterns/sleevelessCatalogHelpVideo";
import { permittedCatalogThumbnailUrl } from "../../videos/lockedVideoPanel";
import { catalogVideoIsPublic } from "../../videoPublic";
import type { CmsVideoRef } from "./document";

export type CmsResolvedVideo = {
  contentId: string;
  title: string;
  vimeoId: string;
  accessLevel: string;
  privacyHash: string;
  thumbnailUrl: string;
  introHtml: string;
};

function posterUrl(row: PublicVideoRow): string {
  const value = (row as { posterUrl?: unknown }).posterUrl;
  return permittedCatalogThumbnailUrl(typeof value === "string" ? value : "");
}

function privacyHash(row: PublicVideoRow): string {
  const hash = typeof row.vimeo_hash === "string" ? row.vimeo_hash.trim() : "";
  return hash && /^[a-zA-Z0-9]+$/.test(hash) ? hash : "";
}

export function resolveCmsCatalogVideo(
  contentId: string,
  catalog: PublicVideoRow[] = videosPublic as PublicVideoRow[],
): Omit<CmsResolvedVideo, "introHtml"> | null {
  const id = String(contentId || "").trim();
  if (!/^\d{1,12}$/.test(id)) return null;
  const row = findPublicVideoByContentId(catalog, id);
  if (!row || !catalogVideoIsPublic(row)) return null;
  const vimeoId = vimeoNumericIdFromPublicVideo(row);
  if (!vimeoId) return null;
  const title = typeof row.title === "string" ? row.title.trim() : "";
  const accessLevel =
    typeof row.access_level === "string" && row.access_level.trim()
      ? row.access_level.trim()
      : "member";
  return {
    contentId: id,
    title: title || `Video ${id}`,
    vimeoId,
    accessLevel,
    privacyHash: privacyHash(row),
    thumbnailUrl: posterUrl(row),
  };
}

export function resolveCmsVideoRefs(
  refs: readonly CmsVideoRef[],
  catalog?: PublicVideoRow[],
): CmsResolvedVideo[] {
  const resolved: CmsResolvedVideo[] = [];
  for (const ref of refs) {
    const video = resolveCmsCatalogVideo(ref.contentId, catalog);
    if (!video) continue;
    resolved.push({ ...video, introHtml: ref.introHtml });
  }
  return resolved;
}
