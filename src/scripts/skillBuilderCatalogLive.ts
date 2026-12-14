/**
 * Append published Watson Skill Builders to the existing catalog.
 * Hard-coded cards stay in the page. Drafts are not returned by the API.
 */

type CatalogItem = {
  title?: unknown;
  subtitle?: unknown;
  href?: unknown;
  image?: unknown;
};

function isSafeHref(value: string): boolean {
  return value.startsWith("/learn/skill-builders/") && !value.includes("..") && !value.includes("//");
}

function isSafeImage(value: string): boolean {
  return value.startsWith("/") && !value.startsWith("//") && !value.includes("..");
}

function text(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

function fillCard(root: HTMLElement, item: { title: string; subtitle: string; href: string; image: string }): void {
  root.querySelectorAll(".skill-builders-card__title").forEach((node) => {
    node.textContent = item.title;
  });
  root.querySelectorAll(".skill-builders-card__subtitle").forEach((node) => {
    if (!(node instanceof HTMLElement)) return;
    node.textContent = item.subtitle;
    node.hidden = !item.subtitle;
  });
  root.querySelectorAll("a.skill-builders-card").forEach((node) => {
    if (!(node instanceof HTMLAnchorElement)) return;
    node.href = item.href;
    node.removeAttribute("data-ms-modal");
    node.removeAttribute("data-ms-redirect");
  });
  const media = root.querySelector(".skill-builders-card__media");
  if (media instanceof HTMLElement) {
    media.classList.toggle("skill-builders-card__media--contain", Boolean(item.image));
  }
  const image = root.querySelector("img");
  const placeholder = root.querySelector(".skill-builders-card__placeholder");
  if (image instanceof HTMLImageElement && item.image) {
    image.src = item.image;
    image.hidden = false;
    if (placeholder instanceof HTMLElement) placeholder.hidden = true;
  } else if (image instanceof HTMLImageElement) {
    image.hidden = true;
    image.removeAttribute("src");
    if (placeholder instanceof HTMLElement) placeholder.hidden = false;
  }
}

export async function mountPublishedSkillBuilderCards(
  fetchImpl: typeof fetch = fetch,
): Promise<void> {
  const guestList = document.querySelector("[data-sb-cms-list='guest']");
  const memberList = document.querySelector("[data-sb-cms-list='member']");
  const guestTemplate = document.querySelector("template[data-sb-cms-guest-template]");
  const memberTemplate = document.querySelector("template[data-sb-cms-member-template]");
  if (!(guestList instanceof HTMLElement) || !(memberList instanceof HTMLElement)) return;
  if (!(guestTemplate instanceof HTMLTemplateElement) || !(memberTemplate instanceof HTMLTemplateElement)) return;

  guestList.querySelectorAll("[data-sb-cms-card]").forEach((node) => node.remove());
  memberList.querySelectorAll("[data-sb-cms-card]").forEach((node) => node.remove());

  let items: CatalogItem[] = [];
  try {
    const response = await fetchImpl("/api/skill-builders/catalog", { headers: { Accept: "application/json" } });
    if (!response.ok) return;
    const body = (await response.json()) as { ok?: boolean; items?: CatalogItem[] };
    if (!body.ok || !Array.isArray(body.items)) return;
    items = body.items;
  } catch {
    return;
  }

  for (const raw of items) {
    const title = text(raw.title);
    const href = text(raw.href);
    if (!title || !isSafeHref(href)) continue;
    const item = {
      title,
      subtitle: text(raw.subtitle),
      href,
      image: isSafeImage(text(raw.image)) ? text(raw.image) : "",
    };

    const guestCard = guestTemplate.content.firstElementChild?.cloneNode(true);
    const memberCard = memberTemplate.content.firstElementChild?.cloneNode(true);
    if (guestCard instanceof HTMLElement) {
      guestCard.dataset.sbCmsCard = "true";
      fillCard(guestCard, item);
      guestList.append(guestCard);
    }
    if (memberCard instanceof HTMLElement) {
      memberCard.dataset.sbCmsCard = "true";
      fillCard(memberCard, item);
      memberList.append(memberCard);
    }
  }

  window.dispatchEvent(new Event("auth:updated"));
}
