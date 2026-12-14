import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

import { toPublicSkillBuilderCatalogItems } from "./catalog";
import { mockRibbingDocument } from "./mockRibbing";
import { practiceCheckStorageKey, practiceStepClickKeepsCheckbox, practiceStepKey, readPracticeCheckMap } from "./practiceChecks";
import { cmsRichTextIsEmpty, sanitizeCmsMachineStep, sanitizeCmsRichText } from "./richText";
import { isReservedSkillBuilderSlug, slugFromTitle } from "./slug";
import {
  createMemorySkillBuilderRepository,
  createSkillBuilder,
  duplicateSkillBuilder,
  listPublishedSkillBuilders,
  saveSkillBuilder,
  WATSON_SKILL_BUILDER_SCHEMA_SQL,
} from "./store";
import { validateSkillBuilderDocument } from "./document";
import { resolveCmsCatalogVideo } from "./videos";
import { buildCmsSkillBuilderView, canViewCmsSkillBuilder, toCmsSkillBuilderPublicPreview } from "./view";
import { SKILL_BUILDER_FEEDBACK_CATALOG } from "../skillBuilderFeedback";

describe("Skill Builder editor documents", () => {
  it("turns a title into an editable slug and keeps original addresses reserved", () => {
    expect(slugFromTitle("Mock Ribbing")).toBe("mock-ribbing");
    expect(slugFromTitle("E-Wrap Cast On Basics")).toBe("e-wrap-cast-on-basics");
    expect(isReservedSkillBuilderSlug("e-wrap-cast-on-basics")).toBe(true);
    expect(isReservedSkillBuilderSlug("short-rows")).toBe(true);
    expect(isReservedSkillBuilderSlug("join-beautiful-shoulder-seams")).toBe(true);
  });

  it("keeps bold and italic and drops scripts", () => {
    const clean = sanitizeCmsRichText("<p>Hello <b>mock</b> <i>rib</i></p><script>alert(1)</script>");
    expect(clean).toContain("<strong>mock</strong>");
    expect(clean).toContain("<em>rib</em>");
    expect(clean.toLowerCase()).not.toContain("script");
    expect(cmsRichTextIsEmpty("<p><br></p>")).toBe(true);
  });

  it("keeps bold, italics, line breaks, and safe links in a machine step", () => {
    const clean = sanitizeCmsMachineStep(
      '<div>First line</div><div>Use a <b>light</b> <i>weight</i>.</div><p>See <a href="/glossary/back-bed" class="glossary-link">back bed</a> and <a href="https://example.com" onclick="alert(1)">the site</a> <a href="javascript:alert(1)">bad</a></p><script>alert(1)</script>',
    );
    expect(clean).toContain("First line<br>Use a <strong>light</strong> <em>weight</em>.");
    expect(clean).toContain('<a href="/glossary/back-bed" class="glossary-link">back bed</a>');
    expect(clean).toContain('<a href="https://example.com">the site</a>');
    expect(clean).toContain("bad");
    expect(clean).not.toContain("javascript");
    expect(clean).not.toContain("onclick");
    expect(clean.toLowerCase()).not.toContain("script");
  });

  it("leaves links out of the other writing fields and keeps a plain step", () => {
    const other = sanitizeCmsRichText('<p>See <a href="/glossary/back-bed">back bed</a></p>');
    expect(other).not.toContain("<a");
    expect(other).toContain("back bed");

    const saved = validateSkillBuilderDocument(
      {
        ...mockRibbingDocument(),
        atYourMachine: {
          introHtml: "",
          steps: [
            "Knit a few rows.",
            '<p>Check the <a href="https://knititnow.com/glossary/back-bed/">back bed</a>.</p>',
          ],
        },
      },
      { intent: "draft" },
    );
    expect(saved.ok).toBe(true);
    if (!saved.ok) return;
    expect(saved.document.atYourMachine.steps).toEqual([
      "<p>Knit a few rows.</p>",
      '<p>Check the <a href="/glossary/back-bed" class="glossary-link">back bed</a>.</p>',
    ]);
  });

  it("does not keep encoding a plain step that already contains entities", () => {
    const once = sanitizeCmsMachineStep("Cast on with &amp;amp;lt;a href");
    const twice = sanitizeCmsMachineStep(once);
    expect(once).toBe("<p>Cast on with &amp;amp;lt;a href</p>");
    expect(twice).toBe(once);
  });

  it("turns a nonbreaking space before a glossary link into an ordinary space", () => {
    const expected =
      'ravel cord <a href="/glossary/scrap-and-ravel-cast-on" class="glossary-link">scrap and ravel cast on</a>';
    const stored = [
      'ravel cord&nbsp;<a href="/glossary/scrap-and-ravel-cast-on">scrap and ravel cast on</a>',
      'ravel cord&amp;nbsp;<a href="/glossary/scrap-and-ravel-cast-on">scrap and ravel cast on</a>',
      'ravel cord&amp;amp;nbsp;<a href="/glossary/scrap-and-ravel-cast-on">scrap and ravel cast on</a>',
      "ravel cord\u00A0<a href=\"/glossary/scrap-and-ravel-cast-on\">scrap and ravel cast on</a>",
      'ravel cord&#160;<a href="/glossary/scrap-and-ravel-cast-on">scrap and ravel cast on</a>',
      'ravel cord&#xA0;<a href="/glossary/scrap-and-ravel-cast-on">scrap and ravel cast on</a>',
      'ravel cord&amp;#160;<a href="/glossary/scrap-and-ravel-cast-on">scrap and ravel cast on</a>',
    ];

    for (const step of stored) {
      const once = sanitizeCmsMachineStep(step);
      const twice = sanitizeCmsMachineStep(once);
      const thrice = sanitizeCmsMachineStep(twice);
      expect(once).toBe(expected);
      expect(twice).toBe(once);
      expect(thrice).toBe(once);
      expect(once).not.toContain("nbsp");
      expect(once).not.toContain("&amp;amp;");
    }
  });

  it("keeps glossary links, formatting, and line breaks while cleaning a machine step", () => {
    const once = sanitizeCmsMachineStep(
      "<p>Use a <b>light</b>&nbsp;weight.<br>Hang a ravel cord&amp;nbsp;<a href=\"/glossary/scrap-and-ravel-cast-on\" class=\"glossary-link\">scrap and ravel cast on</a> and an <i>open</i> stitch.</p>",
    );
    const twice = sanitizeCmsMachineStep(once);
    expect(once).toBe(
      '<p>Use a <strong>light</strong> weight.<br>Hang a ravel cord <a href="/glossary/scrap-and-ravel-cast-on" class="glossary-link">scrap and ravel cast on</a> and an <em>open</em> stitch.</p>',
    );
    expect(twice).toBe(once);
  });

  it("leaves an ordinary ampersand in a machine step encoded once", () => {
    const once = sanitizeCmsMachineStep("<p>Fish &amp; chips</p>");
    expect(once).toBe("<p>Fish &amp; chips</p>");
    expect(sanitizeCmsMachineStep(once)).toBe(once);
    expect(sanitizeCmsRichText("<p>Keep&amp;nbsp;this</p>")).toBe("<p>Keep&amp;nbsp;this</p>");
  });

  it("cleans the encoded Mock Ribbing step without changing the other steps", () => {
    const original = mockRibbingDocument();
    const saved = validateSkillBuilderDocument(
      {
        ...original,
        atYourMachine: {
          ...original.atYourMachine,
          steps: [
            original.atYourMachine.steps[0] ?? "",
            'ravel cord&amp;nbsp;<a href="/glossary/scrap-and-ravel-cast-on" class="glossary-link">scrap and ravel cast on</a><br>Next row.',
            original.atYourMachine.steps[2] ?? "",
          ],
        },
      },
      { intent: "draft" },
    );
    expect(saved.ok).toBe(true);
    if (!saved.ok) return;
    expect(saved.document.introductionHtml).toBe(original.introductionHtml);
    expect(saved.document.sueTipHtml).toBe(original.sueTipHtml);
    expect(saved.document.atYourMachine.introHtml).toBe(original.atYourMachine.introHtml);
    expect(saved.document.atYourMachine.steps[0]).toBe(original.atYourMachine.steps[0]);
    expect(saved.document.atYourMachine.steps[2]).toBe(original.atYourMachine.steps[2]);
    expect(saved.document.atYourMachine.steps[1]).toBe(
      'ravel cord <a href="/glossary/scrap-and-ravel-cast-on" class="glossary-link">scrap and ravel cast on</a><br>Next row.',
    );

    const again = validateSkillBuilderDocument(saved.document, { intent: "publish" });
    expect(again.ok).toBe(true);
    if (!again.ok) return;
    expect(again.document.atYourMachine.steps).toEqual(saved.document.atYourMachine.steps);
  });

  it("does not treat a glossary link click as a checkbox click", () => {
    const link = { closest: (selector: string) => (selector === "a[href]" ? {} : null) };
    const text = { closest: () => null };
    expect(practiceStepClickKeepsCheckbox(link as unknown as EventTarget)).toBe(true);
    expect(practiceStepClickKeepsCheckbox(text as unknown as EventTarget)).toBe(false);
    expect(practiceStepClickKeepsCheckbox(null)).toBe(false);
  });

  it("saves an incomplete draft and refuses an incomplete publish", async () => {
    const repo = createMemorySkillBuilderRepository();
    const draft = await createSkillBuilder({ intent: "draft", document: { title: "" } }, repo);
    expect(draft.ok).toBe(true);

    const published = await createSkillBuilder(
      { intent: "publish", document: { title: "Only a title" } },
      repo,
    );
    expect(published.ok).toBe(false);
    if (!published.ok) expect(published.field).toBe("catalogDescription");
  });

  it("rejects a slug already used by an original Skill Builder", () => {
    const result = validateSkillBuilderDocument(
      { ...mockRibbingDocument(), slug: "short-rows" },
      { intent: "draft" },
    );
    expect(result.ok).toBe(false);
  });
});

