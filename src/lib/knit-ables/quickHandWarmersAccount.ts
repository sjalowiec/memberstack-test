import { isMemberLoggedIn } from "../memberAccess";

export const QUICK_HAND_WARMERS_SIGN_IN_TITLE = "Sign in to build your hand warmers";
export const QUICK_HAND_WARMERS_SIGN_IN_BODY =
  "The builder, knitting instructions, and Stitches & Rows diagram are available to any signed-in Knit it Now account.";

/**
 * Any signed-in account may use the builder, including a free account with no
 * membership plan. Signed-out visitors may not.
 */
export function quickHandWarmerBuilderAllowed(memberOrPayload: unknown): boolean {
  return isMemberLoggedIn(memberOrPayload);
}

/**
 * Local account-check for this page only. A production build passes dev: false,
 * so an unpublished page stays hidden. The localhost check keeps a dev server
 * from opening the published view on another host.
 */
export function quickHandWarmerPageVisibility(input: {
  dev: boolean;
  localhost: boolean;
  accountCheck: string | null;
  visible: boolean;
  preview: boolean;
}): { visible: boolean; preview: boolean } {
  if (input.visible) return { visible: true, preview: input.preview };
  if (input.dev && input.localhost && input.accountCheck === "published") {
    return { visible: true, preview: false };
  }
  return { visible: false, preview: false };
}
