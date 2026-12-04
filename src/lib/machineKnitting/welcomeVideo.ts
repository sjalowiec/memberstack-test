import { publicVimeoPlayerUrl } from "../videos/publicVimeoPlayerUrl";

export const WELCOME_PREVIEW_SRC = "/welcome-carriage-preview.mp4";
export const WELCOME_VIMEO_ID = "1252839588";
export const WELCOME_PLAY_LABEL = "Play welcome video";
export const WELCOME_PLAYER_TITLE = "Welcome video";

/** Stay just shy of the end so the browser keeps the last picture on screen. */
const HOLD_BEFORE_END_SECONDS = 0.05;

export function welcomeVideoPlayerUrl(): string {
  return publicVimeoPlayerUrl({
    vimeoId: WELCOME_VIMEO_ID,
    autoplay: true,
  });
}

export function welcomePreviewHoldTime(duration: number): number | null {
  if (!Number.isFinite(duration) || duration <= 0) return null;
  return Math.max(0, duration - HOLD_BEFORE_END_SECONDS);
}

function holdPreview(preview: HTMLVideoElement): void {
  const holdAt = welcomePreviewHoldTime(preview.duration);
  if (holdAt == null) {
    preview.pause();
    return;
  }
  const freeze = () => {
    preview.pause();
  };
  if (Math.abs(preview.currentTime - holdAt) > 0.01) {
    preview.addEventListener("seeked", freeze, { once: true });
    preview.currentTime = holdAt;
    return;
  }
  freeze();
}

function openWelcomeVideo(stage: HTMLElement, preview: HTMLVideoElement | null): void {
  preview?.pause();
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
}

export function mountWelcomeVideo(root: ParentNode): void {
  const scope = root.querySelector<HTMLElement>("[data-welcome-video]");
  if (!scope || scope.dataset.welcomeReady === "true") return;
  scope.dataset.welcomeReady = "true";

  const stage = scope.querySelector<HTMLElement>("[data-welcome-stage]");
  const preview = scope.querySelector<HTMLVideoElement>("[data-welcome-preview]");
  const play = scope.querySelector<HTMLButtonElement>("[data-welcome-play]");
  if (!stage || !play) return;

  if (preview) {
    preview.muted = true;
    preview.defaultMuted = true;
    preview.loop = false;
    preview.playsInline = true;
    preview.addEventListener("ended", () => {
      holdPreview(preview);
    });
    const start = () => {
      void preview.play().catch(() => {});
    };
    if (preview.readyState >= HTMLMediaElement.HAVE_FUTURE_DATA) start();
    else preview.addEventListener("canplay", start, { once: true });
  }

  play.addEventListener("click", () => {
    openWelcomeVideo(stage, preview);
  });
}
