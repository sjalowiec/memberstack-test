/**
 * Pattern system identifiers for entitlement, activity logging, and user-facing copy.
 *
 * Each pattern system gets its own one-time free saved pattern allowance for logged-in
 * non-members. Systems share blob `family: "sleeveless"` today but are distinguished by
 * construction metadata on saved projects and the working draft.
 */
import type { CustomPatternProject } from "./customPatternProjectTypes";
import { readActiveCustomPatternProjectId } from "./customPatternProjectActiveId";
import { readHydratedConstructionBaseline } from "./customPatternProjectConstructionBaseline";
import {
  DROP_SHOULDER_CONSTRUCTION,
  CONSTRUCTION_AUTHORED_KEY,
  CONSTRUCTION_FAMILY_OVERRIDE_KEY,
  hasAuthoritativeDropShoulderConstruction,
  isActiveDropShoulderConstruction,
} from "./patternConstructionIdentity";
import {
  SIDEWAYS_CARDIGAN_CONSTRUCTION,
  hasAuthoritativeSidewaysCardiganConstruction,
  isActiveSidewaysCardiganConstruction,
} from "./sidewaysCardiganConstructionIdentity";
import {
  SET_IN_SLEEVE_CONSTRUCTION,
  hasAuthoritativeSetInSleeveConstruction,
  isActiveSetInSleeveConstruction,
} from "./setInSleeveConstructionIdentity";
import type { SleevelessPatternRecord } from "./patternStorage";
import { getCurrentPattern } from "./patternStorage";

/** Canonical pattern system slugs used in entitlement tracking. */
export type PatternSystemId =
  | "sleeveless"
  | "drop-shoulder"
  | "set-in-sleeve"
  | "sideways-cardigan"
  | "blanket"
  | "hat"
  | "raglan"
  | "socks"
  | "christmas-stocking"
  | "triangle-scarf"
  | "mittens"
  | "quick-hand-warmers"
  | "mile-a-minute-hats";

export const PATTERN_SYSTEM_IDS: readonly PatternSystemId[] = [
  "sleeveless",
  "drop-shoulder",
  "set-in-sleeve",
  "sideways-cardigan",
  "blanket",
  "hat",
  "raglan",
  "socks",
  "christmas-stocking",
  "triangle-scarf",
  "mittens",
  "quick-hand-warmers",
  "mile-a-minute-hats",
];

/** User-facing pattern system names for copy and toasts. */
export const PATTERN_SYSTEM_DISPLAY_NAMES: Record<PatternSystemId, string> = {
  sleeveless: "Sleeveless",
  "drop-shoulder": "Drop Shoulder",
  "set-in-sleeve": "Set-In Sleeve",
  "sideways-cardigan": "Sideways V-Neck",
  blanket: "Blanket",
  hat: "Hat",
  raglan: "Raglan",
  socks: "Socks",
  "christmas-stocking": "Christmas Stocking",
  "triangle-scarf": "Weekend Triangle Scarf",
  mittens: "Mittens",
  "quick-hand-warmers": "Quick Hand Warmers",
  "mile-a-minute-hats": "Mile-a-Minute Hats",
};

export function patternSystemDisplayName(systemId: PatternSystemId): string {
  return PATTERN_SYSTEM_DISPLAY_NAMES[systemId] ?? systemId;
}

function section(obj: unknown): Record<string, unknown> {
  return obj && typeof obj === "object" && !Array.isArray(obj)
    ? (obj as Record<string, unknown>)
    : {};
}

function isHatPatternBlob(pattern: unknown): boolean {
  const o = section(pattern);
  return o.patternType === "hat" || o.patternSystem === "hat";
}

function isSockPatternBlob(pattern: unknown): boolean {
  const o = section(pattern);
  return o.patternType === "socks" || o.patternType === "sock" || o.patternSystem === "socks";
}

function isChristmasStockingPatternBlob(pattern: unknown): boolean {
  const o = section(pattern);
  return o.patternType === "christmas-stocking" || o.patternSystem === "christmas-stocking";
}

