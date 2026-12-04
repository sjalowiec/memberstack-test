import { buildGlossaryTooltipPlaceholderHtml } from "../glossary/glossaryTooltipPrint";

/** E-Wrap Cast On. Public catalog row. */
export const HAND_WARMER_CAST_ON_VIDEO_ID = "206";
/** Favorite Bind off. Catalog access is still member until it is marked free. */
export const HAND_WARMER_BIND_OFF_VIDEO_ID = "812";
/** "Marker" — "Place a marker to make seaming easier". */
export const HAND_WARMER_PLACE_MARKER_GLOSSARY_ID = 1779219555295;

const PLACE_MARKER = "Place a marker";

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function techniqueVideoLink(contentId: string, label: string): string {
  const id = escapeHtml(contentId);
  return (
    `<a href="/pages/videos/modal/${id}" class="pattern-video-modal-link no-print" data-video-id="${id}" data-content-id="${id}">` +
    `<i class="fa-solid fa-play" aria-hidden="true"></i> ${escapeHtml(label)}</a>`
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
