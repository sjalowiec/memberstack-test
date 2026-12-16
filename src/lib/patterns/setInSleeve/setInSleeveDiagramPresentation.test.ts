import { describe, expect, it } from "vitest";
import { computeDefaultMeasurementsFromChartRow } from "../sleevelessExpressSizeChartClient";
import type { ChartRow } from "../sleevelessExpressSizeChartTypes";
import { generateSetInSleevePattern } from "../setInSleevePatternOutput";
import { withSetInSleeveConstructionAuthored } from "../setInSleeveConstructionIdentity";
import { tryBuildLiveSleevelessFrontStsRowsDiagramSvg } from "../sleevelessFrontStsRowsDiagramSvg";
import { tryBuildLiveSleevelessBackStsRowsDiagramSvg } from "../sleevelessBackStsRowsDiagramSvg";
import { tryBuildLiveSleevelessBackNotationSvg } from "../sleevelessBackShapingNotationDiagramSvg";
import { tryBuildLiveSleevelessFrontCardiganRoundNotationSvg } from "../sleevelessFrontCardiganRoundShapingNotationDiagramSvg";
import { tryBuildLiveSleevelessFrontRoundNotationSvg } from "../sleevelessFrontRoundShapingNotationDiagramSvg";

const MISSES_3: ChartRow = {
  bust_or_chest: 34,
  waist: 26,
  hip: 36,
  garment_back_length: 23.5,
  armhole_depth: 7.25,
  shoulder_width: 13.25,
  neck_opening: 7.25,
  front_neck_depth: 4.75,
  back_neck_depth: 1,
  upper_arm: 11,
  wrist: 6,
  sleeve_length: 16.5,
};

function pattern(options: { hemDepth?: string }): Record<string, unknown> {
  const measurements = computeDefaultMeasurementsFromChartRow(MISSES_3, "standard", {
    bodyShape: "straight",
  });
  const fit: Record<string, unknown> = {
    sizingChart: "misses",
    easeChoice: "standard",
    selectedMeasurements: measurements,
  };
  if (options.hemDepth !== undefined) {
    fit.cbMeasurementOverrides = { hemDepth: options.hemDepth };
  }
  return {
    fit,
    style: withSetInSleeveConstructionAuthored(
      {
        recipientCategory: "misses",
        garmentStyle: "cardigan",
        neckline: "round",
        bodyShape: "straight",
      },
      "long",
    ),
    yarnGaugeMachine: {
      gaugeStitchesPerInch: 5,
      gaugeRowsPerInch: 7,
      availableNeedles: 200,
    },
  };
}

function attr(svg: string, name: string): string {
  return svg.match(new RegExp(`${name}="([^"]+)"`))?.[1] ?? "";
}

function shoulderTexts(svg: string): string[] {
  return [...svg.matchAll(/data-role="shoulder-shaping"[^>]*>([^<]*)</g)].map((match) => match[1] ?? "");
}

function leaderPoints(svg: string): { edgeX: number; edgeY: number; labelX: number } {
  const tag = svg.match(/<polyline data-role="shoulder-label-leader"[^>]*>/)?.[0] ?? "";
  const zone = svg.match(/<g data-role="shoulder-label-zone"[^>]*>/)?.[0] ?? "";
  return {
    edgeX: Number(tag.match(/data-edge-x="([^"]+)"/)?.[1]),
    edgeY: Number(tag.match(/data-edge-y="([^"]+)"/)?.[1]),
    labelX: Number(zone.match(/data-x="([^"]+)"/)?.[1]),
  };
}