function isTriangleScarfPatternBlob(pattern: unknown): boolean {
  const o = section(pattern);
  return o.patternType === "triangle-scarf" || o.patternSystem === "triangle-scarf";
}

function isMittenPatternBlob(pattern: unknown): boolean {
  const o = section(pattern);
  return o.patternType === "mittens" || o.patternSystem === "mittens";
}

export function isQuickHandWarmersPattern(pattern: unknown): boolean {
  const o = section(pattern);
  return o.patternType === "quick-hand-warmers" || o.patternSystem === "quick-hand-warmers";
}

export function isMileAMinuteHatsPattern(pattern: unknown): boolean {
  const o = section(pattern);
  return o.patternType === "mile-a-minute-hats" || o.patternSystem === "mile-a-minute-hats";
}

/** True when a saved Custom Pattern project is a Hat Pattern. */
export function isHatCustomPatternProject(
  project: { pattern?: unknown } | null | undefined,
): boolean {
  return isHatPatternBlob(project?.pattern);
}

/** True when a saved Custom Pattern project is a Sock Pattern. */
export function isSockCustomPatternProject(
  project: { pattern?: unknown } | null | undefined,
): boolean {
  return isSockPatternBlob(project?.pattern);
}

/** True when a saved Custom Pattern project is a Christmas Stocking. */
export function isChristmasStockingCustomPatternProject(
  project: { pattern?: unknown } | null | undefined,
): boolean {
  return isChristmasStockingPatternBlob(project?.pattern);
}

/** True when a saved Custom Pattern project is a mitten. */
export function isMittenCustomPatternProject(
  project: { pattern?: unknown } | null | undefined,
): boolean {
  return isMittenPatternBlob(project?.pattern);
}

/** True when a saved Custom Pattern project is a Quick Hand Warmers pair. */
export function isQuickHandWarmersCustomPatternProject(
  project: { pattern?: unknown } | null | undefined,
): boolean {
  return isQuickHandWarmersPattern(project?.pattern);
}

/** True when a saved Custom Pattern project is a Weekend Triangle Scarf. */
export function isTriangleScarfCustomPatternProject(
  project: { pattern?: unknown } | null | undefined,
): boolean {
  return isTriangleScarfPatternBlob(project?.pattern);
}

/** True when a saved Custom Pattern project is a Mile-a-Minute Hats rectangle. */
export function isMileAMinuteHatsCustomPatternProject(
  project: { pattern?: unknown } | null | undefined,
): boolean {
  return isMileAMinuteHatsPattern(project?.pattern);
}

/** Resolve pattern system from saved project metadata. */
export function resolvePatternSystemFromProject(
  project: Pick<CustomPatternProject, "pattern" | "customOverrides">,
): PatternSystemId {
  if (isHatPatternBlob(project.pattern)) return "hat";
  if (isTriangleScarfPatternBlob(project.pattern)) return "triangle-scarf";
  if (isMittenPatternBlob(project.pattern)) return "mittens";
  if (isQuickHandWarmersPattern(project.pattern)) return "quick-hand-warmers";
  if (isMileAMinuteHatsPattern(project.pattern)) return "mile-a-minute-hats";
  if (isChristmasStockingPatternBlob(project.pattern)) return "christmas-stocking";
  if (isSockPatternBlob(project.pattern)) return "socks";
  if (
    hasAuthoritativeSidewaysCardiganConstruction(
      section(project.pattern?.style),
      section(project.customOverrides),
    )
  ) {
    return "sideways-cardigan";
  }
  if (
    hasAuthoritativeSetInSleeveConstruction(
      section(project.pattern?.style),
      section(project.customOverrides),
    )
  ) {
    return "set-in-sleeve";
  }
  if (
    hasAuthoritativeDropShoulderConstruction(
      section(project.pattern?.style),
      section(project.customOverrides),
    )
  ) {
    return "drop-shoulder";
  }
  return "sleeveless";
}

