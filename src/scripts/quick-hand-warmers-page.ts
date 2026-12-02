import { centimetersToCanonicalInches, inchesToCmRounded } from "../lib/patterns/patternMeasurementDisplayUnit";
import { handWarmerStitchesRowsSvg } from "../lib/knit-ables/quickHandWarmersDiagram";
import {
  calculateHandWarmer,
  convertHandWarmerSwatchDisplay,
  displayedHandWarmerMeasurementsForSize,
  formatHandWarmerInches,
  handWarmerInstructionLines,
  handWarmerPerInchFromSwatch,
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

function diagramHost(): HTMLElement | null {
  const node = document.querySelector("[data-hand-warmer-diagram]");
  return node instanceof HTMLElement ? node : null;
}

function clearDiagram(): void {
  const host = diagramHost();
  const drawing = document.querySelector("[data-hand-warmer-diagram-svg]");
  if (drawing) drawing.innerHTML = "";
  if (host) host.hidden = true;
}

function showDiagram(svg: string): void {
  const host = diagramHost();
  const drawing = document.querySelector("[data-hand-warmer-diagram-svg]");
  if (drawing) drawing.innerHTML = svg;
  if (host) host.hidden = false;
}

function render(): void {
  const output = document.getElementById("hand-warmers-instructions");
  if (!output) return;
  const unit = readUnit();
  const stitchRaw = Number(input("hand-warmers-stitch-gauge")?.value ?? "");
  const rowRaw = Number(input("hand-warmers-row-gauge")?.value ?? "");
  if (!(stitchRaw > 0) || !(rowRaw > 0)) {
    output.innerHTML =
      "<p data-hand-warmer-prompt>Enter your stitch gauge and row gauge to see the instructions.</p>";
    clearDiagram();
    return;
  }
  const result = calculateHandWarmer(
    readMeasurements(unit),
    handWarmerPerInchFromSwatch(stitchRaw, rowRaw, unit),
  );
  if (!result.ok) {
    output.innerHTML = `<p data-hand-warmer-error>${result.message}</p>`;
    clearDiagram();
    return;
  }
  const lines = handWarmerInstructionLines(result.instructions);
  const items = lines.map((line) => `<li>${line}</li>`).join("");
  output.innerHTML = `<ol data-hand-warmer-steps>${items}</ol>`;
  showDiagram(handWarmerStitchesRowsSvg(result.instructions));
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
  if (!(root instanceof HTMLElement) || root.dataset.handWarmerReady === "true") return;
  const size = field("hand-warmers-size");
  if (!(size instanceof HTMLSelectElement)) return;
  root.dataset.handWarmerReady = "true";

  let unit = readUnit();
  applySize(size.value, unit);
  paintUnitSuffix(unit);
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
