/**
 * Saved Quick Hand Warmers pair.
 * Stored with the existing Custom Pattern projects so My Patterns can reopen it.
 * Gauge and measurements are also kept in session storage across sign-in.
 */
import type { SaveCustomPatternProjectRequest } from "../patterns/customPatternProjectTypes";
import { isQuickHandWarmersPattern } from "../patterns/patternSystemId";
import {
  handWarmerFingerTopFromTotal,
  handWarmerTotalLengthInches,
  type HandWarmerMeasurements,
} from "./quickHandWarmersMath";

export const QUICK_HAND_WARMERS_PATTERN_TYPE = "quick-hand-warmers";
export const QUICK_HAND_WARMERS_SAVE_NAME = "Quick Hand Warmers";
export const QUICK_HAND_WARMERS_DRAFT_KEY = "kbm:quick-hand-warmers-draft";
export const QUICK_HAND_WARMERS_PROJECT_KEY = "kbm:quick-hand-warmers-project";
export const QUICK_HAND_WARMERS_PENDING_SAVE_KEY = "kbm:quick-hand-warmers-pending-save";
export const QUICK_HAND_WARMERS_SAVED_NOTICE_KEY = "kbm:quick-hand-warmers-saved-notice";

export const QUICK_HAND_WARMERS_SIGNUP_COPY =
  "Create a free Knit It Now account to save your hand warmers. You’ll also receive Knit It Now emails and can unsubscribe anytime.";
export const QUICK_HAND_WARMERS_SIGNUP_LOGIN_LABEL = "Already have an account? Log in.";

export type QuickHandWarmersSnapshot = {
  size: string;
  unit: "in" | "cm";
  stitchGauge: number;
  rowGauge: number;
  measurements: HandWarmerMeasurements;
};

export type QuickHandWarmersProjectRef = {
  id: string;
  version: number;
};

type DraftStore = Pick<Storage, "getItem" | "setItem" | "removeItem">;

function defaultStore(): DraftStore | null {
  try {
    return typeof sessionStorage === "undefined" ? null : sessionStorage;
  } catch {
    return null;
  }
}

function positive(value: unknown): number | null {
  const number = typeof value === "number" ? value : Number(value);
  return Number.isFinite(number) && number > 0 ? number : null;
}

function measurementsFrom(value: unknown): HandWarmerMeasurements | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const record = value as Record<string, unknown>;
  const handCircumferenceInches = positive(record.handCircumferenceInches);
  const thumbStartInches = positive(record.thumbStartInches);
  const thumbOpeningInches = positive(record.thumbOpeningInches);
  if (handCircumferenceInches === null || thumbStartInches === null || thumbOpeningInches === null) {
    return null;
  }
  const hasFingerTop = Object.prototype.hasOwnProperty.call(record, "fingerTopInches");
  const fingerTopInches = hasFingerTop
    ? positive(record.fingerTopInches)
    : derivedFingerTop(record.fingerEdgeInches, thumbStartInches, thumbOpeningInches);
  if (fingerTopInches === null) return null;
  return {
    handCircumferenceInches,
    thumbStartInches,
    thumbOpeningInches,
    fingerTopInches,
    fingerEdgeInches: handWarmerTotalLengthInches({
      thumbStartInches,
      thumbOpeningInches,
      fingerTopInches,
    }),
  };
}

/** Older saves stored only the total. Section 3 is that total minus the first two sections. */
function derivedFingerTop(
  total: unknown,
  thumbStartInches: number,
  thumbOpeningInches: number,
): number | null {
  const fingerEdgeInches = positive(total);
  if (fingerEdgeInches === null) return null;
  const fingerTopInches = handWarmerFingerTopFromTotal(
    fingerEdgeInches,
    thumbStartInches,
    thumbOpeningInches,
  );
  return fingerTopInches > 0 ? fingerTopInches : null;
}

export function quickHandWarmersSnapshotFromPattern(pattern: unknown): QuickHandWarmersSnapshot | null {
  if (!isQuickHandWarmersPattern(pattern) || !pattern || typeof pattern !== "object") return null;
  const record = pattern as Record<string, unknown>;
  const stitchGauge = positive(record.stitchGauge);
  const rowGauge = positive(record.rowGauge);
  const measurements = measurementsFrom(record.measurements);
  const size = typeof record.size === "string" ? record.size.trim() : "";
  if (!size || stitchGauge === null || rowGauge === null || !measurements) return null;
  return {
    size,
    unit: record.unit === "cm" ? "cm" : "in",
    stitchGauge,
    rowGauge,
    measurements,
  };
}

