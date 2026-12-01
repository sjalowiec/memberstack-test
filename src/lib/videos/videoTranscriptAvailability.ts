/**
 * Whether the video page can show this transcript right now.
 * Open playback reads the public document. Member playback reads the member
 * document, and only after the same membership check as the player.
 */
import type { PublicVideoRow } from "../lessonVideo";
import {
  paragraphsForVimeoId,
  type CatalogTranscriptArtifact,
} from "../transcripts/catalogTranscriptData";
import { catalogTranscriptVimeoId } from "../transcripts/generateCatalogTranscripts";
import { catalogVideoIsPublic } from "../videoPublic";
import { catalogVideoPlaybackAccess } from "./catalogVideoPlaybackAccess";

/** Public document for open playback, member document after the player would unlock. */
export function transcriptDocumentKind(video: Record<string, unknown>): "public" | "member" | null {
  if (!catalogVideoIsPublic(video)) return null;
  const access = catalogVideoPlaybackAccess({
    access_level: video.access_level,
    featuredTipPlayback: video.featuredTipPlayback === true,
  });
  return access === "open" ? "public" : "member";
}

export function transcriptIsLive(
  video: Record<string, unknown>,
  documents: { public: CatalogTranscriptArtifact; member: CatalogTranscriptArtifact },
): boolean {
  const kind = transcriptDocumentKind(video);
  if (!kind) return false;
  const vimeoId = catalogTranscriptVimeoId(video as PublicVideoRow);
  return paragraphsForVimeoId(documents[kind], vimeoId).length > 0;
}
