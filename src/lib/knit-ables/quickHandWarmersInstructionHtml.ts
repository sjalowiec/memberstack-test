import {
  buildGlossaryTooltipPlaceholderHtml,
  PLACE_MARKER_GLOSSARY_ID,
} from "../glossary/glossaryTooltipPrint";
import { sleevelessHelpVideoFromCatalog } from "../patterns/sleevelessCatalogHelpVideo";

/** E-Wrap Cast On, catalog content_id 206. */
export const HAND_WARMER_CAST_ON_VIDEO_ID = "206";
/** Favorite Bind off, catalog content_id 812. */
export const HAND_WARMER_BIND_OFF_VIDEO_ID = "812";
/** Same "Place marker" entry the other pattern instructions open. */
export const HAND_WARMER_PLACE_MARKER_GLOSSARY_ID = PLACE_MARKER_GLOSSARY_ID;

const PLACE_MARKER = "Place a marker";

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

/**
 * Inline instruction control for the site-wide KinCatalogVideoModal.
 * The modal plays `data-vimeo-id` directly, so a signed-out knitter can watch.
 * `data-vimeo-defer` keeps the Vimeo player script from replacing this button.
 */
function techniqueVideoLink(contentId: string, label: string): string {
  const video = sleevelessHelpVideoFromCatalog(contentId);
  const visible = escapeHtml(label);
  if (!video) return visible;
  return (
    `<button type="button" class="kbm-kin-catalog-video pattern-video-modal-link"` +
    ` data-vimeo-id="${escapeHtml(video.id)}"` +
    ` data-video-title="${escapeHtml(video.title)}"` +
    ` data-content-id="${escapeHtml(contentId)}"` +
    ` data-vimeo-defer` +
    ` aria-haspopup="dialog">` +
    `<i class="fa-solid fa-play" aria-hidden="true"></i> ${visible}</button>`
  );
}

/**
 * Instruction list with the same inline controls the paid builders use.
 * Only the first "Place a marker" opens the glossary pop-up.
 */
export function handWarmerInstructionListHtml(lines: readonly string[]): string {
  let markerLinked = false;
  const items = lines.map((line) => {
    let html = escapeHtml(line);
    html = html.replace("cast on", techniqueVideoLink(HAND_WARMER_CAST_ON_VIDEO_ID, "cast on"));
    if (!markerLinked && html.includes(PLACE_MARKER)) {
      html = html.replace(
        PLACE_MARKER,
        buildGlossaryTooltipPlaceholderHtml(
          HAND_WARMER_PLACE_MARKER_GLOSSARY_ID,
          PLACE_MARKER,
          escapeHtml,
          escapeHtml,
        ),
      );
      markerLinked = true;
    }
    html = html.replace("Bind off", techniqueVideoLink(HAND_WARMER_BIND_OFF_VIDEO_ID, "Bind off"));
    return `<li>${html}</li>`;
  });
  return `<ol data-hand-warmer-steps>${items.join("")}</ol>`;
}
