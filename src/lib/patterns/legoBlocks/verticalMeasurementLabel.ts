/**
 * Place vertical measurement labels beside their arrows.
 *
 * Back and Front Stitches & Rows diagrams use this. Each renderer still
 * chooses the arrow positions and which side a label sits on. Left labels
 * are end-aligned and right labels are start-aligned, so the gap is the
 * space from the arrow shaft to the nearest edge of the text.
 *
 * Text width is estimated only to grow the viewBox and to keep a full-height
 * arrow clear of labels already placed beside a nearer arrow. The anchor
 * does not depend on that estimate.
 */

export const VERTICAL_MEASUREMENT_LABEL_GAP = 12;
/** Room between estimated label ink and the viewBox edge. */
export const VERTICAL_MEASUREMENT_LABEL_EDGE_PAD = 8;
/** Generous Poppins advance, so a long label is not clipped. */
const CHAR_EM = 0.7;

export type VerticalMeasurementLabelSide = "left" | "right";

export type DiagramViewBox = {
  x: number;
  y: number;
  width: number;
  height: number;
};

export type VerticalMeasurementLabelPlacement = {
  labelX: number;
  anchor: "end" | "start";
  minX: number;
  maxX: number;
};

export function verticalMeasurementLabelInkWidth(text: string, fontSize: number): number {
  if (!(fontSize > 0) || text.length === 0) return 0;
  return text.length * fontSize * CHAR_EM;
}

export function placeVerticalMeasurementLabel(args: {
  arrowX: number;
  side: VerticalMeasurementLabelSide;
  lines: readonly { text: string; fontSize?: number }[];
  fontSize: number;
  gap?: number;
}): VerticalMeasurementLabelPlacement {
  const gap = args.gap ?? VERTICAL_MEASUREMENT_LABEL_GAP;
  let width = 0;
  for (const line of args.lines) {
    width = Math.max(width, verticalMeasurementLabelInkWidth(line.text, line.fontSize ?? args.fontSize));
  }
  if (args.side === "left") {
    const labelX = args.arrowX - gap;
    return { labelX, anchor: "end", minX: labelX - width, maxX: labelX };
  }
  const labelX = args.arrowX + gap;
  return { labelX, anchor: "start", minX: labelX, maxX: labelX + width };
}

/**
 * Move an arrow left until a full gap remains between its shaft and label ink
 * already placed to its right. A preferred x that is already clear stays put.
 */
export function verticalArrowClearOfInk(
  preferredX: number,
  inkMinX: number,
  gap = VERTICAL_MEASUREMENT_LABEL_GAP,
): number {
  if (!Number.isFinite(inkMinX)) return preferredX;
  return Math.min(preferredX, inkMinX - gap);
}

/** Grow a viewBox so estimated label ink, plus edge padding, stays inside it. */
export function expandViewBoxForLabelInk(
  viewBox: DiagramViewBox,
  ink: readonly { minX: number; maxX: number }[],
  edgePad = VERTICAL_MEASUREMENT_LABEL_EDGE_PAD,
): DiagramViewBox {
  let minX = viewBox.x;
  let maxX = viewBox.x + viewBox.width;
  for (const box of ink) {
    if (!Number.isFinite(box.minX) || !Number.isFinite(box.maxX)) continue;
    minX = Math.min(minX, box.minX - edgePad);
    maxX = Math.max(maxX, box.maxX + edgePad);
  }
  return {
    x: minX,
    y: viewBox.y,
    width: maxX - minX,
    height: viewBox.height,
  };
}