export function quickHandWarmersPatternRecord(
  snapshot: QuickHandWarmersSnapshot,
): Record<string, unknown> {
  return {
    patternType: QUICK_HAND_WARMERS_PATTERN_TYPE,
    patternSystem: QUICK_HAND_WARMERS_PATTERN_TYPE,
    version: 1,
    size: snapshot.size,
    unit: snapshot.unit,
    stitchGauge: snapshot.stitchGauge,
    rowGauge: snapshot.rowGauge,
    measurements: snapshot.measurements,
    yarnGauge: {
      gaugeStitchRaw: snapshot.stitchGauge,
      gaugeRowRaw: snapshot.rowGauge,
      gaugeRawUnit: snapshot.unit,
    },
  };
}

export function quickHandWarmersSaveRequest(
  snapshot: QuickHandWarmersSnapshot,
  name = QUICK_HAND_WARMERS_SAVE_NAME,
): SaveCustomPatternProjectRequest {
  return {
    name,
    family: "sleeveless",
    source: "custom-build",
    pattern: quickHandWarmersPatternRecord(snapshot) as SaveCustomPatternProjectRequest["pattern"],
    customOverrides: {},
  };
}

export function writeQuickHandWarmersDraft(
  snapshot: QuickHandWarmersSnapshot,
  store: DraftStore | null = defaultStore(),
): void {
  try {
    store?.setItem(QUICK_HAND_WARMERS_DRAFT_KEY, JSON.stringify(snapshot));
  } catch {
    /* private mode */
  }
}

export function readQuickHandWarmersDraft(
  store: DraftStore | null = defaultStore(),
): QuickHandWarmersSnapshot | null {
  try {
    const raw = store?.getItem(QUICK_HAND_WARMERS_DRAFT_KEY);
    if (!raw) return null;
    return quickHandWarmersSnapshotFromPattern({
      ...JSON.parse(raw),
      patternType: QUICK_HAND_WARMERS_PATTERN_TYPE,
    });
  } catch {
    return null;
  }
}

export function writeQuickHandWarmersProjectRef(
  ref: QuickHandWarmersProjectRef,
  store: DraftStore | null = defaultStore(),
): void {
  try {
    store?.setItem(QUICK_HAND_WARMERS_PROJECT_KEY, JSON.stringify(ref));
  } catch {
    /* private mode */
  }
}

export function readQuickHandWarmersProjectRef(
  store: DraftStore | null = defaultStore(),
): QuickHandWarmersProjectRef | null {
  try {
    const raw = store?.getItem(QUICK_HAND_WARMERS_PROJECT_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { id?: unknown; version?: unknown };
    const id = typeof parsed.id === "string" ? parsed.id.trim() : "";
    const version = typeof parsed.version === "number" && parsed.version >= 1 ? parsed.version : 1;
    if (!id) return null;
    return { id, version };
  } catch {
    return null;
  }
}

export function markQuickHandWarmersSavePending(store: DraftStore | null = defaultStore()): void {
  try {
    store?.setItem(QUICK_HAND_WARMERS_PENDING_SAVE_KEY, "1");
  } catch {
    /* private mode */
  }
}

export function readQuickHandWarmersSavePending(store: DraftStore | null = defaultStore()): boolean {
  try {
    return store?.getItem(QUICK_HAND_WARMERS_PENDING_SAVE_KEY) === "1";
  } catch {
    return false;
  }
}

export function clearQuickHandWarmersSavePending(store: DraftStore | null = defaultStore()): void {
  try {
    store?.removeItem(QUICK_HAND_WARMERS_PENDING_SAVE_KEY);
  } catch {
    /* private mode */
  }
}

export function markQuickHandWarmersSavedNotice(store: DraftStore | null = defaultStore()): void {
  try {
    store?.setItem(QUICK_HAND_WARMERS_SAVED_NOTICE_KEY, "1");
  } catch {
    /* private mode */
  }
}

/** True once, then the notice is cleared so a later visit does not repeat it. */
export function consumeQuickHandWarmersSavedNotice(store: DraftStore | null = defaultStore()): boolean {
  try {
    const pending = store?.getItem(QUICK_HAND_WARMERS_SAVED_NOTICE_KEY) === "1";
    if (pending) store?.removeItem(QUICK_HAND_WARMERS_SAVED_NOTICE_KEY);
    return pending;
  } catch {
    return false;
  }
}

/** Keep the pair in this browser without touching a sweater working draft. */
export function rememberQuickHandWarmersProject(
  project: { id?: string; version?: number; pattern?: unknown },
  store: DraftStore | null = defaultStore(),
): QuickHandWarmersSnapshot | null {
  const snapshot = quickHandWarmersSnapshotFromPattern(project.pattern);
  if (!snapshot) return null;
  writeQuickHandWarmersDraft(snapshot, store);
  const id = project.id?.trim() ?? "";
  if (id) {
    const version = typeof project.version === "number" && project.version >= 1 ? project.version : 1;
    writeQuickHandWarmersProjectRef({ id, version }, store);
  }
  return snapshot;
}
