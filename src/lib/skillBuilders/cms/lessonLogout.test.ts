import { describe, expect, it } from "vitest";

import { SKILL_BUILDER_LOGGED_OUT_KEY, skillBuilderLessonReloadKey } from "./lessonReload";
import {
  prepareSkillBuilderLogout,
  restoredSkillBuilderLessonShouldReload,
} from "./lessonLogout";

describe("Skill Builder logout", () => {
  it("removes the lesson and remembers the logout", () => {
    const storage = new Map<string, string>([
      [skillBuilderLessonReloadKey("/learn/skill-builders/mock-ribbing"), "1"],
    ]);
    let cleared = 0;
    prepareSkillBuilderLogout({
      lessonOnPage: true,
      staffPreview: false,
      pathname: "/learn/skill-builders/mock-ribbing",
      storage: {
        setItem: (key, value) => storage.set(key, value),
        removeItem: (key) => storage.delete(key),
      },
      clearLesson: () => {
        cleared += 1;
      },
    });
    expect(cleared).toBe(1);
    expect(storage.get(SKILL_BUILDER_LOGGED_OUT_KEY)).toBe("1");
    expect(storage.has(skillBuilderLessonReloadKey("/learn/skill-builders/mock-ribbing"))).toBe(
      false,
    );
  });

  it("leaves a staff preview and a free page alone", () => {
    let cleared = 0;
    prepareSkillBuilderLogout({
      lessonOnPage: true,
      staffPreview: true,
      pathname: "/learn/skill-builders/mock-ribbing",
      storage: {
        setItem: () => undefined,
        removeItem: () => undefined,
      },
      clearLesson: () => {
        cleared += 1;
      },
    });
    prepareSkillBuilderLogout({
      lessonOnPage: false,
      staffPreview: false,
      pathname: "/learn/skill-builders/round-neckline-basics",
      storage: null,
      clearLesson: () => {
        cleared += 1;
      },
    });
    expect(cleared).toBe(0);
  });

  it("reloads a restored member page only after the session is gone", () => {
    expect(
      restoredSkillBuilderLessonShouldReload({
        persisted: true,
        lessonOnPage: true,
        staffPreview: false,
        hasSession: false,
      }),
    ).toBe(true);
    expect(
      restoredSkillBuilderLessonShouldReload({
        persisted: true,
        lessonOnPage: true,
        staffPreview: false,
        hasSession: true,
      }),
    ).toBe(false);
    expect(
      restoredSkillBuilderLessonShouldReload({
        persisted: false,
        lessonOnPage: true,
        staffPreview: false,
        hasSession: false,
      }),
    ).toBe(false);
    expect(
      restoredSkillBuilderLessonShouldReload({
        persisted: true,
        lessonOnPage: true,
        staffPreview: true,
        hasSession: false,
      }),
    ).toBe(false);
  });
});