describe("set-in sleeve sample diagram presentation", () => {
  it("moves grouped shoulder notation closer and leads to the slanted shoulder edge", () => {
    const data = pattern({});
    const result = generateSetInSleevePattern(data);
    const frontN = tryBuildLiveSleevelessFrontCardiganRoundNotationSvg(result, data) ?? "";
    const backN = tryBuildLiveSleevelessBackNotationSvg(result, data) ?? "";
    expect(frontN).toContain('data-role="shoulder-label-leader"');
    expect(backN).toContain('data-role="shoulder-label-leader"');
    expect(shoulderTexts(frontN).join("\n")).toBe(attr(frontN, "data-shoulder-shaping").replace(/&#10;/g, "\n"));
    expect(shoulderTexts(backN).length).toBeGreaterThan(0);

    for (const svg of [frontN, backN]) {
      const shoulderY = Number(attr(svg, "data-shoulder-y"));
      const neckCornerY = Number(attr(svg, "data-neck-corner-y"));
      const afterRight = Number(attr(svg, "data-after-right"));
      const neckRight = Number(attr(svg, "data-neck-right"));
      const leader = leaderPoints(svg);
      expect(leader.edgeY).toBeGreaterThan(Math.min(shoulderY, neckCornerY));
      expect(leader.edgeY).toBeLessThan(Math.max(shoulderY, neckCornerY));
      const span = shoulderY - neckCornerY;
      const t = span > 0 ? (shoulderY - leader.edgeY) / span : 0;
      const expectedX = afterRight + t * (neckRight - afterRight);
      expect(leader.edgeX).toBeCloseTo(expectedX, 1);
      expect(leader.edgeY).not.toBeCloseTo(shoulderY, 1);
      expect(leader.labelX - leader.edgeX).toBeGreaterThan(8);
      expect(leader.labelX).toBeGreaterThan(leader.edgeX);
    }

    const frontLeader = leaderPoints(frontN);
    expect(frontLeader.labelX).toBeLessThan(216);
    const frontBaseline = Number(
      frontN.match(/data-role="shoulder-shaping"[^>]*data-stack-order="0"[^>]* y="([^"]+)"/)?.[1],
    );
    expect(frontBaseline).toBeLessThan(Number(attr(frontN, "data-shoulder-y")) - 12);
  });

  it("measures the set-in armhole to the shoulder top and names the neck-depth rows", () => {
    const data = pattern({});
    const result = generateSetInSleevePattern(data);
    const front = tryBuildLiveSleevelessFrontStsRowsDiagramSvg(result, data, "in") ?? "";
    const back = tryBuildLiveSleevelessBackStsRowsDiagramSvg(result, data, "in") ?? "";
    expect(result.debug.armholeRows).toBe(51);
    expect(result.debug.backNeckDepthRows).toBe(8);

    for (const svg of [front, back]) {
      const armhole = svg.match(/data-measure="armhole"><line [^>]*y1="([^"]+)"[^>]*y2="([^"]+)"/);
      expect(Number(armhole?.[1])).toBeCloseTo(Number(attr(svg, "data-shoulder-top-y")), 2);
      expect(Number(armhole?.[2])).toBeCloseTo(Number(attr(svg, "data-armhole-start-y")), 2);
      expect(svg).toContain(">51 rows<");
      expect(svg).toContain(">neck depth<");
    }
    expect(back).toContain(">8 rows<");
    expect(front).toContain(`>${result.debug.frontNeckDepthRows} rows<`);
  });

  it("draws a proportional hem band on front and back overview diagrams", () => {
    const two = pattern({ hemDepth: "2" });
    const five = pattern({ hemDepth: "5" });
    const twoResult = generateSetInSleevePattern(two);
    const fiveResult = generateSetInSleevePattern(five);
    const twoFront = tryBuildLiveSleevelessFrontStsRowsDiagramSvg(twoResult, two, "in") ?? "";
    const fiveFront = tryBuildLiveSleevelessFrontStsRowsDiagramSvg(fiveResult, five, "in") ?? "";
    const fiveBack = tryBuildLiveSleevelessBackStsRowsDiagramSvg(fiveResult, five, "in") ?? "";

    expect(twoFront).toContain('data-role="hem-band"');
    expect(twoFront).toContain('fill="#c3d39a"');
    expect(fiveFront).toContain('data-role="hem-band"');
    expect(fiveFront).toContain('data-role="hem-boundary"');
    expect(fiveBack).toContain('data-role="hem-band"');
    expect(fiveBack).toContain('fill="#c3d39a"');
    expect(fiveBack).toContain('data-role="hem-boundary"');

    const twoHemH = Number(attr(twoFront, "data-visual-hem-h"));
    const fiveHemH = Number(attr(fiveFront, "data-visual-hem-h"));
    const fiveGarmentH = Number(attr(fiveFront, "data-visual-garment-h"));
    expect(fiveHemH).toBeGreaterThan(twoHemH * 1.8);
    expect(fiveHemH / fiveGarmentH).toBeGreaterThan(0.14);
    expect(Number(attr(fiveBack, "data-visual-hem-h"))).toBeGreaterThan(40);
    expect(fiveFront).toContain('data-measure="hem"');
    expect(fiveBack).toContain('data-measure="hem"');
  });

  it("omits the hem band, boundary, and hem label when the hem is 0 inches", () => {
    const data = pattern({ hemDepth: "0" });
    const result = generateSetInSleevePattern(data);
    expect(result.debug.hemRows).toBe(0);
    const front = tryBuildLiveSleevelessFrontStsRowsDiagramSvg(result, data, "in") ?? "";
    const back = tryBuildLiveSleevelessBackStsRowsDiagramSvg(result, data, "in") ?? "";
    expect(front).toBeTruthy();
    expect(back).toBeTruthy();
    expect(front).not.toContain('data-role="hem-band"');
    expect(front).not.toContain('data-role="hem-boundary"');
    expect(front).not.toContain('data-measure="hem"');
    expect(back).not.toContain('data-role="hem-band"');
    expect(back).not.toContain('data-role="hem-boundary"');
    expect(back).not.toContain('data-measure="hem"');
    expect(Number(attr(front, "data-visual-hem-h"))).toBe(0);
    expect(Number(attr(back, "data-visual-hem-h"))).toBe(0);
  });

  it("draws the same proportional hem band on front and back shaping notation", () => {
    const two = pattern({ hemDepth: "2" });
    const five = pattern({ hemDepth: "5" });
    const zero = pattern({ hemDepth: "0" });
    const twoResult = generateSetInSleevePattern(two);
    const fiveResult = generateSetInSleevePattern(five);
    const zeroResult = generateSetInSleevePattern(zero);
    const twoFront = tryBuildLiveSleevelessFrontCardiganRoundNotationSvg(twoResult, two) ?? "";
    const twoBack = tryBuildLiveSleevelessBackNotationSvg(twoResult, two) ?? "";
    const fiveFront = tryBuildLiveSleevelessFrontCardiganRoundNotationSvg(fiveResult, five) ?? "";
    const fiveBack = tryBuildLiveSleevelessBackNotationSvg(fiveResult, five) ?? "";
    const zeroFront = tryBuildLiveSleevelessFrontCardiganRoundNotationSvg(zeroResult, zero) ?? "";
    const zeroBack = tryBuildLiveSleevelessBackNotationSvg(zeroResult, zero) ?? "";

    for (const svg of [twoFront, twoBack, fiveFront, fiveBack]) {
      expect(svg).toContain('data-role="hem-band"');
      expect(svg).toContain('fill="#c3d39a"');
      expect(svg).toContain('data-role="hem-boundary"');
      expect(svg).toContain('data-role="rc-hem"');
    }

    const hemBandHeight = (svg: string): number => {
      const path = svg.match(/data-role="hem-band" d="([^"]+)"/)?.[1] ?? "";
      const ys = [...path.matchAll(/[ML] [-\d.]+ ([-\d.]+)/g)].map((match) => Number(match[1]));
      return ys.length ? Math.max(...ys) - Math.min(...ys) : 0;
    };
    const twoHemH = hemBandHeight(twoFront);
    const fiveHemH = hemBandHeight(fiveFront);
    const fiveGarmentH = Number(attr(fiveFront, "data-bottom-y")) - Number(attr(fiveFront, "data-shoulder-top-y"));
    expect(fiveHemH).toBeGreaterThan(twoHemH * 1.8);
    expect(fiveHemH / fiveGarmentH).toBeGreaterThan(0.14);
    expect(hemBandHeight(fiveBack)).toBeGreaterThan(40);

    expect(zeroFront).not.toContain('data-role="hem-band"');
    expect(zeroFront).not.toContain('data-role="hem-boundary"');
    expect(zeroFront).not.toContain('data-role="rc-hem"');
    expect(zeroBack).not.toContain('data-role="hem-band"');
    expect(zeroBack).not.toContain('data-role="hem-boundary"');
    expect(zeroBack).not.toContain('data-role="rc-hem"');
  });

  it("keeps a 5-inch pullover front notation hem on the same scale as Stitches and Rows", () => {
    const five = pattern({ hemDepth: "5" });
    (five.style as Record<string, unknown>).garmentStyle = "pullover";
    const fiveResult = generateSetInSleevePattern(five);
    const overview = tryBuildLiveSleevelessFrontStsRowsDiagramSvg(fiveResult, five, "in") ?? "";
    const notation = tryBuildLiveSleevelessFrontRoundNotationSvg(fiveResult, five) ?? "";
    const path = notation.match(/data-role="hem-band" d="([^"]+)"/)?.[1] ?? "";
    const ys = [...path.matchAll(/[ML] [-\d.]+ ([-\d.]+)/g)].map((match) => Number(match[1]));
    const notationHemH = ys.length ? Math.max(...ys) - Math.min(...ys) : 0;
    expect(notation).toContain('data-role="hem-boundary"');
    expect(notationHemH).toBeGreaterThan(60);
    expect(notationHemH / Number(attr(overview, "data-visual-garment-h"))).toBeGreaterThan(0.14);
  });
});
