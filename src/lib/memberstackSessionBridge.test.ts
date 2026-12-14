import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import {
  ensureBrowserMemberstackSessionCookie,
  forgetMemberstackBrowserSession,
  installMemberstackSessionBridge,
  looksLikeMemberstackSessionJwt,
  memberstackJwtFromCookieHeader,
  memberstackSessionCookieAssignment,
  memberstackSessionCookieClearAssignments,
  MEMBERSTACK_LOCAL_STORAGE_KEY,
  publishMemberstackSessionCookie,
  readStoredMemberstackJwt,
} from "./memberstackSessionBridge";

const JWT = "eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiJtZW1fc3VlIn0.signature-value";

describe("memberstack session cookie bridge", () => {
  it("reads a JWT from localStorage ahead of a non-token cookie", () => {
    expect(
      readStoredMemberstackJwt({
        localStorage: { getItem: () => JWT },
        cookie: "_ms-mid=mem_not_a_jwt",
      }),
    ).toBe(JWT);
  });

  it("reads a percent-encoded JWT cookie when localStorage has no session", () => {
    expect(
      readStoredMemberstackJwt({
        localStorage: { getItem: () => "mem_stale" },
        cookie: `_ms-mid=${encodeURIComponent(JWT)}`,
      }),
    ).toBe(JWT);
  });

  it("does not treat a member id as a session", () => {
    expect(looksLikeMemberstackSessionJwt("mem_abc")).toBe(false);
    expect(memberstackJwtFromCookieHeader("_ms-mid=mem_abc")).toBeNull();
    expect(memberstackSessionCookieAssignment("mem_abc", "knititnow.com")).toBeNull();
  });

  it("publishes the JWT on the Knit it Now parent domain", () => {
    const writes: string[] = [];
    const wrote = publishMemberstackSessionCookie(JWT, {
      hostname: "courses.knititnow.com",
      existingCookie: "",
      setCookie: (value) => writes.push(value),
    });
    expect(wrote).toBe(true);
    expect(writes[0]).toContain(`_ms_cookie=${encodeURIComponent(JWT)}`);
    expect(writes[0]).toContain("Domain=.knititnow.com");
    expect(writes[0]).toContain("SameSite=Lax");
    expect(writes[0]).toContain("Secure");
    expect(writes[0]).not.toContain("Domain=.netlify.app");
  });

  it("does not republish the same JWT", () => {
    const writes: string[] = [];
    const wrote = publishMemberstackSessionCookie(JWT, {
      hostname: "knititnow.com",
      existingCookie: `_ms_cookie=${encodeURIComponent(JWT)}`,
      setCookie: (value) => writes.push(value),
    });
    expect(wrote).toBe(false);
    expect(writes).toHaveLength(0);
  });

  it("expires the session cookie on logout, including the parent domain on Knit it Now", () => {
    const dev = memberstackSessionCookieClearAssignments("kin-dev.netlify.app");
    expect(dev.some((value) => value.startsWith("_ms_cookie=; Path=/; Max-Age=0"))).toBe(true);
    expect(dev.some((value) => value.includes("Domain="))).toBe(false);
    expect(dev.some((value) => value.includes("Secure"))).toBe(true);

    const production = memberstackSessionCookieClearAssignments("www.knititnow.com");
    expect(production.some((value) => value.includes("_ms_cookie=; Path=/; Max-Age=0") && value.includes("Domain=.knititnow.com"))).toBe(
      true,
    );
  });

  it("forgets the copied session before logout hands the page back", () => {
    const writes: string[] = [];
    const removed: string[] = [];
    const session = new Map<string, string>();
    forgetMemberstackBrowserSession({
      hostname: "kin-dev.netlify.app",
      setCookie: (value) => writes.push(value),
      localStorage: { removeItem: (key) => removed.push(key) },
      sessionStorage: {
        setItem: (key, value) => {
          session.set(key, value);
        },
      },
    });
    expect(removed).toEqual([MEMBERSTACK_LOCAL_STORAGE_KEY]);
    expect(writes.some((value) => value.startsWith("_ms_cookie=;"))).toBe(true);
    expect(session.get("kin-ms-publish-suppress")).toBe("1");
  });

  it("clears that session before the logout promise resolves", async () => {
    const writes: string[] = [];
    let afterLogout = 0;
    const session = new Map<string, string>();
    const memberstack = {
      logout: () => Promise.resolve("ok"),
      on: () => undefined,
    };
    const target = {
      addEventListener() {},
      location: { hostname: "kin-dev.netlify.app" },
      document: {
        _cookie: "",
        get cookie() {
          return this._cookie;
        },
        set cookie(value: string) {
          writes.push(value);
          this._cookie = "";
        },
      },
      localStorage: {
        getItem: () => null,
        removeItem() {},
      },
      sessionStorage: {
        getItem: (key: string) => session.get(key) ?? null,
        setItem: (key: string, value: string) => {
          session.set(key, value);
        },
        removeItem: (key: string) => {
          session.delete(key);
        },
      },
      $memberstackDom: memberstack,
      __kbmAfterMemberstackLogout: () => {
        afterLogout += 1;
      },
    };
    installMemberstackSessionBridge(target as unknown as Window);
    await memberstack.logout();
    expect(afterLogout).toBe(1);
    expect(writes.some((value) => value.startsWith("_ms_cookie=;"))).toBe(true);
    expect(session.get("kin-ms-publish-suppress")).toBe("1");
  });

  it("waits for a Memberstack token before saying the session cookie is ready", async () => {
    const previousWindow = globalThis.window;
    const previousDocument = globalThis.document;
    let cookie = "";
    Object.assign(globalThis, {
      window: {
        location: { hostname: "kin-dev.netlify.app" },
        localStorage: { getItem: () => null },
        sessionStorage: { getItem: () => null },
      },
      document: {
        get cookie() {
          return cookie;
        },
        set cookie(value: string) {
          cookie = value;
        },
      },
    });

    const missing = await ensureBrowserMemberstackSessionCookie({
      attempts: 2,
      sleep: async () => undefined,
      readToken: async () => null,
    });
    expect(missing).toBe(false);
    expect(cookie).toBe("");

    const ready = await ensureBrowserMemberstackSessionCookie({
      attempts: 1,
      sleep: async () => undefined,
      readToken: async () => JWT,
    });
    expect(ready).toBe(true);
    expect(cookie.startsWith(`_ms_cookie=${encodeURIComponent(JWT)}`)).toBe(true);

    Object.assign(globalThis, { window: previousWindow, document: previousDocument });
  });

  it("keeps the cookie host-only off the production domain", () => {
    const assignment = memberstackSessionCookieAssignment(JWT, "deploy-preview.netlify.app");
    expect(assignment).not.toContain("Domain=");
    expect(assignment).toContain("Secure");
  });

  it("is called from the site layout script production already loads", () => {
    const base = readFileSync(resolve("src/layouts/BaseLayout.astro"), "utf8");
    const helpersStart = base.indexOf('import { openMemberstackLoginModal }');
    const helpersEnd = base.indexOf("kbmOpenMemberstackLoginModal");
    const helpers = base.slice(helpersStart, helpersEnd);
    expect(helpers).toContain("installMemberstackSessionBridge()");
    expect(base).not.toContain('import "../scripts/memberstackSessionBridge.ts"');
    expect(base).not.toContain("$memberstackDom?.init?.()");
  });
});
