/**
 * Member Video Library search.
 *
 * The catalog page already limits the list with the publication rule
 * (`filterPublicCatalogVideos`) and the access filters (All, Free, Favorites,
 * category). This rank only decides which of those rows match the query.
 * Playback access stays on the video page.
 */
import { rankSearchText } from "../searchSynonyms";
import { videoDescriptionPlainText } from "./videoDescriptionHtml";
import { videoContentIdKey } from "./videoPosterOverrides";

export type LibrarySearchVideo = {
  content_id?: unknown;
  title?: unknown;
  description?: unknown;
  summary?: unknown;
};

/** Title, visible description, and summary. The KIN video number is not mixed in here. */
export function libraryVideoHaystack(video: LibrarySearchVideo | null | undefined): string {
  if (!video) return "";
  const title = typeof video.title === "string" ? video.title : "";
  const description = typeof video.description === "string" ? video.description : "";
  const summary = typeof video.summary === "string" ? video.summary : "";
  return [title, videoDescriptionPlainText(description), summary].filter(Boolean).join(" ");
}

/**
 * 3 = the whole query is that video's KIN number, 2 = the visitor's words,
 * 1 = a synonym, 0 = no match.
 * "520" matches video 520 only. "52", "1520", and a Vimeo id do not.
 */
export function videoLibrarySearchRank(
  video: LibrarySearchVideo | null | undefined,
  haystack: string,
  query: string,
): 0 | 1 | 2 | 3 {
  const textRank = rankSearchText(haystack, query);
  const id = videoContentIdKey(video?.content_id);
  const q = String(query ?? "").trim();
  if (id && q && id.toLowerCase() === q.toLowerCase()) return 3;
  return textRank;
}
