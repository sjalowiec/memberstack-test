/**
 * Skill Builder video thumbnails.
 * Member videos stay locked until membership is confirmed, then a click asks
 * catalog-video-embed for a player and opens the existing catalog video modal.
 * The Vimeo id and privacy hash are not in the page until that confirmation.
 */
import { getMembershipStatusAuthHeaders } from "../lib/membership/membershipStatusClient";
import { openMemberstackLoginModal } from "../lib/memberstackLogin";
import { getMemberstackReturnPath } from "../lib/memberstackReturnUrl";
import { resolveVerifiedMemberAccess } from "../lib/memberAccessClient";
import { lockedVideoPanelHtml, videoAccessErrorPanelHtml } from "../lib/videos/lockedVideoPanel";
import { CATALOG_VIDEO_EMBED_API_PATH } from "./gatedVimeoEmbedClient";

const EMBED_TIMEOUT_MS = 10_000;

function vimeoPlaybackFromEmbedSrc(src: string): { id: string; hash: string } | null {
  let url: URL;
  try {
    url = new URL(src);
  } catch {
    return null;
  }
  if (url.protocol !== "https:" || url.hostname !== "player.vimeo.com") return null;
  const match = url.pathname.match(/^\/video\/(\d+)/);
  if (!match) return null;
  const hash = url.searchParams.get("h") ?? "";
  if (hash && !/^[a-zA-Z0-9]+$/.test(hash)) return null;
  return { id: match[1], hash };
}

async function fetchCatalogEmbedSrc(contentId: string): Promise<string | null> {
  const headers = await getMembershipStatusAuthHeaders();
  const controller = typeof AbortController !== "undefined" ? new AbortController() : null;
  const timer = controller ? setTimeout(() => controller.abort(), EMBED_TIMEOUT_MS) : null;
  let response: Response;
  try {
    response = await fetch(
      `${CATALOG_VIDEO_EMBED_API_PATH}?contentId=${encodeURIComponent(contentId)}`,
      { method: "GET", headers, credentials: "same-origin", signal: controller?.signal },
    );
  } catch {
    return null;
  } finally {
    if (timer) clearTimeout(timer);
  }
  if (!response.ok) return null;
  let body: { ok?: boolean; iframeSrc?: string } | null = null;
  try {
    body = (await response.json()) as { ok?: boolean; iframeSrc?: string };
  } catch {
    return null;
  }
  const src = typeof body?.iframeSrc === "string" ? body.iframeSrc.trim() : "";
  if (body?.ok === false || !src.startsWith("https://player.vimeo.com/video/")) return null;
  return src;
}

function cardParts(button: HTMLButtonElement): { button: HTMLButtonElement; gate: HTMLElement } | null {
  const stage = button.parentElement;
  const gate = stage?.querySelector<HTMLElement>("[data-sb-video-gate]") ?? null;
  if (!gate) return null;
  return { button, gate };
}

function canRequestPlayback(button: HTMLButtonElement, viewer: string): boolean {
  return viewer === "memberAccess" || button.dataset.videoDevBypass === "true";
}

function disarm(button: HTMLButtonElement): void {
  if (button.dataset.sbVideoOpen === "true") return;
  button.classList.remove("kbm-kin-catalog-video");
  button.removeAttribute("data-vimeo-id");
  button.removeAttribute("data-vimeo-hash");
  delete button.dataset.sbArmed;
}

function showPlay(button: HTMLButtonElement, gate: HTMLElement): void {
  gate.hidden = true;
  gate.replaceChildren();
  button.hidden = false;
}

function wireGateActions(button: HTMLButtonElement, gate: HTMLElement, refresh: () => void): void {
  gate.querySelector<HTMLButtonElement>("[data-kbm-video-login]")?.addEventListener("click", (event) => {
    event.preventDefault();
    openMemberstackLoginModal(getMemberstackReturnPath());
  });
  gate.querySelector<HTMLButtonElement>("[data-kbm-video-retry]")?.addEventListener("click", (event) => {
    event.preventDefault();
    refresh();
  });
  void button;
}

