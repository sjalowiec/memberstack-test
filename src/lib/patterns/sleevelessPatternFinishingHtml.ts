import {
  buildSleevelessFinishingStepIds,
  sleevelessFinishingStepTitle,
  type SleevelessCardiganFrontEdgeFinishingMode,
  type SleevelessFinishingStepId,
} from "./sleevelessPatternFinishing";
import type { DropShoulderSleeveDirection } from "./dropShoulderSleeveConstruction";
import { DROP_SHOULDER_SLEEVE_DIRECTION_DEFAULT } from "./dropShoulderSleeveConstruction";
import type { NeckbandPickupInstructionViewModel } from "./legoBlocks/neckbandPickup";
import {
  setInJoinShouldersVideoHelpHtml,
  setInSleevePerfectionVideoHelpHtml,
} from "./setInSleeveLearningResources";

export type SleevelessFinishingHtmlDeps = {
  escapeHtml: (s: string) => string;
  glossaryTooltip: (id: number, term: string) => string;
  neckFinishingVideoKey: string;
  neckFinishingButtonLabel: string;
  neckFinishingLeadHtml: string;
};

function stepSlug(id: SleevelessFinishingStepId): string {
  return `finishing-step-${id.replace(/([A-Z])/g, "-$1").toLowerCase()}`;
}

function stepSection(
  stepNumber: number,
  id: SleevelessFinishingStepId,
  title: string,
  bodyHtml: string,
): string {
  const slug = stepSlug(id);
  return `<section class="pattern-finishing-step" aria-labelledby="${slug}">
    <h3 class="pattern-finishing-step__title" id="${slug}">${stepNumber}. ${title}</h3>
    ${bodyHtml}
  </section>`;
}

function blockPiecesBody(deps: SleevelessFinishingHtmlDeps): string {
  return `<ul>
      <li>Lightly steam your pieces to measurements.</li>
      <li>Allow pieces to dry completely before assembly.</li>
      <li>Pin edges flat if needed.</li>
    </ul>
    <p>Blocking before seaming helps neckline and armhole edges relax and makes finishing easier.</p>`;
}

/** Set-in sleeve joins shoulders and the neckband in a different order for each garment. */
type SetInShoulderNeckbandOrder = "cardigan" | "pullover" | "shared";

function setInShoulderNeckbandOrder(isSetInSleeve: boolean, isCardigan: boolean): SetInShoulderNeckbandOrder {
  if (!isSetInSleeve) return "shared";
  return isCardigan ? "cardigan" : "pullover";
}

function joinShouldersLead(order: SetInShoulderNeckbandOrder): string {
  if (order === "cardigan") return "Join both shoulder seams using your preferred method.";
  if (order === "pullover") {
    return "Join one shoulder seam using your preferred method. Leave the other shoulder open.";
  }
  return "Join one shoulder using your preferred method.";
}

function joinShouldersBody(
  deps: SleevelessFinishingHtmlDeps,
  isSetInSleeve = false,
  isCardigan = false,
): string {
  const video = isSetInSleeve ? setInJoinShouldersVideoHelpHtml() : "";
  const lead = joinShouldersLead(setInShoulderNeckbandOrder(isSetInSleeve, isCardigan));
  return `<p class="pattern-finishing-lead">${lead}${video ? ` ${video}` : ""}</p>
    <ul>
      <li>${deps.glossaryTooltip(745, "Linker")}</li>
      <li>crochet slip stitch</li>
      <li>machine bind-off method</li>
    </ul>`;
}

function finishArmholesBody(deps: SleevelessFinishingHtmlDeps): string {
  return `<ul>
      <li>Work both armhole trims the same way as the neckband.</li>
      <li>Use the neckband video in the Finish Neckline step as a guide for finishing the armholes.</li>
      <li>Be sure to grade the tension as you knit the band.</li>
    </ul>
    <p class="pattern-finishing-video-help pattern-help-link no-print">
      <span class="pattern-finishing-video-help__lead"><i class="fa-solid fa-play"></i> Same technique as the neckband:</span>
      <span class="pattern-finishing-video-help__links">
        <button type="button" class="pattern-help-link__button" data-sleeveless-help-video="${deps.neckFinishingVideoKey}" aria-haspopup="dialog"><i class="fa-solid fa-play"></i> ${deps.escapeHtml(
          deps.neckFinishingButtonLabel,
        )}</button>
      </span>
    </p>`;
}

