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
