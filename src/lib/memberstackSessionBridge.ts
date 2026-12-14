/**
 * Memberstack's browser SDK stores the session JWT in localStorage when its API
 * host is not on this site's root domain, even with useCookies enabled. A sign-in
 * in another tab then never shows up as a cookie on the save request.
 *
 * Copy a real JWT into `_ms_cookie` on `.knititnow.com` so an already-open admin
 * form sends it on the next Save. The server still verifies that JWT and the
 * admin allowlist. Netlify Basic auth is not a session.
 */

import { SKILL_BUILDER_LOGGED_OUT_KEY } from "./skillBuilders/cms/lessonReload";

export const MEMBERSTACK_LOCAL_STORAGE_KEY = "_ms-mid";

const SESSION_COOKIE_NAMES = [
  "_ms_cookie",
  "_ms-mid",
  "_ms_mid",
  "memberstack",
  "memberstack_access_token",
] as const;

const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 14;

export function looksLikeMemberstackSessionJwt(value: string): boolean {
  const token = value.trim();
  return token.split(".").length === 3 && token.length > 20;
}

export function memberstackJwtFromCookieHeader(header: string | null | undefined): string | null {
  if (!header) return null;
  for (const part of header.split(";")) {
    const separator = part.indexOf("=");
    if (separator === -1) continue;
    const name = part.slice(0, separator).trim();
    if (!(SESSION_COOKIE_NAMES as readonly string[]).includes(name)) continue;
    let value = part.slice(separator + 1).trim();
    if (value.startsWith('"') && value.endsWith('"')) value = value.slice(1, -1);
    try {
      value = decodeURIComponent(value);
    } catch {
      /* keep the raw value */
    }
    if (looksLikeMemberstackSessionJwt(value)) return value.trim();
  }
  return null;
}

export function memberstackSessionCookieAssignment(token: string, hostname: string): string | null {
  if (!looksLikeMemberstackSessionJwt(token)) return null;
  const host = hostname.trim().toLowerCase().replace(/\.$/, "");
  const encoded = encodeURIComponent(token.trim());
  const secure = host !== "localhost" && host !== "127.0.0.1";
  const onKnitItNow = host === "knititnow.com" || host.endsWith(".knititnow.com");
  const domain = onKnitItNow ? "; Domain=.knititnow.com" : "";
  return `_ms_cookie=${encoded}; Path=/; Max-Age=${SESSION_MAX_AGE_SECONDS}; SameSite=Lax${secure ? "; Secure" : ""}${domain}`;
}

export function readStoredMemberstackJwt(storage: {
  localStorage?: { getItem(key: string): string | null } | null;
  cookie?: string | null;
}): string | null {
  try {
    const local = storage.localStorage?.getItem(MEMBERSTACK_LOCAL_STORAGE_KEY) ?? "";
    if (looksLikeMemberstackSessionJwt(local)) return local.trim();
  } catch {
    /* private mode */
  }
  return memberstackJwtFromCookieHeader(storage.cookie);
}

export function publishMemberstackSessionCookie(
  token: string,
  options: {
    hostname: string;
    existingCookie?: string | null;
    setCookie: (value: string) => void;
  },
): boolean {
  if (!looksLikeMemberstackSessionJwt(token)) return false;
  const trimmed = token.trim();
  if (memberstackJwtFromCookieHeader(options.existingCookie) === trimmed) return false;
  const assignment = memberstackSessionCookieAssignment(trimmed, options.hostname);
  if (!assignment) return false;
  options.setCookie(assignment);
  return true;
}

export const MEMBERSTACK_SESSION_PUBLISH_SUPPRESS_KEY = "kin-ms-publish-suppress";

const SESSION_COOKIE_CLEAR_NAMES = [
  "_ms_cookie",
  "_ms-mid",
  "_ms_mid",
  "memberstack",
  "memberstack_access_token",
] as const;

/** Expire every cookie the server will accept as a Memberstack session. */
export function memberstackSessionCookieClearAssignments(hostname: string): string[] {
  const host = hostname.trim().toLowerCase().replace(/\.$/, "");
  const secure = host !== "localhost" && host !== "127.0.0.1";
  const onKnitItNow = host === "knititnow.com" || host.endsWith(".knititnow.com");
  const assignments: string[] = [];
  for (const name of SESSION_COOKIE_CLEAR_NAMES) {
    const base = `${name}=; Path=/; Max-Age=0; SameSite=Lax${secure ? "; Secure" : ""}`;
    assignments.push(base);
    if (onKnitItNow) assignments.push(`${base}; Domain=.knititnow.com`);
  }
  return assignments;
}

export function memberstackSessionPublishSuppressed(
  storage: { getItem(key: string): string | null } | null | undefined,
): boolean {
  try {
    return storage?.getItem(MEMBERSTACK_SESSION_PUBLISH_SUPPRESS_KEY) === "1";
  } catch {
    return false;
  }
}

export function suppressMemberstackSessionPublish(
  storage: { setItem(key: string, value: string): void } | null | undefined,
): void {
  try {
    storage?.setItem(MEMBERSTACK_SESSION_PUBLISH_SUPPRESS_KEY, "1");
  } catch {
    /* storage blocked */
  }
}

export function resumeMemberstackSessionPublish(
  storage: { removeItem(key: string): void } | null | undefined,
): void {
  try {
    storage?.removeItem(MEMBERSTACK_SESSION_PUBLISH_SUPPRESS_KEY);
  } catch {
    /* storage blocked */
  }
}

/**
 * Drop the JWT copied into `_ms_cookie` and the local Memberstack token.
 * Memberstack's own logout does not remove the cookie this site added.
 */
