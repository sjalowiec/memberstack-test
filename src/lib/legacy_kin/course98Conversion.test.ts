import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { kinCourseLessonHref } from "../kinCourse/hrefs";
import { presentKinCourseHtml, readKinCourseGlossary } from "../kinCourse/htmlPresent";
import { loadKinCourseBundle } from "../kinCourse/load";
import { flattenLessons, getLessonContext } from "../kinCourse/player";
import { pocToKinCourse } from "../kinCourse/pocToKinCourse";
import { readKinCoursePresentation } from "../kinCourse/presentation";
import course98 from "../../data/legacy_kin/cleaned/course_98_singer_studio_sk360.poc.json";
import type { CoursePreviewData } from "./coursePreviewPoc";
import { validateLessonForPublicRenderer } from "./courseLessonPublicRenderer";
import { getLegacyCourseBySlug, getLegacyCourses } from "./legacyCourseLoader";
import { isLegacyCourseDraft, isLegacyCoursePublic } from "./legacyCoursePublication";

const data = course98 as CoursePreviewData;
const SLUG = "singer-studio-sk360";

const LESSON_TITLES = [
  "Learn About the Machine",
  "Casting On",
  "Bind off",
  "Automatic Stitch Patterning",
  "Tuck Stitch",
  "Slip Stitch",
  "Knit Weave",
  "Fairisle",
  "Thread (Punch) Lace",
  "Plaiting",
  "Lace",
  "Knit Contour Charting Device",
] as const;

const VIMEO_IDS = [
  "680655225",
  "530014000",
  "681013133",
  "681026361",
  "681544407",
  "1022707004",
  "527303259",
  "681615851",
  "718396283",
  "327604741",
  "151857907",
  "444375575",
  "682083432",
  "342471298",
  "354284181",
] as const;

