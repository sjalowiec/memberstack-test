/**
 * Server-side mirror of pattern system resolution (see `patternSystemId.ts`).
 */

export const DROP_SHOULDER_CONSTRUCTION = "drop-shoulder";
export const SET_IN_SLEEVE_CONSTRUCTION = "set-in-sleeve";
export const SIDEWAYS_CARDIGAN_CONSTRUCTION = "sideways-cardigan";
export const CONSTRUCTION_AUTHORED_KEY = "constructionAuthored";
export const CONSTRUCTION_FAMILY_OVERRIDE_KEY = "constructionFamily";

/** @param {unknown} value */
function asRecord(value) {
  return value && typeof value === "object" && !Array.isArray(value)
    ? /** @type {Record<string, unknown>} */ (value)
    : {};
}

/**
 * Mirrors `hasAuthoritativeSidewaysCardiganConstruction` in sidewaysCardiganConstructionIdentity.ts.
 * @param {Record<string, unknown> | undefined} style
 * @param {Record<string, unknown> | undefined} customOverrides
 */
export function hasAuthoritativeSidewaysCardiganConstruction(style, customOverrides) {
  const st = asRecord(style);
  if (st.construction !== SIDEWAYS_CARDIGAN_CONSTRUCTION) return false;
  if (st[CONSTRUCTION_AUTHORED_KEY] === SIDEWAYS_CARDIGAN_CONSTRUCTION) return true;
  if (asRecord(customOverrides)[CONSTRUCTION_FAMILY_OVERRIDE_KEY] === SIDEWAYS_CARDIGAN_CONSTRUCTION) {
    return true;
  }
  return false;
}

export function hasAuthoritativeSetInSleeveConstruction(style, customOverrides) {
  const st = asRecord(style);
  if (st.construction !== SET_IN_SLEEVE_CONSTRUCTION) return false;
  if (st[CONSTRUCTION_AUTHORED_KEY] === SET_IN_SLEEVE_CONSTRUCTION) return true;
  if (asRecord(customOverrides)[CONSTRUCTION_FAMILY_OVERRIDE_KEY] === SET_IN_SLEEVE_CONSTRUCTION) {
    return true;
  }
  return false;
}

export function hasAuthoritativeDropShoulderConstruction(style, customOverrides) {
  const st = asRecord(style);
  if (st.construction !== DROP_SHOULDER_CONSTRUCTION) return false;
  if (st[CONSTRUCTION_AUTHORED_KEY] === DROP_SHOULDER_CONSTRUCTION) return true;
  if (asRecord(customOverrides)[CONSTRUCTION_FAMILY_OVERRIDE_KEY] === DROP_SHOULDER_CONSTRUCTION) {
    return true;
  }
  return false;
}

/**
 * @param {unknown} pattern
 */
function isHatPatternBlob(pattern) {
  const o = asRecord(pattern);
  return o.patternType === "hat" || o.patternSystem === "hat";
}

/**
 * @param {unknown} pattern
 */
function isChristmasStockingPatternBlob(pattern) {
  const o = asRecord(pattern);
  return o.patternType === "christmas-stocking" || o.patternSystem === "christmas-stocking";
}

function isSockPatternBlob(pattern) {
  const o = asRecord(pattern);
  return o.patternType === "socks" || o.patternType === "sock" || o.patternSystem === "socks";
}

function isTriangleScarfPatternBlob(pattern) {
  const o = asRecord(pattern);
  return o.patternType === "triangle-scarf" || o.patternSystem === "triangle-scarf";
}

function isMittenPatternBlob(pattern) {
  const o = asRecord(pattern);
  return o.patternType === "mittens" || o.patternSystem === "mittens";
}

/** @param {unknown} pattern */
export function isQuickHandWarmersPattern(pattern) {
  const o = asRecord(pattern);
  return o.patternType === "quick-hand-warmers" || o.patternSystem === "quick-hand-warmers";
}

/** @param {unknown} pattern */
export function isMileAMinuteHatsPattern(pattern) {
  const o = asRecord(pattern);
  return o.patternType === "mile-a-minute-hats" || o.patternSystem === "mile-a-minute-hats";
}

/**
 * @param {{ pattern?: unknown, customOverrides?: unknown }} project
 * @returns {"sleeveless" | "drop-shoulder" | "set-in-sleeve" | "sideways-cardigan" | "hat" | "socks" | "christmas-stocking" | "triangle-scarf" | "mittens" | "quick-hand-warmers" | "mile-a-minute-hats"}
 */
export function resolvePatternSystemFromProject(project) {
  const pattern = asRecord(project?.pattern);
  if (isHatPatternBlob(pattern)) {
    return "hat";
  }
  if (isTriangleScarfPatternBlob(pattern)) {
    return "triangle-scarf";
  }
  if (isMittenPatternBlob(pattern)) {
    return "mittens";
  }
  if (isQuickHandWarmersPattern(pattern)) {
    return "quick-hand-warmers";
  }
  if (isMileAMinuteHatsPattern(pattern)) {
    return "mile-a-minute-hats";
  }
  if (isChristmasStockingPatternBlob(pattern)) {
    return "christmas-stocking";
  }
  if (isSockPatternBlob(pattern)) {
    return "socks";
  }
  const style = asRecord(pattern.style);
  const customOverrides = asRecord(project?.customOverrides);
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

/** User-facing names for error messages. */
export const PATTERN_SYSTEM_DISPLAY_NAMES = {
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

/** @param {string} systemId */
export function patternSystemDisplayName(systemId) {
  return PATTERN_SYSTEM_DISPLAY_NAMES[systemId] ?? systemId;
}
