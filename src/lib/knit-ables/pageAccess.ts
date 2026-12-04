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

function deployPrimeHost(env: Record<string, string | undefined>): string {
  const raw = String(env.DEPLOY_PRIME_URL || env.DEPLOY_URL || "").trim();
  if (!raw) return "";
  try {
    return new URL(raw).hostname.trim().toLowerCase();
  } catch {
    return "";
  }
}

/**
 * Serves Quick Hand Warmers as published only on an isolated kin-dev deploy
 * preview. Netlify's DEPLOY_PRIME_URL is the preview host. The main kin-dev
 * draft is kin-dev.netlify.app, and production is knititnow.com.
 */
export function isIsolatedDevPublishedHandWarmerRequest(options: {
  path: string;
  url: URL;
  request?: HeaderSource;
  env?: Record<string, string | undefined>;
}): boolean {
  if (knitAbleSlugFromPath(options.path) !== "quick-hand-warmers") return false;
  const env = options.env ?? process.env;
  const urlHost = options.url.hostname.trim().toLowerCase();
  if (urlHost === "knititnow.com" || urlHost === "www.knititnow.com") return false;
  const requestHost = requestPublicHost(options.request, options.url);
  if (requestHost === "knititnow.com" || requestHost === "www.knititnow.com") return false;
  return [deployPrimeHost(env), requestHost].some(
    (host) => host.endsWith(KIN_DEV_BRANCH_HOST_SUFFIX) && host !== "kin-dev.netlify.app",
  );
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
