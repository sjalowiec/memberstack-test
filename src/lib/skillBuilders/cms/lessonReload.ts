/**
 * A member whose session cookie arrives after the first HTML response
 * reloads once so the server can send the lesson. The preview HTML never
 * contains the lesson, and a second reload is not attempted.
 */

export const SKILL_BUILDER_LESSON_RELOAD_PREFIX = "kin-sb-lesson-reload:";

export function skillBuilderLessonReloadKey(pathname: string): string {
  return `${SKILL_BUILDER_LESSON_RELOAD_PREFIX}${pathname}`;
}

export function shouldRequestSkillBuilderLessonReload(input: {
  lessonOnPage: boolean;
  serverSignedIn: boolean;
  snapshot: { hasMemberAccess?: boolean; viewerAccessState?: string } | null | undefined;
  alreadyReloaded: boolean;
}): boolean {
  if (input.lessonOnPage || input.alreadyReloaded) return false;
  const snapshot = input.snapshot;
  if (!snapshot || typeof snapshot.hasMemberAccess !== "boolean") return false;
  if (snapshot.hasMemberAccess === true) return true;
  const clientSignedIn =
    snapshot.viewerAccessState === "memberAccess" ||
    snapshot.viewerAccessState === "loggedInNoAccess";
  return clientSignedIn && !input.serverSignedIn;
}

export function bindSkillBuilderLessonReload(options: {
  lessonOnPage: boolean;
  serverSignedIn: boolean;
  pathname: string;
  storage: Pick<Storage, "getItem" | "setItem"> | null;
  readSnapshot: () => { hasMemberAccess?: boolean; viewerAccessState?: string } | null | undefined;
  publishSession: () => void;
  reload: () => void;
}): () => void {
  const key = skillBuilderLessonReloadKey(options.pathname);

  function consider(): void {
    const alreadyReloaded = options.storage?.getItem(key) === "1";
    if (
      !shouldRequestSkillBuilderLessonReload({
        lessonOnPage: options.lessonOnPage,
        serverSignedIn: options.serverSignedIn,
        snapshot: options.readSnapshot(),
        alreadyReloaded,
      })
    ) {
      return;
    }
    options.publishSession();
    options.storage?.setItem(key, "1");
    options.reload();
  }

  consider();
  const onAccess = () => consider();
  window.addEventListener("kin:member-access", onAccess);
  window.addEventListener("auth:updated", onAccess);
  return () => {
    window.removeEventListener("kin:member-access", onAccess);
    window.removeEventListener("auth:updated", onAccess);
  };
}
