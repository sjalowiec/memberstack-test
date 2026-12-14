/**
 * A member whose session cookie arrives after the first HTML response
 * reloads once so the server can send the lesson. The preview HTML never
 * contains the lesson, and a second reload is not attempted.
 */

export const SKILL_BUILDER_LESSON_RELOAD_PREFIX = "kin-sb-lesson-reload:";

/** Set on logout so a stale member snapshot cannot reload the lesson. */
export const SKILL_BUILDER_LOGGED_OUT_KEY = "kin-sb-logged-out";

export function skillBuilderLessonReloadKey(pathname: string): string {
  return `${SKILL_BUILDER_LESSON_RELOAD_PREFIX}${pathname}`;
}

export function shouldRequestSkillBuilderLessonReload(input: {
  lessonOnPage: boolean;
  serverSignedIn: boolean;
  snapshot: { hasMemberAccess?: boolean; viewerAccessState?: string } | null | undefined;
  alreadyReloaded: boolean;
  /** Logout just cleared the lesson. Ignore a leftover member snapshot. */
  loggedOutHold?: boolean;
}): boolean {
  if (input.loggedOutHold) return false;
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
  storage: Pick<Storage, "getItem" | "setItem" | "removeItem"> | null;
  readSnapshot: () => { hasMemberAccess?: boolean; viewerAccessState?: string } | null | undefined;
  /** True only after the server-readable session cookie is actually present. */
  publishSession: () => boolean | Promise<boolean>;
  reload: () => void;
  /** Clears the logout hold before the next membership snapshot can request the lesson. */
  subscribeLogin?: (onLogin: () => void) => void;
}): () => void {
  const key = skillBuilderLessonReloadKey(options.pathname);
  let pending = false;

  async function consider(): Promise<void> {
    if (pending) return;
    const alreadyReloaded = options.storage?.getItem(key) === "1";
    if (
      !shouldRequestSkillBuilderLessonReload({
        lessonOnPage: options.lessonOnPage,
        serverSignedIn: options.serverSignedIn,
        snapshot: options.readSnapshot(),
        alreadyReloaded,
        loggedOutHold: options.storage?.getItem(SKILL_BUILDER_LOGGED_OUT_KEY) === "1",
      })
    ) {
      return;
    }
    pending = true;
    try {
      const ready = await options.publishSession();
      if (!ready) return;
      if (options.storage?.getItem(key) === "1") return;
      options.storage?.setItem(key, "1");
      options.reload();
    } finally {
      pending = false;
    }
  }

  void consider();
  const onAccess = () => {
    void consider();
  };
  const onLogin = () => {
    options.storage?.removeItem(SKILL_BUILDER_LOGGED_OUT_KEY);
    void consider();
  };
  window.addEventListener("kin:member-access", onAccess);
  window.addEventListener("auth:updated", onAccess);
  options.subscribeLogin?.(onLogin);
  return () => {
    window.removeEventListener("kin:member-access", onAccess);
    window.removeEventListener("auth:updated", onAccess);
  };
}
