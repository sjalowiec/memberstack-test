/**
 * Effective ribbed hem depth for sweater pattern generation.
 *
 * A saved `fit.cbMeasurementOverrides.hemDepth` is the finished hem the editor shows.
 * Express and Custom Build both use it. The audience default (2″ adult/kid, 1″ baby)
 * applies only when that field was not saved. Zero is not a hem depth, except a
 * saved Set-In Sleeve hem of 0 inches, which keeps the diagram free of a hem band.
 */

import { positiveMeasurementInches } from "./customBuildEffectiveArmholeDepth";
import { getDefaultHemLengthInches, type PatternAudience } from "./hemDefaults";
import { hasAuthoritativeSetInSleeveConstruction } from "./setInSleeveConstructionIdentity";

function section(obj: unknown): Record<string, unknown> {
  if (obj && typeof obj === "object" && !Array.isArray(obj)) {
    return obj as Record<string, unknown>;
  }
  return {};
}

/**
 * Parse a hem-depth override. Set-In Sleeve may save 0 inches so the diagram
 * can omit the hem band. Other sweaters keep a positive hem only.
 */
export function parseHemDepthOverrideInches(
  raw: unknown,
  allowZero: boolean,
): number | undefined {
  if (raw === undefined || raw === null) return undefined;
  const text = String(raw).trim();
  if (!text) return undefined;
  const n = typeof raw === "number" ? raw : Number(text.replace(/[^\d.-]/g, ""));
  if (!Number.isFinite(n) || n < 0) return undefined;
  if (n === 0) return allowZero ? 0 : undefined;
  return positiveMeasurementInches(raw);
}

function customBuildHemDepthOverrideInches(patternData: Record<string, unknown>): number | undefined {
  const fit = section(patternData.fit);
  const overrides = section(fit.cbMeasurementOverrides);
  const style = section(patternData.style);
  return parseHemDepthOverrideInches(
    overrides.hemDepth,
    hasAuthoritativeSetInSleeveConstruction(style),
  );
}

/**
 * Resolves finished ribbed hem depth (inches) for hem row counts and diagram labels.
 */
export function resolveEffectiveHemDepthInches(
  patternData: Record<string, unknown>,
  audience: PatternAudience,
): number {
  const overrideInches = customBuildHemDepthOverrideInches(patternData);
  return overrideInches ?? getDefaultHemLengthInches(audience);
}
