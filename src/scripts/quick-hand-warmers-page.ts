import { hydrateGlossaryTooltipPlaceholders } from "../lib/glossary/glossaryTooltipHydrate";
import { handWarmerMeasurementDiagram } from "../lib/knit-ables/quickHandWarmersDiagram";
import { handWarmerInstructionListHtml } from "../lib/knit-ables/quickHandWarmersInstructionHtml";
import { handWarmerPrintFactLines } from "../lib/knit-ables/quickHandWarmersPrint";
import {
  QUICK_HAND_WARMERS_SIGNUP_COPY,
  QUICK_HAND_WARMERS_SIGNUP_LOGIN_LABEL,
  clearQuickHandWarmersSavePending,
  consumeQuickHandWarmersSavedNotice,
  markQuickHandWarmersSavePending,
  markQuickHandWarmersSavedNotice,
  quickHandWarmersSaveRequest,
  quickHandWarmersSnapshotFromPattern,
  readQuickHandWarmersDraft,
  readQuickHandWarmersProjectRef,
  readQuickHandWarmersSavePending,
  rememberQuickHandWarmersProject,
  writeQuickHandWarmersDraft,
  writeQuickHandWarmersProjectRef,
  type QuickHandWarmersSnapshot,
} from "../lib/knit-ables/quickHandWarmersProject";
import {
  QUICK_HAND_WARMERS_BUILDER_HEADING,
  QUICK_HAND_WARMERS_PRINT_GAUGE_MESSAGE,
} from "../lib/knit-ables/quickHandWarmers";
import { isMemberstackLoggedInPayload } from "../lib/patterns/memberstackMember";
import { applyPatternPrintLayout } from "../lib/patterns/patternPrintLayout";
import {
  createCustomPatternProject,
  loadCustomPatternProject,
  updateCustomPatternProject,
} from "../lib/patterns/customPatternProjectClient";
import { readSavedPatternProjectIdFromUrl } from "../lib/patterns/savedPatternViewUrl";
import { inchesToCmRounded } from "../lib/patterns/patternMeasurementDisplayUnit";
import { showPublicSignupModal } from "../lib/publicSignupModal";
import {
  handWarmerInvalidMeasurementMessage,
  handWarmerUnusualMeasurementMessage,
  judgeHandWarmerMeasurement,
} from "../lib/knit-ables/quickHandWarmersMeasurementGuard";
import {
  calculateHandWarmer,
  convertHandWarmerSwatchDisplay,
  displayedHandWarmerMeasurementsForSize,
  firstInvalidHandWarmerSwatchGauge,
  formatHandWarmerInches,
  handWarmerInstructionLines,
  handWarmerPerInchFromSwatch,
  handWarmerSwatchCountIsValid,
  handWarmerTotalLengthInches,
  sumHandWarmerInches,
  type HandWarmerInstructions,
  type HandWarmerMeasurements,
} from "../lib/knit-ables/quickHandWarmersMath";

type Unit = "in" | "cm";

const MEASUREMENT_IDS = [
  "hand-warmers-hand-circ",
  "hand-warmers-thumb-start",
  "hand-warmers-thumb-opening",
  "hand-warmers-finger-top",
] as const;

const SECTION_IDS = [
  "hand-warmers-thumb-start",
  "hand-warmers-thumb-opening",
  "hand-warmers-finger-top",
] as const;

const TOTAL_LENGTH_ID = "hand-warmers-total-length";

const MEASUREMENT_KEYS = {
  "hand-warmers-hand-circ": "handCircumferenceInches",
  "hand-warmers-thumb-start": "thumbStartInches",
  "hand-warmers-thumb-opening": "thumbOpeningInches",
  "hand-warmers-finger-top": "fingerTopInches",
} as const;

/** Last measurements that were accepted into the diagram, total, and instructions. */
let committedMeasurements: HandWarmerMeasurements | null = null;

function field(id: string): HTMLInputElement | HTMLSelectElement | null {
  const node = document.getElementById(id);
  return node instanceof HTMLInputElement || node instanceof HTMLSelectElement ? node : null;
}

function input(id: string): HTMLInputElement | null {
  const node = field(id);
  return node instanceof HTMLInputElement ? node : null;
}

