import { publicVimeoPlayerUrl } from "../videos/publicVimeoPlayerUrl";

export const WELCOME_STILL_SRC = "/welcome-static.webp";
export const WELCOME_VIMEO_ID = "1252839588";
export const WELCOME_PLAY_LABEL = "Play welcome video";
export const WELCOME_PLAYER_TITLE = "Welcome video";

export function welcomeVideoPlayerUrl(): string {
  return publicVimeoPlayerUrl({
    vimeoId: WELCOME_VIMEO_ID,
    autoplay: true,
  });
}

function openWelcomeVideo(stage: HTMLElement): void {
  const iframe = document.createElement("iframe");
  iframe.className = "fts-welcome__player";
  iframe.src = welcomeVideoPlayerUrl();
  iframe.title = WELCOME_PLAYER_TITLE;
  iframe.allow = "autoplay; fullscreen; picture-in-picture";
  iframe.allowFullscreen = true;
  iframe.setAttribute(
    "style",
    "position:absolute;inset:0;width:100%;height:100%;border:0;background:#111;",
  );
  stage.replaceChildren(iframe);
  iframe.focus();
}

export function mountWelcomeVideo(root: ParentNode): void {
  const scope = root.querySelector<HTMLElement>("[data-welcome-video]");
  if (!scope || scope.dataset.welcomeReady === "true") return;
  scope.dataset.welcomeReady = "true";

  const stage = scope.querySelector<HTMLElement>("[data-welcome-stage]");
  const play = scope.querySelector<HTMLButtonElement>("[data-welcome-play]");
  if (!stage || !play) return;

  play.addEventListener("click", () => {
    openWelcomeVideo(stage);
  });
}