function showLocked(button: HTMLButtonElement, gate: HTMLElement, showLogin: boolean, refresh: () => void): void {
  disarm(button);
  button.hidden = true;
  gate.hidden = false;
  gate.innerHTML = lockedVideoPanelHtml({
    thumbUrl: button.dataset.thumbUrl ?? "",
    showLogin,
    ctaHref: "/membership",
    ctaText: "Become a Member",
  });
  wireGateActions(button, gate, refresh);
}

function showError(button: HTMLButtonElement, gate: HTMLElement, refresh: () => void): void {
  disarm(button);
  button.hidden = true;
  gate.hidden = false;
  gate.innerHTML = videoAccessErrorPanelHtml({ thumbUrl: button.dataset.thumbUrl ?? "" });
  wireGateActions(button, gate, refresh);
}

function showChecking(button: HTMLButtonElement, gate: HTMLElement): void {
  button.hidden = true;
  gate.hidden = false;
  gate.innerHTML = `<div class="sb-video-card__checking" role="status">Checking membership…</div>`;
}

function armAndOpen(button: HTMLButtonElement, playback: { id: string; hash: string }): void {
  button.dataset.sbArmed = "1";
  button.classList.add("kbm-kin-catalog-video");
  button.setAttribute("data-vimeo-id", playback.id);
  if (playback.hash) button.setAttribute("data-vimeo-hash", playback.hash);
  else button.removeAttribute("data-vimeo-hash");
  button.click();
}

const memberButtons: HTMLButtonElement[] = [];
let authRefreshBound = false;

export function initSkillBuilderVideoGrid(root: ParentNode = document): void {
  const buttons = Array.from(root.querySelectorAll<HTMLButtonElement>("[data-sb-video-play]")).filter(
    (button) => button.dataset.sbVideoBound !== "true",
  );
  if (buttons.length === 0) return;

  for (const button of buttons) {
    button.dataset.sbVideoBound = "true";
    if (button.dataset.sbVideoOpen === "true") continue;
    memberButtons.push(button);
    button.addEventListener("click", (event) => {
      if (button.dataset.sbArmed === "1") return;
      event.preventDefault();
      event.stopPropagation();
      if (button.dataset.sbPending === "1" || button.hidden) return;
      const contentId = (button.dataset.contentId ?? "").trim();
      const parts = cardParts(button);
      if (!contentId || !parts) return;
      button.dataset.sbPending = "1";
      void (async () => {
        try {
          const verified = await resolveVerifiedMemberAccess();
          if (verified.status === "error") {
            showError(parts.button, parts.gate, () => {
              void resolveMemberCards(true);
            });
            return;
          }
          if (!canRequestPlayback(parts.button, verified.viewer)) {
            showLocked(parts.button, parts.gate, verified.viewer === "loggedOut", () => {
              void resolveMemberCards(true);
            });
            return;
          }
          const src = await fetchCatalogEmbedSrc(contentId);
          const playback = src ? vimeoPlaybackFromEmbedSrc(src) : null;
          if (!playback) {
            showError(parts.button, parts.gate, () => {
              void resolveMemberCards(true);
            });
            return;
          }
          armAndOpen(parts.button, playback);
        } finally {
          delete button.dataset.sbPending;
        }
      })();
    });
  }

  if (memberButtons.length === 0) return;
  void resolveMemberCards(false);
  if (!authRefreshBound) {
    authRefreshBound = true;
    window.addEventListener("auth:updated", () => {
      void resolveMemberCards(true);
    });
  }
}

async function resolveMemberCards(force = false): Promise<void> {
  const pending = memberButtons
    .map((button) => cardParts(button))
    .filter((parts): parts is { button: HTMLButtonElement; gate: HTMLElement } => Boolean(parts));
  if (pending.length === 0) return;

  for (const parts of pending) showChecking(parts.button, parts.gate);

  const verified = await resolveVerifiedMemberAccess({ force });
  for (const parts of pending) {
    if (verified.status === "error") {
      showError(parts.button, parts.gate, () => {
        void resolveMemberCards(true);
      });
      continue;
    }
    if (!canRequestPlayback(parts.button, verified.viewer)) {
      showLocked(parts.button, parts.gate, verified.viewer === "loggedOut", () => {
        void resolveMemberCards(true);
      });
      continue;
    }
    showPlay(parts.button, parts.gate);
  }
}