const TURNING_ROW_GLOSSARY_ID = 324;

function finishFrontEdgesPickupBody(
  pickupSts: number | undefined,
  deps: SleevelessFinishingHtmlDeps,
  linkTurningRow: boolean,
): string {
  const xx =
    pickupSts !== undefined && Number.isFinite(pickupSts) && pickupSts > 0
      ? String(Math.round(pickupSts))
      : "the calculated number of";
  const firstTurningRow = linkTurningRow
    ? deps.glossaryTooltip(TURNING_ROW_GLOSSARY_ID, "turning row")
    : "turning row";
  return `<ul>
      <li>Pick up approximately ${xx} stitches evenly along one front edge, beginning at the hem and ending at the neckline.</li>
      <li>Knit the first side of the band.</li>
      <li>Knit 1 ${firstTurningRow}.</li>
      <li>Knit the second side of the band.</li>
      <li>Bind off loosely.</li>
      <li>Fold the band on the turning row and stitch it down.</li>
      <li>Repeat for the opposite front edge, adding buttonholes if desired.</li>
    </ul>`;
}

function finishFrontEdgesVerticalBandBody(): string {
  return `<p class="pattern-finishing-lead">For a V-neck cardigan, a vertical front band is often the most practical machine-knitting method. Instead of picking up the entire front edge and V-neck opening across the needle bed, knit each front band separately and attach it to the cardigan front.</p>
    <ol>
      <li>Decide the finished band width.</li>
      <li>Cast on the number of stitches needed for the band width.</li>
      <li>Knit the band vertically to match the front edge length.</li>
      <li>Work buttonholes on the buttonhole band as needed.</li>
      <li>Attach the band to the cardigan front as you knit, or sew it on after knitting.</li>
      <li>Repeat for the second front band.</li>
    </ol>
    <p>For many adult V-neck cardigans, there may not be enough needles available to pick up the entire front edge, V opening, and back neck in one piece. Vertical bands avoid that problem and give a clean, stable finish.</p>`;
}

function finishFrontEdgesBody(
  mode: SleevelessCardiganFrontEdgeFinishingMode,
  pickupSts: number | undefined,
  deps: SleevelessFinishingHtmlDeps,
  linkTurningRow: boolean,
): string {
  if (mode === "verticalBand") {
    return finishFrontEdgesVerticalBandBody();
  }
  return finishFrontEdgesPickupBody(pickupSts, deps, linkTurningRow);
}

/** Catalog pages for the neckline help links. Chosen from the same key as the modal button. */
function necklineFinishingCatalogLink(deps: SleevelessFinishingHtmlDeps): { href: string; label: string } {
  if (deps.neckFinishingVideoKey === "vNeckBandFinishing") {
    return { href: "/videos/386", label: "V-Neck Finishing Instructions" };
  }
  return { href: "/videos/695", label: "Round Neck Finishing Instructions" };
}

function necklineFinishingHelpBody(deps: SleevelessFinishingHtmlDeps): string {
  const link = necklineFinishingCatalogLink(deps);
  return `<aside class="pattern-finishing-neck-help pattern-finishing-video-help no-print" aria-label="Need help finishing the neckline?">
      <p class="pattern-finishing-neck-help__title"><i class="fa-solid fa-circle-question"></i> Need help finishing the neckline?</p>
      <p class="pattern-finishing-neck-help__lead">Watch the video that matches your pattern:</p>
      <ul class="pattern-finishing-neck-help__links">
        <li><a class="pattern-help-link__anchor" href="${link.href}" target="_blank" rel="noopener noreferrer"><i class="fa-solid fa-play"></i> ${link.label}</a></li>
      </ul>
    </aside>`;
}

