import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const headerSource = readFileSync(
  join(dirname(fileURLToPath(import.meta.url)), "Header.astro"),
  "utf8",
);

/** Isolate the Help Hub dropdown panel markup for order-sensitive assertions. */
function helpHubPanel(): string {
  // The Help Hub trigger button carries data-testid="nav-help-hub"; the panel
  // is the following <ul class="nav-dropdown-menu dd-panel"> block.
  const triggerIdx = headerSource.indexOf('data-testid="nav-help-hub"');
  expect(triggerIdx).toBeGreaterThan(-1);
  const panelStart = headerSource.indexOf("<ul", triggerIdx);
  const panelEnd = headerSource.indexOf("</ul>", panelStart);
  expect(panelStart).toBeGreaterThan(-1);
  expect(panelEnd).toBeGreaterThan(panelStart);
  return headerSource.slice(panelStart, panelEnd + "</ul>".length);
}

/** Isolate the Patterns dropdown panel markup for order-sensitive assertions. */
function patternsPanel(): string {
  const triggerIdx = headerSource.indexOf('data-testid="nav-patterns"');
  expect(triggerIdx).toBeGreaterThan(-1);
  const panelStart = headerSource.indexOf('<ul class="nav-dropdown-menu dd-panel"', triggerIdx);
  const panelEnd = headerSource.indexOf("</ul>", panelStart);
  expect(panelStart).toBeGreaterThan(-1);
  expect(panelEnd).toBeGreaterThan(panelStart);
  return headerSource.slice(panelStart, panelEnd + "</ul>".length);
}

describe("Header Patterns navigation", () => {
  it("links the top-level Patterns menu to the public catalog", () => {
    const topLevel = headerSource.match(
      /<a[\s\S]*?data-testid="nav-patterns"[\s\S]*?<\/a>/,
    )?.[0];
    expect(topLevel).toBeTruthy();
    expect(topLevel).toMatch(/href=\{PATTERN_CATALOG_HREF\}/);
    expect(topLevel).not.toMatch(/href=\{PATTERN_BUILDERS_HOME_HREF\}/);
  });

  it("keeps About Knit It Now Patterns visible for everyone in the dropdown", () => {
    const panel = patternsPanel();
    const aboutLi = panel.match(
      /<li(?![\s\S]*?data-ms-content)[\s\S]*?data-testid="nav-patterns-about"[\s\S]*?<\/li>/,
    )?.[0];

    expect(aboutLi).toBeTruthy();
    expect(aboutLi).toMatch(/href=\{PATTERN_BUILDERS_HOME_HREF\}/);
    expect(aboutLi).toContain("About Knit It Now Patterns");
    expect(aboutLi).not.toMatch(/data-ms-content="!members"/);
  });

  it("shows My Patterns only for logged-in users in the dropdown", () => {
    const panel = patternsPanel();
    const myPatternsLi = panel.match(
      /<li[\s\S]*?data-ms-content="members"[\s\S]*?data-testid="nav-my-patterns"[\s\S]*?<\/li>/,
    )?.[0];

    expect(myPatternsLi).toBeTruthy();
    expect(myPatternsLi).toContain("data-pattern-workspace-library-trigger");
    expect(myPatternsLi).not.toContain('href="/account#my-patterns"');
  });

  it("keeps Stitch Browser and Sizing Charts visible for everyone", () => {
    const panel = patternsPanel();

    expect(panel).toContain('href="/stitch"');
    expect(panel).toContain('href="/reference/sizing-charts"');
    expect(panel).not.toContain("Pattern Builders");
  });

  it("orders logged-out items as Catalog, Hand to Machine, About, Stitch Browser, Sizing Charts", () => {
    const panel = patternsPanel();
    const catalogIdx = panel.indexOf('data-testid="nav-pattern-catalog"');
    const knitAblesIdx = panel.indexOf('data-testid="nav-knit-ables"');
    const aboutIdx = panel.indexOf('data-testid="nav-patterns-about"');
    const myPatternsIdx = panel.indexOf('data-testid="nav-my-patterns"');
    const stitchIdx = panel.indexOf('data-testid="nav-stitch-library"');
    const sizingIdx = panel.indexOf('data-testid="nav-sizing-charts"');

    expect(catalogIdx).toBeGreaterThan(-1);
    expect(knitAblesIdx).toBeGreaterThan(catalogIdx);
    expect(myPatternsIdx).toBeGreaterThan(knitAblesIdx);
    expect(aboutIdx).toBeGreaterThan(myPatternsIdx);
    expect(stitchIdx).toBeGreaterThan(aboutIdx);
    expect(sizingIdx).toBeGreaterThan(stitchIdx);
  });

  it("adds exactly one top-level Patterns navigation entry", () => {
    expect([...headerSource.matchAll(/data-testid="nav-patterns"/g)]).toHaveLength(1);
  });
});