function readUnit(): Unit {
  const hidden = document.querySelector<HTMLInputElement>(
    '[data-unit-toggle="hand-warmers"] [data-kbm-unit-value]',
  );
  return hidden?.value === "cm" ? "cm" : "in";
}

function showInches(inches: number, unit: Unit): string {
  if (!(inches > 0)) return "";
  if (unit === "cm") return String(inchesToCmRounded(inches));
  return formatHandWarmerInches(inches);
}

function isMeasurementField(id: string): id is (typeof MEASUREMENT_IDS)[number] {
  return (MEASUREMENT_IDS as readonly string[]).includes(id);
}

function displayedMeasurement(id: (typeof MEASUREMENT_IDS)[number], unit: Unit): string {
  if (!committedMeasurements) return "";
  return showInches(committedMeasurements[MEASUREMENT_KEYS[id]], unit);
}

function measurementsMatchCommitted(): boolean {
  if (!committedMeasurements) return false;
  const unit = readUnit();
  return MEASUREMENT_IDS.every((id) => (input(id)?.value ?? "").trim() === displayedMeasurement(id, unit));
}

function paintMeasurementGuard(
  id: (typeof MEASUREMENT_IDS)[number],
  message: string | null,
  confirm: boolean,
): void {
  const guard = document.querySelector<HTMLElement>(`[data-hand-warmer-guard="${id}"]`);
  const text = guard?.querySelector<HTMLElement>("[data-hand-warmer-guard-text]");
  const use = guard?.querySelector<HTMLButtonElement>("[data-hand-warmer-use]");
  const measurement = input(id);
  const chip = measurement?.closest(".hand-warmer-chip");
  if (!(guard instanceof HTMLElement) || !text) return;
  if (!message) {
    guard.hidden = true;
    text.textContent = "";
    if (use) use.hidden = true;
    measurement?.setAttribute("aria-invalid", "false");
    measurement?.removeAttribute("aria-describedby");
    chip?.classList.remove("hand-warmer-chip--held");
    return;
  }
  guard.hidden = false;
  text.textContent = message;
  if (use) use.hidden = !confirm;
  measurement?.setAttribute("aria-invalid", "true");
  measurement?.setAttribute("aria-describedby", guard.id);
  chip?.classList.add("hand-warmer-chip--held");
}

function clearMeasurementGuards(): void {
  for (const id of MEASUREMENT_IDS) paintMeasurementGuard(id, null, false);
}

function rememberMeasurements(measurements: HandWarmerMeasurements): void {
  committedMeasurements = {
    ...measurements,
    fingerEdgeInches: handWarmerTotalLengthInches(measurements),
  };
  clearMeasurementGuards();
}

function paintTotalLength(): void {
  const node = input(TOTAL_LENGTH_ID);
  if (!node || !committedMeasurements) return;
  const unit = readUnit();
  const parts = SECTION_IDS.map((id) => Number(displayedMeasurement(id, unit)));
  if (parts.some((value) => !(value > 0))) {
    node.value = "";
    return;
  }
  node.value = formatHandWarmerInches(sumHandWarmerInches(parts));
}

function writeMeasurements(measurements: HandWarmerMeasurements, unit: Unit): void {
  const values: Record<(typeof MEASUREMENT_IDS)[number], number> = {
    "hand-warmers-hand-circ": measurements.handCircumferenceInches,
    "hand-warmers-thumb-start": measurements.thumbStartInches,
    "hand-warmers-thumb-opening": measurements.thumbOpeningInches,
    "hand-warmers-finger-top": measurements.fingerTopInches,
  };
  rememberMeasurements(measurements);
  for (const id of MEASUREMENT_IDS) {
    const node = input(id);
    if (node) node.value = showInches(values[id], unit);
  }
  paintTotalLength();
}

function paintUnitSuffix(unit: Unit): void {
  const suffix = unit === "cm" ? "cm" : "in";
  document.querySelectorAll<HTMLElement>("[data-hand-warmer-unit]").forEach((node) => {
    node.textContent = suffix;
  });
}

function invalidChipId(message: string): (typeof MEASUREMENT_IDS)[number] | null {
  if (message.includes("hand circumference")) return "hand-warmers-hand-circ";
  if (message.includes("top of the thumb") || message.includes("top of thumb")) {
    return "hand-warmers-finger-top";
  }
  if (message.includes("cast-on to thumb")) return "hand-warmers-thumb-start";
  if (message.includes("lower thumb")) return "hand-warmers-thumb-start";
  if (message.includes("thumb opening") || message.includes("thumb markers") || message.includes("upper thumb")) {
    return "hand-warmers-thumb-opening";
  }
  return null;
}

