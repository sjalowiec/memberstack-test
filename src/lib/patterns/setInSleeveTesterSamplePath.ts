/**
 * Public path for the locked Women's 6X set-in sleeve cardigan sample.
 * The path is the only signed-out switch. Query parameters cannot select another sample.
 */

export const SET_IN_SLEEVE_TESTER_SAMPLE_ID = "womens-6x-cardigan";

export const SET_IN_SLEEVE_TESTER_SAMPLE_PATH =
  "/patterns/set-in-sleeve/sample/womens-6x-cardigan";

export function isSetInSleeveTesterSamplePath(pathname: string | null | undefined): boolean {
  const path = String(pathname || "").split("?")[0].replace(/\/+$/, "") || "/";
  return path === SET_IN_SLEEVE_TESTER_SAMPLE_PATH;
}