describe("Header Knit-ables navigation", () => {
  it("does not add a top-level Hand → Machine item", () => {
    expect(headerSource).not.toMatch(
      /<li class="nav-item">\s*<a href=\{KNIT_ABLES_PATH\} class="nav-link" data-testid="nav-knit-ables">/,
    );
    const topLevel = headerSource.match(
      /<a[\s\S]*?data-testid="nav-patterns"[\s\S]*?<\/a>/,
    )?.[0];
    expect(topLevel).not.toContain("Hand to Machine");
    expect(topLevel).not.toContain("Hand → Machine");
    expect(topLevel).not.toContain("Knit-ables");
  });

  it("labels the Patterns dropdown link Hand → Machine and keeps the Knit-ables destination", () => {
    const panel = patternsPanel();
    const knitAblesLi = panel.match(
      /<li>\s*<a href=\{KNIT_ABLES_PATH\} data-testid="nav-knit-ables">\s*Hand → Machine\s*<\/a>\s*<\/li>/,
    )?.[0];
    expect(knitAblesLi).toBeTruthy();
    expect(knitAblesLi).not.toContain("Knit-ables");
    expect([...headerSource.matchAll(/data-testid="nav-knit-ables"/g)]).toHaveLength(1);
    expect([...panel.matchAll(/data-testid="nav-knit-ables"/g)]).toHaveLength(1);
  });

  it("places Hand to Machine immediately after Pattern Catalog", () => {
    const panel = patternsPanel();
    const catalogIdx = panel.indexOf('data-testid="nav-pattern-catalog"');
    const knitAblesIdx = panel.indexOf('data-testid="nav-knit-ables"');
    const myPatternsIdx = panel.indexOf('data-testid="nav-my-patterns"');
    expect(catalogIdx).toBeGreaterThan(-1);
    expect(knitAblesIdx).toBeGreaterThan(catalogIdx);
    expect(myPatternsIdx).toBeGreaterThan(knitAblesIdx);
  });
});

describe("Header Help Hub navigation dropdown", () => {
  it("keeps Help Hub first, What's New second, and Tip of the Week third", () => {
    const panel = helpHubPanel();

    const helpHubLinkIdx = panel.indexOf('href="/help-hub"');
    const whatsNewLinkIdx = panel.indexOf('href="/whats-new"');
    const tipLinkIdx = panel.indexOf('href="/tip-of-the-week"');

    expect(helpHubLinkIdx).toBeGreaterThan(-1);
    expect(whatsNewLinkIdx).toBeGreaterThan(-1);
    expect(tipLinkIdx).toBeGreaterThan(-1);
    // Help Hub stays first; What's New second; Tip of the Week third.
    expect(whatsNewLinkIdx).toBeGreaterThan(helpHubLinkIdx);
    expect(tipLinkIdx).toBeGreaterThan(whatsNewLinkIdx);

    // The What's New item uses the shared dropdown item markup and its own testid.
    expect(panel).toMatch(
      /<li><a href="\/whats-new" data-testid="nav-whats-new">What's New<\/a><\/li>/,
    );
    expect(panel).toMatch(
      /data-testid="nav-tip-of-the-week"[\s\S]*?>\s*Tip of the Week\s*</,
    );
  });

  it("exposes What's New to everyone (not member-gated) and always visible", () => {
    const panel = helpHubPanel();
    const whatsNewLi =
      panel.match(/<li[^>]*>\s*<a href="\/whats-new"[\s\S]*?<\/a>\s*<\/li>/)?.[0] ?? "";

    expect(whatsNewLi).not.toBe("");
    // No membership gating hooks and not hidden.
    expect(whatsNewLi).not.toMatch(/data-ms-/);
    expect(whatsNewLi).not.toContain("is-hidden");
  });

  it("exposes Tip of the Week to everyone (not member-gated) and always visible", () => {
    const panel = helpHubPanel();
    const tipLi =
      panel.match(
        /<li[^>]*>\s*<a href="\/tip-of-the-week"[\s\S]*?<\/a>\s*<\/li>/,
      )?.[0] ?? "";

    expect(tipLi).not.toBe("");
    expect(tipLi).not.toMatch(/data-ms-/);
    expect(tipLi).not.toContain("is-hidden");
  });

  it("adds exactly one What's New navigation entry", () => {
    const testIds = [...headerSource.matchAll(/data-testid="nav-whats-new"/g)];
    expect(testIds).toHaveLength(1);
    const links = [...headerSource.matchAll(/href="\/whats-new"/g)];
    expect(links).toHaveLength(1);
  });

  it("adds exactly one Tip of the Week navigation entry", () => {
    const testIds = [...headerSource.matchAll(/data-testid="nav-tip-of-the-week"/g)];
    expect(testIds).toHaveLength(1);
    const links = [...headerSource.matchAll(/href="\/tip-of-the-week"/g)];
    expect(links).toHaveLength(1);
  });

  it("preserves the shared dropdown structure and accessibility of the Help Hub menu", () => {
    // The dropdown trigger keeps its ARIA and shared dd behavior classes.
    expect(headerSource).toMatch(
      /class="nav-link nav-dropdown-toggle dd-trigger"[\s\S]*?aria-haspopup="true"[\s\S]*?aria-expanded="false"/,
    );
    // The panel keeps its menu role and shared dropdown classes.
    const panel = helpHubPanel();
    expect(panel).toContain('class="nav-dropdown-menu dd-panel"');
    expect(panel).toContain('role="menu"');
  });
});