function chipsSitOnDrawing(): boolean {
  const builder = document.querySelector<HTMLElement>(".hand-warmer-builder");
  if (!builder) return true;
  return builder.getBoundingClientRect().width > 640;
}

function paintDiagram(
  measurements: HandWarmerMeasurements,
  instructions: HandWarmerInstructions | null,
): void {
  const host = document.querySelector<HTMLElement>("[data-hand-warmer-diagram]");
  if (!host) return;
  const diagram = handWarmerMeasurementDiagram({
    measurements,
    instructions,
    chipRoom: chipsSitOnDrawing(),
  });
  host.innerHTML = diagram.svg;
  for (const anchor of diagram.anchors) {
    const chip = document.querySelector<HTMLElement>(`[data-hand-warmer-chip="${anchor.id}"]`);
    if (!chip) continue;
    chip.style.left = `${anchor.x}%`;
    chip.style.top = `${anchor.y}%`;
  }
}

function paintValidity(message: string): void {
  const invalidId = message ? invalidChipId(message) : null;
  for (const id of MEASUREMENT_IDS) {
    const guard = document.querySelector(`[data-hand-warmer-guard="${id}"]`);
    if (guard instanceof HTMLElement && !guard.hidden) continue;
    const fieldNode = input(id);
    const chip = fieldNode?.closest(".hand-warmer-chip");
    const invalid = id === invalidId;
    fieldNode?.setAttribute("aria-invalid", invalid ? "true" : "false");
    chip?.classList.toggle("hand-warmer-chip--invalid", invalid);
  }
}

function currentSnapshot(): QuickHandWarmersSnapshot | null {
  if (!committedMeasurements || !measurementsMatchCommitted()) return null;
  const unit = readUnit();
  const measurements = committedMeasurements;
  const stitchGauge = Number(input("hand-warmers-stitch-gauge")?.value ?? "");
  const rowGauge = Number(input("hand-warmers-row-gauge")?.value ?? "");
  const size = field("hand-warmers-size");
  if (!(size instanceof HTMLSelectElement)) return null;
  if (firstInvalidHandWarmerSwatchGauge(stitchGauge, rowGauge)) return null;
  if (!Object.values(measurements).every((value) => value > 0)) return null;
  return {
    size: size.value,
    unit,
    stitchGauge,
    rowGauge,
    measurements,
  };
}

function setSaveVisible(visible: boolean): void {
  const save = document.querySelector("[data-hand-warmer-save]");
  if (save instanceof HTMLElement) save.hidden = !visible;
}

function markGaugeField(id: string, invalid: boolean): void {
  const gaugeField = input(id);
  if (!gaugeField) return;
  gaugeField.setAttribute("aria-invalid", invalid ? "true" : "false");
  if (invalid) gaugeField.setAttribute("aria-errormessage", "hand-warmers-gauge-print-message");
  else gaugeField.removeAttribute("aria-errormessage");
}

/** Shows the print message only after Print is clicked, and clears it once both gauges are valid. */
function paintPrintGaugePrompt(stitch: number, row: number, reveal: boolean): "stitch" | "row" | null {
  const invalid = firstInvalidHandWarmerSwatchGauge(stitch, row);
  const message = document.getElementById("hand-warmers-gauge-print-message");
  if (!(message instanceof HTMLElement)) return invalid;
  if (invalid === null) {
    message.hidden = true;
    message.textContent = "";
  } else if (reveal || !message.hidden) {
    message.hidden = false;
    message.textContent = QUICK_HAND_WARMERS_PRINT_GAUGE_MESSAGE;
  }
  const showing = !message.hidden;
  markGaugeField("hand-warmers-stitch-gauge", showing && !handWarmerSwatchCountIsValid(stitch));
  markGaugeField("hand-warmers-row-gauge", showing && !handWarmerSwatchCountIsValid(row));
  return invalid;
}

