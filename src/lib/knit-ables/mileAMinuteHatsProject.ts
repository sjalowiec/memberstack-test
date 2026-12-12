/**
 * Saved Mile-a-Minute Hats rectangle.
 * Stored with Custom Pattern projects so My Patterns can reopen it.
 * Any signed-in account, including a free account, may save. Signed-out visitors
 * get the same free-account signup prompt as Quick Hand Warmers.
 */
import type { SaveCustomPatternProjectRequest } from "../patterns/customPatternProjectTypes";
import { isMileAMinuteHatsPattern } from "../patterns/patternSystemId";
import {
  mileAMinuteHatChartRow,
  type MileAMinuteDisplayUnit,
} from "./mileAMinuteHatsMath";

export const MILE_A_MINUTE_HATS_PATTERN_TYPE = "mile-a-minute-hats";
export const MILE_A_MINUTE_HATS_SAVE_NAME = "Mile-a-Minute Hats";
export const MILE_A_MINUTE_HATS_DRAFT_KEY = "kbm:mile-a-minute-hats-draft";
export const MILE_A_MINUTE_HATS_PROJECT_KEY = "kbm:mile-a-minute-hats-project";
export const MILE_A_MINUTE_HATS_PENDING_SAVE_KEY = "kbm:mile-a-minute-hats-pending-save";
export const MILE_A_MINUTE_HATS_SAVED_NOTICE_KEY = "kbm:mile-a-minute-hats-saved-notice";

export const MILE_A_MINUTE_HATS_SIGNUP_COPY =
  "Create a free Knit It Now account to save your hat. You’ll also receive Knit It Now emails and can unsubscribe anytime.";
export const MILE_A_MINUTE_HATS_SIGNUP_LOGIN_LABEL = "Already have an account? Log in.";

export type MileAMinuteHatsSnapshot = {
  size: string;
  unit: MileAMinuteDisplayUnit;
  stitchGauge: number;
  rowGauge: number;
};

export type MileAMinuteHatsProjectRef = {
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

export function mileAMinuteHatsSnapshotFromPattern(pattern: unknown): MileAMinuteHatsSnapshot | null {
  if (!isMileAMinuteHatsPattern(pattern) || !pattern || typeof pattern !== "object") return null;
  const record = pattern as Record<string, unknown>;
  const stitchGauge = positive(record.stitchGauge);
  const rowGauge = positive(record.rowGauge);
  const size = typeof record.size === "string" ? record.size.trim() : "";
  if (!size || !mileAMinuteHatChartRow(size) || stitchGauge === null || rowGauge === null) return null;
  return {
    size,
    unit: record.unit === "cm" ? "cm" : "in",
    stitchGauge,
    rowGauge,
  };
}

export function mileAMinuteHatsPatternRecord(
  snapshot: MileAMinuteHatsSnapshot,
): Record<string, unknown> {
  return {
    patternType: MILE_A_MINUTE_HATS_PATTERN_TYPE,
    patternSystem: MILE_A_MINUTE_HATS_PATTERN_TYPE,
    version: 1,
    size: snapshot.size,
    unit: snapshot.unit,
    stitchGauge: snapshot.stitchGauge,
    rowGauge: snapshot.rowGauge,
    yarnGauge: {
      gaugeStitchRaw: snapshot.stitchGauge,
      gaugeRowRaw: snapshot.rowGauge,
      gaugeRawUnit: snapshot.unit,
    },
  };
}

export function mileAMinuteHatsSaveRequest(
  snapshot: MileAMinuteHatsSnapshot,
  name = MILE_A_MINUTE_HATS_SAVE_NAME,
): SaveCustomPatternProjectRequest {
  return {
    name,
    family: "sleeveless",
    source: "custom-build",
    pattern: mileAMinuteHatsPatternRecord(snapshot) as SaveCustomPatternProjectRequest["pattern"],
    customOverrides: {},
  };
}

export function writeMileAMinuteHatsDraft(
  snapshot: MileAMinuteHatsSnapshot,
  store: DraftStore | null = defaultStore(),
): void {
  try {
    store?.setItem(MILE_A_MINUTE_HATS_DRAFT_KEY, JSON.stringify(snapshot));
  } catch {
    /* private mode */
  }
}

export function readMileAMinuteHatsDraft(
  store: DraftStore | null = defaultStore(),
): MileAMinuteHatsSnapshot | null {
  try {
    const raw = store?.getItem(MILE_A_MINUTE_HATS_DRAFT_KEY);
    if (!raw) return null;
    return mileAMinuteHatsSnapshotFromPattern({
      ...JSON.parse(raw),
      patternType: MILE_A_MINUTE_HATS_PATTERN_TYPE,
    });
  } catch {
    return null;
  }
}

export function writeMileAMinuteHatsProjectRef(
  ref: MileAMinuteHatsProjectRef,
  store: DraftStore | null = defaultStore(),
): void {
  try {
    store?.setItem(MILE_A_MINUTE_HATS_PROJECT_KEY, JSON.stringify(ref));
  } catch {
    /* private mode */
  }
}

export function readMileAMinuteHatsProjectRef(
  store: DraftStore | null = defaultStore(),
): MileAMinuteHatsProjectRef | null {
  try {
    const raw = store?.getItem(MILE_A_MINUTE_HATS_PROJECT_KEY);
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

export function markMileAMinuteHatsSavePending(store: DraftStore | null = defaultStore()): void {
  try {
    store?.setItem(MILE_A_MINUTE_HATS_PENDING_SAVE_KEY, "1");
  } catch {
    /* private mode */
  }
}

export function readMileAMinuteHatsSavePending(store: DraftStore | null = defaultStore()): boolean {
  try {
    return store?.getItem(MILE_A_MINUTE_HATS_PENDING_SAVE_KEY) === "1";
  } catch {
    return false;
  }
}

export function clearMileAMinuteHatsSavePending(store: DraftStore | null = defaultStore()): void {
  try {
    store?.removeItem(MILE_A_MINUTE_HATS_PENDING_SAVE_KEY);
  } catch {
    /* private mode */
  }
}

export function markMileAMinuteHatsSavedNotice(store: DraftStore | null = defaultStore()): void {
  try {
    store?.setItem(MILE_A_MINUTE_HATS_SAVED_NOTICE_KEY, "1");
  } catch {
    /* private mode */
  }
}

export function consumeMileAMinuteHatsSavedNotice(store: DraftStore | null = defaultStore()): boolean {
  try {
    const pending = store?.getItem(MILE_A_MINUTE_HATS_SAVED_NOTICE_KEY) === "1";
    if (pending) store?.removeItem(MILE_A_MINUTE_HATS_SAVED_NOTICE_KEY);
    return pending;
  } catch {
    return false;
  }
}

export function rememberMileAMinuteHatsProject(
  project: { id?: string; version?: number; pattern?: unknown },
  store: DraftStore | null = defaultStore(),
): MileAMinuteHatsSnapshot | null {
  const snapshot = mileAMinuteHatsSnapshotFromPattern(project.pattern);
  if (!snapshot) return null;
  writeMileAMinuteHatsDraft(snapshot, store);
  const id = project.id?.trim() ?? "";
  if (id) {
    const version = typeof project.version === "number" && project.version >= 1 ? project.version : 1;
    writeMileAMinuteHatsProjectRef({ id, version }, store);
  }
  return snapshot;
}
