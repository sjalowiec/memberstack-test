/**
 * In-memory lock for the public tester sample.
 * While engaged, pattern storage reads return this draft and writes do not touch
 * the visitor's saved working draft.
 */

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

export function readSetInSleeveTesterSampleLock(): SetInSleeveTesterSampleLockedDraft | null {
  return locked;
}