function focusGaugeField(which: "stitch" | "row"): void {
  const gaugeField = input(which === "stitch" ? "hand-warmers-stitch-gauge" : "hand-warmers-row-gauge");
  if (!gaugeField) return;
  gaugeField.focus({ preventScroll: true });
  gaugeField.scrollIntoView({ block: "center", behavior: "smooth" });
}

function paintPrintFacts(snapshot: QuickHandWarmersSnapshot | null): void {
  const list = document.querySelector("[data-hand-warmer-print-facts]");
  if (!(list instanceof HTMLElement)) return;
  list.replaceChildren();
  if (!snapshot) return;
  const size = field("hand-warmers-size");
  const selected = size instanceof HTMLSelectElement ? size.selectedOptions[0]?.textContent?.trim() : "";
  for (const line of handWarmerPrintFactLines(snapshot, selected || snapshot.size)) {
    const item = document.createElement("li");
    item.textContent = line;
    list.append(item);
  }
}

function render(): void {
  const output = document.getElementById("hand-warmers-instructions");
  if (!output || !committedMeasurements) return;
  paintTotalLength();
  const unit = readUnit();
  const measurements = committedMeasurements;
  const stitchRaw = Number(input("hand-warmers-stitch-gauge")?.value ?? "");
  const rowRaw = Number(input("hand-warmers-row-gauge")?.value ?? "");
  const hasGauge = paintPrintGaugePrompt(stitchRaw, rowRaw, false) === null;
  let instructions: HandWarmerInstructions | null = null;
  let error = "";
  if (hasGauge) {
    const result = calculateHandWarmer(
      measurements,
      handWarmerPerInchFromSwatch(stitchRaw, rowRaw, unit),
    );
    if (result.ok) instructions = result.instructions;
    else error = result.message;
  }
  paintDiagram(measurements, instructions);
  paintValidity(error);
  const snapshot = instructions ? currentSnapshot() : null;
  paintPrintFacts(snapshot);
  setSaveVisible(Boolean(snapshot));
  if (snapshot) writeQuickHandWarmersDraft(snapshot);
  if (!hasGauge) {
    output.innerHTML =
      "<p data-hand-warmer-prompt>Enter your stitch gauge and row gauge to see the instructions.</p>";
    return;
  }
  if (error) {
    output.innerHTML = `<p data-hand-warmer-error>${error}</p>`;
    return;
  }
  const lines = handWarmerInstructionLines(instructions!);
  output.innerHTML = handWarmerInstructionListHtml(lines);
  hydrateGlossaryTooltipPlaceholders(output);
}

function ensureHandWarmerVideoModal(): HTMLElement {
  const existing = document.querySelector("[data-sleeveless-video-modal]");
  if (existing instanceof HTMLElement) return existing;

  const modal = document.createElement("div");
  modal.className = "sleeveless-diagram-modal";
  modal.hidden = true;
  modal.setAttribute("data-sleeveless-video-modal", "");
  modal.setAttribute("role", "dialog");
  modal.setAttribute("aria-modal", "true");
  modal.setAttribute("aria-label", "Video tutorial");
  modal.innerHTML = `
    <div class="sleeveless-diagram-modal__dialog" data-sleeveless-video-dialog>
      <button type="button" class="sleeveless-diagram-modal__close" data-sleeveless-video-close aria-label="Close video tutorial">X</button>
      <div class="sleeveless-diagram-modal__content" data-sleeveless-video-content></div>
    </div>
  `;
  document.body.appendChild(modal);
  modal.addEventListener("click", (event) => {
    const target = event.target;
    if (!(target instanceof Element)) return;
    if (target.closest("[data-sleeveless-video-close]")) {
      closeHandWarmerVideoModal();
      return;
    }
    if (!target.closest("[data-sleeveless-video-dialog]")) closeHandWarmerVideoModal();
  });
  return modal;
}

function closeHandWarmerVideoModal(): void {
  const modal = document.querySelector("[data-sleeveless-video-modal]");
  if (!(modal instanceof HTMLElement)) return;
  const content = modal.querySelector("[data-sleeveless-video-content]");
  if (content) content.replaceChildren();
  modal.hidden = true;
  document.body.classList.remove("sleeveless-diagram-modal-open");
}

