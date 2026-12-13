import { describe, expect, it } from "vitest";
import { calculateBackRoundNecklinePlan } from "./roundNeckline";
import {
  straightShoulderBackNecklineStartRc,
  straightShoulderBackShortRowExecutionRows,
  straightShoulderBackShortRowHoldIndex,
  straightShoulderBackShortRowHoldLocalRcs,
  straightShoulderBackShortRowMapLeadsWithEvenRows,
} from "./straightShoulderBackShortRowNeck";

describe("straight-shoulder back short-row neck", () => {
  it("counts two setup rows plus two rows for every hold", () => {
    expect(straightShoulderBackShortRowExecutionRows(3)).toBe(8);
    expect(straightShoulderBackShortRowHoldLocalRcs(3)).toEqual([2, 4, 6]);
    expect(straightShoulderBackShortRowHoldIndex(0)).toBeNull();
    expect(straightShoulderBackShortRowHoldIndex(1)).toBeNull();
    expect(straightShoulderBackShortRowHoldIndex(2)).toBe(0);
    expect(straightShoulderBackShortRowHoldIndex(4)).toBe(1);
    expect(straightShoulderBackShortRowHoldIndex(6)).toBe(2);
  });

  it("starts the neckline early enough that the longer span still ends on the shoulder row", () => {
    const plan = calculateBackRoundNecklinePlan({
      necklineStitches: 34,
      necklineDepthRows: 6,
    });
    expect(straightShoulderBackNecklineStartRc({
      totalRows: 144,
      armholeMarkerRc: 96,
      measuredDepthRows: 6,
      plan,
    })).toBe(136);
  });

  it("draws the knit rows after the last hold only for this straight-shoulder schedule", () => {
    expect(straightShoulderBackShortRowMapLeadsWithEvenRows({
      shoulderMode: "straight",
      startRow: 136,
      endRow: 144,
      neckOps: [{ kind: "hold", startRow: 138, endRow: 142 }],
    })).toBe(true);
    expect(straightShoulderBackShortRowMapLeadsWithEvenRows({
      shoulderMode: "shaped",
      startRow: 136,
      endRow: 144,
      neckOps: [{ kind: "hold", startRow: 138, endRow: 142 }],
    })).toBe(false);
    expect(straightShoulderBackShortRowMapLeadsWithEvenRows({
      shoulderMode: "straight",
      startRow: 200,
      endRow: 206,
      neckOps: [{ kind: "hold", startRow: 201, endRow: 205 }],
    })).toBe(false);
  });
});