describe("Mock Ribbing draft", () => {
  it("stores the four Learning Library videos and can be reopened, published, and unpublished", async () => {
    const repo = createMemorySkillBuilderRepository();
    const created = await createSkillBuilder(
      { intent: "draft", document: mockRibbingDocument() },
      repo,
    );
    expect(created.ok).toBe(true);
    if (!created.ok) return;

    expect(created.record.status).toBe("draft");
    expect(created.record.document.videos.map((video) => video.contentId)).toEqual([
      "515",
      "871",
      "697",
      "865",
    ]);
    expect(created.record.reactionId.startsWith("skill-builder-cms-")).toBe(true);

    const reopened = await saveSkillBuilder(
      created.record.id,
      {
        intent: "draft",
        document: {
          ...created.record.document,
          catalogDescription: "Practice mock ribbing on your machine.",
        },
      },
      repo,
    );
    expect(reopened.ok).toBe(true);
    if (!reopened.ok) return;
    expect(reopened.record.document.catalogDescription).toBe("Practice mock ribbing on your machine.");

    const published = await saveSkillBuilder(
      created.record.id,
      { intent: "publish", document: reopened.record.document },
      repo,
    );
    expect(published.ok).toBe(true);
    if (!published.ok) return;
    expect(published.record.status).toBe("published");

    const cards = toPublicSkillBuilderCatalogItems(await listPublishedSkillBuilders(repo));
    expect(cards.map((card) => card.href)).toEqual(["/learn/skill-builders/mock-ribbing"]);
    expect(cards[0]?.title).toBe("Mock Ribbing");
    expect(cards[0]?.image).toBe("/images/skill-builders/mock-rib-thumbnail.gif");
    expect(published.record.publishedAt).toBeTruthy();

    const cleared = await saveSkillBuilder(
      created.record.id,
      {
        intent: "publish",
        document: { ...published.record.document, thumbnailUrl: "" },
      },
      repo,
    );
    expect(cleared.ok).toBe(true);
    if (!cleared.ok) return;
    expect(cleared.record.status).toBe("published");
    expect(cleared.record.publishedAt).toBe(published.record.publishedAt);
    expect(toPublicSkillBuilderCatalogItems(await listPublishedSkillBuilders(repo))[0]?.image).toBe("");

    const restored = await saveSkillBuilder(
      created.record.id,
      { intent: "publish", document: published.record.document },
      repo,
    );
    expect(restored.ok).toBe(true);
    if (!restored.ok) return;
    expect(restored.record.status).toBe("published");
    expect(restored.record.publishedAt).toBe(published.record.publishedAt);

    const hidden = await saveSkillBuilder(
      created.record.id,
      { intent: "unpublish", document: published.record.document },
      repo,
    );
    expect(hidden.ok).toBe(true);
    if (!hidden.ok) return;
    expect(hidden.record.status).toBe("draft");
    expect(await listPublishedSkillBuilders(repo)).toEqual([]);

    const copy = await duplicateSkillBuilder(created.record.id, repo);
    expect(copy.ok).toBe(true);
    if (!copy.ok) return;
    expect(copy.record.status).toBe("draft");
    expect(copy.record.slug).toBe("mock-ribbing-copy");
    expect(copy.record.title).toBe("Mock Ribbing (copy)");
    expect(copy.record.id).not.toBe(created.record.id);
  });

  it("resolves the Mock Ribbing video ids from the Learning Library", () => {
    expect(resolveCmsCatalogVideo("515")).toMatchObject({
      title: "Mock Ribbing",
      accessLevel: "member",
    });
    expect(resolveCmsCatalogVideo("871")?.title).toBe("Mock Ribbing How To");
    expect(resolveCmsCatalogVideo("697")?.title).toBe("Mock Ribbing Variations");
    expect(resolveCmsCatalogVideo("865")?.title).toBe("Seaming Mock Ribbing");
    expect(resolveCmsCatalogVideo("515")?.thumbnailUrl).toContain("https://");
    expect(resolveCmsCatalogVideo("999999")).toBeNull();
    expect(
      resolveCmsCatalogVideo("515", [
        {
          content_id: 515,
          title: "Hidden",
          vimeo_id: 1,
          access_level: "member",
          status: "draft",
        },
      ]),
    ).toBeNull();
  });

  it("hides empty optional sections and keeps practice steps as checkbox keys", () => {
    const view = buildCmsSkillBuilderView({
      id: "id",
      reactionId: "skill-builder-cms-id",
      document: {
        ...mockRibbingDocument(),
        experiment: { heading: "", instructionsHtml: "", questions: [] },
        further: { videos: [], links: [] },
        putToWork: { href: "", buttonText: "" },
      },
    });
    expect(view.showWatch).toBe(true);
    expect(view.videos).toHaveLength(4);
    expect(view.showMachine).toBe(true);
    expect(view.steps).toHaveLength(3);
    expect(view.showSueTip).toBe(true);
    expect(view.showExperiment).toBe(false);
    expect(view.showFurther).toBe(false);
    expect(view.showProject).toBe(false);
    expect(view.videos[0]?.accessLevel).toBe("member");
    expect(new Set(view.steps.map((step) => step.key)).size).toBe(3);
  });

  it("keeps the Mock Ribbing preview and leaves the lesson out of the public view", () => {
    const full = buildCmsSkillBuilderView({
      id: "id",
      reactionId: "skill-builder-cms-id",
      document: mockRibbingDocument(),
    });
    const preview = toCmsSkillBuilderPublicPreview(full);
    expect(preview.title).toBe("Mock Ribbing");
    expect(preview.thumbnailUrl).toBe("/images/skill-builders/mock-rib-thumbnail.gif");
    expect(preview.introductionHtml).toContain("single-bed machine");
    expect(preview.practiceBullets).toEqual([
      "Knit a basic mock rib hem",
      "Compare needle arrangements",
      "Seam a mock rib edge",
    ]);
    expect(preview.showPractice).toBe(true);
    expect(preview.videos).toEqual([]);
    expect(preview.steps).toEqual([]);
    expect(preview.sueTipHtml).toBe("");
    expect(preview.experimentQuestions).toEqual([]);
    expect(preview.furtherVideos).toEqual([]);
    expect(preview.projectHref).toBe("");
    expect(JSON.stringify(preview)).not.toContain("Mock Ribbing How To");
    expect(JSON.stringify(preview)).not.toContain("871");
    expect(JSON.stringify(preview)).not.toContain("Use yarn you already know");
  });
});

