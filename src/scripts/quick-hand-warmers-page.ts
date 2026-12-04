import { hydrateGlossaryTooltipPlaceholders } from "../lib/glossary/glossaryTooltipHydrate";
import { handWarmerMeasurementDiagram } from "../lib/knit-ables/quickHandWarmersDiagram";
import { handWarmerInstructionListHtml } from "../lib/knit-ables/quickHandWarmersInstructionHtml";
import { centimetersToCanonicalInches, inchesToCmRounded } from "../lib/patterns/patternMeasurementDisplayUnit";
import {
  calculateHandWarmer,
  convertHandWarmerSwatchDisplay,
  displayedHandWarmerMeasurementsForSize,
  formatHandWarmerInches,
  handWarmerInstructionLines,
  handWarmerPerInchFromSwatch,
  type HandWarmerInstructions,
  type HandWarmerMeasurements,
} from "../lib/knit-ables/quickHandWarmersMath";

type Unit = "in" | "cm";

const MEASUREMENT_IDS = [
  "hand-warmers-hand-circ",
  "hand-warmers-finger-edge",
  "hand-warmers-thumb-start",
  "hand-warmers-thumb-opening",
] as const;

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

function inchesFromField(raw: string, unit: Unit): number {
  const value = Number(raw.trim());
  if (!(value > 0)) return NaN;
  return unit === "cm" ? centimetersToCanonicalInches(value) : value;
}

function showInches(inches: number, unit: Unit): string {
  if (!(inches > 0)) return "";
  if (unit === "cm") return String(inchesToCmRounded(inches));
  return formatHandWarmerInches(inches);
}

function readMeasurements(unit: Unit): HandWarmerMeasurements {
  return {
    handCircumferenceInches: inchesFromField(input("hand-warmers-hand-circ")?.value ?? "", unit),
    fingerEdgeInches: inchesFromField(input("hand-warmers-finger-edge")?.value ?? "", unit),
    thumbStartInches: inchesFromField(input("hand-warmers-thumb-start")?.value ?? "", unit),
    thumbOpeningInches: inchesFromField(input("hand-warmers-thumb-opening")?.value ?? "", unit),
  };
}

function writeMeasurements(measurements: HandWarmerMeasurements, unit: Unit): void {
  const values: Record<(typeof MEASUREMENT_IDS)[number], number> = {
    "hand-warmers-hand-circ": measurements.handCircumferenceInches,
    "hand-warmers-finger-edge": measurements.fingerEdgeInches,
    "hand-warmers-thumb-start": measurements.thumbStartInches,
    "hand-warmers-thumb-opening": measurements.thumbOpeningInches,
  };
  for (const id of MEASUREMENT_IDS) {
    const node = input(id);
    if (node) node.value = showInches(values[id], unit);
  }
}

function paintUnitSuffix(unit: Unit): void {
  const suffix = unit === "cm" ? "cm" : "in";
  document.querySelectorAll<HTMLElement>("[data-hand-warmer-unit]").forEach((node) => {
    node.textContent = suffix;
  });
}

function invalidChipId(message: string): (typeof MEASUREMENT_IDS)[number] | null {
  if (message.includes("hand circumference")) return "hand-warmers-hand-circ";
  if (message.includes("finger-edge")) return "hand-warmers-finger-edge";
  if (message.includes("cast-on to thumb")) return "hand-warmers-thumb-start";
  if (message.includes("lower thumb")) return "hand-warmers-thumb-start";
  if (message.includes("thumb opening") || message.includes("thumb markers") || message.includes("upper thumb")) {
    return "hand-warmers-thumb-opening";
  }
  return null;
}

function chipsSitOnDrawing(): boolean {
  const sheet = document.querySelector<HTMLElement>("[data-hand-warmer-sheet]");
  if (!sheet) return true;
  return sheet.getBoundingClientRect().width > 640;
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
    const field = input(id);
    const chip = field?.closest(".hand-warmer-chip");
    const invalid = id === invalidId;
    field?.setAttribute("aria-invalid", invalid ? "true" : "false");
    chip?.classList.toggle("hand-warmer-chip--invalid", invalid);
  }
}

function render(): void {
  const output = document.getElementById("hand-warmers-instructions");
  if (!output) return;
  const unit = readUnit();
  const measurements = readMeasurements(unit);
  const stitchRaw = Number(input("hand-warmers-stitch-gauge")?.value ?? "");
  const rowRaw = Number(input("hand-warmers-row-gauge")?.value ?? "");
  const hasGauge = stitchRaw > 0 && rowRaw > 0;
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
  if (fromUnit === toUnit) return;
  const inches = readMeasurements(fromUnit);
  writeMeasurements(inches, toUnit);
}

function convertGauge(fromUnit: Unit, toUnit: Unit): void {
  for (const id of ["hand-warmers-stitch-gauge", "hand-warmers-row-gauge"] as const) {
    const node = input(id);
    if (!node) continue;
    node.value = convertHandWarmerSwatchDisplay(node.value, fromUnit, toUnit);
  }
}

export function initQuickHandWarmersPage(): void {
  const root = document.querySelector("[data-quick-hand-warmers]");
  if (!(root instanceof HTMLElement)) return;
  const size = field("hand-warmers-size");
  if (!(size instanceof HTMLSelectElement)) return;

  let unit = readUnit();
  applySize(size.value, unit);
  paintUnitSuffix(unit);
  bindHandWarmerTechniqueVideos(root);
  render();

  size.addEventListener("change", () => {
    unit = readUnit();
    applySize(size.value, unit);
    render();
  });

  root.addEventListener("input", (event) => {
    const target = event.target;
    if (!(target instanceof HTMLInputElement)) return;
    if (target.id === "hand-warmers-size") return;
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