function finishNecklineBody(
  deps: SleevelessFinishingHtmlDeps,
  neckbandPickup: NeckbandPickupInstructionViewModel | null | undefined,
  isSetInSleeve = false,
  isCardigan = false,
): string {
  const order = setInShoulderNeckbandOrder(isSetInSleeve, isCardigan);
  const listItems: string[] = [];
  if (neckbandPickup) {
    listItems.push(`<li>${deps.escapeHtml(neckbandPickup.primaryText)}</li>`);
    if (neckbandPickup.estimateNoteText) {
      listItems.push(`<li>${deps.escapeHtml(neckbandPickup.estimateNoteText)}</li>`);
    }
  }
  if (order === "cardigan") {
    listItems.push("<li>Knit and attach the neckband.</li>");
  } else if (order === "pullover") {
    listItems.push("<li>Knit and attach the neckband with the other shoulder open.</li>");
  }
  listItems.push("<li>Work the neckline trim or neckband.</li>");
  listItems.push("<li>Finish the neckband as desired.</li>");
  if (order === "pullover") {
    listItems.push("<li>Join the second shoulder seam and close the neckband seam.</li>");
  } else if (order === "shared") {
    listItems.push("<li>Join the remaining shoulder seam and neckband seam.</li>");
  }
  const warningHtml = neckbandPickup?.needleLimitWarning
    ? `\n    <p class="sg-pattern-soft-warning" role="status">${deps.escapeHtml(neckbandPickup.needleLimitWarning)}</p>`
    : "";
  return `<ul>
      ${listItems.join("\n      ")}
    </ul>${warningHtml}
    ${deps.neckFinishingLeadHtml}
    <p class="pattern-finishing-video-help pattern-help-link no-print">
      <span class="pattern-finishing-video-help__lead"><i class="fa-solid fa-play"></i> Helpful video for finishing:</span>
      <span class="pattern-finishing-video-help__links">
        <button type="button" class="pattern-help-link__button" data-sleeveless-help-video="${deps.neckFinishingVideoKey}" aria-haspopup="dialog"><i class="fa-solid fa-play"></i> ${deps.escapeHtml(
          deps.neckFinishingButtonLabel,
        )}</button>
      </span>
    </p>
    ${isSetInSleeve ? "" : necklineFinishingHelpBody(deps)}`;
}

function dropShoulderSleeveArmholeAttachStepsHtml(): string {
  return `<ul>
      <li>Hang the armhole edge with the right side facing.</li>
      <li>Hang the live sleeve stitches.</li>
      <li>Pull the sleeve stitches through the armhole edge.</li>
      <li>Knit 1 row.</li>
      <li>Bind off.</li>
    </ul>`;
}

function setInSleeveAttachBody(): string {
  const video = setInSleevePerfectionVideoHelpHtml();
  return `<ul>
      <li>Lay the front and back flat with the shoulder seams joined and the side seams open.</li>
      <li>Match the center of the sleeve cap to the shoulder seam.</li>
      <li>Match the sleeve-cap underarm edges to the corresponding armhole underarm edges.</li>
      <li>Pin or clip the sleeve cap evenly around the armhole, matching shaping points.</li>
      <li>Seam the sleeve cap into the armhole.${video ? ` ${video}` : ""}</li>
      <li>Repeat for the second sleeve.</li>
    </ul>`;
}

function attachSleevesBody(sleeveDirection: DropShoulderSleeveDirection, isSetInSleeve: boolean): string {
  if (isSetInSleeve) return setInSleeveAttachBody();
  if (sleeveDirection === "top-down") {
    return `<p>If you picked up stitches from the armhole, your sleeve is already attached.</p>
    <p>If you began the sleeve with a scrap cast-on, attach the sleeve to the armhole as follows:</p>
    ${dropShoulderSleeveArmholeAttachStepsHtml()}`;
  }
  return `<p>If you bound off the sleeve, sew the sleeve into the armhole.</p>
    <p>If the sleeve stitches are on waste yarn, attach the sleeve to the armhole as follows:</p>
    ${dropShoulderSleeveArmholeAttachStepsHtml()}`;
}

function attachSleevesPrintLine(
  stepNumber: number,
  sleeveDirection: DropShoulderSleeveDirection,
  isSetInSleeve: boolean,
): string {
  if (isSetInSleeve) {
    return `${stepNumber}. Attach sleeves: lay the front and back flat with the shoulder seams joined and the side seams open; match the center of the sleeve cap to the shoulder seam; match the sleeve-cap underarm edges to the corresponding armhole underarm edges; pin or clip the sleeve cap evenly around the armhole, matching shaping points; seam the sleeve cap into the armhole; repeat for the second sleeve.`;
  }
  const attachSteps =
    "hang the armhole edge with the right side facing; hang the live sleeve stitches; pull the sleeve stitches through the armhole edge; knit 1 row; bind off";
  if (sleeveDirection === "top-down") {
    return `${stepNumber}. Attach sleeves: if you picked up stitches from the armhole, the sleeve is already attached; if you began with a scrap cast-on, ${attachSteps}.`;
  }
  return `${stepNumber}. Attach sleeves: if you bound off the sleeve, sew it into the armhole; if the sleeve stitches are on waste yarn, ${attachSteps}.`;
}

