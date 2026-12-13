/** Local practice checkboxes. One browser remembers its own ticks. */

import { cmsPlainText } from "./richText";

export function practiceStepKey(text: string): string {
  const plain = cmsPlainText(text).toLowerCase();
  let hash = 5381;
  for (let i = 0; i < plain.length; i += 1) {
    hash = ((hash << 5) + hash) ^ plain.charCodeAt(i);
  }
  return (hash >>> 0).toString(36);
}

export function practiceCheckStorageKey(reactionId: string): string {
  const safe = String(reactionId || "").replace(/[^a-zA-Z0-9._-]/g, "_").slice(0, 80);
  return `kin_sb_practice_${safe}`;
}

export function readPracticeCheckMap(raw: string | null): Record<string, boolean> {
  if (!raw) return {};
  try {
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return {};
    const map: Record<string, boolean> = {};
    for (const [key, value] of Object.entries(parsed)) {
      if (value === true && /^[a-z0-9]+$/i.test(key)) map[key] = true;
    }
    return map;
  } catch {
    return {};
  }
}

/** A link inside a step must not change the checkbox, including a glossary entry. */
export function practiceStepClickKeepsCheckbox(target: EventTarget | null): boolean {
  const node = target as { closest?: (selector: string) => unknown } | null;
  if (!node || typeof node.closest !== "function") return false;
  return Boolean(node.closest("a[href]"));
}

export function bindPracticeCheckList(
  list: HTMLElement,
  storage: Pick<Storage, "getItem" | "setItem"> | null,
): void {
  if (list.dataset.sbChecksBound === "true") return;
  list.dataset.sbChecksBound = "true";
  const reactionId = list.getAttribute("data-sb-practice-checks") || "";
  const keyName = practiceCheckStorageKey(reactionId);
  const boxes = () => Array.from(list.querySelectorAll<HTMLInputElement>("[data-sb-step-check]"));

  const paint = (saved: Record<string, boolean>) => {
    for (const box of boxes()) {
      const key = box.getAttribute("data-step-key") || "";
      box.checked = Boolean(key && saved[key]);
      box.closest(".sb-machine-step")?.classList.toggle("is-checked", box.checked);
    }
  };

  paint(readPracticeCheckMap(storage ? storage.getItem(keyName) : null));
  list.addEventListener("click", (event) => {
    if (!practiceStepClickKeepsCheckbox(event.target)) return;
    const step = event.target instanceof Element ? event.target.closest(".sb-machine-step") : null;
    const box = step?.querySelector<HTMLInputElement>("[data-sb-step-check]");
    if (!box) return;
    const checked = box.checked;
    queueMicrotask(() => {
      if (box.checked === checked) return;
      box.checked = checked;
      box.dispatchEvent(new Event("change", { bubbles: true }));
    });
  });
  list.addEventListener("change", () => {
    const map: Record<string, boolean> = {};
    for (const box of boxes()) {
      const key = box.getAttribute("data-step-key") || "";
      if (key && box.checked) map[key] = true;
      box.closest(".sb-machine-step")?.classList.toggle("is-checked", box.checked);
    }
    if (!storage) return;
    try {
      storage.setItem(keyName, JSON.stringify(map));
    } catch {
      /* private mode */
    }
  });
}