/** Resolve pattern system from a pattern record + optional overrides. */
export function resolvePatternSystemFromPatternRecord(
  pattern: SleevelessPatternRecord,
  customOverrides?: Record<string, unknown>,
): PatternSystemId {
  if (isHatPatternBlob(pattern)) return "hat";
  if (isTriangleScarfPatternBlob(pattern)) return "triangle-scarf";
  if (isMittenPatternBlob(pattern)) return "mittens";
  if (isQuickHandWarmersPattern(pattern)) return "quick-hand-warmers";
  if (isMileAMinuteHatsPattern(pattern)) return "mile-a-minute-hats";
  if (isChristmasStockingPatternBlob(pattern)) return "christmas-stocking";
  if (isSockPatternBlob(pattern)) return "socks";
  if (hasAuthoritativeSidewaysCardiganConstruction(section(pattern.style), customOverrides)) {
    return "sideways-cardigan";
  }
  if (hasAuthoritativeSetInSleeveConstruction(section(pattern.style), customOverrides)) {
    return "set-in-sleeve";
  }
  if (hasAuthoritativeDropShoulderConstruction(section(pattern.style), customOverrides)) {
    return "drop-shoulder";
  }
  return "sleeveless";
}

function readPagePathname(scope?: Document): string {
  if (typeof window !== "undefined") {
    const fromWindow = window.location?.pathname?.trim();
    if (fromWindow) return fromWindow;
  }
  const fromDoc =
    scope && "defaultView" in scope ? scope.defaultView?.location?.pathname?.trim() : "";
  return fromDoc ?? "";
}

/**
 * URL + DOM markers for builder / new-pattern intent (no working-draft fallback).
 * Returns null when the page does not express a pattern system explicitly.
 */
function resolvePatternSystemFromPageUrlAndDom(doc?: Document): PatternSystemId | null {
  if (typeof document === "undefined" && !doc) return null;
  const scope = doc ?? document;
  const pathname = readPagePathname(scope);
  if (/\/patterns\/drop-shoulder(?:\/|$)/.test(pathname)) {
    return "drop-shoulder";
  }
  if (/\/patterns\/set-in-sleeve(?:\/|$)/.test(pathname)) {
    return "set-in-sleeve";
  }
  if (/\/patterns\/sideways-cardigan(?:\/|$)/.test(pathname)) {
    return "sideways-cardigan";
  }
  if (/\/patterns\/hat(?:\/|$)/.test(pathname)) {
    return "hat";
  }
  if (/\/patterns\/triangle-scarf(?:\/|$)/.test(pathname)) {
    return "triangle-scarf";
  }
  if (/\/patterns\/mittens(?:\/|$)/.test(pathname)) {
    return "mittens";
  }
  if (/\/knit-ables\/quick-hand-warmers(?:\/|$)/.test(pathname)) {
    return "quick-hand-warmers";
  }
  if (/\/knit-ables\/mile-a-minute-hats(?:\/|$)/.test(pathname)) {
    return "mile-a-minute-hats";
  }
  if (/\/patterns\/christmas-stocking(?:\/|$)/.test(pathname)) {
    return "christmas-stocking";
  }
  if (/\/patterns\/socks(?:\/|$)/.test(pathname)) {
    return "socks";
  }
  // Builder entry routes: URL intent wins over a stale cross-system working draft in localStorage.
  // (A nosub knitter with a saved Drop Shoulder pattern must still open Sleeveless with ?new=1.)
  if (/\/patterns\/sleeveless-express(?:\/|$)/.test(pathname)) {
    return "sleeveless";
  }
  if (/\/patterns\/sleeveless\/builder(?:\/|$)/.test(pathname)) {
    return "sleeveless";
  }
  if (scope && typeof scope.querySelector === "function") {
    const expressConstruction = scope
      .querySelector<HTMLElement>("[data-express-construction]")
      ?.getAttribute("data-express-construction")
      ?.trim();
    if (expressConstruction === DROP_SHOULDER_CONSTRUCTION) {
      return "drop-shoulder";
    }
    if (expressConstruction === SET_IN_SLEEVE_CONSTRUCTION) {
      return "set-in-sleeve";
    }
    if (expressConstruction === SIDEWAYS_CARDIGAN_CONSTRUCTION) {
      return "sideways-cardigan";
    }
  }
  return null;
}