describe("Course 98 Singer/Studio SK360 review", () => {
  it("stays an unpublished draft of the existing course record", () => {
    expect(data.course.legacyChallengeId).toBe(98);
    expect(data.course.title).toBe("Singer/Studio SK360");
    expect(data.course.slug).toBe(SLUG);
    expect(data.course.status).toBe("draft");
    expect(data.course.published).toBe(false);
    expect(data.course.active).toBe(false);
    expect(data.course.contentStatus).toBe("in_progress");
    expect(data.course.legacy.contentRevision).toBe(1);
    expect(isLegacyCourseDraft(data.course)).toBe(true);
    expect(isLegacyCoursePublic(data.course)).toBe(false);
    expect(getLegacyCourses().map((course) => course.slug)).not.toContain(SLUG);
    expect(getLegacyCourseBySlug(SLUG)).toBeUndefined();
    expect(getLegacyCourseBySlug(SLUG, { includeDrafts: true })?.lessons).toHaveLength(12);
    const catalog = readFileSync(join(process.cwd(), "src/data/courses-catalog.json"), "utf8");
    expect(catalog).not.toContain(SLUG);
  });

  it("keeps the exported lesson order and opens the first lesson in the current player", () => {
    expect(data.lessons.map((lesson) => lesson.title)).toEqual([...LESSON_TITLES]);
    expect(data.lessons.map((lesson) => lesson.displayOrder)).toEqual(
      Array.from({ length: 12 }, (_, index) => index + 1),
    );
    const firstAssignId = data.lessons[0]?.blocks[0]?.legacy.assignId;
    expect(firstAssignId).toBe(5542);
    expect(kinCourseLessonHref(98, firstAssignId, true)).toBe(
      "/courses/98/lesson/5542?preview=true",
    );
  });

  it("maps the export videos and keeps chapter links on the bind-off video", async () => {
    const ids = data.lessons.flatMap((lesson) =>
      lesson.blocks.flatMap((block) =>
        block.components
          .filter((component) => component.type === "video")
          .map((component) => ("vimeoId" in component ? component.vimeoId : "")),
      ),
    );
    expect(ids).toEqual([...VIMEO_IDS]);

    const bundle = await loadKinCourseBundle(98, { includeDrafts: true });
    const lessons = flattenLessons(bundle!.course);
    const bindOff = lessons.find((lesson) => lesson.id === 5554);
    const jumps = bindOff?.components.find((component) => component.type === "vimeoJumpLinks");
    expect(jumps?.vimeoId).toBe("527303259");
    expect(jumps?.jumps?.map((jump) => jump.title)).toEqual([
      "Manually knit a loose row",
      "Break/cut the working yarn",
      "Pull out all the needles",
      "Pull stitch-through-stitch",
    ]);
    expect(lessons.some((lesson) => lesson.components.some((component) => component.pending))).toBe(
      false,
    );
  });

  it("renders every section, walks lesson navigation, and keeps hotspot diagrams", () => {
    for (const lesson of data.lessons) {
      const rendered = validateLessonForPublicRenderer(lesson);
      expect(rendered.rendererPassed, lesson.slug).toBe(true);
    }

    const course = pocToKinCourse(data, { includeDrafts: true });
    const lessons = flattenLessons(course);
    expect(new Set(lessons.map((lesson) => lesson.id)).size).toBe(lessons.length);
    expect(lessons[0]?.id).toBe(5542);
    expect(lessons.at(-1)?.id).toBe(5691);
    for (let index = 0; index < lessons.length; index += 1) {
      const context = getLessonContext(course, lessons[index]!.id, true);
      const expectedNext = lessons[index + 1];
      expect(context?.nextNav.href).toBe(
        expectedNext
          ? kinCourseLessonHref(98, expectedNext.id, true)
          : `/courses/98/complete?preview=true`,
      );
    }

    const hotspots = lessons.flatMap((lesson) =>
      lesson.components.filter((component) => component.type === "hotspot"),
    );
    expect(hotspots).toHaveLength(5);
    for (const hotspot of hotspots) {
      expect(hotspot.image?.startsWith("/images/course-content/98/")).toBe(true);
      expect(existsSync(join(process.cwd(), "public", hotspot.image!.slice(1)))).toBe(true);
      expect(hotspot.spots?.length).toBeGreaterThan(0);
    }
  });

  it("points recovered images and downloads at files on disk and lists what is still missing", () => {
    const review = (
      data.course.legacy as {
        draftReview?: {
          recoveredImages: string[];
          missingFiles: string[];
          notePrompts: string[];
        };
      }
    ).draftReview;
    expect(review).toBeTruthy();
    if (!review) return;
    const serialized = JSON.stringify(data.lessons);
    expect(serialized).not.toContain("/challenge/");
    expect(serialized).not.toContain("/downloads/");
    expect(serialized).not.toContain("DataEntrytextarea");
    expect(review.notePrompts).toHaveLength(8);
    for (const prompt of review.notePrompts) expect(serialized).toContain(prompt);
    for (const src of review.recoveredImages) {
      expect(
        existsSync(join(process.cwd(), "public", decodeURI(src).slice(1))),
        src,
      ).toBe(true);
      expect(serialized).toContain(src);
    }
    for (const src of review.missingFiles) {
      expect(existsSync(join(process.cwd(), "public", src.slice(1))), src).toBe(false);
      expect(serialized).toContain(src);
    }
    expect(existsSync(join(process.cwd(), "public/images/courses/360_course_thumb1.webp"))).toBe(true);
  });

  it("opens the course glossary terms from the lesson text", () => {
    const glossary = readKinCourseGlossary(98);
    const presentation = readKinCoursePresentation(98);
    expect(glossary.map((entry) => entry.glossaryId)).toEqual([205, 251, 277, 347, 526]);
    const html = data.lessons
      .flatMap((lesson) => lesson.blocks.flatMap((block) => block.components))
      .map((component) => ("html" in component ? component.html : ""))
      .join("\n");
    const presented = presentKinCourseHtml(html, 5548, presentation, glossary);
    for (const id of [205, 251, 277, 347, 526]) {
      expect(presented).toContain(`href="#glossary-${id}"`);
      expect(presented).toContain(`data-GlossaryId="${id}"`);
    }
  });
});
