import { describe, expect, it } from "vitest";
import {
  VERTICAL_MEASUREMENT_LABEL_EDGE_PAD,
  VERTICAL_MEASUREMENT_LABEL_GAP,
  expandViewBoxForLabelInk,
  placeVerticalMeasurementLabel,
  verticalArrowClearOfInk,
  verticalMeasurementLabelInkWidth,
} from "./verticalMeasurementLabel";

describe("placeVerticalMeasurementLabel", () => {
  const lines = [
    { text: "218 rows", fontSize: 22 },
    { text: "22.5 in", fontSize: 18 },
  ];

  it("end-aligns a left label one gap from the arrow", () => {
    const placed = placeVerticalMeasurementLabel({
      arrowX: 94,
      side: "left",
      lines,
      fontSize: 22,
    });
    expect(placed.anchor).toBe("end");
    expect(placed.labelX).toBe(94 - VERTICAL_MEASUREMENT_LABEL_GAP);
    expect(placed.maxX).toBe(placed.labelX);
    expect(placed.minX).toBeCloseTo(placed.labelX - verticalMeasurementLabelInkWidth("218 rows", 22), 5);
  });

  it("start-aligns a right label one gap from the arrow", () => {
    const placed = placeVerticalMeasurementLabel({
      arrowX: 320,
      side: "right",
      lines,
      fontSize: 22,
    });
    expect(placed.anchor).toBe("start");
    expect(placed.labelX).toBe(320 + VERTICAL_MEASUREMENT_LABEL_GAP);
    expect(placed.minX).toBe(placed.labelX);
    expect(placed.maxX).toBeGreaterThan(placed.labelX);
  });

  it("moves an arrow left of label ink and leaves a clear arrow where it is", () => {
    expect(verticalArrowClearOfInk(80, 70)).toBe(70 - VERTICAL_MEASUREMENT_LABEL_GAP);
    expect(verticalArrowClearOfInk(40, 90)).toBe(40);
  });

  it("grows the viewBox for ink outside the canvas and leaves a fitting canvas alone", () => {
    const base = { x: 0, y: 0, width: 530, height: 536 };
    const left = placeVerticalMeasurementLabel({ arrowX: 40, side: "left", lines, fontSize: 22 });
    const grown = expandViewBoxForLabelInk(base, [left]);
    expect(grown.x).toBeLessThan(0);
    expect(grown.x).toBeCloseTo(left.minX - VERTICAL_MEASUREMENT_LABEL_EDGE_PAD, 5);
    expect(grown.x + grown.width).toBeGreaterThanOrEqual(base.width);
    expect(grown.height).toBe(base.height);

    const inside = placeVerticalMeasurementLabel({ arrowX: 200, side: "right", lines, fontSize: 22 });
    expect(expandViewBoxForLabelInk(base, [inside])).toEqual(base);
  });
});