describe("Skill Builder privacy", () => {
  it("shows drafts only to staff preview and leaves the original reaction catalog alone", () => {
    expect(canViewCmsSkillBuilder({ status: "draft", previewRequested: false, staff: true })).toEqual({
      visible: false,
      staffPreview: false,
    });
    expect(canViewCmsSkillBuilder({ status: "draft", previewRequested: true, staff: false })).toEqual({
      visible: false,
      staffPreview: false,
    });
    expect(canViewCmsSkillBuilder({ status: "draft", previewRequested: true, staff: true }).visible).toBe(
      true,
    );
    expect(canViewCmsSkillBuilder({ status: "published", previewRequested: false, staff: false })).toEqual({
      visible: true,
      staffPreview: false,
    });
    expect(SKILL_BUILDER_FEEDBACK_CATALOG).toHaveLength(5);
    expect(toPublicSkillBuilderCatalogItems([])).toEqual([]);
  });

  it("remembers practice checks in the browser without a server record", () => {
    const key = practiceStepKey("<p>Knit a short sample and look at the folded edge.</p>");
    expect(practiceStepKey("<p>Knit a short sample and look at the folded edge.</p>")).toBe(key);
    expect(practiceCheckStorageKey("skill-builder-cms-1")).toBe("kin_sb_practice_skill-builder-cms-1");
    expect(readPracticeCheckMap(JSON.stringify({ [key]: true, bad: false }))).toEqual({ [key]: true });
  });

  it("creates the Watson table when the editor is used", () => {
    expect(WATSON_SKILL_BUILDER_SCHEMA_SQL.join("\n")).toContain(
      "CREATE TABLE IF NOT EXISTS watson_skill_builders",
    );
    expect(WATSON_SKILL_BUILDER_SCHEMA_SQL.join("\n")).toContain("status IN ('draft', 'published')");
  });

  it("renders the Watson lesson only after the server verifies membership", () => {
    const page = readFileSync(
      join(process.cwd(), "src/pages/learn/skill-builders/[slug].astro"),
      "utf8",
    );
    const component = readFileSync(
      join(process.cwd(), "src/components/skill-builders/CmsSkillBuilder.astro"),
      "utf8",
    );
    const body = readFileSync(
      join(process.cwd(), "src/components/skill-builders/CmsSkillBuilderBody.astro"),
      "utf8",
    );
    expect(page).toContain("loadSkillBuilderLessonAccess");
    expect(page).toContain("toCmsSkillBuilderPublicPreview");
    expect(page).toContain("applySkillBuilderPageCacheHeaders");
    expect(page).not.toContain("data-sb-member-body-template");
    expect(component).toContain('href="/membership"');
    expect(component).toContain("Become a Member");
    expect(component).toContain("Already a member?");
    expect(component).toContain('data-ms-modal="login"');
    expect(component).toContain("practiceOnly");
    expect(component).not.toContain("SkillBuilderMemberGate");
    expect(body).toContain("practiceOnly");
    expect(body).toContain("!practiceOnly && view.showWatch");
    expect(body).toContain("!practiceOnly && view.showMachine");
  });
});