describe("Header mobile drawer visible-viewport sizing", () => {
  it("keeps .kbm-nav-row as the scroll container with border-box and svh fallback", () => {
    const mobileDrawerBlock = headerSource.match(
      /\.kbm-nav-row\s*\{[\s\S]*?\.kbm-nav-row\.mobile-open/,
    )?.[0];
    expect(mobileDrawerBlock).toBeTruthy();
    expect(mobileDrawerBlock).toContain("overflow-y: auto");
    expect(mobileDrawerBlock).toContain("box-sizing: border-box");
    expect(mobileDrawerBlock).toContain(
      "var(--mobile-drawer-max-height, calc(100svh - var(--header-height, 90px)))",
    );
    expect(mobileDrawerBlock).toContain("calc(56px + env(safe-area-inset-bottom, 0px))");
  });

  it("wires visualViewport sync on open and imports the shared viewport helper", () => {
    expect(headerSource).toContain('from "../lib/mobileNavDrawerViewport"');
    expect(headerSource).toContain("attachMobileDrawerViewportListeners");
    expect(headerSource).toContain("computeMobileDrawerMaxHeightPx");
    expect(headerSource).toContain("kbm:mobile-nav-viewport-sync");
    expect(headerSource).toContain("window.visualViewport");
    // Preserve existing header-bottom measurement into --header-height.
    expect(headerSource).toContain('setProperty("--header-height"');
  });
});

describe("Header green-bar search button replaces terracotta strip", () => {
  it("removes the site-wide .kbm-search-strip markup and styles", () => {
    expect(headerSource).not.toContain("kbm-search-strip");
    expect(headerSource).not.toContain("kbm-search-bar");
    expect(headerSource).not.toContain('id="openSearchModal"');
  });

  it("exposes accessible magnifying-glass triggers that open the shared Pagefind modal", () => {
    expect(headerSource).toContain('id="searchModal"');
    expect(headerSource).toContain('id="pagefind-search"');
    expect(headerSource).toContain("data-open-search-modal");
    expect(headerSource).toContain('aria-label="Search Knit It Now"');
    expect(headerSource).toContain('data-testid="header-search"');
    expect(headerSource).toContain('data-testid="header-search-mobile"');
    expect(headerSource).toContain("kbm-header-search--desktop");
    expect(headerSource).toContain("kbm-header-search--mobile");
    // Desktop vs mobile visibility is CSS-scoped (no second search system).
    expect(headerSource).toMatch(
      /@media\s*\(min-width:\s*1280px\)\s*\{[\s\S]*\.kbm-header-search--desktop\s*\{[\s\S]*display:\s*inline-flex/,
    );
    expect(headerSource).toMatch(
      /@media\s*\(max-width:\s*1279px\)\s*\{[\s\S]*\.kbm-header-search--mobile\s*\{[\s\S]*display:\s*inline-flex/,
    );
  });

  it("keeps Escape-to-close and restores focus to the search trigger", () => {
    expect(headerSource).toContain('e.key !== "Escape"');
    expect(headerSource).toContain("lastSearchTrigger");
    expect(headerSource).toContain("restore.focus");
    expect(headerSource).toContain('querySelectorAll("[data-open-search-modal]")');
    expect(headerSource).not.toContain("menuDrawerOpen");
  });

  it("places one terracotta search banner on the shared open-modal path", () => {
    const bannerStart = headerSource.indexOf('class="kbm-site-search-banner"');
    expect(bannerStart).toBeGreaterThan(-1);
    const banner = headerSource.slice(bannerStart, bannerStart + 900);
    expect(banner).toContain("data-open-search-modal");
    expect(banner).toContain('data-testid="site-search-banner"');
    expect(banner).toContain("Looking for something? Search all of Knit It Now");
    expect(banner).toContain('aria-hidden="true"');
    expect(banner).toContain('class="kbm-site-search-banner__icon"');
    expect(headerSource).toContain("showSiteSearchBanner");
    expect(headerSource).toContain('pathname.startsWith("/admin/")');
    expect(headerSource).toMatch(
      /@media print\s*\{[\s\S]*\.kbm-site-search-banner\s*\{[\s\S]*display:\s*none/,
    );
    expect(headerSource).not.toContain("kbm-site-search-banner__dismiss");
  });

  it("keeps visible hover and focus styles on the green-bar search button", () => {
    expect(headerSource).toMatch(
      /\.kbm-header-search:hover\s*\{[\s\S]*background:\s*rgba\(255,\s*255,\s*255,\s*0\.15\)/,
    );
    expect(headerSource).toMatch(
      /\.kbm-header-search:focus(?:-visible)?\s*,?\s*\.kbm-header-search:focus-visible\s*\{[\s\S]*outline:\s*2px solid/,
    );
  });
});
