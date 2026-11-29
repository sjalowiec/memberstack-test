import { announcementButtonLabel } from "../lib/whatsNew/announcement";
import { pageSaveEffect } from "../lib/whatsNew/billboardAdmin";
import { normalizeWhatsNewDestinationUrl } from "../lib/whatsNew/destinationUrl";
import { popupReadMoreHref } from "../lib/whatsNew/popupAnnouncement";
import {
  sanitizeBillboardHtml,
  sanitizeCardDescriptionHtml,
} from "../lib/whatsNew/sanitizeBillboardHtml";
import { normalizeVimeoUrl } from "../lib/videoReplies/vimeoUrl";
import { syncCompactRichText } from "./watsonRichTextEditor";

function fieldValue(form: HTMLFormElement, name: string): string {
  const el = form.elements.namedItem(name);
  if (
    el instanceof HTMLInputElement ||
    el instanceof HTMLTextAreaElement ||
    el instanceof HTMLSelectElement
  ) {
    return el.value;
  }
  return "";
}

function checked(form: HTMLFormElement, name: string): boolean {
  const el = form.elements.namedItem(name);
  return el instanceof HTMLInputElement && el.type === "checkbox" && el.checked;
}

function playerSrc(embedUrl: string): string {
  const join = embedUrl.includes("?") ? "&" : "?";
  return `${embedUrl}${join}title=0&byline=0&portrait=0`;
}

function setDestination(stage: HTMLElement, text: string, href: string | null): void {
  const slot = stage.querySelector<HTMLElement>("[data-preview-destination]");
  if (!slot) return;
  slot.replaceChildren();
  if (!href) {
    slot.textContent = text;
    return;
  }
  slot.append(document.createTextNode(`${text} `));
  const link = document.createElement("a");
  link.href = href;
  link.target = "_blank";
  link.rel = "noopener noreferrer";
  link.textContent = href;
  slot.append(link);
}

function renderSite(page: ParentNode, form: HTMLFormElement): void {
  const stage = page.querySelector<HTMLElement>(
    '[data-preview-stage][data-preview-kind="draft"][data-preview-surface="site"]',
  );
  if (!stage) return;
  const wrap = form.querySelector<HTMLElement>("[data-wn-popup-rte]");
  if (wrap) syncCompactRichText(wrap, sanitizeCardDescriptionHtml);
  const title = fieldValue(form, "title").trim() || "Untitled billboard";
  const introduction = sanitizeCardDescriptionHtml(fieldValue(form, "introduction"));
  const sourceCardId = fieldValue(form, "sourceCardId").trim();
  const destination = normalizeWhatsNewDestinationUrl(fieldValue(form, "buttonDestinationUrl"));
  const href = popupReadMoreHref(sourceCardId, destination.ok ? destination.value : null);
  const label = announcementButtonLabel(fieldValue(form, "buttonText"));
  const titleEl = stage.querySelector<HTMLElement>("[data-wn-announcement-title]");
  const intro = stage.querySelector<HTMLElement>("[data-wn-announcement-intro]");
  const link = stage.querySelector<HTMLAnchorElement>("[data-wn-announcement-read]");
  if (titleEl) titleEl.textContent = title;
  if (intro) {
    intro.innerHTML = introduction;
    intro.classList.toggle("wn-announce__intro--image", Boolean(intro.querySelector("img")));
  }
  if (link) {
    link.textContent = label;
    link.href = href;
  }
  const destinationText = destination.ok
    ? "Button goes to"
    : "Button destination needs a site path or https URL. Button goes to";
  setDestination(stage, destinationText, href);
}

