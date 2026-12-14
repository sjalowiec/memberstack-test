import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

import { memberstackSessionUsesRootDomain } from "./memberstackRootCookie";

const baseLayout = readFileSync(resolve("src/layouts/BaseLayout.astro"), "utf8");
const kinCourseLayout = readFileSync(
  resolve("src/layouts/KinCourseLayout.astro"),
  "utf8",
);
const header = readFileSync(resolve("src/components/Header.astro"), "utf8");

const MEMBERSTACK_APP_ID = "app_cmfh3d1n802vb0wy706205810";
const MEMBERSTACK_CDN = "https://static.memberstack.com/scripts/v2/memberstack.js";

function expectRootCookieSession(layout: string, label: string): void {
  const configIdx = layout.indexOf("var memberstackConfig");
  const scriptIdx = layout.indexOf(MEMBERSTACK_CDN);

  expect(configIdx, `${label} defines memberstackConfig`).toBeGreaterThan(-1);
  expect(scriptIdx, `${label} loads the Memberstack CDN`).toBeGreaterThan(-1);
  expect(configIdx).toBeLessThan(scriptIdx);

  const configBlock = layout.slice(configIdx, scriptIdx);
  expect(configBlock).toContain("useCookies: true");
  expect(configBlock).toContain("setCookieOnRootDomain: true");
  expect(configBlock).toContain('memberstackHost.endsWith(".netlify.app")');
  expect(configBlock).toContain("memberstackConfig.setCookieOnRootDomain = false");
  expect(configBlock).not.toContain('"_ms-mid"');
  expect(configBlock).not.toContain("Max-Age=0; Path=/");
  expect(configBlock).not.toContain("clearMsStorage");
  expect(configBlock).not.toContain("localStorage");
  expect(configBlock).not.toContain("Domain=.knititnow.com");

  expect(layout).toContain(`data-memberstack-app="${MEMBERSTACK_APP_ID}"`);
  expect(layout).toContain("data-memberstack-use-cookies");
  expect(layout).not.toContain("clearMsStorage");
  expect(layout).not.toMatch(/\$memberstackDom\?\.init\?\(\s*\)/);
}

describe("Memberstack root-domain cookie session", () => {
  it("keeps the root-domain cookie on Knit it Now and a host-only cookie on Netlify", () => {
    expect(memberstackSessionUsesRootDomain("knititnow.com")).toBe(true);
    expect(memberstackSessionUsesRootDomain("www.knititnow.com")).toBe(true);
    expect(memberstackSessionUsesRootDomain("courses.knititnow.com")).toBe(true);
    expect(memberstackSessionUsesRootDomain("kin-dev.netlify.app")).toBe(false);
    expect(memberstackSessionUsesRootDomain("deploy-preview--kin-dev.netlify.app")).toBe(false);
    expect(memberstackSessionUsesRootDomain("localhost")).toBe(true);
  });

  it("defines cookie config before the Memberstack CDN script", () => {
    expectRootCookieSession(baseLayout, "BaseLayout");
  });

  it("uses the same cookie boot on the KIN course player layout without origin cleanup", () => {
    const configIdx = kinCourseLayout.indexOf("var memberstackConfig");
    const scriptIdx = kinCourseLayout.indexOf(MEMBERSTACK_CDN);

    expect(configIdx, "KinCourseLayout defines memberstackConfig").toBeGreaterThan(-1);
    expect(scriptIdx, "KinCourseLayout loads the Memberstack CDN").toBeGreaterThan(-1);
    expect(configIdx).toBeLessThan(scriptIdx);

    const configBlock = kinCourseLayout.slice(configIdx, scriptIdx);
    expect(configBlock).toContain("useCookies: true");
    expect(configBlock).toContain("setCookieOnRootDomain: true");
    expect(configBlock).not.toContain("Max-Age=0; Path=/");
    expect(configBlock).not.toContain("clearMsStorage");
    expect(configBlock).not.toContain("Domain=.knititnow.com");

    expect(kinCourseLayout).toContain(`data-memberstack-app="${MEMBERSTACK_APP_ID}"`);
    expect(kinCourseLayout).toContain("data-memberstack-use-cookies");
    expect(kinCourseLayout).not.toMatch(/\$memberstackDom\?\.init\?\(\s*\)/);
    expect(kinCourseLayout).toContain(
      "window.$memberstackDom?.init?.(window.memberstackConfig)",
    );
    expect(kinCourseLayout).not.toContain("clearMsStorage");
    expect(kinCourseLayout).not.toContain("Max-Age=0; Path=/");
  });

  it("keeps the live Memberstack app id on the CDN script", () => {
    expect(baseLayout).toContain(
      `data-memberstack-app="${MEMBERSTACK_APP_ID}"`,
    );
    expect(baseLayout).toContain("data-memberstack-use-cookies");
    expect(baseLayout).toContain(MEMBERSTACK_CDN);
  });

  it("does not re-init Memberstack after onReady on the site layout", () => {
    expect(baseLayout).not.toMatch(/\$memberstackDom\?\.init\?\(\s*\)/);
    expect(baseLayout).not.toContain(
      "window.$memberstackDom?.init?.(window.memberstackConfig)",
    );
    expect(baseLayout).toContain("var memberstackConfig");
    expect(baseLayout).toContain("data-memberstack-use-cookies");
  });

  it("still logs out through Memberstack logout", () => {
    expect(header).toContain("await ms.logout()");
    expect(header).toContain('data-ms-action="logout"');
  });
});
