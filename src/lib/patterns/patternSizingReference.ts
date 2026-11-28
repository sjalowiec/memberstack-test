/**
 * Read-only sizing category and standard size after a pattern has been generated.
 * Summary/Edit displays these. It does not offer a way to change them.
 */

export const PATTERN_SIZING_LOCK_NOTE =
  "To start with a different standard size, create a new pattern.";

/** Locks a builder size control when the pattern was already generated. `?new=1` stays open. */
export function setBuilderSizeControlLocked(
  select: HTMLSelectElement | null,
  locked: boolean,
): void {
  if (!select) return;
  select.disabled = locked;
  select.setAttribute("aria-disabled", locked ? "true" : "false");
  const existing = select.parentElement?.querySelector<HTMLElement>("[data-pattern-sizing-lock-note]");
  if (!locked) {
    existing?.remove();
    return;
  }
  if (existing) return;
  const note = document.createElement("p");
  note.className = "field-help";
  note.dataset.patternSizingLockNote = "";
  note.textContent = PATTERN_SIZING_LOCK_NOTE;
  select.insertAdjacentElement("afterend", note);
}

export function paintPatternSizingReference(
  root: ParentNode,
  input: { category?: string; size?: string },
): void {
  const category = input.category?.trim() ?? "";
  const size = input.size?.trim() ?? "";
  const categoryLine = root.querySelector<HTMLElement>("[data-pattern-sizing-category-line]");
  const categoryEl = root.querySelector<HTMLElement>("[data-pattern-sizing-category]");
  const sizeEl = root.querySelector<HTMLElement>("[data-pattern-sizing-size]");
  if (categoryLine) categoryLine.hidden = category.length === 0;
  if (categoryEl) categoryEl.textContent = category;
  if (sizeEl) sizeEl.textContent = size;
}
