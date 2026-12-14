import { describe, expect, it } from "vitest";

import { SKILL_BUILDER_LOGGED_OUT_KEY, skillBuilderLessonReloadKey } from "./lessonReload";
import {
  bindStaleSignedOutLesson,
  prepareSkillBuilderLogout,
  restoredSkillBuilderLessonShouldReload,
  staleSignedOutLessonKey,
  staleSignedOutLessonShouldReload,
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
      staleSignedOutLessonShouldReload({
        lessonOnPage: true,
        staffPreview: false,
        clientLoggedOut: true,
        alreadyRetried: false,
      }),
    ).toBe(true);
    expect(
      staleSignedOutLessonShouldReload({
        lessonOnPage: true,
        staffPreview: false,
        clientLoggedOut: false,
        alreadyRetried: false,
      }),
    ).toBe(false);
    expect(
      staleSignedOutLessonShouldReload({
        lessonOnPage: true,
        staffPreview: true,
        clientLoggedOut: true,
        alreadyRetried: false,
      }),
    ).toBe(false);
    expect(
      staleSignedOutLessonShouldReload({
        lessonOnPage: true,
        staffPreview: false,
        clientLoggedOut: true,
        alreadyRetried: true,
      }),
    ).toBe(false);
  });

  it("clears a stale session and reloads the sales page once", async () => {
    const storage = new Map<string, string>();
    const key = staleSignedOutLessonKey("/learn/skill-builders/mock-ribbing");
    let forgotten = 0;
    let cleared = 0;
    let reloads = 0;
    bindStaleSignedOutLesson({
      pathname: "/learn/skill-builders/mock-ribbing",
      storage: {
        getItem: (name) => storage.get(name) ?? null,
        setItem: (name, value) => storage.set(name, value),
        removeItem: (name) => storage.delete(name),
      },
      lessonOnPage: () => true,
      staffPreview: () => false,
      readClientLoggedOut: async () => true,
      forgetSession: () => {
        forgotten += 1;
      },
      clearLesson: () => {
        cleared += 1;
      },
      reload: () => {
        reloads += 1;
      },
    });
    await Promise.resolve();
    await Promise.resolve();
    expect(forgotten).toBe(1);
    expect(cleared).toBe(1);
    expect(reloads).toBe(1);
    expect(storage.get(key)).toBe("1");

    bindStaleSignedOutLesson({
      pathname: "/learn/skill-builders/mock-ribbing",
      storage: {
        getItem: (name) => storage.get(name) ?? null,
        setItem: (name, value) => storage.set(name, value),
        removeItem: (name) => storage.delete(name),
      },
      lessonOnPage: () => true,
      staffPreview: () => false,
      readClientLoggedOut: async () => true,
      forgetSession: () => {
        forgotten += 1;
      },
      clearLesson: () => {
        cleared += 1;
      },
      reload: () => {
        reloads += 1;
      },
    });
    await Promise.resolve();
    await Promise.resolve();
    expect(reloads).toBe(1);
    expect(cleared).toBe(2);
  });

  it("leaves the lesson in place for a signed-in member", async () => {
    let reloads = 0;
    bindStaleSignedOutLesson({
      pathname: "/learn/skill-builders/mock-ribbing",
      storage: {
        getItem: () => null,
        setItem: () => undefined,
        removeItem: () => undefined,
      },
      lessonOnPage: () => true,
      staffPreview: () => false,
      readClientLoggedOut: async () => false,
      forgetSession: () => {
        throw new Error("should not clear a member session");
      },
      clearLesson: () => {
        throw new Error("should not clear the member lesson");
      },
      reload: () => {
        reloads += 1;
      },
    });
    await Promise.resolve();
    await Promise.resolve();
    expect(reloads).toBe(0);
  });

  it("reloads a restored member page only after the session is gone", () => {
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
