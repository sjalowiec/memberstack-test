/**
 * Public path for the locked Misses size 3 set-in sleeve cardigan sample.
 * The path is the only signed-out switch. Query parameters cannot select another sample.
 */

export const SET_IN_SLEEVE_TESTER_SAMPLE_ID = "misses-size-3-cardigan";

export const SET_IN_SLEEVE_TESTER_SAMPLE_PATH =
  "/patterns/set-in-sleeve/sample/misses-size-3-cardigan";

/** Invitation page shared in the tester email. Not a pattern catalog entry. */
export const SET_IN_SLEEVE_TESTER_WELCOME_PATH = "/patterns/set-in-sleeve/sample/welcome";

export const SET_IN_SLEEVE_TESTER_FEEDBACK_SECTION_ID = "tell-me-what-you-found";

export const SET_IN_SLEEVE_TESTER_FEEDBACK_HREF = `${SET_IN_SLEEVE_TESTER_WELCOME_PATH}#${SET_IN_SLEEVE_TESTER_FEEDBACK_SECTION_ID}`;

export function isSetInSleeveTesterSamplePath(pathname: string | null | undefined): boolean {
  const path = String(pathname || "").split("?")[0].replace(/\/+$/, "") || "/";
  return path === SET_IN_SLEEVE_TESTER_SAMPLE_PATH;
}