function openHandWarmerVideoModal(contentId: string): void {
  const modal = ensureHandWarmerVideoModal();
  const content = modal.querySelector("[data-sleeveless-video-content]");
  if (!(content instanceof HTMLElement)) return;
  const frame = document.createElement("iframe");
  frame.title = "Video tutorial";
  frame.src = `/pages/videos/modal/${encodeURIComponent(contentId)}`;
  frame.setAttribute("allow", "autoplay; fullscreen; picture-in-picture");
  frame.setAttribute("allowfullscreen", "");
  content.replaceChildren(frame);
  modal.hidden = false;
  document.body.classList.add("sleeveless-diagram-modal-open");
  const close = modal.querySelector("[data-sleeveless-video-close]");
  if (close instanceof HTMLButtonElement) close.focus();
}

function bindHandWarmerTechniqueVideos(root: HTMLElement): void {
  root.addEventListener("click", (event) => {
    const target = event.target;
    if (!(target instanceof Element)) return;
    const link = target.closest("a.pattern-video-modal-link[data-video-id]");
    if (!(link instanceof HTMLAnchorElement) || !root.contains(link)) return;
    const contentId = link.getAttribute("data-content-id")?.trim() || link.getAttribute("data-video-id")?.trim();
    if (!contentId || !/^\d+$/.test(contentId)) return;
    event.preventDefault();
    openHandWarmerVideoModal(contentId);
  });
  document.addEventListener("keydown", (event) => {
    if (event.key !== "Escape") return;
    closeHandWarmerVideoModal();
  });
}

function applySize(size: string, unit: Unit): void {
  const measurements = displayedHandWarmerMeasurementsForSize(size);
  if (!measurements) return;
  writeMeasurements(measurements, unit);
}

function convertVisibleMeasurements(fromUnit: Unit, toUnit: Unit): void {
  if (fromUnit === toUnit || !committedMeasurements) return;
  const pending = MEASUREMENT_IDS.flatMap((id) => {
    const node = input(id);
    if (!node) return [];
    const raw = node.value;
    if (raw.trim() === displayedMeasurement(id, fromUnit)) return [];
    return [{ id, raw, judgement: judgeHandWarmerMeasurement(raw, fromUnit) }];
  });
  writeMeasurements(committedMeasurements, toUnit);
  for (const item of pending) {
    const node = input(item.id);
    if (!node) continue;
    if (item.judgement.status === "unusual" || item.judgement.status === "ok") {
      node.value = showInches(item.judgement.inches, toUnit);
    } else {
      node.value = item.raw;
    }
    commitMeasurementField(item.id);
  }
}

function commitMeasurementField(id: (typeof MEASUREMENT_IDS)[number]): void {
  const node = input(id);
  if (!node || !committedMeasurements) return;
  const unit = readUnit();
  const raw = node.value.trim();
  if (raw === displayedMeasurement(id, unit)) {
    paintMeasurementGuard(id, null, false);
    return;
  }
  const judgement = judgeHandWarmerMeasurement(raw, unit);
  if (judgement.status === "ok" || judgement.status === "unusual") {
    const accepted = judgement.status === "ok";
    if (!accepted) {
      paintMeasurementGuard(id, handWarmerUnusualMeasurementMessage(judgement.entered, unit), true);
      return;
    }
    committedMeasurements = {
      ...committedMeasurements,
      [MEASUREMENT_KEYS[id]]: judgement.inches,
    };
    committedMeasurements.fingerEdgeInches = handWarmerTotalLengthInches(committedMeasurements);
    node.value = showInches(judgement.inches, unit);
    paintMeasurementGuard(id, null, false);
    render();
    return;
  }
  paintMeasurementGuard(id, handWarmerInvalidMeasurementMessage(id), false);
}

function confirmMeasurementField(id: (typeof MEASUREMENT_IDS)[number]): void {
  const node = input(id);
  if (!node || !committedMeasurements) return;
  const unit = readUnit();
  const judgement = judgeHandWarmerMeasurement(node.value, unit);
  if (judgement.status === "invalid") return;
  committedMeasurements = {
    ...committedMeasurements,
    [MEASUREMENT_KEYS[id]]: judgement.inches,
  };
  committedMeasurements.fingerEdgeInches = handWarmerTotalLengthInches(committedMeasurements);
  node.value = showInches(judgement.inches, unit);
  paintMeasurementGuard(id, null, false);
  render();
}

