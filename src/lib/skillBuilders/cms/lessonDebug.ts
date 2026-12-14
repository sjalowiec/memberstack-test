import { memberstackJwtFromCookieHeader } from "../../memberstackSessionBridge";

/** DEV Skill Builder debug panel. Production hostnames never qualify. */
export function isKinDevSkillBuilderDebugHost(hostname: string): boolean {
  const host = hostname.trim().toLowerCase().replace(/\.$/, "");
  return host === "kin-dev.netlify.app" || host.endsWith("--kin-dev.netlify.app");
}

export function skillBuilderDebugRequested(url: URL): boolean {
  return url.searchParams.get("debug") === "1" && isKinDevSkillBuilderDebugHost(url.hostname);
}

export function membershipCookieOnRequest(cookieHeader: string | null | undefined): boolean {
  return memberstackJwtFromCookieHeader(cookieHeader) !== null;
}

export function skillBuilderSalesPageReason(input: {
  lessonIncluded: boolean;
  staffPreview: boolean;
  cookieOnRequest: boolean;
  verification: string;
}): string {
  if (input.lessonIncluded && input.staffPreview) {
    return "The sales page is not displayed. This response is a staff preview of the lesson.";
  }
  if (input.lessonIncluded) {
    return "The sales page is not displayed. This response includes the lesson.";
  }
  if (!input.cookieOnRequest) {
    return "Sales page because this request had no membership cookie.";
  }
  return `Sales page because membership was not granted. ${input.verification}`;
}
