/**
 * Request-time Knit-able visibility.
 * Unpublished and scheduled pages are real 404s unless a Watson admin asks to preview.
 */
import type { WatsonQueryFn } from "../watson/memberSearch";
import { isWatsonSessionAuthenticated } from "../watson/watsonAuth";
import { loadKnitAblePublishDates } from "./scheduleStore";
import {
  isKnownKnitAbleSlug,
  knitAblePublicationStatus,
  knitAbleSlugFromPath,
  type KnitAblePublicationStatus,
} from "./schedule";

export const KNIT_ABLE_CACHE_CONTROL = "private, no-store";

const KIN_DEV_SITE_ID = "3196ab5e-c5a1-4cd4-a13a-980523087e9a";
const KIN_DEV_BRANCH_HOST_SUFFIX = "--kin-dev.netlify.app";

type HeaderSource = {
  headers: { get(name: string): string | null };
};

function firstHost(value: string | null): string {
  return String(value || "")
    .split(",")[0]
    .trim()
    .toLowerCase()
    .replace(/:\d+$/, "");
}

function requestPublicHost(request: HeaderSource | undefined, url: URL): string {
  const forwarded = request ? firstHost(request.headers.get("x-forwarded-host")) : "";
  if (forwarded) return forwarded;
  const host = request ? firstHost(request.headers.get("host")) : "";
  if (host) return host;
  return url.hostname.trim().toLowerCase();
}

/**
 * Serves Quick Hand Warmers as published only on an isolated kin-dev branch
 * deploy or deploy preview. The main kin-dev draft and production never match:
 * production context, the kin-dev.netlify.app host, and any other site id fail.
 * Astro.url on a preview can still report the primary host, so the forwarded
 * host is what decides.
 */
export function isIsolatedDevPublishedHandWarmerRequest(options: {
  path: string;
  url: URL;
  request?: HeaderSource;
  env?: Record<string, string | undefined>;
}): boolean {
  if (knitAbleSlugFromPath(options.path) !== "quick-hand-warmers") return false;
  const env = options.env ?? process.env;
  const context = String(env.CONTEXT || "").trim().toLowerCase();
  if (context !== "branch-deploy" && context !== "deploy-preview") return false;
  const siteId = String(env.SITE_ID || "").trim().toLowerCase();
  const siteName = String(env.SITE_NAME || "").trim().toLowerCase();
  if (siteId !== KIN_DEV_SITE_ID && siteName !== "kin-dev") return false;
  const urlHost = options.url.hostname.trim().toLowerCase();
  if (urlHost === "knititnow.com" || urlHost === "www.knititnow.com") return false;
  const host = requestPublicHost(options.request, options.url);
  if (host === "kin-dev.netlify.app" || host === "knititnow.com" || host === "www.knititnow.com") {
    return false;
  }
  return host.endsWith(KIN_DEV_BRANCH_HOST_SUFFIX);
}

export function applyKnitAbleCacheHeaders(headers: Headers): void {
  headers.set("Cache-Control", KNIT_ABLE_CACHE_CONTROL);
  headers.set("CDN-Cache-Control", "no-store");
  headers.set("Netlify-CDN-Cache-Control", "no-store");
}

export type KnitAblePageAccess =
  | {
      visible: true;
      preview: boolean;
      httpStatus: 200;
      publishDate: string | null;
      status: KnitAblePublicationStatus;
    }
  | {
      visible: false;
      preview: false;
      httpStatus: 404 | 503;
      publishDate: null;
      status: null;
    };

type CookieStore = {
  get: (name: string) => { value: string } | undefined;
};

function hidden(httpStatus: 404 | 503): KnitAblePageAccess {
  return {
    visible: false,
    preview: false,
    httpStatus,
    publishDate: null,
    status: null,
  };
}

export function decideKnitAbleVisibility(input: {
  status: KnitAblePublicationStatus;
  previewRequested: boolean;
  authenticated: boolean;
}): "public" | "preview" | "not-found" {
  if (input.status === "published") return "public";
  if (input.previewRequested && input.authenticated) return "preview";
  return "not-found";
}

export async function loadKnitAblePageAccess(options: {
  path: string;
  url: URL;
  cookies: CookieStore;
  request?: HeaderSource;
  now?: Date;
  queryFn?: WatsonQueryFn;
  isAuthenticated?: boolean;
  env?: Record<string, string | undefined>;
}): Promise<KnitAblePageAccess> {
  const now = options.now ?? new Date();
  const slug = knitAbleSlugFromPath(options.path);
  if (!slug || !isKnownKnitAbleSlug(slug)) return hidden(404);

  if (isIsolatedDevPublishedHandWarmerRequest(options)) {
    return {
      visible: true,
      preview: false,
      httpStatus: 200,
      publishDate: null,
      status: "published",
    };
  }

  let publishDate: string | null = null;
  try {
    const dates = await loadKnitAblePublishDates(options.queryFn);
    publishDate = Object.prototype.hasOwnProperty.call(dates, slug) ? dates[slug] ?? null : null;
  } catch (error) {
    console.error(
      "[knit-ables] schedule lookup failed:",
      error instanceof Error ? error.message : "unknown error",
    );
    return hidden(503);
  }

  const status = knitAblePublicationStatus(publishDate, now);
  const authenticated =
    options.isAuthenticated ?? isWatsonSessionAuthenticated(options.cookies);
  const decision = decideKnitAbleVisibility({
    status,
    previewRequested: options.url.searchParams.get("preview") === "1",
    authenticated,
  });
  if (decision === "not-found") return hidden(404);
  return {
    visible: true,
    preview: decision === "preview",
    httpStatus: 200,
    publishDate,
    status,
  };
}