function seamingVideoHelp(): string {
  return `<p class="pattern-finishing-video-help pattern-help-link no-print">
      <span class="pattern-finishing-video-help__lead"><i class="fa-solid fa-play"></i> Helpful video for seaming:</span>
      <span class="pattern-finishing-video-help__links">
        <button type="button" class="pattern-help-link__button" data-sleeveless-help-video="seamingPuttingItAllTogether" aria-haspopup="dialog"><i class="fa-solid fa-play"></i> Seaming – Putting It All Together</button>
      </span>
    </p>`;
}

function joinSideSeamsBody(isDropShoulder: boolean, isSetInSleeve: boolean): string {
  if (isSetInSleeve) {
    return `<ul>
      <li>Fold the sweater with right sides together, matching the front and back edges and sleeve underarm edges.</li>
      <li>Match any markers placed during knitting.</li>
      <li>Starting at the sleeve cuff, seam along the sleeve underarm to the body underarm, then continue down the body side seam to the hem.</li>
      <li>Repeat for the other side.</li>
    </ul>
    ${seamingVideoHelp()}`;
  }
  if (isDropShoulder) {
    return `<ul>
      <li>Match armhole edges and hem.</li>
      <li>Match markers (if added).</li>
      <li>Join side seams from cuff to hem.</li>
    </ul>`;
  }
  return `<ul>
      <li>Match armhole edges and hem.</li>
      <li>Match markers (if added).</li>
      <li>Seam from hem to underarm.</li>
    </ul>
    ${seamingVideoHelp()}`;
}

function finalPressingBody(): string {
  return `<ul>
      <li>Lightly steam seams if needed.</li>
      <li>Weave in ends.</li>
      <li>Allow garment to rest before wearing.</li>
    </ul>`;
}

function joinCenterSeamsBody(centerSeams: "pullover" | "cardigan" | undefined): string {
  if (centerSeams === "cardigan") {
    return `<ul>
      <li>Sew the left back and the right back together along the center-back seam. The seam stitch on each edge is the seam allowance.</li>
      <li>Leave the fronts open for the front bands.</li>
    </ul>`;
  }
  return `<ul>
      <li>Sew the left front and the right front together along the center-front seam.</li>
      <li>Sew the left back and the right back together along the center-back seam.</li>
      <li>The seam stitch on each edge is the seam allowance.</li>
    </ul>`;
}

function stepBodyHtml(
  id: SleevelessFinishingStepId,
  deps: SleevelessFinishingHtmlDeps,
  cardiganFrontEdgeFinishingMode: SleevelessCardiganFrontEdgeFinishingMode | undefined,
  frontEdgePickupSts: number | undefined,
  isDropShoulder: boolean,
  dropShoulderSleeveDirection: DropShoulderSleeveDirection,
  neckbandPickup: NeckbandPickupInstructionViewModel | null | undefined,
  isSetInSleeve: boolean,
  centerSeams: "pullover" | "cardigan" | undefined,
  isCardigan: boolean,
): string {
  switch (id) {
    case "blockPieces":
      return blockPiecesBody(deps);
    case "joinCenterSeams":
      return joinCenterSeamsBody(centerSeams);
    case "joinShoulders":
      return joinShouldersBody(deps, isSetInSleeve, isCardigan);
    case "finishArmholes":
      return finishArmholesBody(deps);
    case "finishFrontEdges":
      return finishFrontEdgesBody(
        cardiganFrontEdgeFinishingMode ?? "pickup",
        frontEdgePickupSts,
        deps,
        isSetInSleeve,
      );
    case "finishNeckline":
      return finishNecklineBody(deps, neckbandPickup, isSetInSleeve, isCardigan);
    case "attachSleeves":
      return attachSleevesBody(dropShoulderSleeveDirection, isSetInSleeve);
    case "joinSideSeams":
      return joinSideSeamsBody(isDropShoulder, isSetInSleeve);
    case "finalPressing":
      return finalPressingBody();
    default:
      return "";
  }
}

