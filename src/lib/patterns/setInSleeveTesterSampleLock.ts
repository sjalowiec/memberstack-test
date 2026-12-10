/**
 * In-memory lock for the public tester sample.
 * While the sample URL is open, pattern storage does not read or write the
 * visitor's working draft, even if this lock has not been filled yet.
 */

import { isSetInSleeveTesterSamplePath } from "./setInSleeveTesterSamplePath";

export type SetInSleeveTesterSampleLockedDraft = {
  record: {
    id: string;
    patternType: "sleeveless";
    status: "draft";
    version: number;
    createdAt: string;
    updatedAt: string;
    patternProject?: { title: string; notes: string; titleCustomized?: boolean };
    style: Record<string, unknown>;
    fit: Record<string, unknown>;
    yarnGauge: Record<string, unknown>;
    measurements: Record<string, unknown>;
    machine: Record<string, unknown>;
    calculations: Record<string, unknown>;
    instructions: Record<string, unknown>;
  };
  builderData: Record<string, unknown>;
};

let locked: SetInSleeveTesterSampleLockedDraft | null = null;

export function engageSetInSleeveTesterSampleLock(draft: SetInSleeveTesterSampleLockedDraft): void {
  locked = draft;
}

export function clearSetInSleeveTesterSampleLock(): void {
  locked = null;
}

export function isSetInSleeveTesterSampleLocked(): boolean {
  return locked !== null;
}

/** True on the sample URL, including before the in-memory draft has been filled. */
export function isSetInSleeveTesterSampleActive(): boolean {
  if (locked !== null) return true;
  if (typeof window === "undefined") return false;
  try {
    return isSetInSleeveTesterSamplePath(window.location?.pathname);
  } catch {
    return false;
  }
}

export function readSetInSleeveTesterSampleLock(): SetInSleeveTesterSampleLockedDraft | null {
  return locked;
}