function convertGauge(fromUnit: Unit, toUnit: Unit): void {
  for (const id of ["hand-warmers-stitch-gauge", "hand-warmers-row-gauge"] as const) {
    const node = input(id);
    if (!node) continue;
    node.value = convertHandWarmerSwatchDisplay(node.value, fromUnit, toUnit);
  }
}

function setUnit(unit: Unit): void {
  const hidden = document.querySelector<HTMLInputElement>(
    '[data-unit-toggle="hand-warmers"] [data-kbm-unit-value]',
  );
  if (hidden) hidden.value = unit;
  document.querySelectorAll<HTMLButtonElement>('[data-unit-toggle="hand-warmers"] [data-unit]').forEach((button) => {
    const selected = button.dataset.unit === unit;
    button.classList.toggle("active", selected);
    button.setAttribute("aria-pressed", selected ? "true" : "false");
  });
  paintUnitSuffix(unit);
}

function applySnapshot(snapshot: QuickHandWarmersSnapshot): void {
  const size = field("hand-warmers-size");
  if (size instanceof HTMLSelectElement) size.value = snapshot.size;
  setUnit(snapshot.unit);
  const stitch = input("hand-warmers-stitch-gauge");
  const row = input("hand-warmers-row-gauge");
  if (stitch) stitch.value = String(snapshot.stitchGauge);
  if (row) row.value = String(snapshot.rowGauge);
  writeMeasurements(snapshot.measurements, snapshot.unit);
}

function setSaveStatus(message: string): void {
  const status = document.querySelector("[data-hand-warmer-save-status]");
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
  if (subtitle) subtitle.textContent = QUICK_HAND_WARMERS_SIGNUP_COPY;
  const login = document.querySelector("[data-public-signup-login]");
  if (login) login.textContent = QUICK_HAND_WARMERS_SIGNUP_LOGIN_LABEL;
  markQuickHandWarmersSavePending();
  showPublicSignupModal({ redirectPath: returnPath() });
  window.setTimeout(() => {
    const email = document.getElementById("public-signup-email");
    if (email instanceof HTMLInputElement) email.focus();
  }, 0);
}

let saveInFlight = false;

async function commitHandWarmerSave(snapshot: QuickHandWarmersSnapshot): Promise<boolean> {
  if (saveInFlight) return false;
  saveInFlight = true;
  setSaveStatus("Saving…");
  try {
    const request = quickHandWarmersSaveRequest(snapshot);
    const existing = readQuickHandWarmersProjectRef();
    const saved = existing
      ? await updateCustomPatternProject({ ...request, id: existing.id, version: existing.version })
      : await createCustomPatternProject(request);
    if (!saved.ok) {
      setSaveStatus(saved.error || "Could not save this pair.");
      return false;
    }
    rememberQuickHandWarmersProject(saved.project);
    writeQuickHandWarmersProjectRef({ id: saved.project.id, version: saved.project.version });
    clearQuickHandWarmersSavePending();
    markQuickHandWarmersSavedNotice();
    const url = new URL(window.location.href);
    url.searchParams.set("project", saved.project.id);
    window.history.replaceState({}, "", `${url.pathname}${url.search}${url.hash}`);
    setSaveStatus("Saved to My Patterns.");
    return true;
  } finally {
    saveInFlight = false;
  }
}

