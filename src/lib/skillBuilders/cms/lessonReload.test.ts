import { describe, expect, it } from "vitest";

import {
  bindSkillBuilderLessonReload,
  shouldRequestSkillBuilderLessonReload,
  skillBuilderLessonReloadKey,
} from "./lessonReload";

describe("Skill Builder lesson reload", () => {
  it("reloads once when the server preview is behind a confirmed member", () => {
    expect(
      shouldRequestSkillBuilderLessonReload({
        lessonOnPage: false,
        serverSignedIn: false,
        snapshot: { hasMemberAccess: true, viewerAccessState: "memberAccess" },
        alreadyReloaded: false,
      }),
    ).toBe(true);
    expect(
      shouldRequestSkillBuilderLessonReload({
        lessonOnPage: false,
        serverSignedIn: false,
        snapshot: { hasMemberAccess: true, viewerAccessState: "memberAccess" },
        alreadyReloaded: true,
      }),
    ).toBe(false);
    expect(
      shouldRequestSkillBuilderLessonReload({
        lessonOnPage: true,
        serverSignedIn: true,
        snapshot: { hasMemberAccess: true, viewerAccessState: "memberAccess" },
        alreadyReloaded: false,
      }),
    ).toBe(false);
  });

  it("reloads a signed-in non-member only when the server still thinks they are signed out", () => {
    expect(
      shouldRequestSkillBuilderLessonReload({
        lessonOnPage: false,
        serverSignedIn: false,
        snapshot: { hasMemberAccess: false, viewerAccessState: "loggedInNoAccess" },
        alreadyReloaded: false,
      }),
    ).toBe(true);
    expect(
      shouldRequestSkillBuilderLessonReload({
        lessonOnPage: false,
        serverSignedIn: true,
        snapshot: { hasMemberAccess: false, viewerAccessState: "loggedInNoAccess" },
        alreadyReloaded: false,
      }),
    ).toBe(false);
    expect(
      shouldRequestSkillBuilderLessonReload({
        lessonOnPage: false,
        serverSignedIn: false,
        snapshot: { hasMemberAccess: false, viewerAccessState: "loggedOut" },
        alreadyReloaded: false,
      }),
    ).toBe(false);
    expect(
      shouldRequestSkillBuilderLessonReload({
        lessonOnPage: false,
        serverSignedIn: false,
        snapshot: null,
        alreadyReloaded: false,
      }),
    ).toBe(false);
    expect(
      shouldRequestSkillBuilderLessonReload({
        lessonOnPage: false,
        serverSignedIn: false,
        snapshot: { hasMemberAccess: true, viewerAccessState: "memberAccess" },
        alreadyReloaded: false,
        loggedOutHold: true,
      }),
    ).toBe(false);
  });

  it("reloads only after the session cookie is actually published", async () => {
    const storage = new Map<string, string>();
    const events = new Map<string, Array<() => void>>();
    const published: string[] = [];
    let reloads = 0;
    let sessionReady = false;
    const key = skillBuilderLessonReloadKey("/learn/skill-builders/mock-ribbing");
    const previousWindow = globalThis.window;
    Object.assign(globalThis, {
      window: {
        addEventListener: (name: string, listener: () => void) => {
          events.set(name, [...(events.get(name) ?? []), listener]);
        },
        removeEventListener: () => undefined,
      },
    });

    bindSkillBuilderLessonReload({
      lessonOnPage: false,
      serverSignedIn: false,
      pathname: "/learn/skill-builders/mock-ribbing",
      storage: {
        getItem: (name) => storage.get(name) ?? null,
        setItem: (name, value) => {
          storage.set(name, value);
        },
        removeItem: (name) => {
          storage.delete(name);
        },
      },
      readSnapshot: () => ({ hasMemberAccess: true, viewerAccessState: "memberAccess" }),
      publishSession: () => {
        published.push(sessionReady ? "ready" : "missing");
        return sessionReady;
      },
      reload: () => {
        reloads += 1;
      },
    });

    await Promise.resolve();
    expect(published).toEqual(["missing"]);
    expect(reloads).toBe(0);
    expect(storage.get(key)).toBeUndefined();

    sessionReady = true;
    events.get("kin:member-access")?.[0]?.();
    await Promise.resolve();
    expect(reloads).toBe(1);
    expect(storage.get(key)).toBe("1");
    events.get("kin:member-access")?.[0]?.();
    await Promise.resolve();
    expect(reloads).toBe(1);

    Object.assign(globalThis, { window: previousWindow });
  });
});