export function buildSleevelessFinishingStepsHtml(options: {
  isCardigan: boolean;
  isDropShoulder?: boolean;
  isSetInSleeve?: boolean;
  dropShoulderSleeveDirection?: DropShoulderSleeveDirection;
  cardiganFrontEdgeFinishingMode?: SleevelessCardiganFrontEdgeFinishingMode;
  frontEdgePickupSts?: number;
  neckbandPickup?: NeckbandPickupInstructionViewModel | null;
  centerSeams?: "pullover" | "cardigan";
  deps: SleevelessFinishingHtmlDeps;
}): string {
  const isSetInSleeve = options.isSetInSleeve === true;
  const isDropShoulder = options.isDropShoulder === true && !isSetInSleeve;
  const dropShoulderSleeveDirection =
    options.dropShoulderSleeveDirection ?? DROP_SHOULDER_SLEEVE_DIRECTION_DEFAULT;
  const ids = buildSleevelessFinishingStepIds({
    isCardigan: options.isCardigan,
    isDropShoulder,
    isSetInSleeve,
    centerSeams: options.centerSeams,
  });
  const frontEdgeMode =
    options.isCardigan ? (options.cardiganFrontEdgeFinishingMode ?? "pickup") : undefined;
  const sections = ids.map((id, index) =>
    stepSection(
      index + 1,
      id,
      sleevelessFinishingStepTitle(id, { isSetInSleeve }),
      stepBodyHtml(
        id,
        options.deps,
        frontEdgeMode,
        options.frontEdgePickupSts,
        isDropShoulder,
        dropShoulderSleeveDirection,
        options.neckbandPickup,
        isSetInSleeve,
        options.centerSeams,
        options.isCardigan,
      ),
    ),
  );
  const inner = sections.join("\n\n");
  return '<div class="pattern-finishing-steps">\n' + inner + "\n</div>";
}

function finishFrontEdgesPrintLine(
  stepNumber: number,
  mode: SleevelessCardiganFrontEdgeFinishingMode,
  frontEdgePickupSts: number | undefined,
): string {
  if (mode === "verticalBand") {
    return `${stepNumber}. Finish front edges: knit each front band vertically to match the front edge length; work buttonholes on the buttonhole band as needed; attach each band as you knit or sew on after knitting; repeat for the second front band.`;
  }
  const xx =
    frontEdgePickupSts !== undefined &&
    Number.isFinite(frontEdgePickupSts) &&
    frontEdgePickupSts > 0
      ? String(Math.round(frontEdgePickupSts))
      : "approximately the calculated number of";
  return `${stepNumber}. Finish front edges: pick up ${xx} stitches evenly along each front edge from hem to neckline; work the band, bind off loosely, and repeat on the opposite edge (add buttonholes if desired).`;
}

function joinShouldersPrintLine(stepNumber: number, order: SetInShoulderNeckbandOrder): string {
  if (order === "cardigan") return `${stepNumber}. Join both shoulder seams with your preferred method.`;
  if (order === "pullover") {
    return `${stepNumber}. Join one shoulder seam with your preferred method. Leave the other shoulder open.`;
  }
  return `${stepNumber}. Join shoulders with your preferred method.`;
}

function necklineClosingInstructions(order: SetInShoulderNeckbandOrder): string {
  if (order === "cardigan") {
    return "Knit and attach the neckband. Work trim or neckband, finish as desired.";
  }
  if (order === "pullover") {
    return "Knit and attach the neckband with the other shoulder open. Work trim or neckband, finish as desired, then join the second shoulder seam and close the neckband seam.";
  }
  return "Work trim or neckband, finish as desired, join the remaining shoulder and neckband seams.";
}