export function forgetMemberstackBrowserSession(scope: {
  hostname: string;
  setCookie: (value: string) => void;
  localStorage?: { removeItem(key: string): void } | null;
  sessionStorage?: { setItem(key: string, value: string): void } | null;
}): void {
  suppressMemberstackSessionPublish(scope.sessionStorage);
  try {
    scope.localStorage?.removeItem(MEMBERSTACK_LOCAL_STORAGE_KEY);
  } catch {
    /* storage blocked */
  }
  for (const assignment of memberstackSessionCookieClearAssignments(scope.hostname)) {
    scope.setCookie(assignment);
  }
}

/**
 * Copy a real Memberstack JWT into the cookie the server reads.
 * Returns false while logout is suppressing publication, or when no JWT is available yet.
 * `getCurrentMember` can succeed before `getMemberCookie` returns a token, so callers retry.
 */
export async function ensureBrowserMemberstackSessionCookie(options?: {
  attempts?: number;
  sleep?: (ms: number) => Promise<void>;
  readToken?: () => Promise<string | null> | string | null;
}): Promise<boolean> {
  if (typeof window === "undefined" || typeof document === "undefined") return false;
  const attempts = options?.attempts ?? 8;
  const sleep =
    options?.sleep ?? ((ms: number) => new Promise((resolve) => setTimeout(resolve, ms)));
  const readToken =
    options?.readToken ??
    (async () => {
      const token = await window.$memberstackDom?.getMemberCookie?.();
      return typeof token === "string" ? token : null;
    });

  for (let attempt = 0; attempt < attempts; attempt += 1) {
    if (memberstackSessionPublishSuppressed(window.sessionStorage)) return false;
    publishBrowserMemberstackSessionCookie();
    if (
      memberstackJwtFromCookieHeader(
        typeof document !== "undefined" ? document.cookie : "",
      )
    ) {
      return true;
    }
    try {
      const token = await readToken();
      if (token && looksLikeMemberstackSessionJwt(token)) {
        publishBrowserMemberstackSessionCookie(token.trim());
        if (memberstackJwtFromCookieHeader(document.cookie)) return true;
      }
    } catch {
      /* Memberstack not ready */
    }
    if (attempt < attempts - 1) await sleep(150);
  }
  return false;
}

export function publishBrowserMemberstackSessionCookie(token?: string | null): void {
  if (typeof window === "undefined" || typeof document === "undefined") return;
  if (memberstackSessionPublishSuppressed(window.sessionStorage)) return;
  try {
    const resolved =
      (token && looksLikeMemberstackSessionJwt(token) ? token.trim() : null) ||
      readStoredMemberstackJwt({
        localStorage: window.localStorage,
        cookie: document.cookie,
      });
    if (!resolved) return;
    publishMemberstackSessionCookie(resolved, {
      hostname: window.location.hostname,
      existingCookie: document.cookie,
      setCookie: (value) => {
        document.cookie = value;
      },
    });
  } catch {
    /* storage blocked */
  }
}

const BRIDGE_FLAG = "__kbmMemberstackSessionBridge";

type MemberstackLogoutWindow = Window & {
  __kbmAfterMemberstackLogout?: () => void;
};

function bindMemberstackLogout(target: MemberstackLogoutWindow): void {
  const ms = target.$memberstackDom;
  if (!ms?.logout) return;
  const marked = ms as { __kbmLogoutWrapped?: boolean; __kbmSessionEpoch?: number };
  if (marked.__kbmLogoutWrapped) return;
  marked.__kbmLogoutWrapped = true;
  marked.__kbmSessionEpoch = 0;
  const original = ms.logout.bind(ms);
  ms.logout = () => {
    const epoch = (marked.__kbmSessionEpoch ?? 0) + 1;
    marked.__kbmSessionEpoch = epoch;
    suppressMemberstackSessionPublish(target.sessionStorage);
    return Promise.resolve()
      .then(() => original())
      .then((result) => {
        if (marked.__kbmSessionEpoch !== epoch) return result;
        forgetMemberstackBrowserSession({
          hostname: target.location.hostname,
          setCookie: (value) => {
            target.document.cookie = value;
          },
          localStorage: target.localStorage,
          sessionStorage: target.sessionStorage,
        });
        target.__kbmAfterMemberstackLogout?.();
        return result;
      })
      .catch((error: unknown) => {
        if (marked.__kbmSessionEpoch === epoch) {
          resumeMemberstackSessionPublish(target.sessionStorage);
        }
        throw error;
      });
  };
  ms.on?.("member.login", () => {
    marked.__kbmSessionEpoch = (marked.__kbmSessionEpoch ?? 0) + 1;
    resumeMemberstackSessionPublish(target.sessionStorage);
    try {
      target.sessionStorage.removeItem(SKILL_BUILDER_LOGGED_OUT_KEY);
    } catch {
      /* storage blocked */
    }
    void ensureBrowserMemberstackSessionCookie();
  });
}

export function installMemberstackSessionBridge(target: Window = window): void {
  const marked = target as Window & { [BRIDGE_FLAG]?: boolean };
  if (marked[BRIDGE_FLAG]) return;
  marked[BRIDGE_FLAG] = true;

  const publish = () => publishBrowserMemberstackSessionCookie();
  publish();
  target.addEventListener("storage", publish);
  target.addEventListener("focus", publish);
  target.addEventListener("pageshow", publish);
  bindMemberstackLogout(target);
  const ready = target.$memberstackDom?.onReady;
  if (ready && typeof ready.then === "function") {
    void ready.then(() => {
      bindMemberstackLogout(target);
      publish();
    }).catch(() => undefined);
  }
}
