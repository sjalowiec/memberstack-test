// @ts-nocheck
import {
  getCurrentPattern,
  getPatternData,
  saveCurrentPattern,
  savePatternData,
  PATTERN_BUILDER_DATA_KEY,
  getPatternStorageKey,
  SLEEVELESS_CHART_AUDIENCE_LABELS,
  clearSleevelessExpressSession,
} from "../lib/patterns/patternStorage.ts";
import {
  buildGeneratorPatternDataFromSources,
  buildSleevelessGarmentDiagramPatternData,
  mergedPatternForDisplayFromSources,
} from "../lib/patterns/sleevelessPatternBuilderMerge.ts";
import { buildCustomBuildEffectivePatternInput } from "../lib/patterns/buildCustomBuildEffectivePatternInput.ts";
import { resolveMeasurementDisplayUnitFromPatternData } from "../lib/patterns/patternMeasurementDisplayUnit.ts";
import {
  isDedicatedSleevelessPatternWorkspacePage,
  prepareCustomBuildPatternGeneration,
} from "../lib/patterns/prepareCustomBuildPatternGeneration.ts";
import {
  ensureSavedCustomPatternSessionHydratedOnPatternPage,
} from "../lib/patterns/hydrateSavedCustomPatternProject.ts";
import { hasAuthoritativeUrlSavedPatternId } from "../lib/patterns/savedPatternViewUrl.ts";
import {
  syncAvailableNeedlesMirrorsFromAllSources,
} from "../lib/patterns/availableNeedlesMirrors";
import {
  getSleevelessGoldenBetaCanonicalPattern,
  getSleevelessGoldenBetaPatternBuilderData,
} from "../lib/patterns/sleevelessGoldenBeta.ts";
import { validatePatternBuilderRequired } from "../lib/patterns/patternBuilderValidation";
import { setPatternTabsReadiness } from "../lib/patterns/patternTabsClient.ts";
import {
  PATTERN_DIAGRAM_TAB_SHAPING,
  PATTERN_DIAGRAM_TAB_STS_ROWS,
  activatePatternDiagramTab,
  buildPatternDiagramTabsShellHtml,
  initPatternDiagramTabs,
} from "../lib/patterns/patternDiagramTabs.ts";
import {
  SLEEVELESS_DIAGRAM_PANEL_TITLE,
  buildSleevelessPatternDiagramTabsShellHtml,
  initSleevelessPatternDiagramTabs,
} from "../lib/patterns/sleevelessPatternDiagramTabs.ts";
import {
  centerBindOffStitchesFromNeckShoulderChart,
  generateSleevelessBackPattern,
  patternTipWrapperHtml,
} from "../lib/patterns/sleevelessPatternOutput.ts";
import { generateDropShoulderPattern } from "../lib/patterns/dropShoulderPatternOutput.ts";
import { parseInlineMarkedLine } from "../lib/patterns/inlineRcHeading.ts";
import { generateSetInSleevePattern } from "../lib/patterns/setInSleevePatternOutput.ts";
import { buildSetInSleeveTesterSampleGeneratorInput } from "../lib/patterns/setInSleeveTesterSample.ts";
import { isSetInSleeveTesterSampleActive } from "../lib/patterns/setInSleeveTesterSampleLock.ts";
import {
  isSetInCenterSeamChartPiece,
  renderSetInCenterSeamNeckChartHtml,
} from "../lib/patterns/setInSleevePrintShaping.ts";
import { buildSetInSleeveNeedleCapacityHtml } from "../lib/patterns/centerSeamConstruction.ts";
import {
  setInBackNecklineMachineHelpCardHtml,
  setInFrontNecklineMachineHelpCardHtml,
} from "../lib/patterns/setInSleeveLearningResources.ts";
import {
  hasAuthoritativeSetInSleeveConstruction,
  isActiveSetInSleeveConstruction,
  withSetInSleeveConstructionFamily,
} from "../lib/patterns/setInSleeveConstructionIdentity.ts";
import { setInSleeveAdultChartLabel } from "../lib/patterns/setInSleeveSizeCharts.ts";
import {
  DROP_SHOULDER_SLEEVE_CONSTRUCTION_CHOICE_TIP_ID,
  dropShoulderSleeveConstructionChoiceQuickTipInnerHtml,
  readDropShoulderSleeveConstruction,
  writeDropShoulderSleeveConstruction,
  type DropShoulderSleeveDirection,
} from "../lib/patterns/dropShoulderSleeveConstruction.ts";
import { tryBuildLiveDropShoulderBackStsRowsDiagramSvg } from "../lib/patterns/dropShoulderBackPatternDiagramSvg.ts";
import { tryBuildLiveDropShoulderFrontStsRowsDiagramSvg } from "../lib/patterns/dropShoulderFrontPatternDiagramSvg.ts";
import { tryBuildLiveDropShoulderBackNotationSvg } from "../lib/patterns/dropShoulderBackShapingNotationDiagramSvg.ts";
import { tryBuildLiveDropShoulderFrontNotationSvg } from "../lib/patterns/dropShoulderFrontShapingNotationDiagramSvg.ts";
import { tryBuildLiveDropShoulderSleeveStsRowsDiagramSvg } from "../lib/patterns/dropShoulderSleevePatternDiagramSvg.ts";
import { tryBuildLiveDropShoulderSleeveNotationSvg } from "../lib/patterns/dropShoulderSleeveShapingNotationDiagramSvg.ts";
import {
  DROP_SHOULDER_SLEEVE_NOTATION_TOP_DOWN_SRC,
  resolveDropShoulderSleeveMeasurementSvgSrc,
  resolveDropShoulderSleeveNotationSvgSrc,
} from "../lib/patterns/dropShoulderSleeveNotationSvg.ts";
import {
  DROP_SHOULDER_BODY_BACK_STS_ROWS_SRC,
  resolveDropShoulderBackDiagramSrc,
  resolveDropShoulderBackDiagramSvg,
  resolveDropShoulderFrontDiagramSrc,
  resolveDropShoulderFrontDiagramSvg,
  buildDropShoulderBodyDiagramReplacements,
  withDropShoulderShoulderMeasurementReplacements,
  reportDropShoulderDiagramFallback,
} from "../lib/patterns/dropShoulderBodyNotationSvg.ts";
import {
  buildDropShoulderBackJapaneseNotationReplacements,
  buildDropShoulderFrontJapaneseNotationReplacements,
  isDropShoulderBodyJapaneseNotationSupported,
} from "../lib/patterns/dropShoulderBodyJapaneseNotation.ts";
import { hasAuthoritativeDropShoulderConstruction } from "../lib/patterns/patternConstructionIdentity.ts";
import {
  dispatchGarmentYarnDimensions,
  garmentYarnDimensionsAreValid,
} from "../lib/patterns/garmentYarnEstimation.ts";
import {
  initGarmentPatternYarnDrawer,
  setGarmentPatternYarnActionVisible,
} from "./garment-pattern-yarn-drawer.ts";
import { rowCounterResetBlockHtml } from "../lib/patterns/rowCounterReset.ts";
import {
  armholeLocalRcActiveShoulderChecklistStart,
  bindNeckShoulderShoulderTabs,
  isSleevelessPulloverVNeckFrontChart,
  renderActiveShoulderChartIntroHtml,
  renderCarriagePositionPatternTipHtml,
  renderNeckShoulderShapingChartTableOnlyHtml,
} from "../lib/patterns/neckShoulderShapingChartHtml.ts";
import { buildPatternVisualGuidesHtml } from "../lib/patterns/patternVisualGuides.ts";
import {
  resolveFrontVNeckRowCounterDisplayPolicy,
  sleevelessFrontVNeckWrittenPathPresentation,
} from "../lib/patterns/frontArmholeNecklineComposition.ts";
import { setInNecklineChartCounterNote } from "../lib/patterns/chartCounterHeader.ts";
import {
  renderSleevelessPatternTabFrontChartTableHtml,
  renderSleevelessPatternTabFrontWrittenIntroHtml,
  sleevelessPatternTabFrontChartTableOptions,
} from "../lib/patterns/sleevelessFrontChartIntroHtml.ts";
import { renderSleevelessBodyShapingChartHtml } from "../lib/patterns/sleevelessBodyShapingChartHtml.ts";
import { renderDropShoulderSleeveShapingChartHtml } from "../lib/patterns/dropShoulderSleeveShapingChart.ts";
import { renderBustDartCustomizationScreenHtml } from "../lib/patterns/bustDartFrontSlotHtml.ts";
import { buildDropShoulderMountShapingMapData } from "../lib/patterns/dropShoulderMountVisualGuides.ts";
import {
  dropShoulderFrontChartActiveSideRcStart,
  dropShoulderFrontNeckChartTableOptions,
} from "../lib/patterns/dropShoulderFrontNeckShapingChart.ts";
// Dynamic "Shaping Map" SVG. The sleeveless round-neck FRONT is driven by real shaping math via
// buildSleevelessRoundNeckShapingMapData below; patterns without a real schedule render no map
// (SAMPLE_SHAPING_MAP_DATA is intentionally not imported — it is dev/test-only, never customer-facing).
import { renderShapingMapSvg } from "../lib/patterns/shapingMapSvg.ts";
import { buildSleevelessRoundNeckBackShapingMapData } from "../lib/patterns/sleevelessRoundNeckBackShapingSchedule.ts";
import { buildSleevelessRoundNeckShapingMapData } from "../lib/patterns/sleevelessRoundNeckShapingSchedule.ts";
import { initChartProgressTracking } from "./chartProgressTracker.ts";
import { scheduleReadingWorkflowSync } from "../lib/patterns/patternReadingWorkflowSync.ts";
import { showResults, initializeActionBar } from "../components/wizards/utils/wizardBehavior.ts";
import { triggerPatternPrint } from "./patternPrintPersonalization.ts";
import { hydrateGlossaryTooltipPlaceholders } from "../lib/glossary/glossaryTooltipHydrate.ts";
import { buildGlossaryTooltipPlaceholderHtml } from "../lib/glossary/glossaryTooltipPrint.ts";
import { buildPatternHelpCardInnerHtml } from "../lib/patterns/patternHelpCard.ts";
import {
  buildShapingNotationChartHelpHtml,
  SHAPING_NOTATION_CHART_HELP_VIMEO_ID,
} from "../lib/glossary/shapingNotationGlossary.ts";
import {
  isSleevelessCardiganHalfFrontDiagramType,
  isSleevelessCardiganGarmentStyle,
  resolveSleevelessFrontDiagram,
  isSleevelessVNeckChoice,
} from "../lib/patterns/sleevelessFrontDiagramSrc.ts";
import {
  injectBodyShapeGuidesIntoGarmentSvg,
  scaleDiagramGuidesForCardiganHalf,
} from "../lib/patterns/sleevelessBodyShapeDiagramGuides.ts";
import { buildSleevelessGarmentDiagramReplacements, buildDropShoulderSleeveDiagramReplacements, buildDropShoulderSleeveJapaneseNotationReplacements } from "../lib/patterns/sleevelessGarmentDiagramReplacements.ts";
import { applyGarmentDiagramSvgReplacements } from "../lib/patterns/sleevelessGarmentDiagramSvg.ts";
import {
  resolveSleevelessBackDiagramSrc,
} from "../lib/patterns/sleevelessBackDiagramSrc.ts";
import {
  bindSleevelessDiagramZoom,
  ensureSleevelessDiagramModal,
  openSleevelessDiagramModal,
} from "../lib/patterns/sleevelessDiagramModal.ts";
import { applyJapaneseNotationSvgReplacements } from "../lib/patterns/sleevelessJapaneseNotationSvg.ts";
import {
  buildBackJapaneseNotationReplacements,
  isBackJapaneseNotationSupported,
} from "../lib/patterns/sleevelessBackJapaneseNotation.ts";
import {
  buildFrontJapaneseNotationReplacements,
  isFrontJapaneseNotationSupported,
  resolveSleevelessFrontDiagramSrc,
} from "../lib/patterns/sleevelessFrontJapaneseNotation.ts";
import { tryBuildLiveSleevelessFrontVNeckNotationSvg } from "../lib/patterns/sleevelessFrontVNeckShapingNotationDiagramSvg.ts";
import { tryBuildLiveSleevelessFrontRoundNotationSvg } from "../lib/patterns/sleevelessFrontRoundShapingNotationDiagramSvg.ts";
import { tryBuildLiveSleevelessFrontCardiganVNeckNotationSvg } from "../lib/patterns/sleevelessFrontCardiganVNeckShapingNotationDiagramSvg.ts";
import { tryBuildLiveSleevelessFrontCardiganRoundNotationSvg } from "../lib/patterns/sleevelessFrontCardiganRoundShapingNotationDiagramSvg.ts";
import {
  mirrorStsRowsDiagramHorizontally,
  tryBuildLiveSleevelessFrontStsRowsDiagramSvg,
} from "../lib/patterns/sleevelessFrontStsRowsDiagramSvg.ts";
import { tryBuildLiveSleevelessBackStsRowsDiagramSvg } from "../lib/patterns/sleevelessBackStsRowsDiagramSvg.ts";
import { tryBuildLiveSleevelessBackNotationSvg } from "../lib/patterns/sleevelessBackShapingNotationDiagramSvg.ts";
import {
  tryBuildSetInSleeveShapingNotationSvg,
  tryBuildSetInSleeveStitchesRowsSvg,
} from "../lib/patterns/setInSleeve/setInSleeveDiagram.ts";
import {
  buildSleevelessPrintBasicsSummaryDlHtml,
  buildSleevelessScreenBasicsSummaryDlHtml,
  formatGaugeIntroPhrase,
} from "../lib/patterns/sleevelessPrintBasicsSummaryHtml.ts";
import { sleevelessFinishingFromPattern } from "../lib/patterns/sleevelessPatternFinishing.ts";
import { buildSleevelessFinishingStepsHtml } from "../lib/patterns/sleevelessPatternFinishingHtml.ts";
import { scrollToBuilderSection } from "../lib/patterns/scrollToBuilderSection.ts";
import {
  buildExpressNeedleHardStopHtml,
  evaluateExpressNeedleFailSafeBeforeRender,
} from "../lib/patterns/sleevelessExpressAvailableNeedles.ts";
import { getSavedPatternNeedleAdjustHref } from "../lib/patterns/customPatternProjectNavigation.ts";
import { readActiveCustomPatternProjectId } from "../lib/patterns/customPatternProjectActiveId.ts";
import { inferCustomPatternProjectSource } from "../lib/patterns/customPatternProjectClient.ts";
import {
  isActiveDropShoulderConstruction,
  withDropShoulderConstructionFamily,
} from "../lib/patterns/patternConstructionIdentity.ts";
import {
  ARMHOLE_BIND_OFF_TRICK_CONTENT_ID,
  type SleevelessBackPatternDebug,
} from "../lib/patterns/sleevelessPatternOutput.ts";
import { sleevelessHelpVideoFromCatalog } from "../lib/patterns/sleevelessCatalogHelpVideo.ts";
import { resolveEffectiveFinishedBustInches } from "../lib/patterns/customBuildEffectiveFinishedBust.ts";
import { resolveDiagramFinishedHipInches } from "../lib/patterns/customBuildEffectiveFinishedHip.ts";
import { resolveEffectiveSleevelessBodyShapeKind, resolveEffectiveSleevelessBodyShapePhrase } from "../lib/patterns/sleevelessAlineShaping.ts";
import { isEditingSavedCustomPatternProject } from "../lib/patterns/customPatternEditingUx.ts";
import { mountPatternPrintAction, syncPatternInpageNav } from "../lib/patterns/patternInpageNav.ts";

// DEV-only cardigan half-front schematic: sessionStorage or localStorage key `kbmDevCardiganHalfFrontLeft` = "1" (vite dev).

const bindOffTrickHelpVideo = sleevelessHelpVideoFromCatalog(ARMHOLE_BIND_OFF_TRICK_CONTENT_ID);
if (!bindOffTrickHelpVideo) {
  throw new Error(
    `Missing videos-public.json row for armhole bind-off trick (content_id ${ARMHOLE_BIND_OFF_TRICK_CONTENT_ID}).`,
  );
}

/** Canonical Vimeo help clips for sleeveless pattern pages (modal + optional jump links). */
export const SLEEVELESS_HELP_VIDEOS = {
  shapingNotationChartWalkthrough: {
    id: SHAPING_NOTATION_CHART_HELP_VIMEO_ID,
    title: "Watch How This Chart Works",
    description: "",
    jumpLinks: [],
    noJumpInfo: {
      title: "No Sound in This Video",
      body: [
        "This short clip shows how the row counter in the written instructions matches the row counter labels on the shaping diagram.",
        "Watch the highlighted instruction row connect to the matching location on the diagram.",
      ],
    },
  },
  roundNeckShaping: {
    id: "151858551",
    embedUrl:
      "https://player.vimeo.com/video/151858551?badge=0&autopause=0&autoplay=1&player_id=0&app_id=58479",
    title: "Round neck shaping",
    description: "Review the basic steps for shaping a round neckline.",
    jumpLinks: [
      { label: "Sample Neckline overview", seconds: 44 },
      { label: "Knitting Instructions", seconds: 96 },
      { label: "Scrap off", seconds: 217 },
      { label: "Rehang one side", seconds: 262 },
      { label: "Shape the neckline edge (first side)", seconds: 294 },
      { label: "Bind off the shoulder (1st side)", seconds: 316 },
      { label: "Center Stitches", seconds: 321 },
      { label: "Shape the 2nd Neck edge", seconds: 390 },
      { label: "Bind off shoulders (2nd side)", seconds: 406 },
    ],
  },
  shallowBackNeck: {
    id: "252565241",
    embedUrl:
      "https://player.vimeo.com/video/252565241?badge=0&autopause=0&autoplay=1&player_id=0&app_id=58479",
    title: "Short row shoulder shaping",
    description: "Use this when the back neck is shallow or when short-row shaping is involved.",
    jumpLinks: [
      { label: "Add a lifeline", seconds: 20 },
      { label: "Start the shaping", seconds: 42 },
      { label: "Center and left side in hold", seconds: 71 },
      { label: "Start shaping the shoulder", seconds: 91 },
      { label: "Neck edge decrease", seconds: 123 },
      { label: "Shape the shoulder", seconds: 143 },
      { label: "Neck edge decrease", seconds: 169 },
      { label: "Shoulder shaping", seconds: 202 },
      { label: "Shoulder shaping", seconds: 229 },
      { label: "Why short row the shoulder?", seconds: 274 },
      { label: "Finish shoulder, scrap off", seconds: 281 },
      { label: "Scrap off the center stitches", seconds: 353 },
      { label: "Shape the other shoulder", seconds: 389 },
    ],
  },
  onePieceBand: {
    id: "1189760201",
    title: "One-piece neckband",
    description: "Review how to finish the neckline with a one-piece band.",
    jumpLinks: [
      { label: "One piece band", seconds: 31 },
      { label: "Mark the curve", seconds: 44 },
      { label: "Secure the knitting", seconds: 50 },
      { label: "Measure the neck opening", seconds: 64 },
      { label: "Estimate the neckband needles", seconds: 78 },
      { label: "Grading is essential", seconds: 109 },
      { label: "Single band: fold to the inside", seconds: 193 },
      { label: "Stitch the band (private side)", seconds: 211 },
      { label: "Tip", seconds: 253 },
      { label: "Single band: fold to the public side", seconds: 279 },
    ],
  },
  /** Finishing-section Vimeo for V-neck; round/crew patterns use `onePieceBand` above. */
  vNeckBandFinishing: {
    id: "1192304635",
    title: "Optional V-Neck Band Tutorial",
    description:
      "This walkthrough demonstrates one professional method for knitting and finishing a folded V-neck band, including pickup ratios, center decreases, tension grading, and joining techniques.",
      jumpLinks: [
        { label: "stitches to rows pickup", seconds: 24 },
        { label: "ratio", seconds: 47 },
        { label: "hang the neckline", seconds: 67 },
        { label: "Finishing Tip", seconds: 108 },
        { label: "grade the tension", seconds: 116 },
        { label: "transfer stitches", seconds: 135 },
        { label: "Public side", seconds: 250 },
        { label: "turning row", seconds: 268 },
        { label: "Private side", seconds: 274 },
        { label: "close the band", seconds: 325 },
      ],
  },
  /** Catalog content_id {@link ARMHOLE_BIND_OFF_TRICK_CONTENT_ID} — bind-off trick for armhole tips. */
  bindOffTrick: bindOffTrickHelpVideo,
  /** Catalog content_id 520 / slug seaming-putting-it-all-together — same Vimeo id site-wide. */
  seamingPuttingItAllTogether: {
    id: "151858422",
    embedUrl:
      "https://player.vimeo.com/video/151858422?badge=0&autopause=0&autoplay=1&player_id=0&app_id=58479",
    title: "Seaming – Putting It All Together",
    description: "",
    jumpLinks: [
      { label: "Seaming on the machine", seconds: 13 },
      { label: "Mattress stitch basics", seconds: 176 },
      { label: "Optional mattress stitch method", seconds: 229 },
      { label: "Tips for perfect seams", seconds: 252 },
    ],
  },
};