async function resumePendingSave(attempt = 0): Promise<void> {
  if (readQuickHandWarmersSavePending()) {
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
  if (consumeQuickHandWarmersSavedNotice()) setSaveStatus("Saved to My Patterns.");
}

async function completePendingSave(): Promise<boolean> {
  if (!readQuickHandWarmersSavePending()) return false;
  if (!(await visitorIsSignedIn())) return false;
  const snapshot = currentSnapshot();
  if (!snapshot) return false;
  return commitHandWarmerSave(snapshot);
}

function printHandWarmers(): void {
  const stitchRaw = Number(input("hand-warmers-stitch-gauge")?.value ?? "");
  const rowRaw = Number(input("hand-warmers-row-gauge")?.value ?? "");
  const invalid = paintPrintGaugePrompt(stitchRaw, rowRaw, true);
  if (invalid) {
    focusGaugeField(invalid);
    return;
  }
  if (!measurementsMatchCommitted() || !currentSnapshot()) return;
  const restore = applyPatternPrintLayout(document, "instructions");
  const previousTitle = document.title;
  document.title = QUICK_HAND_WARMERS_BUILDER_HEADING;
  const finish = (): void => {
    window.removeEventListener("afterprint", finish);
    document.title = previousTitle;
    restore();
  };
  window.addEventListener("afterprint", finish);
  window.print();
}

async function saveHandWarmers(): Promise<void> {
  if (!measurementsMatchCommitted()) return;
  const snapshot = currentSnapshot();
  if (!snapshot) return;
  writeQuickHandWarmersDraft(snapshot);
  if (!(await visitorIsSignedIn())) {
    openFreeAccountSignup();
    return;
  }
  await commitHandWarmerSave(snapshot);
}

async function restoreSavedProject(projectId: string): Promise<boolean> {
  const loaded = await loadCustomPatternProject(projectId);
  if (!loaded.ok) return false;
  const snapshot = quickHandWarmersSnapshotFromPattern(loaded.project.pattern);
  if (!snapshot) return false;
  rememberQuickHandWarmersProject(loaded.project);
  applySnapshot(snapshot);
  return true;
}

export function initQuickHandWarmersPage(): void {
  const root = document.querySelector("[data-quick-hand-warmers]");
  if (!(root instanceof HTMLElement)) return;
  const size = field("hand-warmers-size");
  if (!(size instanceof HTMLSelectElement)) return;

  let unit = readUnit();
  const projectId = readSavedPatternProjectIdFromUrl();
  const draft = projectId ? null : readQuickHandWarmersDraft();
  if (draft) {
    applySnapshot(draft);
    unit = draft.unit;
  } else if (!projectId) {
    applySize(size.value, unit);
    paintUnitSuffix(unit);
  }
  bindHandWarmerTechniqueVideos(root);
  root.querySelector("[data-hand-warmer-print]")?.addEventListener("click", () => {
    printHandWarmers();
  });
  root.querySelector("[data-hand-warmer-save]")?.addEventListener("click", () => {
    void saveHandWarmers();
  });
  root.addEventListener(
    "blur",
    (event) => {
      const target = event.target;
      if (!(target instanceof HTMLInputElement) || !isMeasurementField(target.id)) return;
      commitMeasurementField(target.id);
    },
    true,
  );
  root.querySelectorAll<HTMLButtonElement>("[data-hand-warmer-use]").forEach((button) => {
    button.addEventListener("mousedown", (event) => event.preventDefault());
    button.addEventListener("click", () => {
      const id = button.dataset.handWarmerUse;
      if (id && isMeasurementField(id)) confirmMeasurementField(id);
    });
  });
  const resumeSave = (): void => {
    void resumePendingSave();
  };
  window.addEventListener("auth:updated", resumeSave);
  window.$memberstackDom?.on?.("member.login", resumeSave);
  if (!projectId) {
    render();
    void resumePendingSave();
  }
  if (projectId) {
    void restoreSavedProject(projectId).then((restored) => {
      if (!restored) {
        applySize(size.value, readUnit());
        paintUnitSuffix(readUnit());
        setSaveStatus("Could not reopen that saved pair.");
      }
      render();
      void resumePendingSave();
    });
  }

  size.addEventListener("change", () => {
    unit = readUnit();
    applySize(size.value, unit);
    render();
  });

  root.addEventListener("input", (event) => {
    const target = event.target;
    if (!(target instanceof HTMLInputElement)) return;
    if (target.id === "hand-warmers-size") return;
    if (isMeasurementField(target.id)) {
      paintMeasurementGuard(target.id, null, false);
      return;
    }
    render();
  });

  let chipsOnDrawing = chipsSitOnDrawing();
  window.addEventListener("resize", () => {
    const next = chipsSitOnDrawing();
    if (next === chipsOnDrawing) return;
    chipsOnDrawing = next;
    render();
  });

  window.addEventListener("kbm:units-change", ((event: CustomEvent<{ unit?: string; toggleId?: string }>) => {
    if (event.detail?.toggleId && event.detail.toggleId !== "hand-warmers") return;
    const next: Unit = event.detail?.unit === "cm" ? "cm" : "in";
    if (next === unit) return;
    convertVisibleMeasurements(unit, next);
    convertGauge(unit, next);
    unit = next;
    paintUnitSuffix(unit);
    render();
  }) as EventListener);
}
