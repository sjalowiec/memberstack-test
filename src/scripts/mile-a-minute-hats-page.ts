import {
  MILE_A_MINUTE_HATS_SIGNUP_COPY,
  MILE_A_MINUTE_HATS_SIGNUP_LOGIN_LABEL,
  clearMileAMinuteHatsSavePending,
  consumeMileAMinuteHatsSavedNotice,
  markMileAMinuteHatsSavePending,
  markMileAMinuteHatsSavedNotice,
  mileAMinuteHatsSaveRequest,
  mileAMinuteHatsSnapshotFromPattern,
  readMileAMinuteHatsDraft,
  readMileAMinuteHatsProjectRef,
  readMileAMinuteHatsSavePending,
  rememberMileAMinuteHatsProject,
  writeMileAMinuteHatsDraft,
  writeMileAMinuteHatsProjectRef,
  type MileAMinuteHatsSnapshot,
} from "../lib/knit-ables/mileAMinuteHatsProject";
import {
  calculateMileAMinuteHat,
  convertMileAMinuteSwatchDisplay,
  firstInvalidMileAMinuteSwatchGauge,
  mileAMinuteHatSizeOptions,
  type MileAMinuteDisplayUnit,
} from "../lib/knit-ables/mileAMinuteHatsMath";
import { isMemberstackLoggedInPayload } from "../lib/patterns/memberstackMember";
import {
  createCustomPatternProject,
  loadCustomPatternProject,
  updateCustomPatternProject,
} from "../lib/patterns/customPatternProjectClient";
import { readSavedPatternProjectIdFromUrl } from "../lib/patterns/savedPatternViewUrl";
import { showPublicSignupModal } from "../lib/publicSignupModal";

const GAUGE_IDS = ["mile-a-minute-hats-stitch-gauge", "mile-a-minute-hats-row-gauge"] as const;

function input(id: string): HTMLInputElement | null {
  const node = document.getElementById(id);
  return node instanceof HTMLInputElement ? node : null;
}

function sizeSelect(): HTMLSelectElement | null {
  const node = document.getElementById("mile-a-minute-hats-size");
  return node instanceof HTMLSelectElement ? node : null;
}

function readUnit(): MileAMinuteDisplayUnit {
  const hidden = document.querySelector<HTMLInputElement>(
    '[data-unit-toggle="mile-a-minute-hats"] [data-kbm-unit-value]',
  );
  return hidden?.value === "cm" ? "cm" : "in";
}

function setUnit(unit: MileAMinuteDisplayUnit): void {
  const hidden = document.querySelector<HTMLInputElement>(
    '[data-unit-toggle="mile-a-minute-hats"] [data-kbm-unit-value]',
  );
  if (hidden) hidden.value = unit;
  document
    .querySelectorAll<HTMLButtonElement>('[data-unit-toggle="mile-a-minute-hats"] [data-unit]')
    .forEach((button) => {
      const selected = button.dataset.unit === unit;
      button.classList.toggle("active", selected);
      button.setAttribute("aria-pressed", selected ? "true" : "false");
    });
}

function paintSizeOptions(unit: MileAMinuteDisplayUnit, selected: string): void {
  const select = sizeSelect();
  if (!select) return;
  const displayUnit = unit === "cm" ? "cm" : "inches";
  const options = mileAMinuteHatSizeOptions(displayUnit);
  select.replaceChildren(
    ...options.map((option) => {
      const node = document.createElement("option");
      node.value = option.size;
      node.textContent = option.label;
      node.selected = option.size === selected;
      return node;
    }),
  );
  if (selected && [...select.options].some((option) => option.value === selected)) {
    select.value = selected;
  }
}

function currentSnapshot(): MileAMinuteHatsSnapshot | null {
  const size = sizeSelect()?.value ?? "";
  const stitchGauge = Number(input("mile-a-minute-hats-stitch-gauge")?.value ?? "");
  const rowGauge = Number(input("mile-a-minute-hats-row-gauge")?.value ?? "");
  if (!size || firstInvalidMileAMinuteSwatchGauge(stitchGauge, rowGauge)) return null;
  return { size, unit: readUnit(), stitchGauge, rowGauge };
}

function calculatedHat(snapshot: MileAMinuteHatsSnapshot) {
  return calculateMileAMinuteHat({
    size: snapshot.size,
    unit: snapshot.unit,
    stitchGaugeDisplay: snapshot.stitchGauge,
    rowGaugeDisplay: snapshot.rowGauge,
  });
}