/**
 * Pattern system for new-pattern / builder entitlement gates - page intent only.
 * Never falls back to a stale working draft or active saved-project session.
 */
export function resolvePatternSystemForBuilderGate(doc?: Document): PatternSystemId {
  return resolvePatternSystemFromPageUrlAndDom(doc) ?? "sleeveless";
}

/** @alias {@link resolvePatternSystemForBuilderGate} */
export function resolvePatternSystemForNewPatternGate(doc?: Document): PatternSystemId {
  return resolvePatternSystemForBuilderGate(doc);
}

/** Resolve pattern system from the active browser page (pathname + draft markers). */
export function resolvePatternSystemFromPage(doc?: Document): PatternSystemId {
  const fromUrl = resolvePatternSystemFromPageUrlAndDom(doc);
  if (fromUrl) return fromUrl;
  if (isActiveSidewaysCardiganConstruction()) {
    return "sideways-cardigan";
  }
  if (isActiveSetInSleeveConstruction()) {
    return "set-in-sleeve";
  }
  if (isActiveDropShoulderConstruction()) {
    return "drop-shoulder";
  }
  return "sleeveless";
}

/**
 * Resolve pattern system from the active saved-project session (baseline + working draft).
 * Prefer this over {@link resolvePatternSystemFromPage} when a saved project is linked.
 */
export function resolvePatternSystemFromWorkingSession(): PatternSystemId {
  const activeId = readActiveCustomPatternProjectId()?.trim();
  if (activeId) {
    const baseline = readHydratedConstructionBaseline();
    if (baseline?.projectId === activeId && baseline.hadAuthoritativeDropShoulder) {
      return "drop-shoulder";
    }
    try {
      const fromDraft = resolvePatternSystemFromPatternRecord(getCurrentPattern());
      if (fromDraft === "sideways-cardigan") return "sideways-cardigan";
      if (fromDraft === "set-in-sleeve") return "set-in-sleeve";
      if (fromDraft === "drop-shoulder") return "drop-shoulder";
    } catch {
      /* ignore */
    }
    if (baseline?.projectId === activeId) {
      return "sleeveless";
    }
  }
  if (isActiveSidewaysCardiganConstruction()) {
    return "sideways-cardigan";
  }
  if (isActiveSetInSleeveConstruction()) {
    return "set-in-sleeve";
  }
  if (isActiveDropShoulderConstruction()) {
    return "drop-shoulder";
  }
  return resolvePatternSystemFromPage();
}

/** Entitlement checks: saved project session when linked, otherwise builder page intent. */
export function resolvePatternSystemForEntitlement(doc?: Document): PatternSystemId {
  if (readActiveCustomPatternProjectId()?.trim()) {
    return resolvePatternSystemFromWorkingSession();
  }
  return resolvePatternSystemForBuilderGate(doc);
}

/** @internal Test seam - classify from raw style/customOverrides without draft reads. */
export function resolvePatternSystemFromStylePayload(
  style: Record<string, unknown> | undefined,
  customOverrides?: Record<string, unknown>,
): PatternSystemId {
  if (hasAuthoritativeSidewaysCardiganConstruction(style, customOverrides)) {
    return "sideways-cardigan";
  }
  if (hasAuthoritativeSetInSleeveConstruction(style, customOverrides)) {
    return "set-in-sleeve";
  }
  if (hasAuthoritativeDropShoulderConstruction(style, customOverrides)) {
    return "drop-shoulder";
  }
  return "sleeveless";
}

export {
  DROP_SHOULDER_CONSTRUCTION,
  CONSTRUCTION_AUTHORED_KEY,
  CONSTRUCTION_FAMILY_OVERRIDE_KEY,
  SIDEWAYS_CARDIGAN_CONSTRUCTION,
  SET_IN_SLEEVE_CONSTRUCTION,
};