const AUDIENCE_LABELS = SLEEVELESS_CHART_AUDIENCE_LABELS;

  const resultsVisibilityConfig = {
    resultsSelector: "#sg-sleeveless-results",
    actionBarSelector: "#action-bar",
    printButtonSelector: "#action-bar #print-btn",
    printFooterSelector: "#print-footer",
  };

  const isSleevelessWorkspacePatternPage = () =>
    Boolean(document.querySelector(".sleeveless-pattern-page.sleeveless-workspace-subpage"));

  function mountSleevelessPrintAction() {
    if (!isSleevelessWorkspacePatternPage()) return;
    mountPatternPrintAction({
      host: document.querySelector("[data-sleeveless-pattern-actions]"),
      visible: true,
      onPrint: (button) => {
        triggerPatternPrint(button, {});
      },
    });
  }

  /** Last successful yarn payload — re-pushed when the drawer opens. */
  let garmentPatternLastYarnDetail = null;
  let garmentPatternLastYarnUnit = /** @type {"in" | "cm"} */ ("in");
  let garmentPatternLastYarnPatternData = null;
  let garmentPatternLastYarnDropShoulderDebug = null;

  function yarnLengthUnitFromDisplayUnit(unit) {
    return unit === "cm" ? "cm" : "in";
  }

  /**
   * Push finished garment dimensions into YarnRequirement after a successful pattern render
   * (and again after Edit Pattern regenerates). Drop Shoulder requires sleeve debug inches.
   */
  function syncGarmentPatternYarnFromRender(patternData, unit, result) {
    if (!isSleevelessWorkspacePatternPage()) return;
    const lengthUnit = yarnLengthUnitFromDisplayUnit(unit);
    const dropShoulderDebug = result?.isDropShoulder ? result.debug : undefined;
    const detail = dispatchGarmentYarnDimensions(patternData, lengthUnit, {
      dropShoulderDebug,
    });
    garmentPatternLastYarnDetail = detail;
    garmentPatternLastYarnUnit = lengthUnit;
    garmentPatternLastYarnPatternData = patternData;
    garmentPatternLastYarnDropShoulderDebug = dropShoulderDebug ?? null;
    setGarmentPatternYarnActionVisible(garmentYarnDimensionsAreValid(detail));
  }

  function clearGarmentPatternYarnAction() {
    if (!isSleevelessWorkspacePatternPage()) return;
    garmentPatternLastYarnDetail = null;
    garmentPatternLastYarnPatternData = null;
    garmentPatternLastYarnDropShoulderDebug = null;
    dispatchGarmentYarnDimensions(
      { fit: {}, style: {} },
      garmentPatternLastYarnUnit,
    );
    setGarmentPatternYarnActionVisible(false);
  }

  function section(obj) {
    if (obj && typeof obj === "object" && !Array.isArray(obj)) {
      return /** @type {Record<string, unknown>} */ (obj);
    }
    return {};
  }

  function mergedPatternForDisplay(base) {
    return mergedPatternForDisplayFromSources(base, getPatternData());
  }

  /** Shape expected by {@link generateSleevelessBackPattern}. */
  function buildGeneratorPatternData(merged) {
    void merged;
    return buildCustomBuildEffectivePatternInput();
  }

  /** True when the saved draft is a drop-shoulder construction (uses the drop-shoulder generator + layout). */
  function isDropShoulderGeneratorInput(genInput) {
    return hasAuthoritativeDropShoulderConstruction(section(genInput?.style));
  }

  function isSetInSleeveGeneratorInput(genInput) {
    return hasAuthoritativeSetInSleeveConstruction(section(genInput?.style));
  }

  function audienceLabelFromPattern(st, ft) {
    const raw =
      (typeof st.recipientCategory === "string" && st.recipientCategory.trim()) ||
      (typeof ft.sizingChart === "string" && ft.sizingChart.trim()) ||
      "";
    const key = raw.toLowerCase();
    if (hasAuthoritativeSetInSleeveConstruction(st)) {
      const setInLabel = setInSleeveAdultChartLabel(key);
      if (setInLabel) return setInLabel;
    }
    if (key && AUDIENCE_LABELS[key]) return AUDIENCE_LABELS[key];
    if (raw) return raw.charAt(0).toUpperCase() + raw.slice(1).toLowerCase();
    return "";
  }

  function garmentShapeLengthPhrase(st, patternData) {
    const finishedBust = resolveEffectiveFinishedBustInches(patternData);
    const finishedHip = resolveDiagramFinishedHipInches(patternData, finishedBust);
    const effective = resolveEffectiveSleevelessBodyShapePhrase(
      patternData,
      finishedBust,
      finishedHip,
    );
    if (effective) return effective;

    const shapeKey = st.bodyShape;
    const lenKey = st.length;

    const shapeWord =
      shapeKey === "gathered"
        ? "gathered"
        : shapeKey
          ? String(shapeKey)
          : "";
    const lenWord =
      lenKey === "top"
        ? "top"
        : lenKey === "tunic"
          ? "tunic"
          : lenKey === "dress"
            ? "dress"
            : lenKey
              ? String(lenKey)
              : "";
    if (shapeWord && lenWord) return `${shapeWord} ${lenWord}`;
    if (shapeWord) return shapeWord;
    return lenWord || "";
  }

  function necklineIntroPhrase(st) {
    const k = st.neckline;
    if (k === "round") return "a round neck";
    if (k === "v" || k === "v-neck") return "a v-neck";
    return "";
  }

  function frontIntroPhrase(st) {
    const k = st.frontStyle;
    if (k === "closed") return "pullover front";
    if (k === "open") return "cardigan front";
    return "";
  }

  /**
   * One-line pattern intro from {@link getCurrentPattern}-aligned merged data and {@link getPatternData}.
   */
  function buildPatternIntroSentence(merged, patternData) {
    const st = section(merged.style);
    const ft = section(merged.fit);
    const yg = section(merged.yarnGauge);
    const ygm =
      patternData.yarnGaugeMachine && typeof patternData.yarnGaugeMachine === "object"
        ? section(patternData.yarnGaugeMachine)
        : {};

    const aud = audienceLabelFromPattern(st, ft);
    const size = ft.selectedSize != null && String(ft.selectedSize).trim() ? String(ft.selectedSize).trim() : "";
    const garment = garmentShapeLengthPhrase(st, patternData);
    const neck = necklineIntroPhrase(st);
    const front = frontIntroPhrase(st);
    const gaugeStr = formatGaugeIntroPhrase(ygm, yg);

    const yarnName =
      typeof yg.yarnName === "string" && yg.yarnName.trim()
        ? yg.yarnName.trim()
        : typeof yg.yarnNotes === "string" && yg.yarnNotes.trim()
          ? yg.yarnNotes.trim()
          : typeof ygm.yarnNotes === "string" && ygm.yarnNotes.trim()
            ? ygm.yarnNotes.trim()
            : "";

    const audienceSize =
      aud && size ? `${aud} size ${size}` : aud ? aud : size ? `size ${size}` : "";

    const neckFront = [neck, front].filter(Boolean);
    let bodyPhrase = "";
    if (garment && neckFront.length) bodyPhrase = `${garment} with ${neckFront.join(" and ")}`;
    else if (garment) bodyPhrase = garment;
    else if (neckFront.length) bodyPhrase = `with ${neckFront.join(" and ")}`;

    let s = "";
    if (audienceSize) s += audienceSize;
    if (bodyPhrase) {
      if (s) s += ", ";
      s += bodyPhrase;
    }

    if (gaugeStr) {
      if (s) s += ", ";
      s += `knit at ${gaugeStr}`;
    }

    if (yarnName) {
      if (s) s += " ";
      s += `using ${yarnName}`;
    }

    if (s && !s.endsWith(".")) s += ".";
    return s;
  }

  function escapeHtml(s) {
    return String(s)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;");
  }

  function necklineChartMachineHelpCardHtml() {
    const necklineTipVideoButtons = `<div class="pattern-finishing-video-help__links sleeveless-neckline-tip__video-links">
  <button type="button" class="pattern-help-link__button" data-sleeveless-help-video="roundNeckShaping" aria-haspopup="dialog"><i class="fa-solid fa-play"></i> Round neck shaping</button>
  <button type="button" class="pattern-help-link__button" data-sleeveless-help-video="shallowBackNeck" aria-haspopup="dialog"><i class="fa-solid fa-play"></i> Short row shoulder shaping</button>
</div>`;
    const necklineTipLead = `<p>Many knitters prefer to use ${glossaryTooltip(250, "Short Rows")} to shape shoulders because they create a smoother edge and help prevent ${glossaryTooltip(902, "stair steps")} caused by bind-offs.</p>`;
    const necklineMachineHelpBody =
      `${necklineTipLead}` +
      `<p class="sleeveless-neckline-tip__short-rows-prompt">New to ${glossaryTooltip(250, "Short Rows")}?</p>` +
      necklineTipVideoButtons;
    return patternTipWrapperHtml({
      tipHtml: buildPatternHelpCardInnerHtml({
        title: "New to shaping necklines on the machine?",
        bodyHtml: necklineMachineHelpBody,
        icon: false,
      }),
      tipHtmlIsFull: true,
      tipPresentation: "help-card",
      tipId: "sleeveless-neckline-machine-help",
      tipWrapperClass: "no-print",
    });
  }

  /**
   * Intro + collapsible help beneath the chart heading.
   * Back uses {@link renderActiveShoulderChartIntroHtml}. Front must not use this — the live
   * pattern-tab / window.print path is {@link renderSleevelessPatternTabFrontChartTableHtml}.
   * @param {string | undefined} startRowLabel Armhole RC at center bind-off (chart row 0), e.g. `RC:117`.
   * @param {import("../lib/patterns/neckShoulderShapingChart").NeckShoulderShapingChart | undefined} chart
   * @param {'back' | 'front'} _piece Reserved for callers (back vs front); shared tip markup for both.
   * @param {boolean} [showNotationPreview] When true (front/back + notation supported), adds the
   *   quiet "Japanese Notation Quick Reference" preview card beside the intro for that piece (opens
   *   the existing per-piece Shaping Notation modal).
   * @param {boolean} [shouldersShaped=true] When false (drop shoulder: straight shoulders), the
   *   reverse-shaping intro copy mentions only the neckline shaping.
   */
  function neckShoulderChartHelpRowHtml(
    startRowLabel,
    chart,
    _piece,
    showNotationPreview,
    shouldersShaped = true,
    omitRepeatedNecklineSetup = false,
    machineHelpCardHtml,
  ) {
    const notationPreviewPiece =
      showNotationPreview === true && (_piece === "front" || _piece === "back")
        ? _piece
        : undefined;
    const intro = renderActiveShoulderChartIntroHtml({
      localStartRcLabel: String(startRowLabel ?? "").trim(),
      centerBindOffStitches: centerBindOffStitchesFromNeckShoulderChart(chart),
      chart,
      shouldersShaped,
      wrapperClass: "pattern-shaping-intro",
      layout: "labeled",
      includeWorkflowSteps: true,
      omitRepeatedNecklineSetup,
      notationPreview: notationPreviewPiece,
      notationPreviewConstruction: "sleeveless",
    });
    const card =
      typeof machineHelpCardHtml === "string" ? machineHelpCardHtml : necklineChartMachineHelpCardHtml();
    return card ? `${intro}\n${card}` : intro;
  }

  /**
   * @param {unknown[]} rows
   * @param {string} chartTableMountId
   */
  function renderSleevelessDisplayHtml(
    rows,
    chartTableMountId,
    pieceSectionId,
    patternIntroSentence,
    neckChartStartRow,
    displayOpts
  ) {
    const omitPieceBanner = displayOpts && displayOpts.omitPieceBanner === true;
    const visualGuides =
      displayOpts && displayOpts.visualGuides && displayOpts.visualGuides.enabled === true
        ? displayOpts.visualGuides
        : undefined;
    let visualGuidesPlaced = false;
    const list = Array.isArray(rows) ? rows : [];
    let currentPiece = "";
    /** @type {string[]} */
    const splitParts = [];
    /** @type {string[]} */
    const postParts = [];
    /** @type {string | null} */
    let openSectionSlugSource = null;
    /** @type {string | null} */
    let openSectionDisplayHeading = null;
    let openSectionIsPost = false;
    /** @type {string[]} */
    let openSectionParts = [];
    const NECK_SHOULDER_SECTION_RE = /NECKLINE\s*&\s*SHOULDERS/i;

    function flushOpenSection() {
      if (!openSectionSlugSource) return;
      const sectionSlug = openSectionSlugSource
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/(^-|-$)/g, "");
      const headingHtml = openSectionDisplayHeading ?? openSectionSlugSource;
      const targetParts = openSectionIsPost ? postParts : splitParts;
      let sectionInner = openSectionParts.join("");
      if (visualGuides && !visualGuidesPlaced && openSectionIsPost) {
        sectionInner += buildPatternVisualGuidesHtml(visualGuides);
        visualGuidesPlaced = true;
      }
      targetParts.push(
        wrapPatternSection(
          `sg-${pieceSectionId}-${sectionSlug || "section"}`,
          headingHtml,
          sectionInner,
          {
            defaultCollapsed: false,
            sectionClassName: openSectionIsPost
              ? "pattern-subsection sleeveless-piece-chart-fullwidth"
              : "pattern-subsection",
          }
        )
      );
      openSectionSlugSource = null;
      openSectionDisplayHeading = null;
      openSectionIsPost = false;
      openSectionParts = [];
    }

    /**
     * @param {Extract<(typeof list)[number], { kind: "block" }>} row
     */
    function instructionRowHtml(row) {
      const showStitch = row.stitchCount !== undefined;

      const leftBits = [];
      if (row.rowCounterReset) {
        leftBits.push(rowCounterResetBlockHtml(row.rowCounterResetGarmentRc ?? 0));
      }
      if (row.rc) {
        leftBits.push(`<p class="sleeveless-pattern-rc">${escapeHtml(row.rc)}</p>`);
      }
      const trusted = row.trustedParagraphs;
      if (trusted && trusted.length > 0) {
        for (const p of trusted) {
          const t = String(p).trim();
          if (!t) continue;
          const marked = parseInlineMarkedLine(t);
          if (marked) {
            const cls =
              marked.kind === "rc-heading" ? "sleeveless-pattern-rc" : "sleeveless-pattern-subhead";
            leftBits.push(`<p class="${cls}">${escapeHtml(marked.text)}</p>`);
            continue;
          }
          leftBits.push(`<p class="sleeveless-pattern-line">${p}</p>`);
        }
      } else {
        for (const p of row.paragraphs) {
          const t = String(p).trim();
          if (t) leftBits.push(`<p class="sleeveless-pattern-line">${escapeHtml(t)}</p>`);
        }
      }
      if (row.bodyShapingChartRows && row.bodyShapingChartRows.length > 0) {
        leftBits.push(
          renderSleevelessBodyShapingChartHtml(row.bodyShapingChartRows, {
            chartId: row.bodyShapingChartId || `sleeveless-body-shaping-chart-${pieceSectionId || "back"}`,
            ...(row.bodyShapingChartTitle ? { title: row.bodyShapingChartTitle } : {}),
            completedRowsSwitchLabel: row.bodyShapingChartCompletedRowsLabel,
            counterNote: row.chartCounterNote,
            ...(row.shapingCountColumnLabel ? { countColumnLabel: row.shapingCountColumnLabel } : {}),
          })
        );
      }
      if (row.sleeveShapingChartRows && row.sleeveShapingChartRows.length > 0) {
        leftBits.push(
          renderDropShoulderSleeveShapingChartHtml(row.sleeveShapingChartRows, {
            chartId: row.sleeveShapingChartId
              ? `${row.sleeveShapingChartId}-${pieceSectionId || "sleeve"}`
              : `drop-shoulder-sleeve-shaping-chart-${pieceSectionId || "sleeve"}`,
            showTitle: false,
            counterNote: row.chartCounterNote,
            ...(row.shapingCountColumnLabel ? { countColumnLabel: row.shapingCountColumnLabel } : {}),
          }),
        );
      }
      if (row.tipHtml) {
        leftBits.push(patternTipWrapperHtml(row));
      }
      const leftHtml = `<div class="sleeveless-pattern-left">${leftBits.join("")}</div>`;
      const rightHtml = showStitch
        ? `<div class="sleeveless-pattern-sts">${row.stitchCount} sts</div>`
        : "";
      const rowClass = rightHtml ? "sleeveless-pattern-row" : "sleeveless-pattern-row sleeveless-pattern-row--full";
      return `<div class="${rowClass}">${leftHtml}${rightHtml}</div>`;
    }

    for (const row of list) {
      if (row.kind === "piece") {
        flushOpenSection();
        currentPiece = row.title;
        if (!omitPieceBanner) {
          const chunk = `<h2 class="sleeveless-pattern-piece">${escapeHtml(row.title)}</h2>`;
          splitParts.push(chunk);
        }
        continue;
      }
      if (row.kind === "section") {
        flushOpenSection();
        const rawTitle = String(row.title || "");
        openSectionSlugSource = escapeHtml(rawTitle);
        // `titleHtml` is trusted heading markup (e.g. a glossary link) built by a lego block;
        // when present it renders the heading, while `title` still drives the slug/section id.
        const trustedTitleHtml =
          typeof row.titleHtml === "string" && row.titleHtml.trim() ? row.titleHtml : null;
        openSectionDisplayHeading = trustedTitleHtml
          ? trustedTitleHtml
          : /^\s*armhole\s*$/i.test(rawTitle) && pieceSectionId === "front"
            ? escapeHtml("FRONT ARMHOLE")
            : /^\s*armhole\s*$/i.test(rawTitle)
              ? escapeHtml("BACK ARMHOLE")
              : openSectionSlugSource;
        // Reverse-shaping notes follow the written half's neckline, immediately before the next piece.
        openSectionIsPost =
          NECK_SHOULDER_SECTION_RE.test(rawTitle) || /reverse the shaping/i.test(rawTitle);
        continue;
      }
      if (row.kind === "neckShoulderChartTableMount") {
        const printPatternTitle = "Sleeveless Sweater Pattern";
        const intro = String(patternIntroSentence || "").trim();
        const printIntro = intro
          ? intro.charAt(0).toUpperCase() + intro.slice(1)
          : "Custom sleeveless sweater pattern based on your saved builder choices.";
        const chartPiece = typeof row.chartPiece === "string" ? row.chartPiece : "";
        const chartHostId = chartPiece
          ? `sg-neck-shoulder-chart-table-${chartPiece}`
          : String(chartTableMountId || "");
        const chartPieceAttr = chartPiece
          ? ` data-set-in-neck-chart="${escapeHtml(chartPiece)}"`
          : "";
        const chartAreaId = chartPiece
          ? `neckline-shoulder-chart-print-area-${chartPiece}`
          : pieceSectionId === "front"
            ? "front-neckline-shoulder-chart-print-area"
            : "neckline-shoulder-chart-print-area";
        const chartAreaOpen = `<div id="${chartAreaId}" data-second-shoulder-scope>`;
        const chartChunk = `${chartAreaOpen}
  <div class="neckline-chart-print-only-header" aria-hidden="true">
    <p class="neckline-chart-print-only-header-title">${escapeHtml(printPatternTitle)}</p>
    <p class="neckline-chart-print-only-header-intro">Custom pattern for ${escapeHtml(printIntro)}</p>
  </div>
  <div class="sg-pattern-output sg-neck-chart-print-block" id="${escapeHtml(chartHostId)}"${chartPieceAttr}></div>
  <p class="neckline-chart-print-only-footer">Created by Knit It Now · Printed <span data-neckline-chart-print-date></span></p>
</div>`;
        // Visual Guides at the neckline chart mount. Overlap V-neck Front keeps the written
        // checklist first; other pieces keep Guides before the (often collapsed) checklist.
        if (visualGuides && (pieceSectionId === "front" || pieceSectionId === "back")) {
          const useFrontRoundNeckLayout =
            visualGuides.frontRoundNeckLayout === true && pieceSectionId === "front";
          const checklistBeforeGuides = visualGuides.checklistBeforeVisualGuides === true;
          const writtenIntroMount = useFrontRoundNeckLayout
            ? `<div class="ns-written-intro" id="sg-front-ns-written-intro" data-front-ns-written-intro></div>`
            : "";
          const visualGuidesChunk = buildPatternVisualGuidesHtml(visualGuides);
          visualGuidesPlaced = true;
          const checklistDisclosure = chartChunk;
          const orderedMount = checklistBeforeGuides
            ? `${writtenIntroMount}${checklistDisclosure}${visualGuidesChunk}`
            : `${writtenIntroMount}${visualGuidesChunk}${checklistDisclosure}`;
          if (openSectionSlugSource) {
            if (writtenIntroMount) openSectionParts.push(writtenIntroMount);
            if (checklistBeforeGuides) {
              openSectionParts.push(checklistDisclosure);
              openSectionParts.push(visualGuidesChunk);
            } else {
              openSectionParts.push(visualGuidesChunk);
              openSectionParts.push(checklistDisclosure);
            }
            continue;
          }
          postParts.push(
            `<section class="sleeveless-piece-chart-fullwidth">${orderedMount}</section>`
          );
          continue;
        }

        // Pieces without Visual Guides keep the chart mount alone (e.g. when notation unsupported).
        if (openSectionSlugSource) {
          openSectionParts.push(chartChunk);
          continue;
        }
        postParts.push(
          `<section class="sleeveless-piece-chart-fullwidth">${chartChunk}</section>`
        );
        continue;
      }
      if (row.kind === "bustDartCustomization") {
        const chunk = renderBustDartCustomizationScreenHtml(row);
        if (openSectionSlugSource) openSectionParts.push(chunk);
        else splitParts.push(chunk);
        continue;
      }
      if (row.kind !== "block") continue;
      const chunk = instructionRowHtml(row);
      if (openSectionSlugSource) openSectionParts.push(chunk);
      else splitParts.push(chunk);
    }
    flushOpenSection();

    if (visualGuides && !visualGuidesPlaced && pieceSectionId === "sleeve") {
      splitParts.push(buildPatternVisualGuidesHtml(visualGuides));
      visualGuidesPlaced = true;
    }

    const splitInner = `<div class="sleeveless-pattern-instructions">${splitParts.join("")}</div>`;
    const postSplit = postParts.join("");
    return { splitInner, postSplit };
  }

  const BACK_DIAGRAM_STS_ROWS_ALT = "Sleeveless back piece diagram";
  const BACK_DIAGRAM_NOTATION_ALT = "Sleeveless back piece shaping notation diagram";
  const FRONT_DIAGRAM_STS_ROWS_ALT = "Sleeveless front piece diagram";
  const FRONT_DIAGRAM_NOTATION_ALT = "Sleeveless front piece shaping notation diagram";

  function buildGarmentFinishedDiagramTabsHtml({ idPrefix, tablistLabel, modeBtnAttr, panelHtml }) {
    return buildPatternDiagramTabsShellHtml({
      idPrefix,
      tablistLabel,
      extraRootClass: "sleeveless-back-diagram-panel",
      extraListClass: "sleeveless-back-diagram-mode",
      extraTabClass: "sleeveless-back-diagram-mode__btn",
      extraPanelClass: "sleeveless-back-diagram-well",
      sharedPanel: true,
      sharedPanelHtml: panelHtml,
      tabs: [
        {
          id: PATTERN_DIAGRAM_TAB_STS_ROWS,
          extraTabAttrs: `${modeBtnAttr}="${PATTERN_DIAGRAM_TAB_STS_ROWS}"`,
        },
        {
          id: PATTERN_DIAGRAM_TAB_SHAPING,
          extraTabAttrs: `${modeBtnAttr}="${PATTERN_DIAGRAM_TAB_SHAPING}"`,
        },
      ],
    });
  }

  function syncGarmentDiagramTabSelection(section, mode) {
    if (!section) return;
    const shell = section.querySelector("[data-pattern-diagram-tabs]");
    if (shell) activatePatternDiagramTab(shell, mode);
  }

  /**
   * Two-column shell for Back/Front: prose + chart (left) and Hat-style visual workspace (right).
   * @param {string} innerHtml
   * @param {string} diagramSrc
   * @param {string} diagramAlt
   * @param {{ cardiganHalfSide?: "left" | "right"; backDiagramModeToggle?: boolean; frontDiagramModeToggle?: boolean; enableVisualWorkspace?: boolean; shapingSrc?: string; shapingAlt?: string }} [diagramOpts]
   */
  function wrapSleevelessPieceSplit(innerHtml, diagramSrc, diagramAlt, postSplitHtml, diagramOpts) {
    const src = escapeHtml(diagramSrc);
    const alt = escapeHtml(diagramAlt);
    const post = postSplitHtml
      ? `<div class="sleeveless-piece-neckline-fullwidth">${postSplitHtml}</div>`
      : "";
    const half = diagramOpts?.cardiganHalfSide;
    const halfAttr =
      half === "left" || half === "right" ? ` data-sleeveless-cardigan-half="${half}"` : "";
    const backModeToggle = diagramOpts?.backDiagramModeToggle === true;
    const frontModeToggle = diagramOpts?.frontDiagramModeToggle === true;
    const sleeveModeToggle = diagramOpts?.sleeveDiagramModeToggle === true;
    const enableVisualWorkspace = diagramOpts?.enableVisualWorkspace === true;
    const workspacePiece = backModeToggle ? "back" : sleeveModeToggle ? "sleeve" : "front";
    const backDiagramAttrs =
      backModeToggle || diagramOpts?.centerSeamBackHost === true
        ? ' data-sleeveless-back-diagram data-sleeveless-back-diagram-mode="sts-rows"'
        : "";
    const frontDiagramAttrs = frontModeToggle
      ? ' data-sleeveless-front-diagram data-sleeveless-front-diagram-mode="sts-rows"'
      : "";
    const diagramModeAttrs = `${backDiagramAttrs}${frontDiagramAttrs}`;
    const centerSeamDiagramKey =
      typeof diagramOpts?.centerSeamDiagramKey === "string" ? diagramOpts.centerSeamDiagramKey : "";
    const diagramTriggerHtml = centerSeamDiagramKey
      ? `<button type="button" class="sleeveless-piece-split__diagram-trigger" data-sleeveless-diagram-trigger aria-label="Open larger diagram: ${alt}">
        <div class="sleeveless-piece-split__diagram-svg" data-sleeveless-diagram data-center-seam-diagram="${escapeHtml(centerSeamDiagramKey)}" data-alt="${alt}">
          <p class="sleeveless-pattern-boot-msg">Loading diagram…</p>
        </div>
      </button>`
      : `<button type="button" class="sleeveless-piece-split__diagram-trigger" data-sleeveless-diagram-trigger aria-label="Open larger diagram: ${alt}">
        <div class="sleeveless-piece-split__diagram-svg" data-sleeveless-diagram data-src="${src}" data-alt="${alt}"${halfAttr}${diagramModeAttrs}>
          <p class="sleeveless-pattern-boot-msg">Loading diagram…</p>
        </div>
      </button>`;
    const diagramEnlargeBtnHtml = `<button type="button" class="sleeveless-piece-split__diagram-enlarge-btn no-print" data-sleeveless-diagram-enlarge aria-label="Enlarge diagram">
        <i class="fa-solid fa-magnifying-glass" aria-hidden="true"></i>
      </button>`;
    const diagramCardHtml = `<div class="sleeveless-piece-split__diagram-card">
        ${diagramEnlargeBtnHtml}
        ${diagramTriggerHtml}
      </div>`;
    const workspaceTitle = `<h3 class="sleeveless-pattern-diagram-panel__title no-print">${SLEEVELESS_DIAGRAM_PANEL_TITLE}</h3>`;
    const diagramAsideInner = enableVisualWorkspace
      ? `${workspaceTitle}${buildSleevelessPatternDiagramTabsShellHtml({
          piece: workspacePiece,
          stsRowsSrc: diagramSrc,
          stsRowsAlt: diagramAlt,
          shapingSrc: diagramOpts?.shapingSrc || "",
          shapingAlt: diagramOpts?.shapingAlt || (workspacePiece === "back"
            ? BACK_DIAGRAM_NOTATION_ALT
            : workspacePiece === "sleeve"
              ? "Drop shoulder sleeve shaping notation diagram"
              : FRONT_DIAGRAM_NOTATION_ALT),
          cardiganHalfSide: half === "left" || half === "right" ? half : undefined,
          centerSeamDiagramKey: centerSeamDiagramKey || undefined,
        })}`
      : `${workspaceTitle}${diagramCardHtml}`;
    return `<div class="sleeveless-piece-layout">
  <div class="pattern-layout pattern-layout--garment-columns sleeveless-piece-split sleeveless-pattern-reading-layout" data-sleeveless-pattern-reading-layout>
  <div class="pattern-layout__content sleeveless-piece-split__text sleeveless-pattern-reading-layout__instructions">${innerHtml}</div>
  <aside class="pattern-layout__sidebar sleeveless-piece-split__diagram sleeveless-pattern-reading-layout__diagram" aria-label="Garment dimensions">
    <div class="sleeveless-piece-split__diagram-inner sleeveless-pattern-diagram-panel${enableVisualWorkspace ? " sleeveless-piece-split__diagram-inner--back-panel" : ""}">
      ${diagramAsideInner}
    </div>
  </aside>
</div>${post}
</div>`;
  }

  function isFiniteNumber(n) {
    return typeof n === "number" && Number.isFinite(n);
  }

  function fmtNumber(n) {
    if (!isFiniteNumber(n)) return "";
    const rounded = Math.round(n);
    if (Math.abs(n - rounded) < 1e-9) return String(rounded);
    const one = Math.round(n * 10) / 10;
    // Trim trailing .0
    return String(one).replace(/\.0$/, "");
  }

  function inchesToUnit(inches, unit) {
    if (!isFiniteNumber(inches)) return undefined;
    if (unit === "cm") return inches * 2.54;
    return inches;
  }

  function inferSleevelessDiagramPiece(src, alt) {
    const s = String(src || "").toLowerCase();
    const a = String(alt || "").toLowerCase();
    if (
      s.includes("diagram-jp-back") ||
      s.includes("diagram-back") ||
      s.includes("drop-body-back") ||
      s.includes("jp-drop-body-back") ||
      s.includes("drop-a-body-back") ||
      a.includes(" back ")
    ) {
      return "back";
    }
    if (
      s.includes("diagram-cardigan") ||
      s.includes("diagram-jp-cardigan") ||
      s.includes("sleeveless/cardigan-round") ||
      s.includes("sleeveless/cardigan-v") ||
      s.includes("cardigan-round") ||
      s.includes("cardigan-v.svg") ||
      s.includes("cardigan-half-front")
    ) {
      return "front";
    }
    if (
      s.includes("diagram-jp-front") ||
      s.includes("jp-diagram-front") ||
      s.includes("diagram-front") ||
      s.includes("drop-body-front") ||
      s.includes("drop_body_cardigan") ||
      s.includes("jp-drop-body-front") ||
      s.includes("jp-drop-body-cardigan") ||
      a.includes(" front ")
    )
      return "front";
    if (s.includes("drop-body-sleeve") || s.includes("body-sleeve.svg") || a.includes(" sleeve "))
      return "sleeve";
    return "shared";
  }

  /**
   * Build placeholder replacements for sleeveless diagrams.
   * Values are sourced from {@link SleevelessBackPatternResult.debug} where possible to avoid duplicate math.
   */
  function buildSleevelessDiagramReplacements(result, unit, opts) {
    const piece = opts?.piece || "shared";
    const patternData = opts?.patternData;
    const rawHalf = opts?.cardiganHalfSide;
    const cardiganHalfSide = rawHalf === "left" || rawHalf === "right" ? rawHalf : undefined;
    return buildSleevelessGarmentDiagramReplacements(result, unit, {
      patternData,
      measurementPiece: piece,
      cardiganHalfSide,
    });
  }

  async function inlineSvgWithReplacements(hostEl, src, alt, replacements, hydrateGeneration, guideOpts) {
    if (!(hostEl instanceof HTMLElement)) return;
    const hydrateGen =
      hydrateGeneration === undefined || hydrateGeneration === null
        ? null
        : String(hydrateGeneration);
    if (hydrateGen) hostEl.dataset.sleevelessHydrateGen = hydrateGen;
    try {
      if (import.meta.env.DEV) {
        console.log("[sleeveless] Garment schematic SVG fetch (pattern tab):", src, alt || "");
      }
      const res = await fetch(src, {
        credentials: "same-origin",
        ...(import.meta.env.DEV ? { cache: "no-store" } : {}),
      });
      if (!res.ok) throw new Error(`Failed to load SVG: ${src} (${res.status})`);
      let svgText = applyGarmentDiagramSvgReplacements(
        await res.text(),
        replacements || {},
      );

      const unreplacedPlaceholders = [
        ...svgText.matchAll(/\{\{\s*([A-Za-z0-9_-]+)\s*\}\}/g),
      ].map((m) => m[1]);
      if (unreplacedPlaceholders.length > 0) {
        const unique = [...new Set(unreplacedPlaceholders)];
        console.warn(
          "[sleeveless] Unreplaced SVG placeholders remain in",
          src,
          unique.join(", "),
        );
      }

      const parser = new DOMParser();
      let doc = parser.parseFromString(svgText, "image/svg+xml");
      let svg = doc.documentElement;
      if (!svg || svg.nodeName.toLowerCase() !== "svg" || doc.querySelector("parsererror")) {
        doc = parser.parseFromString(svgText, "text/xml");
        svg = doc.documentElement;
      }
      if (!svg || svg.nodeName.toLowerCase() !== "svg") {
        const pe = doc.querySelector("parsererror");
        throw new Error(pe ? pe.textContent || "SVG parse error" : "SVG parse error");
      }

      svg.setAttribute("role", "img");
      if (alt) svg.setAttribute("aria-label", alt);
      svg.classList.add("sleeveless-piece-split__diagram-inline");

      const guideLayout =
        guideOpts?.layout === "front" ||
        guideOpts?.layout === "back" ||
        guideOpts?.layout === "cardiganHalfLeft" ||
        guideOpts?.layout === "cardiganHalfRight"
          ? guideOpts.layout
          : undefined;
      if (guideLayout && guideOpts?.diagramGuides) {
        injectBodyShapeGuidesIntoGarmentSvg(svg, guideOpts.diagramGuides, guideLayout);
      }

      // Match print route: inject SVG via markup string. importNode(from DOMParser doc) can fail to paint SVG in some browsers.
      if (hydrateGen && hostEl.dataset.sleevelessHydrateGen !== hydrateGen) return;
      hostEl.innerHTML = svg.outerHTML;
    } catch (err) {
      console.warn("[sleeveless] Diagram load failed:", err);
      if (hydrateGen && hostEl.dataset.sleevelessHydrateGen !== hydrateGen) return;
      hostEl.innerHTML = `<p class="sleeveless-pattern-boot-msg">Diagram unavailable.</p>`;
    }
  }

  /** @type {{ result: import("../lib/patterns/sleevelessPatternOutput").SleevelessBackPatternResult; unit: string; diagramPatternData: unknown; hydrateGeneration: number } | null} */
  let sleevelessBackDiagramHydrateContext = null;
  /** @type {{ result: import("../lib/patterns/sleevelessPatternOutput").SleevelessBackPatternResult; unit: string; diagramPatternData: unknown; hydrateGeneration: number } | null} */
  let sleevelessFrontDiagramHydrateContext = null;

  function backDiagramAltForMode(mode) {
    return mode === "shaping-notation" ? BACK_DIAGRAM_NOTATION_ALT : BACK_DIAGRAM_STS_ROWS_ALT;
  }

  function frontDiagramAltForMode(mode) {
    return mode === "shaping-notation" ? FRONT_DIAGRAM_NOTATION_ALT : FRONT_DIAGRAM_STS_ROWS_ALT;
  }

  function updateShapingNotationHelpVisibility(section, mode) {
    if (!section) return;
    const help = section.querySelector("[data-sleeveless-shaping-notation-help]");
    if (!(help instanceof HTMLElement)) return;
    help.hidden = mode !== "shaping-notation";
  }

  function updateBackDiagramModeUi(root, mode) {
    if (!root) return;
    const backSection = root.querySelector("#sg-back");
    if (!backSection) return;
    backSection.querySelectorAll("[data-sleeveless-back-diagram-mode-btn]").forEach((btn) => {
      if (!(btn instanceof HTMLButtonElement)) return;
      const btnMode = btn.getAttribute("data-sleeveless-back-diagram-mode-btn");
      const active = btnMode === mode;
      btn.classList.toggle("is-active", active);
      btn.classList.toggle("is-selected", active);
      btn.setAttribute("aria-selected", active ? "true" : "false");
      btn.tabIndex = active ? 0 : -1;
    });
    syncGarmentDiagramTabSelection(backSection, mode);
    const trigger = backSection.querySelector("[data-sleeveless-diagram-trigger]");
    if (trigger instanceof HTMLElement) {
      trigger.setAttribute("aria-label", `Open larger diagram: ${backDiagramAltForMode(mode)}`);
    }
    updateShapingNotationHelpVisibility(backSection, mode);
  }

  function updateFrontDiagramModeUi(root, mode) {
    if (!root) return;
    const frontSection = root.querySelector("#sg-front");
    if (!frontSection) return;
    frontSection.querySelectorAll("[data-sleeveless-front-diagram-mode-btn]").forEach((btn) => {
      if (!(btn instanceof HTMLButtonElement)) return;
      const btnMode = btn.getAttribute("data-sleeveless-front-diagram-mode-btn");
      const active = btnMode === mode;
      btn.classList.toggle("is-active", active);
      btn.classList.toggle("is-selected", active);
      btn.setAttribute("aria-selected", active ? "true" : "false");
      btn.tabIndex = active ? 0 : -1;
    });
    syncGarmentDiagramTabSelection(frontSection, mode);
    const trigger = frontSection.querySelector("[data-sleeveless-diagram-trigger]");
    if (trigger instanceof HTMLElement) {
      trigger.setAttribute("aria-label", `Open larger diagram: ${frontDiagramAltForMode(mode)}`);
    }
    updateShapingNotationHelpVisibility(frontSection, mode);
  }

  function mountBackNotationSvgMarkup(hostEl, svgText, hydrateGen) {
    const parser = new DOMParser();
    let doc = parser.parseFromString(svgText, "image/svg+xml");
    let svg = doc.documentElement;
    if (!svg || svg.nodeName.toLowerCase() !== "svg" || doc.querySelector("parsererror")) {
      doc = parser.parseFromString(svgText, "text/xml");
      svg = doc.documentElement;
    }
    if (!svg || svg.nodeName.toLowerCase() !== "svg") {
      const pe = doc.querySelector("parsererror");
      throw new Error(pe ? pe.textContent || "SVG parse error" : "SVG parse error");
    }

    svg.setAttribute("role", "img");
    svg.setAttribute("aria-label", BACK_DIAGRAM_NOTATION_ALT);
    svg.classList.add("sleeveless-piece-split__diagram-inline");

    if (hydrateGen && hostEl.dataset.sleevelessHydrateGen !== hydrateGen) return;
    hostEl.innerHTML = svg.outerHTML;
  }

  function mountBackStsRowsSvgMarkup(hostEl, svgText, hydrateGen) {
    const parser = new DOMParser();
    let doc = parser.parseFromString(svgText, "image/svg+xml");
    let svg = doc.documentElement;
    if (!svg || svg.nodeName.toLowerCase() !== "svg" || doc.querySelector("parsererror")) {
      doc = parser.parseFromString(svgText, "text/xml");
      svg = doc.documentElement;
    }
    if (!svg || svg.nodeName.toLowerCase() !== "svg") {
      const pe = doc.querySelector("parsererror");
      throw new Error(pe ? pe.textContent || "SVG parse error" : "SVG parse error");
    }

    svg.setAttribute("role", "img");
    svg.setAttribute("aria-label", BACK_DIAGRAM_STS_ROWS_ALT);
    svg.classList.add("sleeveless-piece-split__diagram-inline");

    if (hydrateGen && hostEl.dataset.sleevelessHydrateGen !== hydrateGen) return;
    hostEl.innerHTML = svg.outerHTML;
  }

  async function inlineBackJapaneseNotationSvg(hostEl, result, patternData, hydrateGeneration) {
    if (!(hostEl instanceof HTMLElement)) return;
    const hydrateGen =
      hydrateGeneration === undefined || hydrateGeneration === null
        ? null
        : String(hydrateGeneration);
    if (hydrateGen) hostEl.dataset.sleevelessHydrateGen = hydrateGen;

    const generatedSvg = tryBuildLiveSleevelessBackNotationSvg(result, patternData);
    if (generatedSvg) {
      mountBackNotationSvgMarkup(hostEl, generatedSvg, hydrateGen);
      return;
    }

    try {
      const notationSrc = resolveSleevelessBackDiagramSrc("shaping-notation", patternData);
      const res = await fetch(notationSrc, {
        credentials: "same-origin",
        ...(import.meta.env.DEV ? { cache: "no-store" } : {}),
      });
      if (!res.ok) throw new Error(`Failed to load SVG: ${notationSrc} (${res.status})`);
      const jpReplacements = buildBackJapaneseNotationReplacements(result, patternData);
      const svgText = applyJapaneseNotationSvgReplacements(await res.text(), jpReplacements);

      const parser = new DOMParser();
      let doc = parser.parseFromString(svgText, "image/svg+xml");
      let svg = doc.documentElement;
      if (!svg || svg.nodeName.toLowerCase() !== "svg" || doc.querySelector("parsererror")) {
        doc = parser.parseFromString(svgText, "text/xml");
        svg = doc.documentElement;
      }
      if (!svg || svg.nodeName.toLowerCase() !== "svg") {
        const pe = doc.querySelector("parsererror");
        throw new Error(pe ? pe.textContent || "SVG parse error" : "SVG parse error");
      }

      svg.setAttribute("role", "img");
      svg.setAttribute("aria-label", BACK_DIAGRAM_NOTATION_ALT);
      svg.classList.add("sleeveless-piece-split__diagram-inline");

      if (hydrateGen && hostEl.dataset.sleevelessHydrateGen !== hydrateGen) return;
      hostEl.innerHTML = svg.outerHTML;
    } catch (err) {
      console.warn("[sleeveless] Back shaping notation diagram failed:", err);
      if (hydrateGen && hostEl.dataset.sleevelessHydrateGen !== hydrateGen) return;
      hostEl.innerHTML = `<p class="sleeveless-pattern-boot-msg">Diagram unavailable.</p>`;
    }
  }

  function mountFrontStsRowsSvgMarkup(hostEl, svgText, hydrateGen) {
    const parser = new DOMParser();
    let doc = parser.parseFromString(svgText, "image/svg+xml");
    let svg = doc.documentElement;
    if (!svg || svg.nodeName.toLowerCase() !== "svg" || doc.querySelector("parsererror")) {
      doc = parser.parseFromString(svgText, "text/xml");
      svg = doc.documentElement;
    }
    if (!svg || svg.nodeName.toLowerCase() !== "svg") {
      const pe = doc.querySelector("parsererror");
      throw new Error(pe ? pe.textContent || "SVG parse error" : "SVG parse error");
    }

    svg.setAttribute("role", "img");
    svg.setAttribute("aria-label", FRONT_DIAGRAM_STS_ROWS_ALT);
    svg.classList.add("sleeveless-piece-split__diagram-inline");

    if (hydrateGen && hostEl.dataset.sleevelessHydrateGen !== hydrateGen) return;
    hostEl.innerHTML = svg.outerHTML;
  }

  function mountFrontNotationSvgMarkup(hostEl, svgText, hydrateGen) {
    const parser = new DOMParser();
    let doc = parser.parseFromString(svgText, "image/svg+xml");
    let svg = doc.documentElement;
    if (!svg || svg.nodeName.toLowerCase() !== "svg" || doc.querySelector("parsererror")) {
      doc = parser.parseFromString(svgText, "text/xml");
      svg = doc.documentElement;
    }
    if (!svg || svg.nodeName.toLowerCase() !== "svg") {
      const pe = doc.querySelector("parsererror");
      throw new Error(pe ? pe.textContent || "SVG parse error" : "SVG parse error");
    }

    svg.setAttribute("role", "img");
    svg.setAttribute("aria-label", FRONT_DIAGRAM_NOTATION_ALT);
    svg.classList.add("sleeveless-piece-split__diagram-inline");

    if (hydrateGen && hostEl.dataset.sleevelessHydrateGen !== hydrateGen) return;
    hostEl.innerHTML = svg.outerHTML;
  }

  function mirrorNotationForLeftHalf(svgText, centerSeamLabel) {
    if (!svgText || centerSeamLabel?.centerEdge !== "right") return svgText;
    const width = Number(String(svgText).match(/viewBox="0 0 ([0-9.]+)/)?.[1]);
    return mirrorStsRowsDiagramHorizontally(svgText, Number.isFinite(width) && width > 0 ? width : 400);
  }

  async function inlineFrontJapaneseNotationSvg(hostEl, result, patternData, hydrateGeneration, centerSeamLabel) {
    if (!(hostEl instanceof HTMLElement)) return;
    const hydrateGen =
      hydrateGeneration === undefined || hydrateGeneration === null
        ? null
        : String(hydrateGeneration);
    if (hydrateGen) hostEl.dataset.sleevelessHydrateGen = hydrateGen;

    const generatedSvg = mirrorNotationForLeftHalf(
      tryBuildLiveSleevelessFrontVNeckNotationSvg(result, patternData) ||
        tryBuildLiveSleevelessFrontRoundNotationSvg(result, patternData) ||
        tryBuildLiveSleevelessFrontCardiganVNeckNotationSvg(result, patternData) ||
        tryBuildLiveSleevelessFrontCardiganRoundNotationSvg(result, patternData),
      centerSeamLabel,
    );
    if (generatedSvg) {
      mountFrontNotationSvgMarkup(hostEl, generatedSvg, hydrateGen);
      return;
    }

    try {
      const notationSrc = resolveSleevelessFrontDiagramSrc("shaping-notation", patternData);
      const res = await fetch(notationSrc, {
        credentials: "same-origin",
        ...(import.meta.env.DEV ? { cache: "no-store" } : {}),
      });
      if (!res.ok) throw new Error(`Failed to load SVG: ${notationSrc} (${res.status})`);
      const jpReplacements = buildFrontJapaneseNotationReplacements(result, patternData);
      const svgText = mirrorNotationForLeftHalf(
        applyJapaneseNotationSvgReplacements(await res.text(), jpReplacements),
        centerSeamLabel,
      );
      mountFrontNotationSvgMarkup(hostEl, svgText, hydrateGen);
    } catch (err) {
      console.warn("[sleeveless] Front shaping notation diagram failed:", err);
      if (hydrateGen && hostEl.dataset.sleevelessHydrateGen !== hydrateGen) return;
      hostEl.innerHTML = `<p class="sleeveless-pattern-boot-msg">Diagram unavailable.</p>`;
    }
  }

  async function hydrateSleevelessFrontDiagram(
    el,
    mode,
    result,
    unit,
    patternData,
    hydrateGeneration,
    guideOpts,
  ) {
    if (!(el instanceof HTMLElement)) return;
    if (mode === "shaping-notation") {
      await inlineFrontJapaneseNotationSvg(
        el,
        result,
        patternData,
        hydrateGeneration,
        guideOpts?.centerSeamLabel,
      );
      return;
    }
    const hydrateGen =
      hydrateGeneration === undefined || hydrateGeneration === null
        ? null
        : String(hydrateGeneration);
    if (hydrateGen) el.dataset.sleevelessHydrateGen = hydrateGen;
    const generatedSvg = tryBuildLiveSleevelessFrontStsRowsDiagramSvg(
      result,
      patternData,
      unit,
      guideOpts?.centerSeamLabel,
    );
    if (generatedSvg) {
      mountFrontStsRowsSvgMarkup(el, generatedSvg, hydrateGen);
      return;
    }
    const replacements = buildSleevelessDiagramReplacements(result, unit, {
      piece: "front",
      patternData,
      cardiganHalfSide: guideOpts?.cardiganHalfSide,
    });
    await inlineSvgWithReplacements(
      el,
      resolveSleevelessFrontDiagramSrc("sts-rows", patternData),
      FRONT_DIAGRAM_STS_ROWS_ALT,
      replacements,
      hydrateGeneration,
      {
        diagramGuides: guideOpts?.diagramGuides,
        layout: guideOpts?.layout,
      },
    );
  }

  async function hydrateSleevelessBackDiagram(el, mode, result, unit, patternData, hydrateGeneration) {
    if (!(el instanceof HTMLElement)) return;
    const diagramSrc = resolveSleevelessBackDiagramSrc(mode, patternData);
    el.dataset.src = diagramSrc;
    if (import.meta.env.DEV) {
      console.log("[sleeveless] Back garment schematic route:", { mode, src: diagramSrc });
    }
    if (mode === "shaping-notation") {
      await inlineBackJapaneseNotationSvg(el, result, patternData, hydrateGeneration);
      return;
    }
    const hydrateGen =
      hydrateGeneration === undefined || hydrateGeneration === null
        ? null
        : String(hydrateGeneration);
    if (hydrateGen) el.dataset.sleevelessHydrateGen = hydrateGen;
    const generatedSvg = tryBuildLiveSleevelessBackStsRowsDiagramSvg(result, patternData);
    if (generatedSvg) {
      mountBackStsRowsSvgMarkup(el, generatedSvg, hydrateGen);
      return;
    }
    const replacements = buildSleevelessDiagramReplacements(result, unit, {
      piece: "back",
      patternData,
    });
    await inlineSvgWithReplacements(
      el,
      diagramSrc,
      BACK_DIAGRAM_STS_ROWS_ALT,
      replacements,
      hydrateGeneration,
      {
        diagramGuides: result?.debug?.diagramGuides,
        layout: "back",
      },
    );
  }

  function bindSleevelessBackDiagramMode(root) {
    if (!root || root.dataset.sleevelessBackDiagramModeBound === "true") return;
    root.dataset.sleevelessBackDiagramModeBound = "true";
    root.addEventListener("click", (e) => {
      const target = e.target;
      if (!(target instanceof Element)) return;
      const btn = target.closest("[data-sleeveless-back-diagram-mode-btn]");
      if (!(btn instanceof HTMLButtonElement)) return;
      const mode = btn.getAttribute("data-sleeveless-back-diagram-mode-btn");
      if (mode !== "sts-rows" && mode !== "shaping-notation") return;
      const backHost = root.querySelector("[data-sleeveless-back-diagram]");
      if (!(backHost instanceof HTMLElement)) return;
      if (backHost.dataset.sleevelessBackDiagramMode === mode) return;
      const ctx = sleevelessBackDiagramHydrateContext;
      if (!ctx || ctx.hydrateGeneration !== sleevelessRenderMountSeq) return;
      backHost.dataset.sleevelessBackDiagramMode = mode;
      backHost.innerHTML = '<p class="sleeveless-pattern-boot-msg">Loading diagram…</p>';
      updateBackDiagramModeUi(root, mode);
      void hydrateSleevelessBackDiagram(
        backHost,
        mode,
        ctx.result,
        ctx.unit,
        ctx.diagramPatternData,
        sleevelessRenderMountSeq,
      );
    });
  }

  function bindSleevelessFrontDiagramMode(root) {
    if (!root || root.dataset.sleevelessFrontDiagramModeBound === "true") return;
    root.dataset.sleevelessFrontDiagramModeBound = "true";
    root.addEventListener("click", (e) => {
      const target = e.target;
      if (!(target instanceof Element)) return;
      const btn = target.closest("[data-sleeveless-front-diagram-mode-btn]");
      if (!(btn instanceof HTMLButtonElement)) return;
      const mode = btn.getAttribute("data-sleeveless-front-diagram-mode-btn");
      if (mode !== "sts-rows" && mode !== "shaping-notation") return;
      const frontHost = root.querySelector("[data-sleeveless-front-diagram]");
      if (!(frontHost instanceof HTMLElement)) return;
      if (frontHost.dataset.sleevelessFrontDiagramMode === mode) return;
      const ctx = sleevelessFrontDiagramHydrateContext;
      if (!ctx || ctx.hydrateGeneration !== sleevelessRenderMountSeq) return;
      frontHost.dataset.sleevelessFrontDiagramMode = mode;
      frontHost.innerHTML = '<p class="sleeveless-pattern-boot-msg">Loading diagram…</p>';
      updateFrontDiagramModeUi(root, mode);
      void hydrateSleevelessFrontDiagram(
        frontHost,
        mode,
        ctx.result,
        ctx.unit,
        ctx.diagramPatternData,
        sleevelessRenderMountSeq,
        {
          diagramGuides: ctx.result?.debug?.diagramGuides,
          layout: "front",
        },
      );
    });
  }

  async function hydrateSleevelessDiagrams(root, result, unit, patternData, hydrateOpts) {
    if (!root) return;
    const frontResolution = hydrateOpts?.frontResolution;
    const frontCardiganHalfSide =
      isSleevelessCardiganHalfFrontDiagramType(frontResolution?.diagramType) &&
      frontResolution?.diagramType !== "cardiganHalfFrontV" &&
      frontResolution?.frontPieceType === "leftFront"
        ? "left"
        : isSleevelessCardiganHalfFrontDiagramType(frontResolution?.diagramType) &&
            frontResolution?.frontPieceType === "rightFront"
          ? "right"
          : undefined;
    const hosts = root.querySelectorAll("[data-sleeveless-diagram]");
    const jobs = [];
    hosts.forEach((el) => {
      if (!(el instanceof HTMLElement)) return;
      if (el.hasAttribute("data-center-seam-diagram")) return;
      if (el.hasAttribute("data-sleeveless-sleeve-diagram")) return;
      if (el.hasAttribute("data-sleeveless-back-diagram")) {
        const mode =
          el.dataset.sleevelessBackDiagramMode === "shaping-notation"
            ? "shaping-notation"
            : "sts-rows";
        jobs.push(
          hydrateSleevelessBackDiagram(
            el,
            mode,
            result,
            unit,
            patternData,
            hydrateOpts?.hydrateGeneration,
          ),
        );
        return;
      }
      if (el.hasAttribute("data-sleeveless-front-diagram")) {
        const mode =
          el.dataset.sleevelessFrontDiagramMode === "shaping-notation"
            ? "shaping-notation"
            : "sts-rows";
        jobs.push(
          hydrateSleevelessFrontDiagram(
            el,
            mode,
            result,
            unit,
            patternData,
            hydrateOpts?.hydrateGeneration,
            {
              diagramGuides: result?.debug?.diagramGuides,
              layout: "front",
            },
          ),
        );
        return;
      }
      const src =
        el.getAttribute("data-src") || (typeof el.dataset.src === "string" ? el.dataset.src : "") || "";
      const alt = el.getAttribute("data-alt") || el.dataset.alt || "";
      if (!src) return;
      const piece = inferSleevelessDiagramPiece(src, alt);
      const isFrontSchematic =
        frontResolution !== undefined && src === frontResolution.src;
      const dsHalf = el.dataset.sleevelessCardiganHalf || "";
      const cardiganHalfSide = isFrontSchematic
        ? frontCardiganHalfSide ??
          (isSleevelessCardiganGarmentStyle(patternData) ? "left" : undefined)
        : dsHalf === "left" || dsHalf === "right"
          ? dsHalf
          : undefined;
      const replacements = buildSleevelessDiagramReplacements(result, unit, {
        piece,
        patternData,
        cardiganHalfSide,
      });
      let guideLayout = piece === "front" ? "front" : "back";
      let diagramGuides = result?.debug?.diagramGuides;
      if (
        isFrontSchematic &&
        cardiganHalfSide &&
        diagramGuides?.showBodyShapeGuides
      ) {
        diagramGuides = scaleDiagramGuidesForCardiganHalf(diagramGuides, cardiganHalfSide);
        guideLayout = cardiganHalfSide === "right" ? "cardiganHalfRight" : "cardiganHalfLeft";
      }
      jobs.push(
        inlineSvgWithReplacements(el, src, alt, replacements, hydrateOpts?.hydrateGeneration, {
          diagramGuides,
          layout: guideLayout,
        }),
      );
    });
    await Promise.all(jobs);
  }

  /** Focus element to restore when the sleeveless Vimeo/content video modal closes. */
  let sleevelessVideoModalReturnFocus = null;

  /** One Vimeo.Player per modal iframe; cleared when the iframe node is replaced. */
  const sleevelessVimeoPlayerByIframe = new WeakMap();

  const VIMEO_PLAYER_JS = "https://player.vimeo.com/api/player.js";

  /** Resolves when `window.Vimeo.Player` is available (reuses an existing script tag when present). */
  let sleevelessVimeoPlayerJsPromise = null;
  function ensureSleevelessVimeoPlayerApiScript() {
    if (window.Vimeo?.Player) return Promise.resolve();
    if (!sleevelessVimeoPlayerJsPromise) {
      sleevelessVimeoPlayerJsPromise = new Promise((resolve, reject) => {
        const existing = Array.from(document.getElementsByTagName("script")).find(
          (s) => s.src && s.src.includes("player.vimeo.com/api/player.js")
        );
        const onReady = () => {
          if (window.Vimeo?.Player) resolve();
          else reject(new Error("Vimeo Player API unavailable"));
        };
        if (existing) {
          if (window.Vimeo?.Player) {
            onReady();
            return;
          }
          existing.addEventListener("load", onReady, { once: true });
          existing.addEventListener("error", () => reject(new Error("Vimeo Player API script error")), {
            once: true,
          });
          return;
        }
        const script = document.createElement("script");
        script.src = VIMEO_PLAYER_JS;
        script.async = true;
        script.onload = onReady;
        script.onerror = () => reject(new Error("Vimeo Player API script failed"));
        document.head.appendChild(script);
      }).catch((err) => {
        sleevelessVimeoPlayerJsPromise = null;
        throw err;
      });
    }
    return sleevelessVimeoPlayerJsPromise;
  }

  /**
   * Seek the open modal Vimeo iframe via Player API when available.
   * @returns {Promise<boolean>} true if `setCurrentTime` and `play` succeeded
   */
  async function seekSleevelessVimeoModalWithPlayerApi(iframe, startSeconds) {
    const Player = window.Vimeo?.Player;
    if (!Player || !(iframe instanceof HTMLIFrameElement)) return false;
    let player = sleevelessVimeoPlayerByIframe.get(iframe);
    if (!player) {
      player = new Player(iframe);
      sleevelessVimeoPlayerByIframe.set(iframe, player);
    }
    const sec =
      typeof startSeconds === "number" && Number.isFinite(startSeconds) && startSeconds >= 0
        ? startSeconds
        : 0;
    try {
      await player.setCurrentTime(sec);
      await player.play();
      return true;
    } catch {
      return false;
    }
  }

  function buildSleevelessVimeoPlayerSrc(videoId, startSeconds) {
    const id = String(videoId || "").trim();
    if (!/^\d+$/.test(id)) return "";
    let url = `https://player.vimeo.com/video/${id}?autoplay=1&api=1`;
    if (typeof startSeconds === "number" && Number.isFinite(startSeconds) && startSeconds > 0) {
      url += `#t=${Math.floor(startSeconds)}s`;
    }
    return url;
  }

  /** Preserve Vimeo copy-paste player URL (query + optional hash); append `#t=` only when seeking. */
  function buildSleevelessVimeoPlayerSrcFromEmbedUrl(embedUrl, startSeconds) {
    const raw = String(embedUrl || "").trim();
    if (!raw) return "";
    try {
      const u = new URL(raw);
      if (u.hostname.includes("player.vimeo.com") && u.pathname.includes("/video/")) {
        u.searchParams.set("api", "1");
      }
      if (typeof startSeconds === "number" && Number.isFinite(startSeconds) && startSeconds > 0) {
        u.hash = `t=${Math.floor(startSeconds)}s`;
      } else {
        u.hash = "";
      }
      return u.toString();
    } catch {
      return raw;
    }
  }

  function resolveSleevelessHelpVideoIframeSrc(meta, startSeconds) {
    const embed = meta && String(meta.embedUrl || "").trim();
    if (embed) return buildSleevelessVimeoPlayerSrcFromEmbedUrl(embed, startSeconds);
    return buildSleevelessVimeoPlayerSrc(meta?.id, startSeconds);
  }

  function resolveSleevelessHelpVideoMeta(triggerEl) {
    if (!(triggerEl instanceof HTMLElement)) return null;
    const key = triggerEl.getAttribute("data-sleeveless-help-video")?.trim();
    if (key && SLEEVELESS_HELP_VIDEOS[key]) {
      return SLEEVELESS_HELP_VIDEOS[key];
    }
    const rawId =
      triggerEl.getAttribute("data-sleeveless-video-id") ||
      triggerEl.getAttribute("data-video-vimeo-id");
    const cleanId = String(rawId || "").trim();
    if (!/^\d+$/.test(cleanId)) return null;
    const fromMap = Object.values(SLEEVELESS_HELP_VIDEOS).find((m) => m.id === cleanId);
    if (fromMap) return fromMap;
    const fallbackTitle = triggerEl.getAttribute("data-video-title")?.trim() || "Video tutorial";
    return {
      id: cleanId,
      title: fallbackTitle,
      description: "",
      jumpLinks: [],
    };
  }

  function renderSleevelessVideoModalMarkup(meta, triggerEl) {
    const triggerTitle =
      triggerEl instanceof HTMLElement ? triggerEl.getAttribute("data-video-title")?.trim() : "";
    const titleText = (meta.title && String(meta.title).trim()) || triggerTitle || "Video tutorial";
    const descText = meta.description && String(meta.description).trim();
    const descHtml = descText
      ? `<p class="sleeveless-video-modal__desc">${escapeHtml(descText)}</p>`
      : "";

    const jumps = Array.isArray(meta.jumpLinks)
      ? meta.jumpLinks.filter(
          (j) =>
            j &&
            String(j.label || "").trim() &&
            typeof j.seconds === "number" &&
            Number.isFinite(j.seconds) &&
            j.seconds >= 0
        )
      : [];
    let jumpRegion = "";
    if (jumps.length > 0) {
      const embedBase = String(meta.embedUrl || "").trim();
      const embedBaseAttr = embedBase
        ? ` data-sleeveless-vimeo-src-base="${escapeGlossaryPlaceholderAttr(embedBase)}"`
        : "";
      const items = jumps
        .map((j) => {
          const lab = escapeHtml(String(j.label).trim());
          const sec = Math.floor(j.seconds);
          const vid = escapeHtml(String(meta.id ?? ""));
          return `<li><button type="button" class="sleeveless-video-modal__jump-btn" data-sleeveless-vimeo-jump="${sec}" data-sleeveless-vimeo-id="${vid}"${embedBaseAttr}>${lab}</button></li>`;
        })
        .join("");
      jumpRegion = `<div class="sleeveless-video-modal__jump" role="region" aria-label="Jump to a timestamp">
  <p class="sleeveless-video-modal__jump-heading">Jump to</p>
  <ul class="sleeveless-video-modal__jump-list">${items}</ul>
</div>`;
    }
    const noJumpInfo =
      jumps.length === 0 &&
      meta &&
      typeof meta.noJumpInfo === "object" &&
      meta.noJumpInfo &&
      String(meta.noJumpInfo.title || "").trim()
        ? {
            title: String(meta.noJumpInfo.title).trim(),
            body: Array.isArray(meta.noJumpInfo.body)
              ? meta.noJumpInfo.body
                  .map((line) => String(line || "").trim())
                  .filter((line) => line.length > 0)
              : [],
          }
        : null;
    const noJumpInfoBodyHtml =
      noJumpInfo && noJumpInfo.body.length > 0
        ? noJumpInfo.body
            .map((line) => `<p class="sleeveless-video-modal__info-text">${escapeHtml(line)}</p>`)
            .join("")
        : "";
    const noJumpInfoHtml = noJumpInfo
      ? `<aside class="sleeveless-video-modal__info" role="note" aria-label="Video context">
  <p class="sleeveless-video-modal__info-title">${escapeHtml(noJumpInfo.title)}</p>
  ${noJumpInfoBodyHtml}
</aside>`
      : "";

    const iframeSrc = resolveSleevelessHelpVideoIframeSrc(meta, 0);
    const iframeTitle = escapeGlossaryPlaceholderAttr(titleText);
    return `<div class="sleeveless-video-modal__shell${noJumpInfo ? " sleeveless-video-modal__shell--info-no-jumps" : ""}">
  <div class="sleeveless-video-modal__meta">
    <h2 class="sleeveless-video-modal__title">${escapeHtml(titleText)}</h2>
    ${descHtml}
    ${jumpRegion}
    ${noJumpInfoHtml}
  </div>
  <div class="sleeveless-video-modal__player">
    <iframe
      data-sleeveless-vimeo-iframe
      src="${escapeGlossaryPlaceholderAttr(iframeSrc)}"
      title="${iframeTitle}"
      loading="lazy"
      allow="autoplay; fullscreen; picture-in-picture"
      allowfullscreen
      referrerpolicy="strict-origin-when-cross-origin"
    ></iframe>
  </div>
</div>`;
  }

  function ensureSleevelessVideoModal() {
    let modal = document.querySelector("[data-sleeveless-video-modal]");
    if (modal instanceof HTMLElement) return modal;

    modal = document.createElement("div");
    modal.className = "sleeveless-diagram-modal";
    modal.hidden = true;
    modal.setAttribute("data-sleeveless-video-modal", "");
    modal.setAttribute("role", "dialog");
    modal.setAttribute("aria-modal", "true");
    modal.setAttribute("aria-label", "Video tutorial");
    modal.innerHTML = `
      <div class="sleeveless-diagram-modal__dialog" data-sleeveless-video-dialog>
        <button type="button" class="sleeveless-diagram-modal__close" data-sleeveless-video-close aria-label="Close video tutorial">X</button>
        <div class="sleeveless-diagram-modal__content" data-sleeveless-video-content></div>
      </div>
    `;
    document.body.appendChild(modal);

    modal.addEventListener("click", (e) => {
      const target = e.target;
      if (!(target instanceof Element)) return;
      if (target.closest("[data-sleeveless-video-close]")) {
        closeSleevelessVideoModal();
        return;
      }
      if (!target.closest("[data-sleeveless-video-dialog]")) {
        closeSleevelessVideoModal();
      }
    });

    modal.addEventListener("click", (e) => {
      const btn = e.target?.closest?.("[data-sleeveless-vimeo-jump]");
      if (!(btn instanceof HTMLElement)) return;
      if (!modal.contains(btn)) return;
      e.preventDefault();
      const iframe = modal.querySelector("[data-sleeveless-vimeo-iframe]");
      if (!(iframe instanceof HTMLIFrameElement)) return;
      const srcBase = btn.getAttribute("data-sleeveless-vimeo-src-base")?.trim();
      const vid = btn.getAttribute("data-sleeveless-vimeo-id")?.trim();
      const secRaw = btn.getAttribute("data-sleeveless-vimeo-jump");
      const secParsed = parseInt(secRaw || "", 10);
      const startSec = Number.isFinite(secParsed) && secParsed >= 0 ? secParsed : 0;

      void (async () => {
        try {
          await ensureSleevelessVimeoPlayerApiScript();
        } catch {
          /* fall through to iframe src fallback */
        }
        if (window.Vimeo?.Player) {
          const ok = await seekSleevelessVimeoModalWithPlayerApi(iframe, startSec);
          if (ok) return;
        }
        if (srcBase) {
          iframe.src = buildSleevelessVimeoPlayerSrcFromEmbedUrl(srcBase, startSec);
          return;
        }
        if (!vid || !/^\d+$/.test(vid)) return;
        iframe.src = buildSleevelessVimeoPlayerSrc(vid, startSec);
      })();
    });

    return modal;
  }

  function closeSleevelessVideoModal() {
    const modal = document.querySelector("[data-sleeveless-video-modal]");
    if (!(modal instanceof HTMLElement)) return;
    const content = modal.querySelector("[data-sleeveless-video-content]");
    if (content instanceof HTMLElement) {
      content.innerHTML = "";
    }
    modal.hidden = true;
    document.body.classList.remove("sleeveless-diagram-modal-open");
    const ref = sleevelessVideoModalReturnFocus;
    sleevelessVideoModalReturnFocus = null;
    if (ref && typeof ref.focus === "function") {
      try {
        ref.focus();
      } catch {
        /* ignore */
      }
    }
  }

  function openSleevelessVideoModal(triggerEl) {
    if (!(triggerEl instanceof HTMLElement)) return;
    const meta = resolveSleevelessHelpVideoMeta(triggerEl);
    const hasId = meta && String(meta.id || "").trim() && /^\d+$/.test(String(meta.id).trim());
    const hasEmbed = meta && String(meta.embedUrl || "").trim();
    if (!meta || (!hasId && !hasEmbed)) return;
    sleevelessVideoModalReturnFocus = triggerEl;
    const modal = ensureSleevelessVideoModal();
    const content = modal.querySelector("[data-sleeveless-video-content]");
    if (!(content instanceof HTMLElement)) return;
    content.innerHTML = renderSleevelessVideoModalMarkup(meta, triggerEl);
    modal.hidden = false;
    document.body.classList.add("sleeveless-diagram-modal-open");
    const closeBtn = modal.querySelector("[data-sleeveless-video-close]");
    if (closeBtn instanceof HTMLElement) closeBtn.focus();
    void ensureSleevelessVimeoPlayerApiScript().catch(() => {});
  }

  /** Loads `src/pages/videos/modal/[id].astro` (same-origin) in the shared video modal iframe. */
  function openPatternContentVideoModal(contentId, triggerEl) {
    const cleanId = String(contentId || "").trim();
    if (!/^\d+$/.test(cleanId)) return;
    sleevelessVideoModalReturnFocus =
      triggerEl instanceof HTMLElement ? triggerEl : document.activeElement;
    const modal = ensureSleevelessVideoModal();
    const content = modal.querySelector("[data-sleeveless-video-content]");
    if (!(content instanceof HTMLElement)) return;
    const src = `/pages/videos/modal/${cleanId}`;
    content.innerHTML = `<iframe
      class="pattern-video-modal-iframe"
      src="${src}"
      title="Video"
      loading="eager"
      allow="autoplay; fullscreen; picture-in-picture"
      allowfullscreen
      referrerpolicy="strict-origin-when-cross-origin"
      style="display:block; width:min(92vw, 1000px); height:min(88vh, 900px); max-width:100%; border:0; border-radius:6px; background:#fff;"
    ></iframe>`;
    modal.hidden = false;
    document.body.classList.add("sleeveless-diagram-modal-open");
    const closeBtn = modal.querySelector("[data-sleeveless-video-close]");
    if (closeBtn instanceof HTMLElement) closeBtn.focus();
  }

  /**
   * Opens the existing Shaping Notation diagram modal for the given piece ("front" or "back") from
   * the neckline checklist preview card. Reuses that piece's sidebar diagram + modal (no second
   * modal system): switches it to Shaping Notation mode if needed, then opens the already-bound
   * enlarge trigger once the notation SVG has inlined. Fails silently if the diagram/trigger is
   * unavailable.
   * @param {ParentNode | null} root
   * @param {'front' | 'back'} piece
   */
  function openShapingNotationFromPreview(root, piece) {
    if (!root) return;
    const sectionId = piece === "back" ? "#sg-back" : "#sg-front";
    const hostAttr =
      piece === "back" ? "data-sleeveless-back-diagram" : "data-sleeveless-front-diagram";
    const hostModeKey =
      piece === "back" ? "sleevelessBackDiagramMode" : "sleevelessFrontDiagramMode";

    const pieceSection = root.querySelector(sectionId);
    if (!pieceSection) return;
    const shapingHost =
      pieceSection.querySelector("[data-sleeveless-diagram-shaping-host]") ||
      pieceSection.querySelector(`[${hostAttr}][data-sleeveless-${piece}-diagram-mode="shaping-notation"]`) ||
      pieceSection.querySelector(`[${hostAttr}]`);
    const host = shapingHost instanceof HTMLElement ? shapingHost : null;
    if (!host) return;
    const trigger =
      host.closest("[data-sleeveless-diagram-trigger]") ||
      pieceSection.querySelector("[data-sleeveless-diagram-trigger]");
    if (!(trigger instanceof HTMLElement)) return;

    const openWhenReady = () => {
      let attempts = 0;
      const maxAttempts = 60;
      const waitAndOpen = () => {
        const svg = trigger.querySelector(".sleeveless-piece-split__diagram-inline");
        const isNotation =
          svg instanceof SVGElement &&
          /shaping\s+notation/i.test(svg.getAttribute("aria-label") || "");
        if (isNotation) {
          openSleevelessDiagramModal(trigger);
          return;
        }
        if (++attempts > maxAttempts) return;
        window.setTimeout(waitAndOpen, 50);
      };
      waitAndOpen();
    };

    if (host.dataset[hostModeKey] === "shaping-notation") {
      openWhenReady();
      return;
    }

    host.dataset[hostModeKey] = "shaping-notation";
    host.innerHTML = '<p class="sleeveless-pattern-boot-msg">Loading diagram…</p>';

    const dropCtx = dropShoulderBodyDiagramHydrateContext;
    const sleevelessBackCtx = sleevelessBackDiagramHydrateContext;
    const sleevelessFrontCtx = sleevelessFrontDiagramHydrateContext;

    if (dropCtx && dropCtx.hydrateGeneration === sleevelessRenderMountSeq) {
      if (piece === "back") {
        void hydrateDropShoulderBackDiagram(
          host,
          "shaping-notation",
          dropCtx.result,
          dropCtx.unit,
          dropCtx.diagramPatternData,
          dropCtx.hydrateGeneration,
          dropCtx.generatorPatternData,
        ).then(openWhenReady);
      } else {
        const isCardigan =
          String(section(dropCtx.generatorPatternData?.style).frontStyle || "") === "open";
        void hydrateDropShoulderFrontDiagram(
          host,
          "shaping-notation",
          dropCtx.result,
          dropCtx.unit,
          dropCtx.diagramPatternData,
          dropCtx.hydrateGeneration,
          isCardigan,
          dropCtx.generatorPatternData,
        ).then(openWhenReady);
      }
      return;
    }

    if (piece === "back" && sleevelessBackCtx) {
      void hydrateSleevelessBackDiagram(
        host,
        "shaping-notation",
        sleevelessBackCtx.result,
        sleevelessBackCtx.unit,
        sleevelessBackCtx.diagramPatternData,
        sleevelessBackCtx.hydrateGeneration,
      ).then(openWhenReady);
      return;
    }

    if (piece === "front" && sleevelessFrontCtx) {
      void hydrateSleevelessFrontDiagram(
        host,
        "shaping-notation",
        sleevelessFrontCtx.result,
        sleevelessFrontCtx.unit,
        sleevelessFrontCtx.diagramPatternData,
        sleevelessFrontCtx.hydrateGeneration,
      ).then(openWhenReady);
    }
  }

  function bindNecklineNotationPreview(root) {
    if (!root || root.dataset.necklineNotationPreviewBound === "true") return;
    root.dataset.necklineNotationPreviewBound = "true";
    root.addEventListener("click", (e) => {
      const target = e.target;
      if (!(target instanceof Element)) return;
      const card = target.closest("[data-neckline-notation-preview-trigger]");
      if (!(card instanceof HTMLElement)) return;
      e.preventDefault();
      const piece =
        card.getAttribute("data-neckline-notation-preview-trigger") === "back"
          ? "back"
          : "front";
      openShapingNotationFromPreview(root, piece);
    });
  }

  /**
   * PROTOTYPE — enlarge a Shaping Map. Reuses the SAME diagram modal component as the Japanese
   * notation / garment diagrams ({@link ensureSleevelessDiagramModal}): clones the nearest map's
   * `.shaping-map__svg` into the modal so the enlarged copy carries full labels and grid detail
   * (and, for the Second Shoulder map, its mirrored orientation — the mirror is baked into the SVG).
   * One delegated handler serves every Enlarge button (First-Shoulder Visual Guides card AND the
   * Second-Shoulder map inside its checklist disclosure). No pattern math or map data changes.
   * @param {ParentNode & { dataset?: DOMStringMap } | null} root
   */
  function bindShapingMapEnlarge(root) {
    if (!(root instanceof HTMLElement)) return;
    if (root.dataset.shapingMapEnlargeBound === "true") return;
    root.dataset.shapingMapEnlargeBound = "true";
    root.addEventListener("click", (e) => {
      const target = e.target;
      if (!(target instanceof Element)) return;
      const btn = target.closest("[data-shaping-map-enlarge]");
      if (!(btn instanceof HTMLElement)) return;
      e.preventDefault();
      // Scope to the specific map this button belongs to: the Visual Guides card (First Shoulder)
      // or the `.shaping-map` wrapper (Second Shoulder), so each button enlarges its own SVG.
      const card = btn.closest(".ns-visual-guides__card, .shaping-map") || root;
      const svg = card.querySelector(".shaping-map__svg");
      if (!(svg instanceof SVGElement)) return;

      const modal = ensureSleevelessDiagramModal();
      const content = modal.querySelector("[data-sleeveless-diagram-content]");
      if (!(content instanceof HTMLElement)) return;
      const printBtn = modal.querySelector("[data-sleeveless-diagram-print]");
      if (printBtn instanceof HTMLButtonElement) printBtn.hidden = true;
      delete modal.dataset.sleevelessDiagramMode;
      modal.setAttribute("aria-label", "Enlarged shaping map");

      content.innerHTML = "";
      const clone = svg.cloneNode(true);
      if (!(clone instanceof SVGElement)) return;
      clone.classList.add("shaping-map__svg--enlarged");
      content.appendChild(clone);
      modal.hidden = false;
      document.body.classList.add("sleeveless-diagram-modal-open");
      const closeBtn = modal.querySelector("[data-sleeveless-diagram-close]");
      if (closeBtn instanceof HTMLElement) closeBtn.focus();
    });
  }

  /**
   * Enlarge inline Japanese notation inside a Visual Guides card. Reuses the SAME diagram modal as
   * the Shaping Map / garment diagrams: clones the card's already-inlined notation SVG into the modal.
   * @param {ParentNode & { dataset?: DOMStringMap } | null} root
   */
  function bindPatternNotationEnlarge(root) {
    if (!(root instanceof HTMLElement)) return;
    if (root.dataset.patternNotationEnlargeBound === "true") return;
    root.dataset.patternNotationEnlargeBound = "true";
    root.addEventListener("click", (e) => {
      const target = e.target;
      if (!(target instanceof Element)) return;
      const btn = target.closest("[data-pattern-notation-enlarge]");
      if (!(btn instanceof HTMLElement)) return;
      e.preventDefault();
      const card = btn.closest(".ns-visual-guides__card") || root;
      const svg = card.querySelector("[data-pattern-notation-host] svg");
      if (!(svg instanceof SVGElement)) return;

      const modal = ensureSleevelessDiagramModal();
      const content = modal.querySelector("[data-sleeveless-diagram-content]");
      if (!(content instanceof HTMLElement)) return;
      const printBtn = modal.querySelector("[data-sleeveless-diagram-print]");
      if (printBtn instanceof HTMLButtonElement) printBtn.hidden = true;
      delete modal.dataset.sleevelessDiagramMode;
      modal.setAttribute("aria-label", "Enlarged shaping notation");

      content.innerHTML = "";
      const clone = svg.cloneNode(true);
      if (!(clone instanceof SVGElement)) return;
      content.appendChild(clone);
      modal.hidden = false;
      document.body.classList.add("sleeveless-diagram-modal-open");
      const closeBtn = modal.querySelector("[data-sleeveless-diagram-close]");
      if (closeBtn instanceof HTMLElement) closeBtn.focus();
    });
  }

  /**
   * Inline Japanese notation SVGs into Visual Guides hosts (`data-pattern-notation-host`).
   * @param {ParentNode | null} root
   * @param {{
   *   result: import("../lib/patterns/sleevelessPatternOutput").SleevelessBackPatternResult;
   *   unit?: string;
   *   patternData?: unknown;
   *   generatorPatternData?: unknown;
   *   hydrateGeneration: number;
   *   isDropShoulder?: boolean;
   *   sleeveDirection?: import("../lib/patterns/dropShoulderSleeveConstruction.ts").DropShoulderSleeveDirection;
   * }} ctx
   */
  async function hydrateVisualGuidesNotationHosts(root, ctx) {
    if (!root) return;
    const hosts = root.querySelectorAll("[data-pattern-notation-host]");
    const jobs = [];
    hosts.forEach((hostEl) => {
      if (!(hostEl instanceof HTMLElement)) return;
      const piece = hostEl.getAttribute("data-pattern-notation-piece") || "";
      if (ctx.isDropShoulder) {
        if (piece === "sleeve") {
          jobs.push(
            inlineDropShoulderSleeveNotationSvg(
              hostEl,
              ctx.result,
              ctx.hydrateGeneration,
              ctx.sleeveDirection ?? "cuff-up",
              ctx.unit ?? "in",
            ),
          );
        } else if (piece === "back") {
          jobs.push(
            inlineDropShoulderBackNotationSvg(
              hostEl,
              ctx.result,
              ctx.unit ?? "in",
              ctx.patternData,
              ctx.hydrateGeneration,
              ctx.generatorPatternData,
            ),
          );
        } else if (piece === "front") {
          jobs.push(
            inlineDropShoulderFrontNotationSvg(
              hostEl,
              ctx.result,
              ctx.unit ?? "in",
              ctx.patternData,
              ctx.hydrateGeneration,
              ctx.generatorPatternData,
            ),
          );
        }
        return;
      }
      if (piece === "back") {
        jobs.push(
          inlineBackJapaneseNotationSvg(hostEl, ctx.result, ctx.patternData, ctx.hydrateGeneration),
        );
      } else if (piece === "front") {
        jobs.push(
          inlineFrontJapaneseNotationSvg(hostEl, ctx.result, ctx.patternData, ctx.hydrateGeneration),
        );
      }
    });
    await Promise.all(jobs);
  }

  function bindSleevelessVideoHelp(root) {
    if (!root || root.dataset.sleevelessVideoHelpBound === "true") return;
    root.dataset.sleevelessVideoHelpBound = "true";

    root.addEventListener("click", (e) => {
      const target = e.target;
      if (!(target instanceof Element)) return;
      const patternVideoLink = target.closest("a.pattern-video-modal-link[data-video-id]");
      if (patternVideoLink instanceof HTMLAnchorElement) {
        e.preventDefault();
        const videoId = patternVideoLink.getAttribute("data-video-id");
        if (!videoId) return;
        openPatternContentVideoModal(videoId, patternVideoLink);
        return;
      }
      const vimeoTrigger =
        target.closest("[data-sleeveless-help-video]") ||
        target.closest("[data-sleeveless-video-id]") ||
        target.closest("[data-video-vimeo-id]");
      if (!(vimeoTrigger instanceof HTMLElement)) return;
      e.preventDefault();
      openSleevelessVideoModal(vimeoTrigger);
    });

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        closeSleevelessVideoModal();
      }
    });
  }

  function formatPrintDate(date) {
    try {
      return date.toLocaleDateString(undefined, { year: "numeric", month: "long", day: "numeric" });
    } catch {
      return date.toLocaleDateString();
    }
  }

  function necklineChartPrintCss() {
    return `
      @page { size: auto; margin: 0.5in; }
      html, body {
        margin: 0;
        padding: 0;
        background: #fff;
        color: #111827;
        font-family: Arial, Helvetica, sans-serif;
      }
      #neckline-shoulder-chart-print-area,
      #front-neckline-shoulder-chart-print-area {
        width: 100%;
        max-width: none;
        margin: 0;
        padding: 0;
        overflow: visible;
      }
      .neckline-chart-print-controls,
      .chart-print-btn,
      .neckline-chart-print-button {
        display: none !important;
      }
      .neckline-chart-print-only-header,
      .neckline-chart-print-only-footer {
        display: block !important;
      }
      .neckline-chart-print-only-header-title {
        margin: 0 0 0.2rem;
        font-size: 1.05rem;
        font-weight: 700;
      }
      .neckline-chart-print-only-header-intro {
        margin: 0 0 0.75rem;
        font-size: 0.9rem;
        line-height: 1.4;
      }
      .neckline-chart-print-only-footer {
        margin-top: 0.7rem;
        padding-top: 0.45rem;
        border-top: 1px solid #d1d5db;
        font-size: 0.82rem;
        color: #4b5563;
      }
      .sg-pattern-output,
      .ns-shaping-chart,
      .ns-shaping-chart__table-wrap,
      .ns-shaping-chart__table-scroll,
      .ns-shaping-chart__table {
        width: 100%;
        max-width: none !important;
        overflow: visible !important;
      }
      .ns-shaping-chart {
        margin: 0;
        font-size: 9pt;
        line-height: 1.35;
        color: #1f2937;
        break-inside: auto;
        page-break-inside: auto;
      }
      .ns-shaping-chart__title {
        margin: 0 0 0.45rem;
        font-size: 1rem;
        font-weight: 700;
      }
      .ns-shaping-chart__counter-note,
      .ns-shaping-chart__counter-note--print {
        display: block !important;
        margin: 0 0 0.45rem;
        font-size: 0.92rem;
        font-weight: 700;
        line-height: 1.4;
      }
      .ns-shaping-chart__counter-note--summary {
        display: none !important;
      }
      .ns-shaping-chart__intro {
        margin: 0 0 0.55rem;
      }
      .ns-shaping-chart__table-scroll {
        max-height: none !important;
        overflow: visible !important;
        border: 1px solid #9ca3af;
        border-radius: 0;
        margin: 0;
      }
      .ns-shaping-chart__table {
        border-collapse: collapse;
        table-layout: fixed;
      }
      .ns-shaping-chart__table th,
      .ns-shaping-chart__table td {
        border: 1px solid #d1d5db;
        padding: 0.22rem 0.32rem;
        vertical-align: middle;
      }
      .ns-shaping-chart__th-group,
      .ns-shaping-chart__th-sub,
      .ns-shaping-chart__th-row,
      .ns-shaping-chart__th-action,
      .ns-shaping-chart__th-complete {
        background: #f3f4f6;
      }
      .ns-shaping-chart__td-center {
        text-align: center;
      }
      .ns-shaping-chart__td-num {
        text-align: right;
        white-space: nowrap;
      }
      .ns-shaping-chart__td-complete,
      .ns-shaping-chart__th-complete {
        text-align: center;
        width: 2rem;
      }
      .ns-shaping-chart__row-check {
        width: 0.9rem;
        height: 0.9rem;
        margin: 0;
        appearance: auto;
        -webkit-appearance: checkbox;
        print-color-adjust: exact;
        -webkit-print-color-adjust: exact;
      }
      .sleeveless-neck-shoulder-help {
        display: none !important;
      }
      .ns-shaping-chart__preview {
        display: none !important;
      }
      .ns-shaping-chart__second-shoulder-toggle,
      .ns-shaping-chart__tablist,
      .ns-shaping-chart__tabs-toolbar .ns-shaping-chart__disclosure-actions {
        display: none !important;
      }
      .ns-shaping-chart__tabpanel,
      .ns-shaping-chart__tabpanel[hidden] {
        display: block !important;
        visibility: visible !important;
      }
      .ns-shaping-chart--collapsible,
      details.pattern-print-essential-disclosure {
        overflow: visible !important;
      }
      .ns-shaping-chart--collapsible > .ns-shaping-chart__disclosure-header {
        display: none !important;
      }
      .ns-shaping-chart--collapsible > .ns-shaping-chart__disclosure-body,
      .ns-shaping-chart--collapsible > summary + *,
      .ns-shaping-chart--collapsible::details-content,
      details.pattern-print-essential-disclosure > summary + *,
      details.pattern-print-essential-disclosure::details-content {
        display: block !important;
        content-visibility: visible !important;
        height: auto !important;
        overflow: visible !important;
      }
      .ns-shaping-chart--second-shoulder[hidden] {
        display: block !important;
      }
      .ns-shaping-chart__print-lead-heading {
        display: block !important;
        margin: 0 0 0.45rem;
        font-size: 1rem;
        font-weight: 700;
        color: #52682d;
      }
      [style*="position: sticky"] {
        position: static !important;
      }
      [style*="max-height"] {
        max-height: none !important;
      }
      @media print {
        html, body { margin: 0; }
      }
    `;
  }

  function printNecklineShoulderChart(chartAreaId, chartTitle) {
    const chart = document.getElementById(String(chartAreaId || ""));
    if (!(chart instanceof HTMLElement)) {
      console.error("Neckline/shoulder chart print area not found");
      return;
    }
    console.log("chart found");

    const chartClone = chart.cloneNode(true);
    if (!(chartClone instanceof HTMLElement)) return;

    const ctx =
      chartAreaId === "front-neckline-shoulder-chart-print-area"
        ? window.kbmNeckShoulderChartPrintContext?.front
        : window.kbmNeckShoulderChartPrintContext?.back;
    const hostId =
      chartAreaId === "front-neckline-shoulder-chart-print-area"
        ? "sg-neck-shoulder-chart-table-front"
        : "sg-neck-shoulder-chart-table-back";
    if (ctx?.chart) {
      const host = chartClone.querySelector(`#${hostId}`);
      if (host instanceof HTMLElement) {
        host.innerHTML = renderNeckShoulderShapingChartTableOnlyHtml(ctx.chart, ctx.idPrefix, ctx.introHtml, {
          ...ctx.options,
          compactPlainKnitSpansForPrint: true,
          collapsibleDefaultOpen: true,
        });
      }
    }

    console.log("chart clone html length", chartClone.innerHTML.length);
    if (chartClone.innerHTML.length === 0) {
      console.error("Neckline/shoulder chart print area clone is empty");
      return;
    }

    const dateEl = chartClone.querySelector("[data-neckline-chart-print-date]");
    if (dateEl) dateEl.textContent = formatPrintDate(new Date());
    chartClone
      .querySelectorAll(
        "#neckline-shoulder-chart-print-btn, #front-neckline-shoulder-chart-print-btn, .chart-print-btn"
      )
      .forEach((el) => el.remove());

    const printTitle = String(chartTitle || "Neckline Shoulder Shaping Chart");
    const printHtml = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>${printTitle}</title>
    <style>
${necklineChartPrintCss()}
.print-chart-root,
.print-chart-root * {
  visibility: visible !important;
}
.print-chart-root {
  display: block !important;
  position: static !important;
  overflow: visible !important;
  max-height: none !important;
  width: 100% !important;
}
table {
  width: 100%;
  border-collapse: collapse;
}
    </style>
  </head>
  <body>
    <div class="print-chart-root">${chartClone.outerHTML}</div>
  </body>
</html>`;
    console.log("printHtml length", printHtml.length);
    console.log(printHtml.slice(0, 500));

    const printWindow = window.open("", "_blank", "width=900,height=700");
    if (!printWindow) {
      console.error("Print window could not be opened");
      return;
    }
    console.log("print window opened");

    printWindow.document.open();
    printWindow.document.write(printHtml);
    printWindow.document.close();

    setTimeout(() => {
      console.log("print window body length", printWindow.document.body?.innerHTML?.length);
      printWindow.focus();
      printWindow.print();
    }, 500);
  }

  function setupNecklineChartPrint(buttonId, chartAreaId, chartTitle) {
    const btn = document.getElementById(String(buttonId || ""));
    const chart = document.getElementById(String(chartAreaId || ""));

    if (!btn) {
      console.error("Neckline/shoulder chart print button not found");
      return;
    }
    console.log("button found");

    if (!chart) {
      console.error("Neckline/shoulder chart print area not found");
      return;
    }
    console.log("chart found");

    if (btn instanceof HTMLElement && btn.dataset.necklineChartPrintBound === "true") return;
    if (btn instanceof HTMLElement) btn.dataset.necklineChartPrintBound = "true";

    btn.addEventListener("click", function (event) {
      event.preventDefault();
      event.stopPropagation();

      console.log("Print neckline/shoulder chart clicked");
      console.log("print clicked");

      printNecklineShoulderChart(chartAreaId, chartTitle);
    });
  }

  // Syncs one second-shoulder scope's visible blocks/instructions to its checkbox state.
  function applySecondShoulderScopeState(scopeEl) {
    if (!(scopeEl instanceof HTMLElement)) return;
    const checkbox = scopeEl.querySelector("[data-second-shoulder-toggle]");
    if (!(checkbox instanceof HTMLInputElement)) return;
    const show = checkbox.checked;
    scopeEl.querySelectorAll("[data-second-shoulder-content]").forEach((block) => {
      if (block instanceof HTMLElement) block.hidden = !show;
    });
    const defaultInstruction = scopeEl.querySelector("[data-second-shoulder-default-instruction]");
    const checkedInstruction = scopeEl.querySelector("[data-second-shoulder-checked-instruction]");
    if (defaultInstruction instanceof HTMLElement) defaultInstruction.hidden = show;
    if (checkedInstruction instanceof HTMLElement) checkedInstruction.hidden = !show;
  }

  // Delegated toggle: a single document-level `change` listener drives every second-shoulder
  // checklist. Previously each checkbox was bound at mount time, but that binding ran only AFTER
  // `await hydrateSleevelessDiagrams(...)` and its render-seq guard — in production the diagram
  // chunks hydrate on a different schedule, so the guard could return early (or hydration lagged)
  // and the listener was never attached: a visible button with no handler and no console error.
  // Delegation survives pattern regeneration/re-insertion because `change` bubbles to `document`.
  let secondShoulderChecklistDelegationBound = false;
  function ensureSecondShoulderChecklistDelegation() {
    if (secondShoulderChecklistDelegationBound) return;
    if (typeof document === "undefined") return;
    secondShoulderChecklistDelegationBound = true;
    document.addEventListener("change", (event) => {
      const target = event.target;
      if (!(target instanceof Element)) return;
      const checkbox = target.closest("[data-second-shoulder-toggle]");
      if (!(checkbox instanceof HTMLInputElement)) return;
      const scopeEl = checkbox.closest("[data-second-shoulder-scope]");
      if (scopeEl instanceof HTMLElement) applySecondShoulderScopeState(scopeEl);
    });
  }

  function bindSecondShoulderChecklistToggles(root) {
    ensureSecondShoulderChecklistDelegation();
    if (!root) return;
    root.querySelectorAll("[data-second-shoulder-scope]").forEach((scopeEl) => {
      if (scopeEl instanceof HTMLElement) applySecondShoulderScopeState(scopeEl);
    });
  }

  function mountNecklineChartPrintInHeader(chartAreaId, buttonId) {
    const area = document.getElementById(String(chartAreaId || ""));
    if (!(area instanceof HTMLElement)) return;
    const chartRoot = area.querySelector(".ns-shaping-chart");
    if (!(chartRoot instanceof HTMLElement)) return;

    let btn = document.getElementById(String(buttonId || ""));
    if (!(btn instanceof HTMLButtonElement)) {
      btn = document.createElement("button");
      btn.type = "button";
      btn.className = "chart-print-btn neckline-chart-print-button no-print";
      btn.id = String(buttonId || "");
      btn.setAttribute("aria-label", "Print this chart");
      btn.innerHTML = `<i class="fas fa-print" aria-hidden="true"></i>`;
    } else {
      btn.classList.add("no-print");
      btn.classList.add("chart-print-btn");
      btn.classList.add("neckline-chart-print-button");
      btn.setAttribute("aria-label", "Print this chart");
      if (!btn.querySelector("i")) {
        btn.innerHTML = `<i class="fas fa-print" aria-hidden="true"></i>`;
      }
    }

    // Collapsible checklist: the shared component renders a full-width `<summary>` header with a
    // dedicated print slot on the right. Drop the button there and stop its click from toggling
    // the disclosure (the separate print handler still fires).
    const printSlot = chartRoot.querySelector("[data-chart-print-slot]");
    if (printSlot instanceof HTMLElement) {
      if (!btn.dataset.disclosureClickGuard) {
        btn.dataset.disclosureClickGuard = "1";
        btn.addEventListener("click", (ev) => {
          ev.preventDefault();
          ev.stopPropagation();
        });
      }
      printSlot.appendChild(btn);
      return;
    }

    // Non-collapsible chart: keep the print button beside the standalone `<h2>` heading.
    const title = chartRoot.querySelector(".ns-shaping-chart__title");
    if (!(title instanceof HTMLElement)) return;

    title.classList.add("neckline-chart-header");

    let headerRow = chartRoot.querySelector(".neckline-chart-header-row");
    if (!(headerRow instanceof HTMLElement)) {
      headerRow = document.createElement("div");
      headerRow.className = "neckline-chart-header-row";
      title.insertAdjacentElement("beforebegin", headerRow);
      headerRow.appendChild(title);
    }

    headerRow.appendChild(btn);
  }

  const SLEEVELESS_PATTERN_INPAGE_NAV_ITEMS = [
    { label: "Back", ids: ["sg-back"] },
    { label: "Back Armhole", ids: ["sg-back-armhole"] },
    {
      label: "Back Neckline",
      ids: ["sg-back-back-neckline-amp-shoulders", "sg-back-back-neckline-shoulders"],
      discoverNecklinePiece: "back",
    },
    { label: "Front", ids: ["sg-front"] },
    { label: "Front Armhole", ids: ["sg-front-armhole"] },
    {
      label: "Front Neckline",
      ids: ["sg-front-front-neckline-amp-shoulders", "sg-front-front-neckline-shoulders"],
      discoverNecklinePiece: "front",
    },
    { label: "Sleeve", ids: ["sg-sleeve"] },
    { label: "Finishing", ids: ["sg-finishing"] },
  ];

  function syncSleevelessPatternInpageNav() {
    syncPatternInpageNav({
      items: SLEEVELESS_PATTERN_INPAGE_NAV_ITEMS,
      onHasItems: mountSleevelessPrintAction,
    });
  }

  function wrapPatternSection(sectionId, title, innerHtml, opts) {
    const sid = String(sectionId).replace(/[^a-zA-Z0-9_-]/g, "");
    const defaultCollapsed = opts?.defaultCollapsed === true;
    const sectionClassName =
      typeof opts?.sectionClassName === "string" && opts.sectionClassName.trim()
        ? ` ${opts.sectionClassName.trim()}`
        : "";
    const collapsedClass = defaultCollapsed ? " is-collapsed" : "";
    const checkedAttr = defaultCollapsed ? " checked" : "";
    return `<section id="${sid}" class="pattern-section${sectionClassName}${collapsedClass}" data-section-id="${sid}">
  <div class="pattern-section__header">
    <label class="pattern-section__collapse-label">
      <input type="checkbox" class="pattern-section__collapse" data-section-id="${sid}" aria-label="Collapse this section"${checkedAttr} />
    </label>
    <div class="pattern-section__heading"><h2>${title}</h2></div>
  </div>
  <div class="pattern-section__content">${innerHtml}</div>
</section>`;
  }

  function setPatternSectionCollapsed(section, collapsed) {
    if (!(section instanceof HTMLElement)) return;
    const id = section.dataset.sectionId;
    if (!id) return;
    const header = section.querySelector(":scope > .pattern-section__header");
    const checkbox = header?.querySelector("input.pattern-section__collapse");
    if (!(checkbox instanceof HTMLInputElement)) return;
    checkbox.checked = collapsed;
    section.classList.toggle("is-collapsed", collapsed);
    try {
      localStorage.setItem(`sleevelessPattern_section_${id}`, collapsed ? "true" : "false");
    } catch {
      /* quota */
    }
    try {
      scheduleReadingWorkflowSync(getCurrentPattern().id);
    } catch {
      /* ignore */
    }
  }

  function scrollPatternSectionHeader(section) {
    if (!(section instanceof HTMLElement)) return;
    const header = section.querySelector(":scope > .pattern-section__header");
    scrollToBuilderSection(header instanceof HTMLElement ? header : section);
  }

  function applyPatternSectionCollapseState(root) {
    if (!root) return;
    root.querySelectorAll(".pattern-section, .pattern-subsection").forEach((section) => {
      if (!(section instanceof HTMLElement)) return;
      const id = section.dataset.sectionId;
      if (!id) return;
      const collapsed = localStorage.getItem(`sleevelessPattern_section_${id}`) === "true";
      setPatternSectionCollapsed(section, collapsed);
    });
  }

  function bindPatternSectionCollapsePersistence(root) {
    if (!root) return;
    if (root.dataset.patternSectionCollapseBound === "true") return;
    root.dataset.patternSectionCollapseBound = "true";
    root.addEventListener("change", (e) => {
      const t = e.target;
      if (!(t instanceof HTMLInputElement) || !t.classList.contains("pattern-section__collapse")) return;
      const section = t.closest(".pattern-section, .pattern-subsection");
      const id = t.dataset.sectionId || section?.dataset.sectionId;
      if (!(section instanceof HTMLElement) || !id) return;

      const collapsed = t.checked;
      setPatternSectionCollapsed(section, collapsed);

      if (!collapsed) {
        scrollPatternSectionHeader(section);
      }
    });
  }

  function escapeGlossaryPlaceholderAttr(s) {
    return String(s ?? "")
      .replace(/&/g, "&amp;")
      .replace(/"/g, "&quot;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;");
  }

  function escapeGlossaryPlaceholderText(s) {
    return String(s ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;");
  }

  /** One-line glossary term in finishing HTML; hydrated after mount to match GlossaryTooltip.astro. */
  function glossaryTooltip(id, term) {
    const t = String(term ?? "");
    return buildGlossaryTooltipPlaceholderHtml(
      id,
      t,
      escapeGlossaryPlaceholderAttr,
      escapeGlossaryPlaceholderText,
    );
  }

  function buildFinishingHtml(patternMergedForNeckline, patternDebug, dropShoulderSleeveDirection) {
    const isVNeckFinishing = isSleevelessVNeckChoice(patternMergedForNeckline);
    const neckFinishingVideoKey = isVNeckFinishing ? "vNeckBandFinishing" : "onePieceBand";
    const neckFinishingVideoMeta = SLEEVELESS_HELP_VIDEOS[neckFinishingVideoKey];
    const neckFinishingButtonLabel =
      neckFinishingVideoMeta && neckFinishingVideoMeta.title
        ? String(neckFinishingVideoMeta.title).trim()
        : isVNeckFinishing
          ? "Optional V-Neck Band Tutorial"
          : "One-piece neckband";
    const neckFinishingLeadHtml =
      isVNeckFinishing && neckFinishingVideoMeta && String(neckFinishingVideoMeta.description || "").trim()
        ? `<p class="pattern-finishing-lead">${escapeHtml(String(neckFinishingVideoMeta.description).trim())}</p>`
        : "";

    const debug =
      patternDebug && typeof patternDebug === "object"
        ? /** @type {SleevelessBackPatternDebug} */ (patternDebug)
        : /** @type {SleevelessBackPatternDebug} */ ({});

    const finishing = sleevelessFinishingFromPattern(patternMergedForNeckline, debug);

    return buildSleevelessFinishingStepsHtml({
      isCardigan: finishing.isCardigan,
      isDropShoulder: finishing.isDropShoulder,
      isSetInSleeve: finishing.isSetInSleeve,
      dropShoulderSleeveDirection: finishing.isDropShoulder ? dropShoulderSleeveDirection : undefined,
      cardiganFrontEdgeFinishingMode: finishing.cardiganFrontEdgeFinishingMode,
      frontEdgePickupSts: finishing.frontEdgePickupSts,
      neckbandPickup: finishing.neckbandPickup,
      centerSeams: finishing.centerSeams,
      deps: {
        escapeHtml,
        glossaryTooltip,
        neckFinishingVideoKey,
        neckFinishingButtonLabel,
        neckFinishingLeadHtml,
      },
    });
  }

  function activateWizardTab(target, opts) {
    const root = document.querySelector(".sleeveless-pattern-page .pattern-tabs");
    if (!root) return;
    root.querySelectorAll(".tab-btn").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.tab === target);
    });
    root.querySelectorAll(".tab-panel").forEach((p) => {
      p.classList.toggle("active", p.id === `tab-${target}`);
    });

    if (target === "inspiration") {
      if (window.PinUtils && typeof window.PinUtils.build === "function") {
        window.PinUtils.build();
      }
      window.kbmSchedulePinterestEmbedsRefresh?.();
    }

    if (
      target === "pattern" &&
      !opts?.skipRefresh &&
      typeof window.kbmRefreshSleevelessPattern === "function"
    ) {
      window.kbmRefreshSleevelessPattern();
    }
  }

  function bindTabs() {
    const root = document.querySelector(".sleeveless-pattern-page .pattern-tabs");
    if (root) {
      root.querySelectorAll(".tab-btn").forEach((el) => {
        if (!(el instanceof HTMLButtonElement)) return;
        el.addEventListener("click", () => {
          const target = el.dataset.tab;
          if (!target) return;
          activateWizardTab(target);
        });
      });
    }

    const editBtn = document.getElementById("edit-btn");
    if (editBtn) {
      editBtn.addEventListener("click", () => {
        const patternData = getPatternData();
        const pdStyle = patternData.style;
        const pdExpress =
          pdStyle &&
          typeof pdStyle === "object" &&
          !Array.isArray(pdStyle) &&
          /** @type {Record<string, unknown>} */ (pdStyle).patternMode === "express";
        const canonStyle = getCurrentPattern().style;
        const canonExpress =
          canonStyle &&
          typeof canonStyle === "object" &&
          !Array.isArray(canonStyle) &&
          /** @type {Record<string, unknown>} */ (canonStyle).patternMode === "express";

        if (pdExpress || canonExpress) {
          clearSleevelessExpressSession();
          window.location.replace("/patterns/sleeveless-express");
          return;
        }

        activateWizardTab("build");
        const topEl = document.getElementById("sleeveless-pattern-top");
        if (topEl) {
          const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
          topEl.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
        }
      });
    }

    window.addEventListener("kbm:sleeveless-open-pattern-tab", () => {
      activateWizardTab("pattern");
    });
  }

  /**
   * Suppresses stale post-await wiring when a new `renderMount` run replaces the DOM while a prior one
   * is still awaiting (e.g. rapid tab/builder refreshes). Otherwise chart controls can get duplicate
   * listeners — the hide-completed toggle fires twice and appears to do nothing.
   */
  let sleevelessRenderMountSeq = 0;
  let sleevelessPatternRefreshInFlight = false;
  let sleevelessPatternRefreshQueued = false;
  let sleevelessPatternRefreshExternalTrigger = false;
  let sleevelessPatternBuilderPageInitBound = false;

  /**
   * Signature of the meaningful pattern inputs behind the last committed render. Used to skip a
   * redundant regeneration when nothing that affects the output has changed.
   *
   * Why this exists: a saved-pattern refresh mirrors the needle count into `kbm_current_pattern`
   * and `patternBuilderData` (see `syncAvailableNeedlesMirrorsFromAllSources`), and those writes
   * always bump a fresh `updatedAt`. Cross-document `storage` events (a second tab/window on the
   * same origin) then re-trigger `refreshPatternTabContent`, whose own mirror-write bumps the
   * timestamp again — an unbounded ping-pong that continuously rewrote the mount (flashing
   * diagrams + shaping notation). Comparing a timestamp-free signature makes an unchanged input a
   * no-op, so the loop cannot sustain itself while real edits still re-render.
   */
  let sleevelessLastRenderedSignature = null;

  /** Timestamp-free snapshot of the inputs that determine the rendered pattern (null on failure). */
  function computeSleevelessRenderSignature() {
    try {
      const stripVolatile = (obj) => {
        if (!obj || typeof obj !== "object" || Array.isArray(obj)) return obj;
        const { updatedAt: _updatedAt, createdAt: _createdAt, ...rest } = obj;
        return rest;
      };
      const patternId = String(getCurrentPattern().id || "").trim();
      return JSON.stringify({
        canon: stripVolatile(getCurrentPattern()),
        patternBuilderData: stripVolatile(getPatternData()),
        sleeveDirection: readDropShoulderSleeveConstruction(patternId),
      });
    } catch {
      return null;
    }
  }

  window.kbmInvalidateSleevelessPatternRender = () => {
    sleevelessLastRenderedSignature = null;
  };

  function logExpressNeedleFailSafeDev(failSafe) {
    if (typeof import.meta !== "undefined" && import.meta.env?.DEV) {
      console.log("[express needles fail-safe]", {
        ran: failSafe.ran,
        active: failSafe.active,
        shouldBlockRender: failSafe.shouldBlockRender,
        skipReason: failSafe.skipReason,
        activeReason: failSafe.activeReason,
        availableNeedles: failSafe.availableNeedles,
        availableSource: failSafe.availableSource,
        requiredNeedles: failSafe.requiredNeedles,
        requiredSource: failSafe.requiredSource,
        validation: failSafe.validation,
      });
    }
  }

  /** Final gate before pattern HTML is built. Returns true when instructions must not render. */
  function tryExpressNeedleFailSafeBlock(result, patternMerged, generatorPatternData) {
    const patternData = getPatternData();
    const canonStyle =
      getCurrentPattern().style && typeof getCurrentPattern().style === "object"
        ? /** @type {Record<string, unknown>} */ (getCurrentPattern().style)
        : {};
    if (isSetInSleeveGeneratorInput(generatorPatternData)) {
      const capacity = result?.needleCapacity;
      if (capacity?.shouldBlock) {
        renderSetInNeedleCapacityStop(capacity);
        return true;
      }
      return false;
    }
    const failSafe = evaluateExpressNeedleFailSafeBeforeRender(result, {
      patternData,
      patternMerged,
      canonicalStyle: canonStyle,
      generatorPatternData,
    });
    logExpressNeedleFailSafeDev(failSafe);
    if (failSafe.shouldBlockRender) {
      renderExpressNeedleHardStop(failSafe.validation);
      return true;
    }
    return false;
  }

  /** Static drop-shoulder schematic SVGs (straight sides + armhole markers only — no curved armholes). */

  /** Two-column split with inline SVG hydration (same host as sleeveless sts-rows diagrams). */
  function wrapDropShoulderPieceSplit(innerHtml, diagramSrc, diagramAlt, postSplitHtml, diagramOpts) {
    const src = escapeHtml(diagramSrc);
    const alt = escapeHtml(diagramAlt);
    const post = postSplitHtml
      ? `<div class="sleeveless-piece-neckline-fullwidth">${postSplitHtml}</div>`
      : "";
    const half = diagramOpts?.cardiganHalfSide;
    const halfAttr =
      half === "left" || half === "right" ? ` data-sleeveless-cardigan-half="${half}"` : "";
    const piece = diagramOpts?.diagramPiece;
    const pieceAttr =
      piece === "back" || piece === "front" || piece === "sleeve"
        ? ` data-sleeveless-diagram-piece="${piece}"`
        : "";
    const backModeToggle = diagramOpts?.backDiagramModeToggle === true;
    const frontModeToggle = diagramOpts?.frontDiagramModeToggle === true;
    const garmentModeToggle = backModeToggle || frontModeToggle;
    const backDiagramAttrs = backModeToggle
      ? ' data-sleeveless-back-diagram data-sleeveless-back-diagram-mode="sts-rows"'
      : "";
    const frontDiagramAttrs = frontModeToggle
      ? ' data-sleeveless-front-diagram data-sleeveless-front-diagram-mode="sts-rows"'
      : "";
    const sleeveModeToggle = diagramOpts?.sleeveDiagramModeToggle === true;
    const sleeveDiagramAttrs = sleeveModeToggle
      ? ' data-sleeveless-sleeve-diagram data-sleeveless-sleeve-diagram-mode="sts-rows"'
      : "";
    const diagramModeAttrs = `${backDiagramAttrs}${frontDiagramAttrs}${sleeveDiagramAttrs}`;
    // Suppress Stitches & Rows / Shaping Notation tabs when notation lives in Visual Guides.
    const showModeToggle = diagramOpts?.showModeToggle !== false;
    const hasGarmentToggleUi = (garmentModeToggle || sleeveModeToggle) && showModeToggle;
    const modeToggleGroupLabel = backModeToggle
      ? "Back diagram view"
      : frontModeToggle
        ? "Front diagram view"
        : "Sleeve diagram view";
    const modeBtnAttr = backModeToggle
      ? "data-sleeveless-back-diagram-mode-btn"
      : frontModeToggle
        ? "data-sleeveless-front-diagram-mode-btn"
        : "data-sleeveless-sleeve-diagram-mode-btn";
    const diagramTabsIdPrefix = backModeToggle
      ? "sleeveless-back-diagram"
      : frontModeToggle
        ? "sleeveless-front-diagram"
        : "sleeveless-sleeve-diagram";
    const shapingNotationHelpHtml = hasGarmentToggleUi && garmentModeToggle
      ? buildShapingNotationChartHelpHtml(
          escapeGlossaryPlaceholderAttr,
          escapeGlossaryPlaceholderText,
        )
      : "";
    const diagramTriggerHtml = `<button type="button" class="sleeveless-piece-split__diagram-trigger" data-sleeveless-diagram-trigger aria-label="Open larger diagram: ${alt}">
        <div class="sleeveless-piece-split__diagram-svg" data-sleeveless-diagram data-src="${src}" data-alt="${alt}"${halfAttr}${pieceAttr}${diagramModeAttrs}>
          <p class="sleeveless-pattern-boot-msg">Loading diagram…</p>
        </div>
      </button>`;
    const diagramEnlargeBtnHtml = hasGarmentToggleUi
      ? `<button type="button" class="sleeveless-piece-split__diagram-enlarge-btn no-print" data-sleeveless-diagram-enlarge aria-label="Enlarge diagram">
        <i class="fa-solid fa-magnifying-glass" aria-hidden="true"></i>
      </button>`
      : "";
    const diagramCardHtml = `<div class="sleeveless-piece-split__diagram-card">
        ${diagramEnlargeBtnHtml}
        ${diagramTriggerHtml}
      </div>`;
    const diagramAsideInner = hasGarmentToggleUi
      ? buildGarmentFinishedDiagramTabsHtml({
          idPrefix: diagramTabsIdPrefix,
          tablistLabel: modeToggleGroupLabel,
          modeBtnAttr,
          panelHtml: `${shapingNotationHelpHtml}${diagramCardHtml}`,
        })
      : diagramCardHtml;
    return `<div class="sleeveless-piece-layout">
  <div class="pattern-layout pattern-layout--garment-columns sleeveless-piece-split">
  <div class="pattern-layout__content sleeveless-piece-split__text">${innerHtml}</div>
  <aside class="pattern-layout__sidebar sleeveless-piece-split__diagram" aria-label="Garment diagram">
    <div class="sleeveless-piece-split__diagram-inner${hasGarmentToggleUi ? " sleeveless-piece-split__diagram-inner--back-panel" : ""}">
      ${diagramAsideInner}
    </div>
  </aside>
</div>${post}
</div>`;
  }

  /** @type {{ result: import("../lib/patterns/sleevelessPatternOutput").SleevelessBackPatternResult; unit: string; hydrateGeneration: number; sleeveDirection: DropShoulderSleeveDirection } | null} */
  let dropShoulderSleeveDiagramHydrateContext = null;
  let setInSleeveDiagramHydrateContext = null;

  /** @type {{ result: import("../lib/patterns/sleevelessPatternOutput").SleevelessBackPatternResult; unit: string; diagramPatternData: unknown; generatorPatternData: unknown; hydrateGeneration: number } | null} */
  let dropShoulderBodyDiagramHydrateContext = null;

  const DROP_SHOULDER_BACK_DIAGRAM_STS_ROWS_ALT = "Drop shoulder back schematic";
  const DROP_SHOULDER_BACK_DIAGRAM_NOTATION_ALT = "Drop shoulder back shaping notation diagram";
  const DROP_SHOULDER_FRONT_DIAGRAM_STS_ROWS_ALT = "Drop shoulder front schematic";
  const DROP_SHOULDER_FRONT_DIAGRAM_NOTATION_ALT = "Drop shoulder front shaping notation diagram";
  const DROP_SHOULDER_CARDIGAN_FRONT_DIAGRAM_STS_ROWS_ALT = "Drop shoulder cardigan front schematic";

  function dropShoulderBackDiagramAltForMode(mode) {
    return mode === "shaping-notation"
      ? DROP_SHOULDER_BACK_DIAGRAM_NOTATION_ALT
      : DROP_SHOULDER_BACK_DIAGRAM_STS_ROWS_ALT;
  }

  function dropShoulderFrontDiagramAltForMode(mode, isCardigan) {
    return mode === "shaping-notation"
      ? DROP_SHOULDER_FRONT_DIAGRAM_NOTATION_ALT
      : isCardigan
        ? DROP_SHOULDER_CARDIGAN_FRONT_DIAGRAM_STS_ROWS_ALT
        : DROP_SHOULDER_FRONT_DIAGRAM_STS_ROWS_ALT;
  }

  function updateDropShoulderBackDiagramModeUi(root, mode) {
    if (!root) return;
    const backSection = root.querySelector("#sg-back");
    if (!backSection) return;
    backSection.querySelectorAll("[data-sleeveless-back-diagram-mode-btn]").forEach((btn) => {
      if (!(btn instanceof HTMLButtonElement)) return;
      const btnMode = btn.getAttribute("data-sleeveless-back-diagram-mode-btn");
      const active = btnMode === mode;
      btn.classList.toggle("is-active", active);
      btn.classList.toggle("is-selected", active);
      btn.setAttribute("aria-selected", active ? "true" : "false");
      btn.tabIndex = active ? 0 : -1;
    });
    syncGarmentDiagramTabSelection(backSection, mode);
    const trigger = backSection.querySelector("[data-sleeveless-diagram-trigger]");
    if (trigger instanceof HTMLElement) {
      trigger.setAttribute("aria-label", `Open larger diagram: ${dropShoulderBackDiagramAltForMode(mode)}`);
    }
    updateShapingNotationHelpVisibility(backSection, mode);
  }

  function updateDropShoulderFrontDiagramModeUi(root, mode, isCardigan) {
    if (!root) return;
    const frontSection = root.querySelector("#sg-front");
    if (!frontSection) return;
    frontSection.querySelectorAll("[data-sleeveless-front-diagram-mode-btn]").forEach((btn) => {
      if (!(btn instanceof HTMLButtonElement)) return;
      const btnMode = btn.getAttribute("data-sleeveless-front-diagram-mode-btn");
      const active = btnMode === mode;
      btn.classList.toggle("is-active", active);
      btn.classList.toggle("is-selected", active);
      btn.setAttribute("aria-selected", active ? "true" : "false");
      btn.tabIndex = active ? 0 : -1;
    });
    syncGarmentDiagramTabSelection(frontSection, mode);
    const trigger = frontSection.querySelector("[data-sleeveless-diagram-trigger]");
    if (trigger instanceof HTMLElement) {
      trigger.setAttribute(
        "aria-label",
        `Open larger diagram: ${dropShoulderFrontDiagramAltForMode(mode, isCardigan)}`,
      );
    }
    updateShapingNotationHelpVisibility(frontSection, mode);
  }

  async function inlineDropShoulderBackNotationSvg(
    hostEl,
    result,
    unit,
    patternData,
    hydrateGeneration,
    generatorPatternData,
  ) {
    if (!(hostEl instanceof HTMLElement)) return;
    const hydrateGen =
      hydrateGeneration === undefined || hydrateGeneration === null
        ? null
        : String(hydrateGeneration);
    if (hydrateGen) hostEl.dataset.sleevelessHydrateGen = hydrateGen;

    const diagramUnit = unit === "cm" ? "cm" : "in";
    const generatedSvg = tryBuildLiveDropShoulderBackNotationSvg(
      result,
      patternData,
      generatorPatternData,
      diagramUnit,
    );
    if (
      generatedSvg &&
      mountDropShoulderStsRowsSvgMarkup(
        hostEl,
        generatedSvg,
        hydrateGen,
        DROP_SHOULDER_BACK_DIAGRAM_NOTATION_ALT,
      )
    ) {
      return;
    }

    try {
      const backDiagram = resolveDropShoulderBackDiagramSvg("shaping-notation", patternData);
      reportDropShoulderDiagramFallback(backDiagram, "back shaping notation");
      const notationSrc = backDiagram.src;
      const res = await fetch(notationSrc, {
        credentials: "same-origin",
        ...(import.meta.env.DEV ? { cache: "no-store" } : {}),
      });
      if (!res.ok) throw new Error(`Failed to load SVG: ${notationSrc} (${res.status})`);
      const jpReplacements = withDropShoulderShoulderMeasurementReplacements(
        buildDropShoulderBackJapaneseNotationReplacements(
          result,
          patternData,
          generatorPatternData,
        ),
        result,
        unit,
        {
          patternData,
          measurementPiece: "back",
        },
      );
      const svgText = applyJapaneseNotationSvgReplacements(await res.text(), jpReplacements);

      const parser = new DOMParser();
      let doc = parser.parseFromString(svgText, "image/svg+xml");
      let svg = doc.documentElement;
      if (!svg || svg.nodeName.toLowerCase() !== "svg" || doc.querySelector("parsererror")) {
        doc = parser.parseFromString(svgText, "text/xml");
        svg = doc.documentElement;
      }
      if (!svg || svg.nodeName.toLowerCase() !== "svg") {
        const pe = doc.querySelector("parsererror");
        throw new Error(pe ? pe.textContent || "SVG parse error" : "SVG parse error");
      }

      svg.setAttribute("role", "img");
      svg.setAttribute("aria-label", DROP_SHOULDER_BACK_DIAGRAM_NOTATION_ALT);
      svg.classList.add("sleeveless-piece-split__diagram-inline");

      if (hydrateGen && hostEl.dataset.sleevelessHydrateGen !== hydrateGen) return;
      hostEl.innerHTML = svg.outerHTML;
    } catch (err) {
      console.warn("[sleeveless] Drop shoulder back shaping notation diagram failed:", err);
      if (hydrateGen && hostEl.dataset.sleevelessHydrateGen !== hydrateGen) return;
      hostEl.innerHTML = `<p class="sleeveless-pattern-boot-msg">Diagram unavailable.</p>`;
    }
  }

  async function inlineDropShoulderFrontNotationSvg(
    hostEl,
    result,
    unit,
    patternData,
    hydrateGeneration,
    generatorPatternData,
  ) {
    if (!(hostEl instanceof HTMLElement)) return;
    const hydrateGen =
      hydrateGeneration === undefined || hydrateGeneration === null
        ? null
        : String(hydrateGeneration);
    if (hydrateGen) hostEl.dataset.sleevelessHydrateGen = hydrateGen;

    const diagramUnit = unit === "cm" ? "cm" : "in";
    const generatedSvg = tryBuildLiveDropShoulderFrontNotationSvg(
      result,
      patternData,
      generatorPatternData,
      diagramUnit,
    );
    if (
      generatedSvg &&
      mountDropShoulderStsRowsSvgMarkup(
        hostEl,
        generatedSvg,
        hydrateGen,
        DROP_SHOULDER_FRONT_DIAGRAM_NOTATION_ALT,
      )
    ) {
      return;
    }

    try {
      const frontDiagram = resolveDropShoulderFrontDiagramSvg("shaping-notation", patternData);
      reportDropShoulderDiagramFallback(frontDiagram, "front shaping notation");
      const notationSrc = frontDiagram.src;
      const res = await fetch(notationSrc, {
        credentials: "same-origin",
        ...(import.meta.env.DEV ? { cache: "no-store" } : {}),
      });
      if (!res.ok) throw new Error(`Failed to load SVG: ${notationSrc} (${res.status})`);
      const dsHalf = hostEl.dataset.sleevelessCardiganHalf || "";
      const cardiganHalfSide =
        dsHalf === "left" || dsHalf === "right"
          ? dsHalf
          : isSleevelessCardiganGarmentStyle(patternData)
            ? "left"
            : undefined;
      const jpReplacements = withDropShoulderShoulderMeasurementReplacements(
        buildDropShoulderFrontJapaneseNotationReplacements(
          result,
          patternData,
          generatorPatternData,
        ),
        result,
        unit,
        {
          patternData,
          measurementPiece: "front",
          cardiganHalfSide,
        },
      );
      const svgText = applyJapaneseNotationSvgReplacements(await res.text(), jpReplacements);

      const parser = new DOMParser();
      let doc = parser.parseFromString(svgText, "image/svg+xml");
      let svg = doc.documentElement;
      if (!svg || svg.nodeName.toLowerCase() !== "svg" || doc.querySelector("parsererror")) {
        doc = parser.parseFromString(svgText, "text/xml");
        svg = doc.documentElement;
      }
      if (!svg || svg.nodeName.toLowerCase() !== "svg") {
        const pe = doc.querySelector("parsererror");
        throw new Error(pe ? pe.textContent || "SVG parse error" : "SVG parse error");
      }

      svg.setAttribute("role", "img");
      svg.setAttribute("aria-label", DROP_SHOULDER_FRONT_DIAGRAM_NOTATION_ALT);
      svg.classList.add("sleeveless-piece-split__diagram-inline");

      if (hydrateGen && hostEl.dataset.sleevelessHydrateGen !== hydrateGen) return;
      hostEl.innerHTML = svg.outerHTML;
    } catch (err) {
      console.warn("[sleeveless] Drop shoulder front shaping notation diagram failed:", err);
      if (hydrateGen && hostEl.dataset.sleevelessHydrateGen !== hydrateGen) return;
      hostEl.innerHTML = `<p class="sleeveless-pattern-boot-msg">Diagram unavailable.</p>`;
    }
  }

  /**
   * Mount generated Drop Shoulder SVG. Returns false on parse failure so the caller
   * can keep the Illustrator fallback — never throw out of pattern render.
   */
  function mountDropShoulderStsRowsSvgMarkup(hostEl, svgText, hydrateGen, ariaLabel) {
    try {
      const parser = new DOMParser();
      let doc = parser.parseFromString(svgText, "image/svg+xml");
      let svg = doc.documentElement;
      if (!svg || svg.nodeName.toLowerCase() !== "svg" || doc.querySelector("parsererror")) {
        doc = parser.parseFromString(svgText, "text/xml");
        svg = doc.documentElement;
      }
      if (!svg || svg.nodeName.toLowerCase() !== "svg") {
        return false;
      }

      svg.setAttribute("role", "img");
      svg.setAttribute("aria-label", ariaLabel);
      svg.classList.add("sleeveless-piece-split__diagram-inline");

      if (hydrateGen && hostEl.dataset.sleevelessHydrateGen !== hydrateGen) return true;
      hostEl.innerHTML = svg.outerHTML;
      return true;
    } catch (err) {
      console.warn("[sleeveless] Drop shoulder generated diagram parse failed:", err);
      return false;
    }
  }

  async function hydrateDropShoulderBackDiagram(
    el,
    mode,
    result,
    unit,
    patternData,
    hydrateGeneration,
    generatorPatternData,
  ) {
    if (!(el instanceof HTMLElement)) return;
    const backDiagram = resolveDropShoulderBackDiagramSvg(mode, patternData);
    reportDropShoulderDiagramFallback(backDiagram, `back ${mode}`);
    el.dataset.src = backDiagram.src;
    if (mode === "shaping-notation") {
      await inlineDropShoulderBackNotationSvg(
        el,
        result,
        unit,
        patternData,
        hydrateGeneration,
        generatorPatternData,
      );
      return;
    }
    const hydrateGen =
      hydrateGeneration === undefined || hydrateGeneration === null
        ? null
        : String(hydrateGeneration);
    if (hydrateGen) el.dataset.sleevelessHydrateGen = hydrateGen;
    const diagramUnit = unit === "cm" ? "cm" : "in";
    const generatedSvg = tryBuildLiveDropShoulderBackStsRowsDiagramSvg(
      result,
      patternData,
      diagramUnit,
    );
    if (
      generatedSvg &&
      mountDropShoulderStsRowsSvgMarkup(
        el,
        generatedSvg,
        hydrateGen,
        DROP_SHOULDER_BACK_DIAGRAM_STS_ROWS_ALT,
      )
    ) {
      return;
    }
    const replacements = buildDropShoulderBodyDiagramReplacements(result, unit, {
      patternData,
      measurementPiece: "back",
    });
    await inlineSvgWithReplacements(
      el,
      backDiagram.src,
      DROP_SHOULDER_BACK_DIAGRAM_STS_ROWS_ALT,
      replacements,
      hydrateGeneration,
      undefined,
    );
  }

  async function hydrateDropShoulderFrontDiagram(
    el,
    mode,
    result,
    unit,
    patternData,
    hydrateGeneration,
    isCardigan,
    generatorPatternData,
  ) {
    if (!(el instanceof HTMLElement)) return;
    const frontDiagram = resolveDropShoulderFrontDiagramSvg(mode, patternData);
    reportDropShoulderDiagramFallback(frontDiagram, `front ${mode}`);
    el.dataset.src = frontDiagram.src;
    if (mode === "shaping-notation") {
      await inlineDropShoulderFrontNotationSvg(
        el,
        result,
        unit,
        patternData,
        hydrateGeneration,
        generatorPatternData,
      );
      return;
    }
    const hydrateGen =
      hydrateGeneration === undefined || hydrateGeneration === null
        ? null
        : String(hydrateGeneration);
    if (hydrateGen) el.dataset.sleevelessHydrateGen = hydrateGen;
    const diagramUnit = unit === "cm" ? "cm" : "in";
    const generatedSvg = tryBuildLiveDropShoulderFrontStsRowsDiagramSvg(
      result,
      patternData,
      diagramUnit,
    );
    if (
      generatedSvg &&
      mountDropShoulderStsRowsSvgMarkup(
        el,
        generatedSvg,
        hydrateGen,
        dropShoulderFrontDiagramAltForMode("sts-rows", isCardigan),
      )
    ) {
      return;
    }
    const dsHalf = el.dataset.sleevelessCardiganHalf || "";
    const cardiganHalfSide =
      dsHalf === "left" || dsHalf === "right"
        ? dsHalf
        : isCardigan
          ? "left"
          : undefined;
    const replacements = buildDropShoulderBodyDiagramReplacements(result, unit, {
      patternData,
      measurementPiece: "front",
      cardiganHalfSide,
    });
    await inlineSvgWithReplacements(
      el,
      resolveDropShoulderFrontDiagramSrc("sts-rows", patternData),
      dropShoulderFrontDiagramAltForMode("sts-rows", isCardigan),
      replacements,
      hydrateGeneration,
      undefined,
    );
  }

  function bindDropShoulderBodyDiagramMode(root) {
    if (!root || root.dataset.dropShoulderBodyDiagramModeBound === "true") return;
    root.dataset.dropShoulderBodyDiagramModeBound = "true";
    root.addEventListener("click", (e) => {
      const target = e.target;
      if (!(target instanceof Element)) return;
      const backBtn = target.closest("[data-sleeveless-back-diagram-mode-btn]");
      if (backBtn instanceof HTMLButtonElement) {
        const mode = backBtn.getAttribute("data-sleeveless-back-diagram-mode-btn");
        if (mode !== "sts-rows" && mode !== "shaping-notation") return;
        const backHost = root.querySelector("[data-sleeveless-back-diagram]");
        if (!(backHost instanceof HTMLElement)) return;
        if (backHost.dataset.sleevelessBackDiagramMode === mode) return;
        const ctx = dropShoulderBodyDiagramHydrateContext;
        if (!ctx || ctx.hydrateGeneration !== sleevelessRenderMountSeq) return;
        backHost.dataset.sleevelessBackDiagramMode = mode;
        backHost.innerHTML = '<p class="sleeveless-pattern-boot-msg">Loading diagram…</p>';
        updateDropShoulderBackDiagramModeUi(root, mode);
        void hydrateDropShoulderBackDiagram(
          backHost,
          mode,
          ctx.result,
          ctx.unit,
          ctx.diagramPatternData,
          sleevelessRenderMountSeq,
          ctx.generatorPatternData,
        );
        return;
      }
      const frontBtn = target.closest("[data-sleeveless-front-diagram-mode-btn]");
      if (frontBtn instanceof HTMLButtonElement) {
        const mode = frontBtn.getAttribute("data-sleeveless-front-diagram-mode-btn");
        if (mode !== "sts-rows" && mode !== "shaping-notation") return;
        const frontHost = root.querySelector("[data-sleeveless-front-diagram]");
        if (!(frontHost instanceof HTMLElement)) return;
        if (frontHost.dataset.sleevelessFrontDiagramMode === mode) return;
        const ctx = dropShoulderBodyDiagramHydrateContext;
        if (!ctx || ctx.hydrateGeneration !== sleevelessRenderMountSeq) return;
        const isCardigan = String(section(ctx.diagramPatternData?.style).frontStyle || "") === "open";
        frontHost.dataset.sleevelessFrontDiagramMode = mode;
        frontHost.innerHTML = '<p class="sleeveless-pattern-boot-msg">Loading diagram…</p>';
        updateDropShoulderFrontDiagramModeUi(root, mode, isCardigan);
        void hydrateDropShoulderFrontDiagram(
          frontHost,
          mode,
          ctx.result,
          ctx.unit,
          ctx.diagramPatternData,
          sleevelessRenderMountSeq,
          isCardigan,
          ctx.generatorPatternData,
        );
      }
    });
  }

  const DROP_SHOULDER_SLEEVE_DIAGRAM_STS_ROWS_ALT = "Drop shoulder sleeve schematic";
  const DROP_SHOULDER_SLEEVE_DIAGRAM_NOTATION_ALT = "Drop shoulder sleeve shaping notation diagram";

  function dropShoulderSleeveDiagramAltForMode(mode) {
    return mode === "shaping-notation"
      ? DROP_SHOULDER_SLEEVE_DIAGRAM_NOTATION_ALT
      : DROP_SHOULDER_SLEEVE_DIAGRAM_STS_ROWS_ALT;
  }

  function updateDropShoulderSleeveDiagramModeUi(root, mode) {
    if (!root) return;
    const sleeveSection = root.querySelector("#sg-sleeve");
    if (!sleeveSection) return;
    sleeveSection.querySelectorAll("[data-sleeveless-sleeve-diagram-mode-btn]").forEach((btn) => {
      if (!(btn instanceof HTMLButtonElement)) return;
      const btnMode = btn.getAttribute("data-sleeveless-sleeve-diagram-mode-btn");
      const active = btnMode === mode;
      btn.classList.toggle("is-active", active);
      btn.classList.toggle("is-selected", active);
      btn.setAttribute("aria-selected", active ? "true" : "false");
      btn.tabIndex = active ? 0 : -1;
    });
    syncGarmentDiagramTabSelection(sleeveSection, mode);
    const trigger = sleeveSection.querySelector("[data-sleeveless-diagram-trigger]");
    if (trigger instanceof HTMLElement) {
      trigger.setAttribute("aria-label", `Open larger diagram: ${dropShoulderSleeveDiagramAltForMode(mode)}`);
    }
  }

  function renderDropShoulderSleeveConstructionToggleHtml(direction) {
    const cuffUpActive = direction !== "top-down";
    const constructionTipHtml = patternTipWrapperHtml({
      tipHtml: dropShoulderSleeveConstructionChoiceQuickTipInnerHtml(),
      tipHtmlIsFull: true,
      tipPresentation: "quick-tip",
      tipId: DROP_SHOULDER_SLEEVE_CONSTRUCTION_CHOICE_TIP_ID,
    });
    return `<div class="drop-shoulder-sleeve-construction-wrap no-print">
      <div class="drop-shoulder-sleeve-construction" role="group" aria-label="Sleeve construction">
        <span class="drop-shoulder-sleeve-construction__label">Sleeve construction</span>
        <div class="sleeveless-back-diagram-mode drop-shoulder-sleeve-construction__options">
          <button type="button" class="sleeveless-back-diagram-mode__btn${cuffUpActive ? " is-active" : ""}" data-drop-shoulder-sleeve-construction="cuff-up" aria-pressed="${cuffUpActive ? "true" : "false"}">Bottom-up</button>
          <button type="button" class="sleeveless-back-diagram-mode__btn${!cuffUpActive ? " is-active" : ""}" data-drop-shoulder-sleeve-construction="top-down" aria-pressed="${!cuffUpActive ? "true" : "false"}">Top-down</button>
        </div>
      </div>
      ${constructionTipHtml}
    </div>`;
  }

  function updateDropShoulderSleeveConstructionUi(root, direction) {
    if (!root) return;
    const sleeveSection = root.querySelector("#sg-sleeve");
    if (!sleeveSection) return;
    sleeveSection.querySelectorAll("[data-drop-shoulder-sleeve-construction]").forEach((btn) => {
      if (!(btn instanceof HTMLButtonElement)) return;
      const btnDir = btn.getAttribute("data-drop-shoulder-sleeve-construction");
      const active = btnDir === direction;
      btn.classList.toggle("is-active", active);
      btn.setAttribute("aria-pressed", active ? "true" : "false");
    });
  }

  function bindDropShoulderSleeveConstructionToggle(root) {
    if (!root || root.dataset.dropShoulderSleeveConstructionBound === "true") return;
    root.dataset.dropShoulderSleeveConstructionBound = "true";
    root.addEventListener("click", (e) => {
      const target = e.target;
      if (!(target instanceof Element)) return;
      const btn = target.closest("[data-drop-shoulder-sleeve-construction]");
      if (!(btn instanceof HTMLButtonElement)) return;
      const raw = btn.getAttribute("data-drop-shoulder-sleeve-construction");
      const direction = raw === "top-down" ? "top-down" : "cuff-up";
      const patternId = String(getCurrentPattern().id || "").trim();
      const current = readDropShoulderSleeveConstruction(patternId);
      if (current === direction) return;
      writeDropShoulderSleeveConstruction(patternId, direction);
      updateDropShoulderSleeveConstructionUi(root, direction);
      void refreshPatternTabContent();
    });
  }

  async function inlineDropShoulderSleeveNotationSvg(hostEl, result, hydrateGeneration, sleeveDirection, unit) {
    if (!(hostEl instanceof HTMLElement)) return;
    const hydrateGen =
      hydrateGeneration === undefined || hydrateGeneration === null
        ? null
        : String(hydrateGeneration);
    if (hydrateGen) hostEl.dataset.sleevelessHydrateGen = hydrateGen;

    const diagramUnit = unit === "cm" ? "cm" : "in";
    const generatedSvg = tryBuildLiveDropShoulderSleeveNotationSvg(
      result,
      sleeveDirection,
      diagramUnit,
    );
    if (
      generatedSvg &&
      mountDropShoulderStsRowsSvgMarkup(
        hostEl,
        generatedSvg,
        hydrateGen,
        DROP_SHOULDER_SLEEVE_DIAGRAM_NOTATION_ALT,
      )
    ) {
      return;
    }

    try {
      const notationSrc = resolveDropShoulderSleeveNotationSvgSrc(sleeveDirection);
      const res = await fetch(notationSrc, {
        credentials: "same-origin",
        ...(import.meta.env.DEV ? { cache: "no-store" } : {}),
      });
      if (!res.ok) {
        if (notationSrc === DROP_SHOULDER_SLEEVE_NOTATION_TOP_DOWN_SRC) {
          if (hydrateGen && hostEl.dataset.sleevelessHydrateGen !== hydrateGen) return;
          hostEl.innerHTML =
            '<p class="sleeveless-pattern-boot-msg">Top-down sleeve shaping notation diagram is not available yet.</p>';
          return;
        }
        throw new Error(`Failed to load SVG: ${notationSrc} (${res.status})`);
      }
      const jpReplacements = buildDropShoulderSleeveJapaneseNotationReplacements(result, sleeveDirection);
      const svgText = applyJapaneseNotationSvgReplacements(await res.text(), jpReplacements);

      const parser = new DOMParser();
      let doc = parser.parseFromString(svgText, "image/svg+xml");
      let svg = doc.documentElement;
      if (!svg || svg.nodeName.toLowerCase() !== "svg" || doc.querySelector("parsererror")) {
        doc = parser.parseFromString(svgText, "text/xml");
        svg = doc.documentElement;
      }
      if (!svg || svg.nodeName.toLowerCase() !== "svg") {
        const pe = doc.querySelector("parsererror");
        throw new Error(pe ? pe.textContent || "SVG parse error" : "SVG parse error");
      }

      svg.setAttribute("role", "img");
      svg.setAttribute("aria-label", DROP_SHOULDER_SLEEVE_DIAGRAM_NOTATION_ALT);
      svg.classList.add("sleeveless-piece-split__diagram-inline");

      if (hydrateGen && hostEl.dataset.sleevelessHydrateGen !== hydrateGen) return;
      hostEl.innerHTML = svg.outerHTML;
    } catch (err) {
      console.warn("[sleeveless] Drop shoulder sleeve shaping notation diagram failed:", err);
      if (hydrateGen && hostEl.dataset.sleevelessHydrateGen !== hydrateGen) return;
      hostEl.innerHTML = `<p class="sleeveless-pattern-boot-msg">Diagram unavailable.</p>`;
    }
  }

  async function hydrateDropShoulderSleeveDiagram(
    el,
    mode,
    result,
    unit,
    hydrateGeneration,
    sleeveDirection,
  ) {
    if (!(el instanceof HTMLElement)) return;
    const measurementSrc = resolveDropShoulderSleeveMeasurementSvgSrc(sleeveDirection);
    el.dataset.src =
      mode === "shaping-notation"
        ? resolveDropShoulderSleeveNotationSvgSrc(sleeveDirection)
        : measurementSrc;
    if (mode === "shaping-notation") {
      await inlineDropShoulderSleeveNotationSvg(el, result, hydrateGeneration, sleeveDirection, unit);
      return;
    }
    const hydrateGen =
      hydrateGeneration === undefined || hydrateGeneration === null
        ? null
        : String(hydrateGeneration);
    if (hydrateGen) el.dataset.sleevelessHydrateGen = hydrateGen;
    const diagramUnit = unit === "cm" ? "cm" : "in";
    const generatedSvg = tryBuildLiveDropShoulderSleeveStsRowsDiagramSvg(
      result,
      sleeveDirection,
      diagramUnit,
    );
    if (
      generatedSvg &&
      mountDropShoulderStsRowsSvgMarkup(
        el,
        generatedSvg,
        hydrateGen,
        DROP_SHOULDER_SLEEVE_DIAGRAM_STS_ROWS_ALT,
      )
    ) {
      return;
    }
    const replacements = buildDropShoulderSleeveDiagramReplacements(result, unit, sleeveDirection);
    await inlineSvgWithReplacements(
      el,
      measurementSrc,
      DROP_SHOULDER_SLEEVE_DIAGRAM_STS_ROWS_ALT,
      replacements,
      hydrateGeneration,
      undefined,
    );
  }

  function bindDropShoulderSleeveDiagramMode(root) {
    if (!root || root.dataset.dropShoulderSleeveDiagramModeBound === "true") return;
    root.dataset.dropShoulderSleeveDiagramModeBound = "true";
    root.addEventListener("click", (e) => {
      const target = e.target;
      if (!(target instanceof Element)) return;
      const btn = target.closest("[data-sleeveless-sleeve-diagram-mode-btn]");
      if (!(btn instanceof HTMLButtonElement)) return;
      const mode = btn.getAttribute("data-sleeveless-sleeve-diagram-mode-btn");
      if (mode !== "sts-rows" && mode !== "shaping-notation") return;
      const sleeveHost = root.querySelector("[data-sleeveless-sleeve-diagram]");
      if (!(sleeveHost instanceof HTMLElement)) return;
      if (sleeveHost.dataset.sleevelessSleeveDiagramMode === mode) return;
      const ctx = dropShoulderSleeveDiagramHydrateContext;
      if (!ctx || ctx.hydrateGeneration !== sleevelessRenderMountSeq) return;
      sleeveHost.dataset.sleevelessSleeveDiagramMode = mode;
      sleeveHost.innerHTML = '<p class="sleeveless-pattern-boot-msg">Loading diagram…</p>';
      updateDropShoulderSleeveDiagramModeUi(root, mode);
      void hydrateDropShoulderSleeveDiagram(
        sleeveHost,
        mode,
        ctx.result,
        ctx.unit,
        sleevelessRenderMountSeq,
        ctx.sleeveDirection,
      );
    });
  }

  async function hydrateDropShoulderDiagrams(
    root,
    result,
    unit,
    patternMerged,
    generatorPatternData,
    hydrateGeneration,
    sleeveDirection,
  ) {
    if (!root) return;
    const diagramPatternData = buildSleevelessGarmentDiagramPatternData(
      patternMerged,
      generatorPatternData,
    );
    const jobs = [];
    root.querySelectorAll("[data-sleeveless-diagram]").forEach((el) => {
      if (!(el instanceof HTMLElement)) return;
      const src =
        el.getAttribute("data-src") || (typeof el.dataset.src === "string" ? el.dataset.src : "") || "";
      const alt = el.getAttribute("data-alt") || el.dataset.alt || "";
      if (!src) return;

      const pieceAttr = el.dataset.sleevelessDiagramPiece || "";
      const inferredPiece = inferSleevelessDiagramPiece(src, alt);
      const piece =
        pieceAttr === "back" || pieceAttr === "front" || pieceAttr === "sleeve"
          ? pieceAttr
          : inferredPiece;

      if (el.hasAttribute("data-sleeveless-sleeve-diagram")) {
        const mode =
          el.dataset.sleevelessSleeveDiagramMode === "shaping-notation"
            ? "shaping-notation"
            : "sts-rows";
        jobs.push(
          hydrateDropShoulderSleeveDiagram(
            el,
            mode,
            result,
            unit,
            hydrateGeneration,
            sleeveDirection,
          ),
        );
        return;
      }

      const ctx = dropShoulderBodyDiagramHydrateContext;
      if (el.hasAttribute("data-sleeveless-back-diagram") && ctx) {
        const mode =
          el.dataset.sleevelessBackDiagramMode === "shaping-notation"
            ? "shaping-notation"
            : "sts-rows";
        jobs.push(
          hydrateDropShoulderBackDiagram(
            el,
            mode,
            result,
            unit,
            diagramPatternData,
            hydrateGeneration,
            ctx.generatorPatternData,
          ),
        );
        return;
      }
      if (el.hasAttribute("data-sleeveless-front-diagram") && ctx) {
        const mode =
          el.dataset.sleevelessFrontDiagramMode === "shaping-notation"
            ? "shaping-notation"
            : "sts-rows";
        const isCardigan = String(section(generatorPatternData?.style).frontStyle || "") === "open";
        jobs.push(
          hydrateDropShoulderFrontDiagram(
            el,
            mode,
            result,
            unit,
            diagramPatternData,
            hydrateGeneration,
            isCardigan,
            generatorPatternData,
          ),
        );
        return;
      }

      let replacements;
      if (piece === "sleeve") {
        replacements = buildDropShoulderSleeveDiagramReplacements(
          result,
          unit,
          sleeveDirection,
        );
      } else {
        const dsHalf = el.dataset.sleevelessCardiganHalf || "";
        const cardiganHalfSide =
          dsHalf === "left" || dsHalf === "right"
            ? dsHalf
            : piece === "front" && isSleevelessCardiganGarmentStyle(diagramPatternData)
              ? "left"
              : undefined;
        const measurementPiece = piece === "back" || piece === "front" ? piece : "shared";
        replacements = buildSleevelessDiagramReplacements(result, unit, {
          piece: measurementPiece,
          patternData: diagramPatternData,
          cardiganHalfSide,
        });
      }

      jobs.push(
        inlineSvgWithReplacements(el, src, alt, replacements, hydrateGeneration, undefined),
      );
    });
    await Promise.all(jobs);
  }

  /**
   * Drop-shoulder layout: Back / Front / Sleeve pieces each in a two-column split with the
   * drop-shoulder schematic SVGs. Front neckline shaping uses a row-by-row chart when live
   * neck/shoulder inputs are available. Back keeps prose instructions (no checklist chart) but
   * still gets a Shaping Map from the back neckline timeline when round-neck inputs exist
   * (straight shoulders — no shoulder shaping — do not suppress the map).
   */
  async function renderDropShoulderMount(
    patternMerged,
    result,
    unit,
    generatorPatternData,
    sleeveDirection,
  ) {
    const mount = document.querySelector("[data-sleeveless-mount]");
    if (!mount) return;
    if (tryExpressNeedleFailSafeBlock(result, patternMerged, generatorPatternData)) return;

    const renderSeq = ++sleevelessRenderMountSeq;
    const patternIntroSentence = buildPatternIntroSentence(patternMerged, generatorPatternData);
    const isCardigan = String(section(generatorPatternData?.style).frontStyle || "") === "open";
    const bodyNotationSupported = isDropShoulderBodyJapaneseNotationSupported(result);
    const dropShoulderDiagramPatternData = buildSleevelessGarmentDiagramPatternData(
      patternMerged,
      generatorPatternData,
    );
    // Use generatorPatternData for map gates — NOT dropShoulderDiagramPatternData.
    // Diagram rebuild can re-resolve a stale wizard/express V-neck and null the back map while
    // the front map (gated on gen neckline) still renders.
    const { backShapingMapData, frontShapingMapData } = buildDropShoulderMountShapingMapData(
      result,
      generatorPatternData,
      { isCardigan },
    );
    const frontIsRoundNeck = !!frontShapingMapData;

    /** @param {"back" | "front" | "sleeve"} piece */
    const dropShoulderVisualGuidesOpts = (piece, extras = {}) => {
      if (piece === "sleeve") return undefined;
      if (!bodyNotationSupported) return undefined;
      return {
        enabled: true,
        piece,
        notationSupported: false,
        construction: "drop-shoulder",
        patternData: dropShoulderDiagramPatternData,
        shapingMapData: extras.shapingMapData ?? null,
        frontRoundNeckLayout: extras.frontRoundNeckLayout === true,
      };
    };

    const renderPiece = (rows, pieceId, chartTableMountId, neckChartStartRow, pieceDisplayOpts) =>
      renderSleevelessDisplayHtml(
        rows ?? [],
        chartTableMountId ?? "",
        pieceId,
        patternIntroSentence,
        neckChartStartRow,
        {
          omitPieceBanner: true,
          visualGuides: pieceDisplayOpts?.visualGuides,
        },
      );

    const back = renderPiece(result.displayRows, "back", "", undefined, {
      visualGuides: dropShoulderVisualGuidesOpts("back", {
        shapingMapData: backShapingMapData,
      }),
    });
    const front = renderPiece(
      result.frontDisplayRows,
      "front",
      "sg-neck-shoulder-chart-table-front",
      result?.frontNeckShoulderShapingChart?.rows?.[0]?.row,
      {
        visualGuides: dropShoulderVisualGuidesOpts("front", {
          shapingMapData: frontShapingMapData,
        }),
      },
    );
    const sleeve = renderPiece(result.sleeveDisplayRows, "sleeve", "", undefined, {
      visualGuides: dropShoulderVisualGuidesOpts("sleeve"),
    });

    const frontLabel = "FRONT";
    const frontAlt = isCardigan
      ? DROP_SHOULDER_CARDIGAN_FRONT_DIAGRAM_STS_ROWS_ALT
      : DROP_SHOULDER_FRONT_DIAGRAM_STS_ROWS_ALT;

    const sleeveInner =
      renderDropShoulderSleeveConstructionToggleHtml(sleeveDirection) + sleeve.splitInner;

    dropShoulderBodyDiagramHydrateContext = bodyNotationSupported
      ? {
          result,
          unit,
          diagramPatternData: dropShoulderDiagramPatternData,
          generatorPatternData,
          hydrateGeneration: renderSeq,
        }
      : null;

    const frontDiagramSrc = resolveDropShoulderFrontDiagramSrc(
      "sts-rows",
      dropShoulderDiagramPatternData,
    );
    const backDiagramSrc = resolveDropShoulderBackDiagramSrc(
      "sts-rows",
      dropShoulderDiagramPatternData,
    );
    const backWorkspaceOpts = {
      backDiagramModeToggle: true,
      ...(bodyNotationSupported
        ? {
            enableVisualWorkspace: true,
            shapingSrc: resolveDropShoulderBackDiagramSrc(
              "shaping-notation",
              dropShoulderDiagramPatternData,
            ),
            shapingAlt: DROP_SHOULDER_BACK_DIAGRAM_NOTATION_ALT,
          }
        : {}),
    };
    const frontWorkspaceOpts = {
      frontDiagramModeToggle: true,
      ...(isCardigan ? { cardiganHalfSide: "left" } : {}),
      ...(bodyNotationSupported
        ? {
            enableVisualWorkspace: true,
            shapingSrc: resolveDropShoulderFrontDiagramSrc(
              "shaping-notation",
              dropShoulderDiagramPatternData,
            ),
            shapingAlt: DROP_SHOULDER_FRONT_DIAGRAM_NOTATION_ALT,
          }
        : {}),
    };
    const sleeveWorkspaceOpts = {
      sleeveDiagramModeToggle: true,
      enableVisualWorkspace: true,
      shapingSrc: resolveDropShoulderSleeveNotationSvgSrc(sleeveDirection),
      shapingAlt: DROP_SHOULDER_SLEEVE_DIAGRAM_NOTATION_ALT,
    };

    mount.innerHTML =
      wrapPatternSection(
        "sg-back",
        "BACK",
        wrapSleevelessPieceSplit(
          back.splitInner,
          backDiagramSrc,
          DROP_SHOULDER_BACK_DIAGRAM_STS_ROWS_ALT,
          back.postSplit,
          backWorkspaceOpts,
        ),
        { defaultCollapsed: false, sectionClassName: "pattern-section--garment-piece" },
      ) +
      wrapPatternSection(
        "sg-front",
        frontLabel,
        wrapSleevelessPieceSplit(
          front.splitInner,
          frontDiagramSrc,
          frontAlt,
          front.postSplit,
          frontWorkspaceOpts,
        ),
        { defaultCollapsed: false, sectionClassName: "pattern-section--garment-piece" },
      ) +
      wrapPatternSection(
        "sg-sleeve",
        "SLEEVE",
        wrapSleevelessPieceSplit(
          sleeveInner,
          resolveDropShoulderSleeveMeasurementSvgSrc(sleeveDirection),
          DROP_SHOULDER_SLEEVE_DIAGRAM_STS_ROWS_ALT,
          sleeve.postSplit,
          sleeveWorkspaceOpts,
        ),
        { defaultCollapsed: false, sectionClassName: "pattern-section--garment-piece" },
      ) +
      wrapPatternSection("sg-finishing", "Finishing", buildFinishingHtml(patternMerged, result.debug, sleeveDirection), {
        defaultCollapsed: true,
      });

    await hydrateDropShoulderDiagrams(
      mount,
      result,
      unit,
      patternMerged,
      generatorPatternData,
      renderSeq,
      sleeveDirection,
    );
    if (renderSeq !== sleevelessRenderMountSeq) return;

    // Front chart RC origin matches written instructions / Shaping Notation / map.
    const frontActiveSideRcStart = dropShoulderFrontChartActiveSideRcStart(
      result.frontNeckShoulderShapingChart,
      result?.debug?.frontNecklineStartRC,
      result?.debug?.armholeStartRow,
    );
    const frontChartTableOptions = dropShoulderFrontNeckChartTableOptions(
      frontActiveSideRcStart,
      result.frontNeckShoulderShapingChart,
    );
    const frontChartTableHost = mount.querySelector("#sg-neck-shoulder-chart-table-front");
    if (frontChartTableHost && result.frontNeckShoulderChartUsesLiveRows) {
      frontChartTableHost.innerHTML = renderNeckShoulderShapingChartTableOnlyHtml(
        result.frontNeckShoulderShapingChart,
        "ns-shaping-chart-front",
        undefined,
        frontChartTableOptions,
      );
    }

    window.kbmNeckShoulderChartPrintContext = {
      front: {
        chart: result.frontNeckShoulderShapingChart,
        idPrefix: "ns-shaping-chart-front",
        introHtml: "",
        options: frontChartTableOptions,
      },
    };

    dropShoulderSleeveDiagramHydrateContext = {
      result,
      unit,
      hydrateGeneration: renderSeq,
      sleeveDirection,
    };

    await hydrateVisualGuidesNotationHosts(mount, {
      result,
      unit,
      patternData: dropShoulderDiagramPatternData,
      generatorPatternData,
      hydrateGeneration: renderSeq,
      isDropShoulder: true,
      sleeveDirection,
    });
    if (renderSeq !== sleevelessRenderMountSeq) return;

    hydrateGlossaryTooltipPlaceholders(mount);
    ensureSleevelessDiagramModal();
    bindSleevelessDiagramZoom(mount);
    bindDropShoulderSleeveDiagramMode(mount);
    bindDropShoulderBodyDiagramMode(mount);
    initSleevelessPatternDiagramTabs(mount);
    initPatternDiagramTabs(mount);
    bindDropShoulderSleeveConstructionToggle(mount);
    bindNecklineNotationPreview(mount);
    bindShapingMapEnlarge(mount);
    bindPatternNotationEnlarge(mount);
    ensureSleevelessVideoModal();
    const videoHelpRoot = document.getElementById("sleeveless-pattern-tips-scope") || mount;
    bindSleevelessVideoHelp(videoHelpRoot);
    mountNecklineChartPrintInHeader(
      "front-neckline-shoulder-chart-print-area",
      "front-neckline-shoulder-chart-print-btn",
    );
    setupNecklineChartPrint(
      "front-neckline-shoulder-chart-print-btn",
      "front-neckline-shoulder-chart-print-area",
      "Front Neckline Shaping Chart",
    );
    bindNeckShoulderShoulderTabs(mount);
    initChartProgressTracking({ patternId: getCurrentPattern().id, root: mount });
    applyPatternSectionCollapseState(mount);
    bindPatternSectionCollapsePersistence(mount);
    syncSleevelessPatternInpageNav();
  }

  const SET_IN_SLEEVE_DIAGRAM_STS_ROWS_ALT = "Set-in sleeve stitches and rows";
  const SET_IN_SLEEVE_DIAGRAM_NOTATION_ALT = "Set-in sleeve shaping notation";

  function setInSleeveDiagramAltForMode(mode) {
    return mode === "shaping-notation"
      ? SET_IN_SLEEVE_DIAGRAM_NOTATION_ALT
      : SET_IN_SLEEVE_DIAGRAM_STS_ROWS_ALT;
  }

  function updateSetInSleeveDiagramModeUi(root, mode) {
    if (!root) return;
    const sleeveSection = root.querySelector("#sg-sleeve");
    if (!sleeveSection) return;
    sleeveSection.querySelectorAll("[data-sleeveless-sleeve-diagram-mode-btn]").forEach((btn) => {
      if (!(btn instanceof HTMLButtonElement)) return;
      const btnMode = btn.getAttribute("data-sleeveless-sleeve-diagram-mode-btn");
      const active = btnMode === mode;
      btn.classList.toggle("is-active", active);
      btn.classList.toggle("is-selected", active);
      btn.setAttribute("aria-selected", active ? "true" : "false");
      btn.tabIndex = active ? 0 : -1;
    });
    syncGarmentDiagramTabSelection(sleeveSection, mode);
    const trigger = sleeveSection.querySelector("[data-sleeveless-diagram-trigger]");
    if (trigger instanceof HTMLElement) {
      trigger.setAttribute("aria-label", `Open larger diagram: ${setInSleeveDiagramAltForMode(mode)}`);
    }
  }

  function hydrateSetInSleeveDiagram(host, mode, result, hydrateGeneration) {
    if (!(host instanceof HTMLElement)) return;
    const hydrateGen =
      hydrateGeneration === undefined || hydrateGeneration === null ? null : String(hydrateGeneration);
    if (hydrateGen) host.dataset.sleevelessHydrateGen = hydrateGen;
    const finished = result?.sleeveFinishedInches;
    const diagramInput = {
      sleevePiece: result?.sleevePiece,
      sleeveCap: result?.sleeveCap,
      unit: setInSleeveDiagramHydrateContext?.unit === "cm" ? "cm" : "in",
      stitchesPerInch: result?.debug?.stitchesPerInch,
      wristInches: finished?.wristInches,
      cuffDepthInches: finished?.cuffDepthInches,
      sleeveLengthInches: finished?.sleeveLengthInches,
    };
    const svg =
      mode === "shaping-notation"
        ? tryBuildSetInSleeveShapingNotationSvg(diagramInput)
        : tryBuildSetInSleeveStitchesRowsSvg(diagramInput);
    const alt = setInSleeveDiagramAltForMode(mode);
    if (svg && mountDropShoulderStsRowsSvgMarkup(host, svg, hydrateGen, alt)) return;
    if (hydrateGen && host.dataset.sleevelessHydrateGen !== hydrateGen) return;
    host.innerHTML = '<p class="sleeveless-pattern-boot-msg">Diagram unavailable.</p>';
  }

  function bindSetInSleeveDiagramMode(root) {
    if (!root || root.dataset.setInSleeveDiagramModeBound === "true") return;
    root.dataset.setInSleeveDiagramModeBound = "true";
    root.addEventListener("click", (e) => {
      const target = e.target;
      if (!(target instanceof Element)) return;
      const btn = target.closest("[data-sleeveless-sleeve-diagram-mode-btn]");
      if (!(btn instanceof HTMLButtonElement)) return;
      const mode = btn.getAttribute("data-sleeveless-sleeve-diagram-mode-btn");
      if (mode !== "sts-rows" && mode !== "shaping-notation") return;
      const sleeveHost = root.querySelector(
        `[data-sleeveless-sleeve-diagram][data-sleeveless-sleeve-diagram-mode="${mode}"]`,
      );
      if (!(sleeveHost instanceof HTMLElement)) return;
      const ctx = setInSleeveDiagramHydrateContext;
      if (!ctx || ctx.hydrateGeneration !== sleevelessRenderMountSeq) return;
      updateSetInSleeveDiagramModeUi(root, mode);
      void hydrateSetInSleeveDiagram(sleeveHost, mode, ctx.result, sleevelessRenderMountSeq);
    });
  }

  function centerSeamHalfKey(title) {
    const match = /^(LEFT|RIGHT) (BACK|FRONT)$/.exec(String(title || "").trim());
    if (!match) return "";
    return `${match[1].toLowerCase()}-${match[2].toLowerCase()}`;
  }

  function wrapCenterSeamHalfLayouts(
    rows,
    pieceSectionId,
    chartTableMountId,
    patternIntroSentence,
    neckChartStartRow,
  ) {
    const chunks = [];
    let current = null;
    for (const row of Array.isArray(rows) ? rows : []) {
      const key = row && row.kind === "section" ? centerSeamHalfKey(row.title) : "";
      if (key) {
        if (current) chunks.push(current);
        current = { key, title: row.title, rows: [row] };
      } else if (current) {
        current.rows.push(row);
      }
    }
    if (current) chunks.push(current);
    return chunks
      .map((chunk) => {
        const rendered = renderSleevelessDisplayHtml(
          chunk.rows,
          chartTableMountId,
          pieceSectionId,
          patternIntroSentence,
          neckChartStartRow,
          { omitPieceBanner: true },
        );
        const piece = chunk.key.endsWith("front") ? "front" : "back";
        return wrapSleevelessPieceSplit(rendered.splitInner, "", chunk.title, rendered.postSplit, {
          centerSeamDiagramKey: chunk.key,
          enableVisualWorkspace: true,
          ...(piece === "back"
            ? { backDiagramModeToggle: true }
            : { frontDiagramModeToggle: true }),
          shapingSrc: "",
          shapingAlt:
            piece === "back"
              ? "Set-in sleeve back shaping notation"
              : "Set-in sleeve front shaping notation",
        });
      })
      .join("");
  }

  function centerSeamHalfCounts(seams, key) {
    if (key === "left-back") return { hem: seams.backHem, bust: seams.backBust, after: seams.backAfter };
    if (key === "right-back") {
      return { hem: seams.backRightHem, bust: seams.backRightBust, after: seams.backRightAfter };
    }
    if (key === "left-front") return { hem: seams.frontHem, bust: seams.frontBust, after: seams.frontAfter };
    if (key === "right-front") {
      return { hem: seams.frontRightHem, bust: seams.frontRightBust, after: seams.frontRightAfter };
    }
    return null;
  }

  async function hydrateCenterSeamHalfDiagrams(mount, result, unit, diagramPatternData, renderSeq) {
    const seams = result?.centerSeams;
    if (!seams?.applied || !mount) return;
    const hosts = mount.querySelectorAll("[data-center-seam-diagram]");
    if (!hosts.length) return;
    const fit = diagramPatternData.fit && typeof diagramPatternData.fit === "object" ? diagramPatternData.fit : {};
    const measurements =
      fit.selectedMeasurements && typeof fit.selectedMeasurements === "object" ? fit.selectedMeasurements : {};
    const backDepth = measurements.back_neck_depth ?? measurements.backNeckDepth;
    const backPatternData = {
      ...diagramPatternData,
      style: {
        ...(diagramPatternData.style && typeof diagramPatternData.style === "object"
          ? diagramPatternData.style
          : {}),
        garmentStyle: "cardigan",
        frontStyle: "open",
        neckline: "round",
      },
      fit: {
        ...fit,
        selectedMeasurements: {
          ...measurements,
          ...(backDepth !== undefined ? { front_neck_depth: backDepth, frontNeckDepth: backDepth } : {}),
        },
      },
    };
    const pieces = result.centerSeamPieces;
    for (const host of hosts) {
      if (!(host instanceof HTMLElement)) continue;
      const key = host.dataset.centerSeamDiagram || "";
      const counts = centerSeamHalfCounts(seams, key);
      if (!counts?.hem && !pieces) continue;
      const piece = key.endsWith("front") ? "front" : "back";
      const side = key.startsWith("right") ? "right" : "left";
      const pieceResult =
        pieces && key === "left-back"
          ? pieces.leftBack
          : pieces && key === "right-back"
            ? pieces.rightBack
            : pieces && key === "left-front"
              ? pieces.leftFront
              : pieces && key === "right-front"
                ? pieces.rightFront
                : null;
      const diagramResult = pieceResult
        ? pieceResult
        : {
            ...result,
            debug: {
              ...result.debug,
              cardiganHalfLeftCastOnSts: counts.hem,
              cardiganHalfLeftBustBodySts: counts.bust,
              cardiganHalfLeftStitchesAfterArmhole: counts.after,
              cardiganFrontPostArmholeSts: counts.after,
            },
          };
      const patternData =
        piece === "back"
          ? pieces?.backPatternData || backPatternData
          : pieces?.frontPatternData || diagramPatternData;
      const mode =
        host.dataset.sleevelessBackDiagramMode === "shaping-notation" ||
        host.dataset.sleevelessFrontDiagramMode === "shaping-notation"
          ? "shaping-notation"
          : "sts-rows";
      await hydrateSleevelessFrontDiagram(host, mode, diagramResult, unit, patternData, renderSeq, {
        centerSeamLabel: {
          pieceLabel: `${side.toUpperCase()} ${piece.toUpperCase()}`,
          centerEdge: side === "left" ? "right" : "left",
        },
      });
    }
  }

  async function renderSetInSleeveMount(patternMerged, result, unit, generatorPatternData) {
    const mount = document.querySelector("[data-sleeveless-mount]");
    if (!mount) return;
    if (tryExpressNeedleFailSafeBlock(result, patternMerged, generatorPatternData)) return;

    const renderSeq = ++sleevelessRenderMountSeq;
    const patternIntroSentence = buildPatternIntroSentence(patternMerged, generatorPatternData);
    let diagramPatternData = buildSleevelessGarmentDiagramPatternData(
      patternMerged,
      generatorPatternData,
    );
    if (result.centerSeams?.applied && result.centerSeams.splitFront) {
      const style =
        diagramPatternData.style && typeof diagramPatternData.style === "object"
          ? diagramPatternData.style
          : {};
      diagramPatternData = {
        ...diagramPatternData,
        style: { ...style, garmentStyle: "cardigan", frontStyle: "open" },
      };
    }
    const centerSeamApplied = result.centerSeams?.applied === true;
    const backNotationSupported = centerSeamApplied
      ? false
      : isBackJapaneseNotationSupported(diagramPatternData, result);
    const frontNotationSupported = isFrontJapaneseNotationSupported(diagramPatternData, result);
    const frontShapingMapData = buildSleevelessRoundNeckShapingMapData(
      result?.frontNeckShoulderTimeline,
      { firstArmholeRc: result?.debug?.armholeStartRow },
    );
    const frontIsRoundNeck = !!frontShapingMapData;
    const setInFrontContinuousGarmentRc =
      (isSleevelessVNeckChoice(patternMerged) || isSleevelessVNeckChoice(generatorPatternData)) &&
      resolveFrontVNeckRowCounterDisplayPolicy(result?.debug?.frontArmholeNecklineOverlap) ===
        "continuous-garment-rc";
    const setInBackCounterNote = setInNecklineChartCounterNote({
      necklineStartLocalRc: result?.debug?.backNecklineStartLocalRC,
      startingRc: result?.debug?.backNecklineStartLocalRC,
    });
    const setInFrontCounterNote = setInNecklineChartCounterNote({
      necklineStartLocalRc: result?.debug?.frontNecklineStartLocalRC,
      continuousGarmentRc: setInFrontContinuousGarmentRc,
      startingRc: setInFrontContinuousGarmentRc
        ? result?.debug?.frontNecklineStartRC
        : result?.debug?.frontNecklineStartLocalRC,
    });
    const frontShapingMapNote =
      "The shoulder is at the top of this map. Neckline steps continue down to the center. The checklist uses the same row numbers, starting at the center neckline and working upward.";
    const backShapingMapData = centerSeamApplied
      ? null
      : buildSleevelessRoundNeckBackShapingMapData(
          result?.backNeckShoulderTimeline,
          {
            firstArmholeRc: result?.debug?.armholeStartRow,
            patternData: diagramPatternData,
          },
        );
    const frontVNeckWrittenPath = sleevelessFrontVNeckWrittenPathPresentation(
      result?.debug?.frontArmholeNecklineOverlap,
    );
    const frontDiagramResolution = resolveSleevelessFrontDiagram(diagramPatternData, {
      devForceCardiganHalfLeft: false,
    });
    const frontCardiganHalfSide =
      isSleevelessCardiganHalfFrontDiagramType(frontDiagramResolution.diagramType) &&
      frontDiagramResolution.diagramType !== "cardiganHalfFrontV" &&
      frontDiagramResolution.frontPieceType === "leftFront"
        ? "left"
        : isSleevelessCardiganHalfFrontDiagramType(frontDiagramResolution.diagramType) &&
            frontDiagramResolution.frontPieceType === "rightFront"
          ? "right"
          : undefined;
    const renderPiece = (rows, pieceId, chartTableMountId, neckChartStartRow) =>
      renderSleevelessDisplayHtml(
        rows ?? [],
        chartTableMountId ?? "",
        pieceId,
        patternIntroSentence,
        neckChartStartRow,
        { omitPieceBanner: true },
      );
    const back = renderSleevelessDisplayHtml(
      result.displayRows,
      "sg-neck-shoulder-chart-table-back",
      "back",
      patternIntroSentence,
      result?.neckShoulderShapingChart?.rows?.[0]?.row,
      {
        omitPieceBanner: true,
        visualGuides: backShapingMapData
          ? {
              enabled: true,
              piece: "back",
              notationSupported: false,
              construction: "sleeveless",
              patternData: diagramPatternData,
              shapingMapData: backShapingMapData,
              counterNote: setInBackCounterNote,
            }
          : undefined,
      },
    );
    const front = renderSleevelessDisplayHtml(
      result.frontDisplayRows ?? [],
      "sg-neck-shoulder-chart-table-front",
      "front",
      patternIntroSentence,
      result?.frontNeckShoulderShapingChart?.rows?.[0]?.row,
      {
        omitPieceBanner: true,
        visualGuides: frontShapingMapData
          ? {
              enabled: true,
              piece: "front",
              notationSupported: false,
              construction: "sleeveless",
              patternData: diagramPatternData,
              shapingMapData: frontShapingMapData,
              shapingMapNote: frontShapingMapNote,
              counterNote: setInFrontCounterNote,
              frontRoundNeckLayout: frontIsRoundNeck,
              checklistBeforeVisualGuides:
                result?.debug?.frontVNeckShapingTimingCase != null ||
                frontVNeckWrittenPath.visualGuidesAfterChecklist,
            }
          : undefined,
      },
    );
    const sleeve = renderPiece(result.sleeveDisplayRows, "sleeve", "", undefined);
    const backWrapped = centerSeamApplied
      ? wrapCenterSeamHalfLayouts(
          result.displayRows,
          "back",
          "sg-neck-shoulder-chart-table-back",
          patternIntroSentence,
          result?.neckShoulderShapingChart?.rows?.[0]?.row,
        )
      : wrapSleevelessPieceSplit(
          back.splitInner,
          resolveSleevelessBackDiagramSrc("sts-rows", diagramPatternData),
          "Set-in sleeve back stitches and rows",
          back.postSplit,
          backNotationSupported
            ? {
                backDiagramModeToggle: true,
                enableVisualWorkspace: true,
                shapingSrc: resolveSleevelessBackDiagramSrc("shaping-notation", diagramPatternData),
                shapingAlt: "Set-in sleeve back shaping notation",
              }
            : undefined,
        );
    const frontWrapped =
      centerSeamApplied && result.centerSeams?.splitFront
        ? wrapCenterSeamHalfLayouts(
            result.frontDisplayRows ?? [],
            "front",
            "sg-neck-shoulder-chart-table-front",
            patternIntroSentence,
            result?.frontNeckShoulderShapingChart?.rows?.[0]?.row,
          )
        : wrapSleevelessPieceSplit(
            front.splitInner,
            frontNotationSupported
              ? resolveSleevelessFrontDiagramSrc("sts-rows", diagramPatternData)
              : frontDiagramResolution.src,
            "Set-in sleeve front stitches and rows",
            front.postSplit,
            frontNotationSupported
              ? {
                  frontDiagramModeToggle: true,
                  enableVisualWorkspace: true,
                  shapingSrc: resolveSleevelessFrontDiagramSrc("shaping-notation", diagramPatternData),
                  shapingAlt: "Set-in sleeve front shaping notation",
                  cardiganHalfSide: frontCardiganHalfSide,
                }
              : frontCardiganHalfSide
                ? { cardiganHalfSide: frontCardiganHalfSide }
                : undefined,
          );
    const sleeveWrapped = wrapSleevelessPieceSplit(
      sleeve.splitInner,
      "/images/patterns/set-in-sleeve-diagram.svg",
      SET_IN_SLEEVE_DIAGRAM_STS_ROWS_ALT,
      sleeve.postSplit,
      {
        sleeveDiagramModeToggle: true,
        enableVisualWorkspace: true,
        shapingSrc: "/images/patterns/set-in-sleeve-notation.svg",
        shapingAlt: SET_IN_SLEEVE_DIAGRAM_NOTATION_ALT,
      },
    );
    mount.innerHTML =
      wrapPatternSection("sg-back", centerSeamApplied ? "BACK HALVES" : "BACK", backWrapped, {
        defaultCollapsed: false,
        sectionClassName: "pattern-section--garment-piece",
      }) +
      wrapPatternSection("sg-front", result.centerSeams?.splitFront ? "FRONT HALVES" : "FRONT", frontWrapped, {
        defaultCollapsed: false,
        sectionClassName: "pattern-section--garment-piece",
      }) +
      wrapPatternSection("sg-sleeve", "SLEEVES", sleeveWrapped, {
        defaultCollapsed: false,
        sectionClassName: "pattern-section--garment-piece",
      }) +
      wrapPatternSection("sg-finishing", "Finishing", buildFinishingHtml(patternMerged, result.debug), {
        defaultCollapsed: true,
      });

    sleevelessBackDiagramHydrateContext = {
      result,
      unit,
      diagramPatternData,
      hydrateGeneration: renderSeq,
    };
    sleevelessFrontDiagramHydrateContext = frontNotationSupported
      ? {
          result,
          unit,
          diagramPatternData,
          hydrateGeneration: renderSeq,
        }
      : null;
    setInSleeveDiagramHydrateContext = {
      result,
      unit,
      hydrateGeneration: renderSeq,
    };

    await hydrateSleevelessDiagrams(mount, result, unit, diagramPatternData, {
      frontResolution: frontDiagramResolution,
      hydrateGeneration: renderSeq,
    });
    if (renderSeq !== sleevelessRenderMountSeq) return;
    mount.querySelectorAll("[data-sleeveless-sleeve-diagram]").forEach((host) => {
      if (!(host instanceof HTMLElement)) return;
      const mode =
        host.dataset.sleevelessSleeveDiagramMode === "shaping-notation" ? "shaping-notation" : "sts-rows";
      hydrateSetInSleeveDiagram(host, mode, result, renderSeq);
    });
    if (centerSeamApplied) {
      await hydrateCenterSeamHalfDiagrams(mount, result, unit, diagramPatternData, renderSeq);
    }

    hydrateGlossaryTooltipPlaceholders(mount);
    ensureSleevelessDiagramModal();
    bindSleevelessDiagramZoom(mount);
    bindSleevelessBackDiagramMode(mount);
    bindSleevelessFrontDiagramMode(mount);
    bindSetInSleeveDiagramMode(mount);
    initSleevelessPatternDiagramTabs(mount);
    initPatternDiagramTabs(mount);
    bindNecklineNotationPreview(mount);
    bindShapingMapEnlarge(mount);
    bindPatternNotationEnlarge(mount);
    ensureSleevelessVideoModal();
    const videoHelpRoot = document.getElementById("sleeveless-pattern-tips-scope") || mount;
    bindSleevelessVideoHelp(videoHelpRoot);

    const backArmholeLocalChartStartRc = Number.isFinite(result?.debug?.backNecklineStartLocalRC)
      ? Math.max(0, Math.floor(result.debug.backNecklineStartLocalRC))
      : 0;
    const backChecklistOptions = { includeCenterNecklineSetupRow: true };
    const backActiveSideRcStart = armholeLocalRcActiveShoulderChecklistStart(
      result.neckShoulderShapingChart,
      result?.debug?.armholeStartRow,
      backChecklistOptions,
    );
    const backChecklistTableOptions = centerSeamApplied
      ? {
          activeSideOnly: true,
          activeSideRcStart: backActiveSideRcStart,
          includeCenterNecklineSetupRow: false,
          hideCenterNecklineSetupRow: true,
          tableHeading: "Left back neckline and shoulder",
          collapsibleDefaultOpen: false,
          resetRowCounterForSecondShoulder: false,
          finishHeldNecklineAfterSecondShoulder: false,
          omitOppositePieceNote: true,
          shoulderStartingSetup: true,
          counterNote: setInBackCounterNote,
        }
      : {
          activeSideOnly: true,
          activeSideRcStart: backActiveSideRcStart,
          includeCenterNecklineSetupRow: true,
          hideCenterNecklineSetupRow: true,
          tableHeading: "First Shoulder Checklist",
          collapsibleDefaultOpen: false,
          resetRowCounterForSecondShoulder: true,
          shoulderStartingSetup: true,
          counterNote: setInBackCounterNote,
          finishHeldNecklineAfterSecondShoulder:
            result?.debug?.backNeckRoundNecklineStrategy === "shallow-round",
        };
    const backChartStartLabel = `RC:${String(backArmholeLocalChartStartRc).padStart(3, "0")}`;
    const setInFrontIsVNeck =
      isSleevelessVNeckChoice(patternMerged) || isSleevelessVNeckChoice(generatorPatternData);
    const setInBackNeckHelpCard = setInBackNecklineMachineHelpCardHtml();
    const setInFrontNeckHelpCard = setInFrontNecklineMachineHelpCardHtml(setInFrontIsVNeck);
    const taggedNeckCharts = mount.querySelectorAll("[data-set-in-neck-chart]");
    const usePieceNeckCharts = taggedNeckCharts.length > 0 && result.centerSeamPieces;
    if (usePieceNeckCharts) {
      taggedNeckCharts.forEach((host) => {
        const key = host.getAttribute("data-set-in-neck-chart") || "";
        if (!isSetInCenterSeamChartPiece(key)) return;
        const source =
          key === "left-back"
            ? result.centerSeamPieces.leftBack
            : key === "right-back"
              ? result.centerSeamPieces.rightBack
              : key === "left-front"
                ? result.centerSeamPieces.leftFront
                : result.centerSeamPieces.rightFront;
        const chart = source?.frontNeckShoulderShapingChart;
        if (!source || !chart) return;
        host.innerHTML = renderSetInCenterSeamNeckChartHtml({
          piece: key,
          chart,
          armholeStartRow: source.debug?.armholeStartRow,
          helpCardHtml: key.endsWith("back") ? setInBackNeckHelpCard : setInFrontNeckHelpCard,
        });
      });
    }
    const backChartTableHost = mount.querySelector("#sg-neck-shoulder-chart-table-back");
    if (!usePieceNeckCharts && backChartTableHost && result.neckShoulderShapingChart) {
      backChartTableHost.innerHTML = renderNeckShoulderShapingChartTableOnlyHtml(
        result.neckShoulderShapingChart,
        "ns-shaping-chart-back",
        neckShoulderChartHelpRowHtml(
          backChartStartLabel,
          result.neckShoulderShapingChart,
          "back",
          false,
          true,
          true,
          setInBackNeckHelpCard,
        ),
        backChecklistTableOptions,
      );
    }
    const frontUsesShoulderTabs = isSleevelessPulloverVNeckFrontChart(
      result.frontNeckShoulderShapingChart,
    );
    const frontSecondSideLabel = frontUsesShoulderTabs ? "side" : "shoulder";
    const frontSecondShoulderMapHtml = frontShapingMapData
      ? `<div class="shaping-map shaping-map--second-shoulder">
      <p class="shaping-map__note">Second ${frontSecondSideLabel}: same shaping schedule, mirror-image orientation (worked in the opposite carriage direction).</p>
      <div class="shaping-map__scroll">${renderShapingMapSvg(frontShapingMapData, { mirror: false })}</div>
      <div class="ns-visual-guides__actions no-print">
        <button type="button" class="ns-visual-guides__enlarge" data-shaping-map-enlarge aria-label="Enlarge second ${frontSecondSideLabel} shaping map"><i class="fa-solid fa-magnifying-glass" aria-hidden="true"></i> Enlarge</button>
      </div>
    </div>`
      : "";
    const frontHelpCardHtml = setInFrontNeckHelpCard;
    const frontWrittenIntroHtml = renderSleevelessPatternTabFrontWrittenIntroHtml(
      result,
      frontHelpCardHtml,
    );
    const frontChartTableHost = mount.querySelector("#sg-neck-shoulder-chart-table-front");
    if (!usePieceNeckCharts && frontChartTableHost && result.frontNeckShoulderShapingChart) {
      frontChartTableHost.innerHTML = renderSleevelessPatternTabFrontChartTableHtml(result, {
        relocateIntro: frontIsRoundNeck && !result.centerSeams?.splitFront,
        introSuffix: frontHelpCardHtml,
        secondShoulderExtraHtml: result.centerSeams?.splitFront ? "" : frontSecondShoulderMapHtml,
        counterNote: setInFrontCounterNote,
        resetRowCounterForSecondShoulder: !result.centerSeams?.splitFront,
        finishHeldNecklineAfterSecondShoulder:
          !result.centerSeams?.splitFront &&
          frontIsRoundNeck &&
          Number(result?.debug?.frontCenterNeckBindOffStitches) > 0,
        omitOppositePieceNote: result.centerSeams?.splitFront === true,
      });
    }
    if (frontIsRoundNeck && !usePieceNeckCharts) {
      const frontWrittenIntroHost = mount.querySelector("#sg-front-ns-written-intro");
      if (frontWrittenIntroHost instanceof HTMLElement) {
        const frontCarriageTip = renderCarriagePositionPatternTipHtml({ activeSideOnly: true });
        frontWrittenIntroHost.innerHTML = `${frontWrittenIntroHtml}${
          frontCarriageTip ? `\n${frontCarriageTip}` : ""
        }`;
      }
    }
    window.kbmNeckShoulderChartPrintContext = {
      back: {
        chart: result.neckShoulderShapingChart,
        idPrefix: "ns-shaping-chart-back",
        introHtml: neckShoulderChartHelpRowHtml(
          backChartStartLabel,
          result.neckShoulderShapingChart,
          "back",
          false,
          true,
          true,
          setInBackNeckHelpCard,
        ),
        options: backChecklistTableOptions,
      },
      front: {
        chart: result.frontNeckShoulderShapingChart,
        idPrefix: "ns-shaping-chart-front",
        introHtml: frontWrittenIntroHtml,
        options: sleevelessPatternTabFrontChartTableOptions(result, {
          relocateIntro: frontIsRoundNeck && !result.centerSeams?.splitFront,
          secondShoulderExtraHtml: result.centerSeams?.splitFront ? "" : frontSecondShoulderMapHtml,
          counterNote: setInFrontCounterNote,
          resetRowCounterForSecondShoulder: !result.centerSeams?.splitFront,
          finishHeldNecklineAfterSecondShoulder:
            !result.centerSeams?.splitFront &&
            frontIsRoundNeck &&
            Number(result?.debug?.frontCenterNeckBindOffStitches) > 0,
        }),
      },
    };
    hydrateGlossaryTooltipPlaceholders(mount);
    mountNecklineChartPrintInHeader(
      "neckline-shoulder-chart-print-area",
      "neckline-shoulder-chart-print-btn",
    );
    mountNecklineChartPrintInHeader(
      "front-neckline-shoulder-chart-print-area",
      "front-neckline-shoulder-chart-print-btn",
    );
    setupNecklineChartPrint(
      "neckline-shoulder-chart-print-btn",
      "neckline-shoulder-chart-print-area",
      "Back Neckline / Shoulder Shaping Chart",
    );
    setupNecklineChartPrint(
      "front-neckline-shoulder-chart-print-btn",
      "front-neckline-shoulder-chart-print-area",
      "Front Neckline / Shoulder Shaping Chart",
    );
    bindSecondShoulderChecklistToggles(mount);
    bindNeckShoulderShoulderTabs(mount);
    initChartProgressTracking({ patternId: getCurrentPattern().id, root: mount });
    applyPatternSectionCollapseState(mount);
    bindPatternSectionCollapsePersistence(mount);
    syncSleevelessPatternInpageNav();
  }

  async function renderMount(patternMerged, result, unit, generatorPatternData, dropShoulderSleeveDirection) {
    if (result && result.isSetInSleeve) {
      await renderSetInSleeveMount(patternMerged, result, unit, generatorPatternData);
      return;
    }
    if (result && result.isDropShoulder) {
      await renderDropShoulderMount(
        patternMerged,
        result,
        unit,
        generatorPatternData,
        dropShoulderSleeveDirection ?? readDropShoulderSleeveConstruction(String(getCurrentPattern().id || "")),
      );
      return;
    }
    const mount = document.querySelector("[data-sleeveless-mount]");
    if (!mount) return;

    if (tryExpressNeedleFailSafeBlock(result, patternMerged, generatorPatternData)) {
      return;
    }

    const renderSeq = ++sleevelessRenderMountSeq;

    /** Same style/fit shape as {@link generateSleevelessBackPattern} input — keeps front schematic routing aligned with math. */
    const diagramPatternData = buildSleevelessGarmentDiagramPatternData(
      patternMerged,
      generatorPatternData,
    );
    // Computed early so the FRONT "Visual Guides" prototype knows whether the Japanese Notation
    // quick reference is available (same check used later for the garment diagram mode toggle).
    const frontNotationSupported = isFrontJapaneseNotationSupported(diagramPatternData, result);
    const backNotationSupported = isBackJapaneseNotationSupported(diagramPatternData, result);
    // Real round-neck front shaping map (null for V-neck / cardigan half front). Computed once and
    // reused for the Visual Guides map card and the Second Shoulder map. Shaping Notation now lives
    // in the Hat-style tab workspace — Visual Guides no longer mounts a duplicate notation card.
    const frontShapingMapData = buildSleevelessRoundNeckShapingMapData(
      result?.frontNeckShoulderTimeline,
      { firstArmholeRc: result?.debug?.armholeStartRow },
    );
    const frontIsRoundNeck = !!frontShapingMapData;
    const frontVNeckWrittenPath = sleevelessFrontVNeckWrittenPathPresentation(
      result?.debug?.frontArmholeNecklineOverlap,
    );
    const backShapingMapData = buildSleevelessRoundNeckBackShapingMapData(
      result?.backNeckShoulderTimeline,
      {
        firstArmholeRc: result?.debug?.armholeStartRow,
        patternData: diagramPatternData,
      },
    );

    const displayRows = result.displayRows ?? [];
    const frontDisplayRows = result.frontDisplayRows ?? [];
    const patternIntroSentence = buildPatternIntroSentence(patternMerged, generatorPatternData);
    const backRendered =
      displayRows.length > 0
        ? renderSleevelessDisplayHtml(
            displayRows,
            "sg-neck-shoulder-chart-table-back",
            "back",
            patternIntroSentence,
            result?.neckShoulderShapingChart?.rows?.[0]?.row,
            {
              omitPieceBanner: true,
              visualGuides: backShapingMapData
                ? {
                    enabled: true,
                    piece: "back",
                    notationSupported: false,
                    construction: "sleeveless",
                    patternData: diagramPatternData,
                    shapingMapData: backShapingMapData,
                  }
                : undefined,
            }
          )
        : null;
    const frontRendered =
      frontDisplayRows.length > 0
        ? renderSleevelessDisplayHtml(
            frontDisplayRows,
            "sg-neck-shoulder-chart-table-front",
            "front",
            patternIntroSentence,
            result?.frontNeckShoulderShapingChart?.rows?.[0]?.row,
            {
              omitPieceBanner: true,
              visualGuides: frontShapingMapData
                ? {
                    enabled: true,
                    piece: "front",
                    notationSupported: false,
                    construction: "sleeveless",
                    patternData: diagramPatternData,
                    shapingMapData: frontShapingMapData,
                    frontRoundNeckLayout: frontIsRoundNeck,
                    checklistBeforeVisualGuides:
                      result?.debug?.frontVNeckShapingTimingCase != null ||
                      frontVNeckWrittenPath.visualGuidesAfterChecklist,
                  }
                : undefined,
            }
          )
        : null;

    const backInner = backRendered?.splitInner ?? `<p class="pattern-step-intro">Pattern display is not available. Try refreshing this tab.</p>`;
    const backPost = backRendered?.postSplit ?? "";
    const frontInner =
      frontRendered?.splitInner ?? `<p class="pattern-step-intro">Front instructions are not available. Try refreshing this tab.</p>`;
    const frontPost = frontRendered?.postSplit ?? "";

    const backWrapped = wrapSleevelessPieceSplit(
      backInner,
      resolveSleevelessBackDiagramSrc("sts-rows", diagramPatternData),
      BACK_DIAGRAM_STS_ROWS_ALT,
      backPost,
      backNotationSupported
        ? {
            backDiagramModeToggle: true,
            enableVisualWorkspace: true,
            shapingSrc: resolveSleevelessBackDiagramSrc("shaping-notation", diagramPatternData),
            shapingAlt: BACK_DIAGRAM_NOTATION_ALT,
          }
        : undefined,
    );
    const frontDiagramResolution = resolveSleevelessFrontDiagram(diagramPatternData, {
      devForceCardiganHalfLeft: false,
    });
    const frontCardiganHalfSide =
      isSleevelessCardiganHalfFrontDiagramType(frontDiagramResolution.diagramType) &&
      frontDiagramResolution.diagramType !== "cardiganHalfFrontV" &&
      frontDiagramResolution.frontPieceType === "leftFront"
        ? "left"
        : isSleevelessCardiganHalfFrontDiagramType(frontDiagramResolution.diagramType) &&
            frontDiagramResolution.frontPieceType === "rightFront"
          ? "right"
          : undefined;
    const frontIsCardigan = frontDiagramResolution.garmentStyle === "cardigan";
    const frontIsHalfDev = isSleevelessCardiganHalfFrontDiagramType(frontDiagramResolution.diagramType);
    const frontIsCardiganV =
      frontDiagramResolution.diagramType === "cardiganFullFrontV" ||
      frontDiagramResolution.diagramType === "cardiganHalfFrontV";
    const frontDiagramAlt = frontIsCardigan
      ? frontIsHalfDev
        ? "Sleeveless cardigan left front diagram (development)"
        : frontIsCardiganV
          ? "Sleeveless cardigan V-neck front diagram"
          : "Sleeveless cardigan front diagram"
      : "Sleeveless front piece diagram";
    const frontInitialDiagramMode = "sts-rows";
    const frontWrapSrc = frontNotationSupported
      ? resolveSleevelessFrontDiagramSrc(frontInitialDiagramMode, diagramPatternData)
      : frontDiagramResolution.src;
    const frontWrapped = wrapSleevelessPieceSplit(
      frontInner,
      frontWrapSrc,
      frontDiagramAlt,
      frontPost,
      frontNotationSupported
        ? {
            frontDiagramModeToggle: true,
            enableVisualWorkspace: true,
            shapingSrc: resolveSleevelessFrontDiagramSrc("shaping-notation", diagramPatternData),
            shapingAlt: FRONT_DIAGRAM_NOTATION_ALT,
            cardiganHalfSide: frontCardiganHalfSide,
          }
        : frontCardiganHalfSide
          ? { cardiganHalfSide: frontCardiganHalfSide }
          : undefined,
    );

    mount.innerHTML =
      wrapPatternSection("sg-back", "BACK", backWrapped, {
        defaultCollapsed: false,
        sectionClassName: "pattern-section--garment-piece",
      }) +
      wrapPatternSection("sg-front", "FRONT", frontWrapped, {
        defaultCollapsed: false,
        sectionClassName: "pattern-section--garment-piece",
      }) +
      wrapPatternSection("sg-finishing", "Finishing", buildFinishingHtml(patternMerged, result.debug), {
        defaultCollapsed: true,
      });

    const backArmholeLocalChartStartRc = Number.isFinite(result?.debug?.backNecklineStartLocalRC)
      ? Math.max(0, Math.floor(result.debug.backNecklineStartLocalRC))
      : 0;

    const armholeGarmentStartRc = result?.debug?.armholeStartRow;
    const backChecklistOptions = { includeCenterNecklineSetupRow: true as const };
    const backActiveSideRcStart = armholeLocalRcActiveShoulderChecklistStart(
      result.neckShoulderShapingChart,
      armholeGarmentStartRc,
      backChecklistOptions,
    );

    // Active-shoulder checklist (RC / Side / Instruction / Section / Stitches). Plain-knit compaction: neckShoulderShapingChartHtml `chartBodyRowsHtml`.
    const backChartTableHost = mount.querySelector("#sg-neck-shoulder-chart-table-back");
    if (backChartTableHost) {
      backChartTableHost.innerHTML = renderNeckShoulderShapingChartTableOnlyHtml(
        result.neckShoulderShapingChart,
        "ns-shaping-chart-back",
        neckShoulderChartHelpRowHtml(`RC:${String(backArmholeLocalChartStartRc).padStart(3, "0")}`, result?.neckShoulderShapingChart, "back", false),
        {
          activeSideOnly: true,
          activeSideRcStart: backActiveSideRcStart,
          includeCenterNecklineSetupRow: true,
          hideCenterNecklineSetupRow: true,
          tableHeading: "First Shoulder Checklist",
          collapsibleDefaultOpen: false,
        }
      );
    }
    // Second-shoulder Shaping Map: the SAME real schedule as the first shoulder, rendered in the
    // OPPOSITE orientation (unmirrored — the first-shoulder Visual Guides map is mirrored). Placed
    // inside the Second Shoulder Checklist disclosure so each shoulder shows the map matching its
    // checklist; no single shared map is silently swapped back and forth.
    const frontUsesShoulderTabs = isSleevelessPulloverVNeckFrontChart(
      result.frontNeckShoulderShapingChart,
    );
    const frontSecondShoulderMapData = frontShapingMapData;
    const frontSecondSideLabel = frontUsesShoulderTabs ? "side" : "shoulder";
    const frontSecondShoulderMapHtml = frontSecondShoulderMapData
      ? `<div class="shaping-map shaping-map--second-shoulder">
      <p class="shaping-map__note">Second ${frontSecondSideLabel}: same shaping schedule, mirror-image orientation (worked in the opposite carriage direction).</p>
      <div class="shaping-map__scroll">${renderShapingMapSvg(frontSecondShoulderMapData, { mirror: false })}</div>
      <div class="ns-visual-guides__actions no-print">
        <button type="button" class="ns-visual-guides__enlarge" data-shaping-map-enlarge aria-label="Enlarge second ${frontSecondSideLabel} shaping map"><i class="fa-solid fa-magnifying-glass" aria-hidden="true"></i> Enlarge</button>
      </div>
    </div>`
      : "";
    // Front written intro + checklist. window.print() prints this injected HTML as-is.
    const frontHelpCardHtml = necklineChartMachineHelpCardHtml();
    const frontWrittenIntroHtml = renderSleevelessPatternTabFrontWrittenIntroHtml(
      result,
      frontHelpCardHtml,
    );
    const frontChartTableHost = mount.querySelector("#sg-neck-shoulder-chart-table-front");
    if (frontChartTableHost) {
      frontChartTableHost.innerHTML = renderSleevelessPatternTabFrontChartTableHtml(result, {
        relocateIntro: frontIsRoundNeck,
        introSuffix: frontHelpCardHtml,
        secondShoulderExtraHtml: frontSecondShoulderMapHtml,
      });
    }
    // Round-neck front: render all written instructions/tips together ABOVE the Visual Guides block.
    if (frontIsRoundNeck) {
      const frontWrittenIntroHost = mount.querySelector("#sg-front-ns-written-intro");
      if (frontWrittenIntroHost instanceof HTMLElement) {
        const frontCarriageTip = renderCarriagePositionPatternTipHtml({ activeSideOnly: true });
        frontWrittenIntroHost.innerHTML = `${frontWrittenIntroHtml}${
          frontCarriageTip ? `\n${frontCarriageTip}` : ""
        }`;
      }
    }

    /** Used by chart-only print (dialog) to re-render compact rows without altering on-screen HTML. */
    window.kbmNeckShoulderChartPrintContext = {
      back: {
        chart: result.neckShoulderShapingChart,
        idPrefix: "ns-shaping-chart-back",
        introHtml: neckShoulderChartHelpRowHtml(
          `RC:${String(backArmholeLocalChartStartRc).padStart(3, "0")}`,
          result?.neckShoulderShapingChart,
          "back"
        ),
        options: {
          activeSideOnly: true,
          activeSideRcStart: backActiveSideRcStart,
          includeCenterNecklineSetupRow: true,
          hideCenterNecklineSetupRow: true,
          tableHeading: "First Shoulder Checklist",
        },
      },
      front: {
        chart: result.frontNeckShoulderShapingChart,
        idPrefix: "ns-shaping-chart-front",
        introHtml: frontWrittenIntroHtml,
        options: sleevelessPatternTabFrontChartTableOptions(result, {
          relocateIntro: frontIsRoundNeck,
          secondShoulderExtraHtml: frontSecondShoulderMapHtml,
        }),
      },
    };
    // Finishing HTML + chart table HTML (incl. glossary placeholders) are injected above.
    // Hydrate after those nodes exist — early hydration skipped diagram placeholders (they were not in the DOM yet).
    hydrateGlossaryTooltipPlaceholders(mount);

    mountNecklineChartPrintInHeader(
      "neckline-shoulder-chart-print-area",
      "neckline-shoulder-chart-print-btn"
    );
    mountNecklineChartPrintInHeader(
      "front-neckline-shoulder-chart-print-area",
      "front-neckline-shoulder-chart-print-btn"
    );

    // Inline SVG diagrams with placeholder replacement (Back + Front).
    // Note: replacements come from the same result/debug used for chart/timeline (no extra shaping math here).
    sleevelessBackDiagramHydrateContext = {
      result,
      unit,
      diagramPatternData,
      hydrateGeneration: renderSeq,
    };
    sleevelessFrontDiagramHydrateContext = frontNotationSupported
      ? {
          result,
          unit,
          diagramPatternData,
          hydrateGeneration: renderSeq,
        }
      : null;

    await hydrateSleevelessDiagrams(mount, result, unit, diagramPatternData, {
      frontResolution: frontDiagramResolution,
      hydrateGeneration: renderSeq,
    });
    if (renderSeq !== sleevelessRenderMountSeq) return;

    await hydrateVisualGuidesNotationHosts(mount, {
      result,
      patternData: diagramPatternData,
      hydrateGeneration: renderSeq,
    });
    if (renderSeq !== sleevelessRenderMountSeq) return;

    ensureSleevelessDiagramModal();
    bindSleevelessDiagramZoom(mount);
    bindSleevelessBackDiagramMode(mount);
    bindSleevelessFrontDiagramMode(mount);
    initSleevelessPatternDiagramTabs(mount);
    initPatternDiagramTabs(mount);
    bindNecklineNotationPreview(mount);
    bindShapingMapEnlarge(mount);
    bindPatternNotationEnlarge(mount);
    ensureSleevelessVideoModal();
    const videoHelpRoot =
      document.getElementById("sleeveless-pattern-tips-scope") || mount;
    bindSleevelessVideoHelp(videoHelpRoot);
    setupNecklineChartPrint(
      "neckline-shoulder-chart-print-btn",
      "neckline-shoulder-chart-print-area",
      "Back Neckline / Shoulder Shaping Chart"
    );
    setupNecklineChartPrint(
      "front-neckline-shoulder-chart-print-btn",
      "front-neckline-shoulder-chart-print-area",
      "Front Neckline / Shoulder Shaping Chart"
    );
    bindSecondShoulderChecklistToggles(mount);
    bindNeckShoulderShoulderTabs(mount);

    initChartProgressTracking({ patternId: getCurrentPattern().id, root: mount });

    applyPatternSectionCollapseState(mount);
    bindPatternSectionCollapsePersistence(mount);
    syncSleevelessPatternInpageNav();
  }

  function patternTabsRoot() {
    return document.querySelector(".sleeveless-pattern-page .pattern-tabs");
  }

  function summaryMetaFromCurrentDraft() {
    const cur = getCurrentPattern();
    return { createdAt: cur.createdAt, updatedAt: cur.updatedAt };
  }

  function updateSleevelessPrintBasicsSummarySlot(patternMerged, patternData, validationOk) {
    const body = document.querySelector("[data-sg-pattern-print-basics-body]");
    if (!(body instanceof HTMLElement)) return;
    if (!validationOk) {
      body.innerHTML = "";
      return;
    }
    body.innerHTML = buildSleevelessPrintBasicsSummaryDlHtml(
      patternMerged,
      patternData,
      summaryMetaFromCurrentDraft(),
    );
  }

  /**
   * "Go Back and Adjust" destination for the too-wide warning. For a saved/generated pattern this is
   * that pattern's own Summary/Edit workspace (correct construction + preserved project id), resolved
   * via the shared edit-routing source of truth. Brand-new/unsaved patterns fall back to the builder.
   */
  function resolveExpressNeedleAdjustHref() {
    try {
      const pattern = getCurrentPattern();
      const dropShoulder = isActiveDropShoulderConstruction();
      const setInSleeve = isActiveSetInSleeveConstruction();
      const project = {
        pattern,
        customOverrides: setInSleeve
          ? withSetInSleeveConstructionFamily({})
          : dropShoulder
            ? withDropShoulderConstructionFamily({})
            : {},
      };
      return getSavedPatternNeedleAdjustHref(
        readActiveCustomPatternProjectId(),
        project,
        inferCustomPatternProjectSource(pattern),
      );
    } catch {
      return null;
    }
  }

  function renderSetInNeedleCapacityStop(capacity) {
    const mount = document.querySelector("[data-sleeveless-mount]");
    const adjustHref = resolveExpressNeedleAdjustHref() || "/patterns/set-in-sleeve/builder";
    if (mount) {
      mount.innerHTML = buildSetInSleeveNeedleCapacityHtml(capacity, adjustHref);
      const button = mount.querySelector("[data-set-in-center-seams='continue']");
      if (button instanceof HTMLButtonElement) {
        button.addEventListener("click", () => {
          saveCurrentPattern({ style: { centerSeams: true } });
          savePatternData("style", { centerSeams: true });
          if (typeof window.kbmInvalidateSleevelessPatternRender === "function") {
            window.kbmInvalidateSleevelessPatternRender();
          }
          if (typeof window.kbmRefreshSleevelessPattern === "function") {
            window.kbmRefreshSleevelessPattern();
          }
        });
      }
    }
    if (resultsVisibilityConfig.actionBarSelector) {
      const actionBar = document.querySelector(resultsVisibilityConfig.actionBarSelector);
      if (actionBar instanceof HTMLElement) actionBar.style.display = "none";
    }
    if (resultsVisibilityConfig.printFooterSelector) {
      const printFooter = document.querySelector(resultsVisibilityConfig.printFooterSelector);
      if (printFooter instanceof HTMLElement) printFooter.style.display = "none";
    }
    syncSleevelessPatternInpageNav();
  }

  function renderExpressNeedleHardStop(needleCheck) {
    const mount = document.querySelector("[data-sleeveless-mount]");
    if (mount) {
      const adjustHref = resolveExpressNeedleAdjustHref();
      mount.innerHTML = adjustHref
        ? buildExpressNeedleHardStopHtml(needleCheck, adjustHref)
        : buildExpressNeedleHardStopHtml(needleCheck);
    }
    if (resultsVisibilityConfig.actionBarSelector) {
      const actionBar = document.querySelector(resultsVisibilityConfig.actionBarSelector);
      if (actionBar instanceof HTMLElement) actionBar.style.display = "none";
    }
    if (resultsVisibilityConfig.printFooterSelector) {
      const printFooter = document.querySelector(resultsVisibilityConfig.printFooterSelector);
      if (printFooter instanceof HTMLElement) printFooter.style.display = "none";
    }
    syncSleevelessPatternInpageNav();
  }

  async function refreshPatternTabContent() {
    if (sleevelessPatternRefreshInFlight) {
      sleevelessPatternRefreshQueued = true;
      return;
    }
    sleevelessPatternRefreshInFlight = true;
    try {
    // Skip when nothing that affects the rendered pattern has changed. This runs before the
    // needle-mirror write below so a no-op refresh performs no storage write at all — which is
    // what stops the cross-document `storage` ping-pong that made the diagrams and shaping
    // notation flash (see `sleevelessLastRenderedSignature`). Real edits change the signature and
    // still re-render.
    const incomingSignature = computeSleevelessRenderSignature();
    if (
      incomingSignature !== null &&
      incomingSignature === sleevelessLastRenderedSignature
    ) {
      return;
    }
    if (!isDedicatedSleevelessPatternWorkspacePage()) {
      prepareCustomBuildPatternGeneration({ awaitCharts: false });
    } else if (isEditingSavedCustomPatternProject()) {
      syncAvailableNeedlesMirrorsFromAllSources();
    }
    // Capture the post-mirror signature so the next storage-driven refresh (whose only delta is a
    // bumped `updatedAt`) compares equal and is skipped.
    sleevelessLastRenderedSignature = computeSleevelessRenderSignature();
    const patternMerged = mergedPatternForDisplay(getCurrentPattern());
    const patternData = getPatternData();
    const validation = validatePatternBuilderRequired(patternData);

    const resultsEl = document.getElementById("sg-sleeveless-results");
    const tabsRoot = patternTabsRoot();

    const introEl = document.querySelector("[data-sg-pattern-intro]");
    if (introEl instanceof HTMLElement) {
      introEl.innerHTML = validation.ok
        ? buildSleevelessScreenBasicsSummaryDlHtml(patternMerged, patternData, summaryMetaFromCurrentDraft())
        : "";
    }

    /**
     * Saved projects are restored into the canonical working draft (`kbm_current_pattern`) and then
     * mirrored into `patternBuilderData`. If that mirror becomes stale/partial after quick edits,
     * generation should still succeed from the canonical draft (and the page must not get stuck
     * on the boot "Loading pattern…" message).
     */
    const allowSavedDraftFallback = isEditingSavedCustomPatternProject();

    if (!validation.ok && !allowSavedDraftFallback) {
      updateSleevelessPrintBasicsSummarySlot(patternMerged, patternData, false);
      if (resultsEl) resultsEl.style.display = "none";
      const mount = document.querySelector("[data-sleeveless-mount]");
      const bootMsg = mount?.querySelector(":scope > .sleeveless-pattern-boot-msg");
      if (bootMsg) {
        const labels = validation.missingItems.map((item) => item.label).filter(Boolean);
        bootMsg.textContent = labels.length
          ? `${labels.join(". ")}.`
          : "Pattern data is incomplete.";
      } else if (mount) {
        mount.innerHTML = "";
      }
      syncSleevelessPatternInpageNav();
      setPatternTabsReadiness(tabsRoot, false);
      clearGarmentPatternYarnAction();
      return;
    }

    let genInput;
    let result;
    let effectivePatternMerged = patternMerged;

    try {
      if (isSetInSleeveTesterSampleActive()) {
        genInput = buildSetInSleeveTesterSampleGeneratorInput();
        result = generateSetInSleevePattern(genInput);
      } else {
        genInput = buildGeneratorPatternData(effectivePatternMerged);
        const patternId = String(getCurrentPattern().id || "").trim();
        const dropShoulderSleeveDirection = readDropShoulderSleeveConstruction(patternId);
        result = isSetInSleeveGeneratorInput(genInput)
          ? generateSetInSleevePattern(genInput)
          : isDropShoulderGeneratorInput(genInput)
            ? generateDropShoulderPattern(genInput, { sleeveDirection: dropShoulderSleeveDirection })
            : generateSleevelessBackPattern(genInput);
      }
    } catch (err) {
      if (isSetInSleeveTesterSampleActive()) throw err;
      if (!allowSavedDraftFallback) throw err;
      // Fallback: ignore `patternBuilderData` entirely; render from canonical draft only.
      effectivePatternMerged = mergedPatternForDisplayFromSources(getCurrentPattern(), {});
      genInput = buildCustomBuildEffectivePatternInput({ patternBuilderData: {} });
      const patternId = String(getCurrentPattern().id || "").trim();
      const dropShoulderSleeveDirection = readDropShoulderSleeveConstruction(patternId);
      result = isSetInSleeveGeneratorInput(genInput)
        ? generateSetInSleevePattern(genInput)
        : isDropShoulderGeneratorInput(genInput)
          ? generateDropShoulderPattern(genInput, { sleeveDirection: dropShoulderSleeveDirection })
          : generateSleevelessBackPattern(genInput);
    }

    setPatternTabsReadiness(tabsRoot, true);
    showResults(resultsVisibilityConfig);

    const unit = resolveMeasurementDisplayUnitFromPatternData(
      getCurrentPattern(),
      patternData,
    );

    if (tryExpressNeedleFailSafeBlock(result, effectivePatternMerged, genInput)) {
      updateSleevelessPrintBasicsSummarySlot(patternMerged, patternData, false);
      clearGarmentPatternYarnAction();
      return;
    }

    updateSleevelessPrintBasicsSummarySlot(patternMerged, patternData, true);

    await renderMount(
      effectivePatternMerged,
      result,
      unit,
      genInput,
      isDropShoulderGeneratorInput(genInput)
        ? readDropShoulderSleeveConstruction(String(getCurrentPattern().id || ""))
        : undefined,
    );
    syncGarmentPatternYarnFromRender(genInput, unit, result);
    } catch (err) {
      console.error("[sleeveless] Pattern tab refresh failed:", err);
      clearGarmentPatternYarnAction();
      const mount = document.querySelector("[data-sleeveless-mount]");
      if (mount instanceof HTMLElement) {
        mount.innerHTML =
          `<div class="kbm-warning-box">` +
          `<p><strong>We could not render your pattern.</strong> Please refresh the page and try again.</p>` +
          `</div>`;
      }
    } finally {
      sleevelessPatternRefreshInFlight = false;
      if (sleevelessPatternRefreshQueued) {
        sleevelessPatternRefreshQueued = false;
        // Drain every queued refresh (bust-dart Add, edit drawer, etc.) — not only cross-tab
        // storage events. Previously non-external queued refreshes were silently dropped.
        sleevelessPatternRefreshExternalTrigger = false;
        void refreshPatternTabContent();
      }
    }
  }

  function refreshBetaPatternContent() {
    const canon = getSleevelessGoldenBetaCanonicalPattern();
    const goldenPb = getSleevelessGoldenBetaPatternBuilderData();
    const patternMerged = mergedPatternForDisplayFromSources(canon, goldenPb);
    const patternData = goldenPb;

    const introEl = document.querySelector("[data-sg-pattern-intro]");
    if (introEl instanceof HTMLElement) {
      introEl.innerHTML = buildSleevelessScreenBasicsSummaryDlHtml(patternMerged, patternData, {
        createdAt: canon.createdAt,
        updatedAt: canon.updatedAt,
      });
    }

    const genInput = buildGeneratorPatternDataFromSources(patternMerged, goldenPb);
    if (typeof import.meta !== "undefined" && import.meta.env?.DEV) {
      console.log("[sleeveless beta-pattern] generator input", JSON.parse(JSON.stringify(genInput)));
    }

    const result = generateSleevelessBackPattern(genInput);

    const unit = resolveMeasurementDisplayUnitFromPatternData(
      getCurrentPattern(),
      patternData,
    );

    updateSleevelessPrintBasicsSummarySlot(patternMerged, patternData, true);

    void renderMount(patternMerged, result, unit, genInput);
  }

  export function initSleevelessBetaPatternPage() {
    window.kbmRefreshSleevelessPattern = refreshBetaPatternContent;
    initializeActionBar(resultsVisibilityConfig);
    showResults(resultsVisibilityConfig);
    refreshBetaPatternContent();
  }

  export function initSleevelessPatternBuilderPage() {
    if (sleevelessPatternBuilderPageInitBound) return;
    sleevelessPatternBuilderPageInitBound = true;

    // Install the delegated second-shoulder toggle handler immediately, independent of the render
    // lifecycle. The per-mount call to bindSecondShoulderChecklistToggles() sits behind an async
    // diagram-hydration guard that can be skipped in production; delegation here guarantees the
    // toggle always works.
    ensureSecondShoulderChecklistDelegation();

    // Skip reconciliation when an authoritative `project` id is in the URL — the requested saved
    // project was already loaded as the source of truth and must not be replaced by drift-promotion
    // or an Express-mirror rehydrate.
    if (
      isDedicatedSleevelessPatternWorkspacePage() &&
      isEditingSavedCustomPatternProject() &&
      !hasAuthoritativeUrlSavedPatternId()
    ) {
      ensureSavedCustomPatternSessionHydratedOnPatternPage();
    }

    let hadTabPatternQuery = false;
    try {
      const u = new URL(window.location.href);
      if (u.searchParams.get("tab") === "pattern") {
        hadTabPatternQuery = true;
        u.searchParams.delete("tab");
        const qs = u.searchParams.toString();
        window.history.replaceState({}, "", `${u.pathname}${qs ? `?${qs}` : ""}${u.hash}`);
      }
    } catch {
      /* ignore */
    }

    window.kbmRefreshSleevelessPattern = refreshPatternTabContent;
    bindTabs();
    if (isSleevelessWorkspacePatternPage()) {
      initGarmentPatternYarnDrawer({
        onOpen: () => {
          if (!garmentPatternLastYarnPatternData) return;
          dispatchGarmentYarnDimensions(
            garmentPatternLastYarnPatternData,
            garmentPatternLastYarnUnit,
            { dropShoulderDebug: garmentPatternLastYarnDropShoulderDebug ?? undefined },
          );
        },
      });
    }
    void (async () => {
      await refreshPatternTabContent();
      if (hadTabPatternQuery) activateWizardTab("pattern", { skipRefresh: true });
    })();

    const canonKey = getPatternStorageKey();
    window.addEventListener("storage", (e) => {
      if (!e.key || (e.key !== PATTERN_BUILDER_DATA_KEY && e.key !== canonKey)) return;
      sleevelessPatternRefreshExternalTrigger = true;
      void refreshPatternTabContent();
    });
  }