function renderResults(): void {
  const results = document.querySelector("[data-mile-a-minute-results]");
  const save = document.querySelector("[data-mile-a-minute-save]");
  if (!(results instanceof HTMLElement)) return;
  const snapshot = currentSnapshot();
  const calculated = snapshot ? calculatedHat(snapshot) : null;
  if (!snapshot || !calculated?.ok) {
    results.textContent = "Enter your stitch and row gauge to see the cast-on and row count.";
    if (save instanceof HTMLElement) save.hidden = true;
    return;
  }
  results.replaceChildren();
  const castOn = document.createElement("p");
  castOn.textContent = `Cast on ${calculated.castOnStitches} stitches.`;
  const rows = document.createElement("p");
  rows.textContent = `Knit ${calculated.mainYarnRows} rows in your main yarn for one rectangle.`;
  const note = document.createElement("p");
  note.textContent =
    "This row count is the main yarn only. Scrap-yarn rows and the ravel-cord row are not included.";
  results.append(castOn, rows, note);
  if (save instanceof HTMLElement) save.hidden = false;
}

function convertGauge(fromUnit: MileAMinuteDisplayUnit, toUnit: MileAMinuteDisplayUnit): void {
  for (const id of GAUGE_IDS) {
    const node = input(id);
    if (!node) continue;
    node.value = convertMileAMinuteSwatchDisplay(node.value, fromUnit, toUnit);
  }
}

function applySnapshot(snapshot: MileAMinuteHatsSnapshot): void {
  setUnit(snapshot.unit);
  paintSizeOptions(snapshot.unit, snapshot.size);
  const stitch = input("mile-a-minute-hats-stitch-gauge");
  const row = input("mile-a-minute-hats-row-gauge");
  if (stitch) stitch.value = String(snapshot.stitchGauge);
  if (row) row.value = String(snapshot.rowGauge);
}

function setSaveStatus(message: string): void {
  const status = document.querySelector("[data-mile-a-minute-save-status]");
  if (!(status instanceof HTMLElement)) return;
  status.textContent = message;
  status.hidden = message.length === 0;
}

async function visitorIsSignedIn(): Promise<boolean> {
  const memberstack = window.$memberstackDom;
  if (!memberstack?.getCurrentMember) return false;
  try {
    return isMemberstackLoggedInPayload(await memberstack.getCurrentMember());
  } catch {
    return false;
  }
}

function returnPath(): string {
  return window.location.pathname + window.location.search + window.location.hash;
}

function openFreeAccountSignup(): void {
  const subtitle = document.querySelector(".public-signup-modal__subtitle");
  if (subtitle) subtitle.textContent = MILE_A_MINUTE_HATS_SIGNUP_COPY;
  const login = document.querySelector("[data-public-signup-login]");
  if (login) login.textContent = MILE_A_MINUTE_HATS_SIGNUP_LOGIN_LABEL;
  markMileAMinuteHatsSavePending();
  showPublicSignupModal({ redirectPath: returnPath() });
  window.setTimeout(() => {
    const email = document.getElementById("public-signup-email");
    if (email instanceof HTMLInputElement) email.focus();
  }, 0);
}

let saveInFlight = false;

async function commitSave(snapshot: MileAMinuteHatsSnapshot): Promise<boolean> {
  if (saveInFlight) return false;
  saveInFlight = true;
  setSaveStatus("Saving…");
  try {
    const request = mileAMinuteHatsSaveRequest(snapshot);
    const existing = readMileAMinuteHatsProjectRef();
    const saved = existing
      ? await updateCustomPatternProject({ ...request, id: existing.id, version: existing.version })
      : await createCustomPatternProject(request);
    if (!saved.ok) {
      setSaveStatus(saved.error || "Could not save this hat.");
      return false;
    }
    rememberMileAMinuteHatsProject(saved.project);
    writeMileAMinuteHatsProjectRef({ id: saved.project.id, version: saved.project.version });
    clearMileAMinuteHatsSavePending();
    markMileAMinuteHatsSavedNotice();
    const url = new URL(window.location.href);
    url.searchParams.set("project", saved.project.id);
    window.history.replaceState({}, "", `${url.pathname}${url.search}${url.hash}`);
    setSaveStatus("Saved to My Patterns.");
    return true;
  } finally {
    saveInFlight = false;
  }
}

