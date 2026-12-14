/**
 * Logout on a member-only Skill Builder.
 * The lesson HTML was rendered for the member, so it has to be removed and the
 * public page loaded again. The session cookie copied for that render has to
 * be gone first, or the server will send the lesson again.
 */
import {
  SKILL_BUILDER_LOGGED_OUT_KEY,
  skillBuilderLessonReloadKey,
} from "./lessonReload";

export function prepareSkillBuilderLogout(input: {
  lessonOnPage: boolean;
  staffPreview: boolean;
  pathname: string;
  storage: Pick<Storage, "setItem" | "removeItem"> | null;
  clearLesson: () => void;
}): void {
  input.storage?.removeItem(skillBuilderLessonReloadKey(input.pathname));
  if (!input.lessonOnPage || input.staffPreview) return;
  input.storage?.setItem(SKILL_BUILDER_LOGGED_OUT_KEY, "1");
  input.clearLesson();
}

/** A back button can restore the member HTML from memory after logout. */
export function restoredSkillBuilderLessonShouldReload(input: {
  persisted: boolean;
  lessonOnPage: boolean;
  staffPreview: boolean;
  hasSession: boolean;
}): boolean {
  return input.persisted && input.lessonOnPage && !input.staffPreview && !input.hasSession;
}

/** One reload after a stale membership cookie served the lesson to a signed-out browser. */
export function staleSignedOutLessonKey(pathname: string): string {
  return `kin-sb-stale-session:${pathname}`;
}

/**
 * The server sent the lesson because a membership cookie was on the request.
 * The header and video gate say nobody is logged in. Drop that cookie and load
 * the sales page once. Do not treat a Memberstack error as signed out.
 */
export function staleSignedOutLessonShouldReload(input: {
  lessonOnPage: boolean;
  staffPreview: boolean;
  clientLoggedOut: boolean;
  alreadyRetried: boolean;
}): boolean {
  return (
    input.lessonOnPage &&
    !input.staffPreview &&
    input.clientLoggedOut &&
    !input.alreadyRetried
  );
}

export function bindStaleSignedOutLesson(options: {
  pathname: string;
  storage: Pick<Storage, "getItem" | "setItem" | "removeItem"> | null;
  lessonOnPage: () => boolean;
  staffPreview: () => boolean;
  /** True only after Memberstack has finished and reported a signed-out visitor. */
  readClientLoggedOut: () => Promise<boolean>;
  forgetSession: () => void;
  clearLesson: () => void;
  reload: () => void;
}): void {
  const key = staleSignedOutLessonKey(options.pathname);
  void (async () => {
    if (!options.lessonOnPage() || options.staffPreview()) return;
    const loggedOut = await options.readClientLoggedOut();
    if (!options.lessonOnPage() || options.staffPreview()) return;
    if (!loggedOut) {
      options.storage?.removeItem(key);
      return;
    }
    options.forgetSession();
    options.clearLesson();
    if (
      !staleSignedOutLessonShouldReload({
        lessonOnPage: true,
        staffPreview: false,
        clientLoggedOut: true,
        alreadyRetried: options.storage?.getItem(key) === "1",
      })
    ) {
      return;
    }
    options.storage?.setItem(key, "1");
    options.reload();
  })();
}

type LogoutWindow = Window & {
  __kbmAfterMemberstackLogout?: () => void;
};

export function bindSkillBuilderLessonLogout(options: {
  pathname: string;
  storage: Pick<Storage, "getItem" | "setItem" | "removeItem"> | null;
  lessonOnPage: () => boolean;
  staffPreview: () => boolean;
  hasSession: () => boolean;
  clearLesson: () => void;
  reload: () => void;
}): void {
  const target = window as LogoutWindow;
  target.__kbmAfterMemberstackLogout = () => {
    prepareSkillBuilderLogout({
      lessonOnPage: options.lessonOnPage(),
      staffPreview: options.staffPreview(),
      pathname: options.pathname,
      storage: options.storage,
      clearLesson: options.clearLesson,
    });
  };

  window.addEventListener("pageshow", (event) => {
    if (
      !restoredSkillBuilderLessonShouldReload({
        persisted: event.persisted,
        lessonOnPage: options.lessonOnPage(),
        staffPreview: options.staffPreview(),
        hasSession: options.hasSession(),
      })
    ) {
      return;
    }
    prepareSkillBuilderLogout({
      lessonOnPage: true,
      staffPreview: false,
      pathname: options.pathname,
      storage: options.storage,
      clearLesson: options.clearLesson,
    });
    options.reload();
  });
}
