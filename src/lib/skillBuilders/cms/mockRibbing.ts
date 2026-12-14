import type { CmsSkillBuilderDocument } from "./document";
import { mockRibbingPromotion } from "./promotion";

/** Unpublished test Skill Builder. Videos are existing Learning Library IDs. */
export function mockRibbingDocument(): CmsSkillBuilderDocument {
  return {
    title: "Mock Ribbing",
    slug: "mock-ribbing",
    catalogDescription: "Practice a mock rib hem, then try variations and seaming.",
    introductionHtml:
      "<p>Mock ribbing is a quick hem that looks like ribbing. You can knit it on a single-bed machine.</p>",
    thumbnailUrl: "/images/skill-builders/mock-rib-thumbnail.gif",
    thumbnailAlt: "",
    practice: {
      descriptionHtml: "<p>You will knit a mock rib hem and look at how the edge pulls in.</p>",
      bullets: [
        "Knit a basic mock rib hem",
        "Compare needle arrangements",
        "Seam a mock rib edge",
      ],
    },
    videos: [
      { contentId: "515", introHtml: "<p>Start with the basic mock rib.</p>" },
      { contentId: "871", introHtml: "" },
      { contentId: "697", introHtml: "" },
      { contentId: "865", introHtml: "<p>When the sample is off the machine, seam the edge.</p>" },
    ],
    atYourMachine: {
      introHtml: "<p>Use yarn you already know.</p>",
      steps: [
        "<p>Knit a few rows, then begin the mock rib hem.</p>",
        "<p>Knit a short sample and look at the folded edge.</p>",
        "<p>Seam one edge and see how the rib meets.</p>",
      ],
    },
    sueTipHtml: "<p>A light weight helps if the hem rides up while you knit.</p>",
    experiment: {
      heading: "Try another needle arrangement",
      instructionsHtml: "<p>Knit a second short sample with a different mock rib arrangement.</p>",
      questions: ["Which edge pulls in more?"],
    },
    further: { videos: [], links: [] },
    putToWork: { href: "", buttonText: "" },
    promotion: mockRibbingPromotion(),
  };
}
