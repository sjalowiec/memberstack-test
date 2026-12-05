/**
 * Who may see the Getting Started Guide.
 * A signed-in Memberstack account with an email skips the form.
 * Free and paid accounts both qualify. That email is not sent to ActiveCampaign.
 * A recognized browser skips the form for one year after a successful signup.
 * Everyone else sees the introduction and the signup form.
 */

import {
  isValidEmailAddress,
  normalizeEmailAddress,
} from "../email/validateEmailAddress";
import {
  isMemberstackLoggedInPayload,
  memberEmailFromMemberstackPayload,
} from "../patterns/memberstackMember";

export type GettingStartedGuideAccess = "show-guide" | "show-form";

export type GettingStartedGuideMemberSession = {
  loggedIn: boolean;
  /** Trimmed account email, or null when it is missing or not usable. */
  email: string | null;
};

export function accountEmailFromMemberPayload(payload: unknown): string | null {
  const email = normalizeEmailAddress(memberEmailFromMemberstackPayload(payload));
  return isValidEmailAddress(email) ? email : null;
}

/**
 * Signed-in free and paid accounts can continue when the account has an email.
 * The guide steps do not submit that email.
 */
export function signedInGuideMemberCanContinue(session: {
  loggedIn: boolean;
  email?: string | null;
}): boolean {
  if (!session.loggedIn) return false;
  return isValidEmailAddress(normalizeEmailAddress(session.email ?? ""));
}

export function decideGettingStartedGuideAccess(args: {
  recognized: boolean;
  memberLoggedIn: boolean;
  memberEmail?: string | null;
}): GettingStartedGuideAccess {
  if (args.recognized) return "show-guide";
  if (
    signedInGuideMemberCanContinue({
      loggedIn: args.memberLoggedIn,
      email: args.memberEmail,
    })
  ) {
    return "show-guide";
  }
  return "show-form";
}

/**
 * Signed-in Memberstack members skip the form, including members without a paid plan.
 * `null` means the site has not published an access snapshot yet.
 */
export function signedInMemberFromAccessSnapshot(
  snapshot: { viewerAccessState?: string } | null | undefined,
): boolean | null {
  const state = snapshot?.viewerAccessState;
  if (state === "loggedOut") return false;
  if (state === "loggedInNoAccess" || state === "memberAccess") return true;
  return null;
}

/**
 * Unlock only when ActiveCampaign accepted the signup.
 * A failure leaves the form in place.
 */
export function guideSignupUnlock(
  result: { ok: true } | { ok: false; error: string },
): { unlock: true } | { unlock: false; error: string } {
  if (result.ok) return { unlock: true };
  return { unlock: false, error: result.error };
}

export async function readGettingStartedGuideMember(options: {
  getMember?: () => Promise<unknown>;
} = {}): Promise<GettingStartedGuideMemberSession> {
  const getMember =
    options.getMember ??
    (() => {
      const ms = typeof window !== "undefined" ? window.$memberstackDom : undefined;
      if (ms && typeof ms.getAppAndMember === "function") {
        return ms.getAppAndMember();
      }
      return Promise.resolve(null);
    });

  try {
    const payload = await getMember();
    const loggedIn = isMemberstackLoggedInPayload(payload);
    return {
      loggedIn,
      email: loggedIn ? accountEmailFromMemberPayload(payload) : null,
    };
  } catch {
    return { loggedIn: false, email: null };
  }
}

/**
 * Members with an account email, and recognized browsers, see the guide.
 * This function does not call ActiveCampaign.
 */
export async function resolveGettingStartedGuideAccess(args: {
  recognized: boolean;
  readMember?: typeof readGettingStartedGuideMember;
}): Promise<GettingStartedGuideAccess> {
  if (args.recognized) return "show-guide";
  const member = await (args.readMember ?? readGettingStartedGuideMember)();
  return decideGettingStartedGuideAccess({
    recognized: false,
    memberLoggedIn: member.loggedIn,
    memberEmail: member.email,
  });
}