function finishNecklinePrintLine(
  stepNumber: number,
  neckbandPickup: NeckbandPickupInstructionViewModel | null | undefined,
  order: SetInShoulderNeckbandOrder,
): string {
  const closing = necklineClosingInstructions(order);
  if (!neckbandPickup) {
    if (order === "shared") {
      return `${stepNumber}. Finish the neckline (work trim or neckband, finish as desired, join the remaining shoulder and neckband seams).`;
    }
    return `${stepNumber}. Finish the neckline: ${closing}`;
  }
  const note =
    neckbandPickup.estimateNoteText !== undefined
      ? ` ${neckbandPickup.estimateNoteText}`
      : "";
  const instructions = `${stepNumber}. Finish the neckline: ${neckbandPickup.primaryText}${note} ${closing}`;
  if (!neckbandPickup.needleLimitWarning) return instructions;
  return `${instructions}<p class="print-warnings" role="status">${escapePrintText(neckbandPickup.needleLimitWarning)}</p>`;
}

function escapePrintText(value: string): string {
  return value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

export function buildSleevelessFinishingPrintListHtml(options: {
  isCardigan: boolean;
  isDropShoulder?: boolean;
  isSetInSleeve?: boolean;
  dropShoulderSleeveDirection?: DropShoulderSleeveDirection;
  cardiganFrontEdgeFinishingMode?: SleevelessCardiganFrontEdgeFinishingMode;
  frontEdgePickupSts?: number;
  neckbandPickup?: NeckbandPickupInstructionViewModel | null;
  centerSeams?: "pullover" | "cardigan";
}): string {
  const isSetInSleeve = options.isSetInSleeve === true;
  const isDropShoulder = options.isDropShoulder === true && !isSetInSleeve;
  const dropShoulderSleeveDirection =
    options.dropShoulderSleeveDirection ?? DROP_SHOULDER_SLEEVE_DIRECTION_DEFAULT;
  const ids = buildSleevelessFinishingStepIds({
    isCardigan: options.isCardigan,
    isDropShoulder,
    isSetInSleeve,
    centerSeams: options.centerSeams,
  });
  const items: string[] = [];
  const shoulderNeckbandOrder = setInShoulderNeckbandOrder(isSetInSleeve, options.isCardigan);

  for (let i = 0; i < ids.length; i++) {
    const id = ids[i]!;
    const n = i + 1;
    switch (id) {
      case "blockPieces":
        items.push(`${n}. Optional: block pieces to measurements; allow to dry.`);
        break;
      case "joinCenterSeams":
        items.push(
          options.centerSeams === "cardigan"
            ? `${n}. Join center seams: sew the left and right backs together along the center-back seam. The seam stitch on each edge is the seam allowance. Leave the fronts open for the bands.`
            : `${n}. Join center seams: sew the left and right fronts together along the center-front seam, and the left and right backs together along the center-back seam. The seam stitch on each edge is the seam allowance.`,
        );
        break;
      case "joinShoulders":
        items.push(joinShouldersPrintLine(n, shoulderNeckbandOrder));
        break;
      case "finishArmholes":
        items.push(
          `${n}. Finish both armholes (work trims to match your yarn and tension; use the neckband technique as a guide).`,
        );
        break;
      case "finishFrontEdges":
        items.push(
          finishFrontEdgesPrintLine(
            n,
            options.cardiganFrontEdgeFinishingMode ?? "pickup",
            options.frontEdgePickupSts,
          ),
        );
        break;
      case "finishNeckline":
        items.push(finishNecklinePrintLine(n, options.neckbandPickup, shoulderNeckbandOrder));
        break;
      case "attachSleeves":
        items.push(attachSleevesPrintLine(n, dropShoulderSleeveDirection, isSetInSleeve));
        break;
      case "joinSideSeams":
        items.push(
          isSetInSleeve
            ? `${n}. Join side and sleeve seams: fold the sweater with right sides together, matching the front and back edges and sleeve underarm edges; match any markers placed during knitting; starting at the sleeve cuff, seam along the sleeve underarm to the body underarm, then continue down the body side seam to the hem; repeat for the other side.`
            : isDropShoulder
              ? `${n}. Join side seams: match armhole edges and hem; match markers (if added); join side seams from cuff to hem.`
              : `${n}. Join side seams from hem toward underarm, matching edges.`,
        );
        break;
      case "finalPressing":
        items.push(`${n}. Weave in ends; lightly steam if needed; allow the garment to rest before wearing.`);
        break;
      default:
        break;
    }
  }

  return items.map((line) => `<li>${line}</li>`).join("\n    ");
}