function renderPageBillboard(page: ParentNode, form: HTMLFormElement): void {
  const stage = page.querySelector<HTMLElement>(
    '[data-preview-stage][data-preview-kind="draft"][data-preview-surface="page"]',
  );
  if (!stage) return;
  const wrap = form.querySelector<HTMLElement>("[data-wn-rte]");
  if (wrap) syncCompactRichText(wrap, sanitizeBillboardHtml);
  const headline = fieldValue(form, "headline").trim() || "Untitled billboard";
  const message = sanitizeBillboardHtml(fieldValue(form, "message"));
  const buttonText = fieldValue(form, "buttonText").trim();
  const destination = normalizeWhatsNewDestinationUrl(fieldValue(form, "buttonDestinationUrl"));
  const href = destination.ok ? destination.value : null;
  const showButton = Boolean(buttonText && href);
  const video = normalizeVimeoUrl(fieldValue(form, "videoUrl"));
  const root = stage.querySelector<HTMLElement>("[data-page-billboard]");
  const titleEl = stage.querySelector<HTMLElement>("[data-page-billboard-title]");
  const messageEl = stage.querySelector<HTMLElement>("[data-page-billboard-message]");
  const cta = stage.querySelector<HTMLAnchorElement>("[data-page-billboard-cta]");
  const media = stage.querySelector<HTMLElement>("[data-page-billboard-media]");
  const player = stage.querySelector<HTMLIFrameElement>("[data-page-billboard-player]");
  if (titleEl) titleEl.textContent = headline;
  if (messageEl) messageEl.innerHTML = message;
  if (root) {
    root.classList.toggle("whats-new__billboard--with-video", Boolean(video));
    root.classList.toggle("whats-new__billboard--text", !video);
  }
  if (cta) {
    cta.hidden = !showButton;
    cta.textContent = buttonText;
    if (href) cta.href = href;
  }
  if (media) media.hidden = !video;
  if (player && video) {
    player.src = playerSrc(video.safeVimeoEmbedUrl);
    player.title = headline;
  }
  if (!buttonText && !fieldValue(form, "buttonDestinationUrl").trim()) {
    setDestination(stage, "No button. Members will not see a button.", null);
  } else if (!showButton) {
    setDestination(
      stage,
      "Add both button text and a site path or https URL before members see a button.",
      null,
    );
  } else {
    setDestination(stage, "Button goes to", href);
  }

  const effect = page.querySelector<HTMLElement>("[data-page-publish-effect]");
  if (effect) {
    const liveTitle = effect.getAttribute("data-live-title");
    effect.textContent = pageSaveEffect({
      enabledChecked: checked(form, "enabled"),
      liveTitle: liveTitle || null,
    });
  }
}

function bindWidths(page: ParentNode): void {
  page.querySelectorAll<HTMLElement>("[data-preview-stage]").forEach((stage) => {
    const frame = stage.querySelector<HTMLElement>("[data-preview-frame]");
    stage.querySelectorAll<HTMLButtonElement>("[data-preview-width]").forEach((button) => {
      button.addEventListener("click", () => {
        const width = button.getAttribute("data-preview-width") === "mobile" ? "mobile" : "desktop";
        if (frame) frame.setAttribute("data-width", width);
        stage.querySelectorAll<HTMLButtonElement>("[data-preview-width]").forEach((other) => {
          other.setAttribute(
            "aria-pressed",
            other.getAttribute("data-preview-width") === width ? "true" : "false",
          );
        });
      });
    });
    const full = stage.querySelector<HTMLButtonElement>("[data-preview-full]");
    full?.addEventListener("click", () => {
      const workspace = stage.closest<HTMLElement>(".watson-billboards__workspace");
      const on = !workspace?.classList.contains("is-preview-full");
      workspace?.classList.toggle("is-preview-full", on);
      full.setAttribute("aria-pressed", on ? "true" : "false");
    });
  });
}

/** Updates draft previews from the open editors. Does not save or publish. */
export function initWatsonBillboardPreview(root: ParentNode = document): void {
  const page = root.querySelector<HTMLElement>("[data-billboards-admin]");
  if (!page) return;

  const siteForm = page.querySelector<HTMLFormElement>("[data-wn-popup-form]");
  const pageForm = page.querySelector<HTMLFormElement>("[data-wn-video-form]");

  const paintSite = (): void => {
    if (siteForm) renderSite(page, siteForm);
  };
  const paintPage = (): void => {
    if (pageForm) renderPageBillboard(page, pageForm);
  };

  siteForm?.addEventListener("input", paintSite);
  siteForm?.addEventListener("change", paintSite);
  pageForm?.addEventListener("input", paintPage);
  pageForm?.addEventListener("change", paintPage);
  page.addEventListener("click", (event) => {
    const target = event.target;
    if (!(target instanceof Element)) return;
    if (target.closest("[data-wn-rte-btn], [data-wn-rte-cmd]")) {
      window.setTimeout(() => {
        paintSite();
        paintPage();
      }, 0);
    }
    const edit = target.closest<HTMLButtonElement>("[data-edit-billboard]");
    if (!edit) return;
    const id = edit.getAttribute("data-edit-billboard");
    const editor = id ? document.getElementById(id) : null;
    editor?.scrollIntoView({ behavior: "smooth", block: "start" });
    editor
      ?.querySelector<HTMLElement>("[name='title'], [name='headline'], [contenteditable='true']")
      ?.focus();
  });

  bindWidths(page);
  paintSite();
  paintPage();
}