async function completePendingSave(): Promise<boolean> {
  if (!readMileAMinuteHatsSavePending()) return false;
  if (!(await visitorIsSignedIn())) return false;
  const snapshot = currentSnapshot();
  if (!snapshot || !calculatedHat(snapshot).ok) return false;
  return commitSave(snapshot);
}

async function resumePendingSave(attempt = 0): Promise<void> {
  if (readMileAMinuteHatsSavePending()) {
    if (await visitorIsSignedIn()) {
      await completePendingSave();
      return;
    }
    if (attempt < 10) {
      window.setTimeout(() => {
        void resumePendingSave(attempt + 1);
      }, 400);
      return;
    }
  }
  if (consumeMileAMinuteHatsSavedNotice()) setSaveStatus("Saved to My Patterns.");
}

async function saveHat(): Promise<void> {
  const snapshot = currentSnapshot();
  if (!snapshot || !calculatedHat(snapshot).ok) return;
  writeMileAMinuteHatsDraft(snapshot);
  if (!(await visitorIsSignedIn())) {
    openFreeAccountSignup();
    return;
  }
  await commitSave(snapshot);
}

async function restoreSavedProject(projectId: string): Promise<boolean> {
  const loaded = await loadCustomPatternProject(projectId);
  if (!loaded.ok) return false;
  const snapshot = mileAMinuteHatsSnapshotFromPattern(loaded.project.pattern);
  if (!snapshot) return false;
  rememberMileAMinuteHatsProject(loaded.project);
  applySnapshot(snapshot);
  return true;
}

function hideMissingPhoto(selector: string, removeHeroClass: boolean): void {
  const photo = document.querySelector(selector);
  if (!(photo instanceof HTMLImageElement)) return;
  const hide = (): void => {
    photo.closest("figure")?.remove();
    if (removeHeroClass) {
      document.querySelector(".knit-able-hero")?.classList.remove("knit-able-hero--has-photo");
    }
  };
  if (photo.complete && photo.naturalWidth === 0) hide();
  photo.addEventListener("error", hide);
}

export function initMileAMinuteHatsPage(): void {
  const root = document.querySelector("[data-mile-a-minute-hats]");
  if (!(root instanceof HTMLElement)) return;
  hideMissingPhoto("[data-mile-a-minute-photo]", true);
  hideMissingPhoto("[data-mile-a-minute-machine-photo]", false);
  const size = sizeSelect();
  if (!size) return;

  let unit = readUnit();
  const projectId = readSavedPatternProjectIdFromUrl();
  const draft = projectId ? null : readMileAMinuteHatsDraft();
  if (draft) {
    applySnapshot(draft);
    unit = draft.unit;
  } else if (!projectId) {
    paintSizeOptions(unit, size.value);
  }

  root.querySelector("[data-mile-a-minute-build]")?.addEventListener("click", () => {
    window.setTimeout(() => size.focus(), 0);
  });
  root.querySelector("[data-mile-a-minute-save]")?.addEventListener("click", () => {
    void saveHat();
  });
  size.addEventListener("change", () => {
    renderResults();
  });
  root.addEventListener("input", (event) => {
    const target = event.target;
    if (!(target instanceof HTMLInputElement)) return;
    if (target.id !== GAUGE_IDS[0] && target.id !== GAUGE_IDS[1]) return;
    renderResults();
  });

  const resumeSave = (): void => {
    void resumePendingSave();
  };
  window.addEventListener("auth:updated", resumeSave);
  window.$memberstackDom?.on?.("member.login", resumeSave);
  window.addEventListener("kbm:units-change", ((event: CustomEvent<{ unit?: string; toggleId?: string }>) => {
    if (event.detail?.toggleId && event.detail.toggleId !== "mile-a-minute-hats") return;
    const next: MileAMinuteDisplayUnit = event.detail?.unit === "cm" ? "cm" : "in";
    if (next === unit) return;
    convertGauge(unit, next);
    unit = next;
    paintSizeOptions(unit, size.value);
    renderResults();
  }) as EventListener);

  if (!projectId) {
    renderResults();
    void resumePendingSave();
    return;
  }
  void restoreSavedProject(projectId).then((restored) => {
    if (!restored) setSaveStatus("Could not reopen that saved hat.");
    renderResults();
    void resumePendingSave();
  });
}
