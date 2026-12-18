/**
 * Carry the landing campaign across Stripe Checkout.
 *
 * Checkout leaves knititnow.com for Stripe and comes back on a success URL.
 * GA4 starts a new session from that URL when the earlier session cookie does
 * not survive the redirect, and the referrer is then Stripe. Copying the
 * landing utm params onto the success URL makes the return session keep the
 * original source and medium.
 *
 * The values are campaign labels only. Email, name, and member id are not stored.
 */

export const GA_CAMPAIGN_STORAGE_KEY = "kin_ga4_campaign";

/** Long enough to finish checkout, short enough that a later purchase is not stuck with an old ad click. */
export const GA_CAMPAIGN_TTL_MS = 2 * 60 * 60 * 1000;

export const CHECKOUT_SESSION_PLACEHOLDER = "{CHECKOUT_SESSION_ID}";

const CAMPAIGN_FIELDS = [
  ["source", "utm_source"],
  ["medium", "utm_medium"],
  ["campaign", "utm_campaign"],
  ["term", "utm_term"],
  ["content", "utm_content"],
] as const;

export type GaCampaign = {
  source?: string;
  medium?: string;
  campaign?: string;
  term?: string;
  content?: string;
};

export type GaCampaignStorage = {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
};

type StoredCampaign = GaCampaign & { at: number };

function cleanCampaignValue(value: string | null | undefined): string | undefined {
  if (typeof value !== "string") return undefined;
  const trimmed = value.trim();
  if (!trimmed || trimmed.length > 120) return undefined;
  if (!/^[A-Za-z0-9._~-]+$/.test(trimmed)) return undefined;
  return trimmed;
}

export function readGaCampaignFromHref(href: string | null | undefined): GaCampaign | null {
  if (!href) return null;
  let url: URL;
  try {
    url = new URL(href, "https://knititnow.com");
  } catch {
    return null;
  }
  const campaign: GaCampaign = {};
  for (const [field, param] of CAMPAIGN_FIELDS) {
    const value = cleanCampaignValue(url.searchParams.get(param));
    if (value) campaign[field] = value;
  }
  return campaign.source || campaign.medium || campaign.campaign ? campaign : null;
}

function readStoredCampaign(
  storage: GaCampaignStorage | null | undefined,
  now: number,
): GaCampaign | null {
  if (!storage) return null;
  let raw: string | null = null;
  try {
    raw = storage.getItem(GA_CAMPAIGN_STORAGE_KEY);
  } catch {
    return null;
  }
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as Partial<StoredCampaign>;
    const at = typeof parsed.at === "number" ? parsed.at : 0;
    if (!at || now < at || now - at > GA_CAMPAIGN_TTL_MS) return null;
    const campaign: GaCampaign = {};
    for (const [field] of CAMPAIGN_FIELDS) {
      const value = cleanCampaignValue(parsed[field]);
      if (value) campaign[field] = value;
    }
    return campaign.source || campaign.medium || campaign.campaign ? campaign : null;
  } catch {
    return null;
  }
}

function writeStoredCampaign(
  storage: GaCampaignStorage | null | undefined,
  campaign: GaCampaign,
  now: number,
): void {
  if (!storage) return;
  try {
    const payload: StoredCampaign = { at: now, ...campaign };
    storage.setItem(GA_CAMPAIGN_STORAGE_KEY, JSON.stringify(payload));
  } catch {
    /* private mode */
  }
}

export function browserCampaignStorage(): GaCampaignStorage | null {
  try {
    if (typeof sessionStorage === "undefined") return null;
    return sessionStorage;
  } catch {
    return null;
  }
}

/**
 * Keep a campaign seen on this tab. A later page without utm params still
 * returns the landing campaign until it expires.
 */
export function rememberGaCampaign(
  href: string | null | undefined,
  storage: GaCampaignStorage | null = browserCampaignStorage(),
  now = Date.now(),
): GaCampaign | null {
  const fromUrl = readGaCampaignFromHref(href);
  if (fromUrl) {
    writeStoredCampaign(storage, fromUrl, now);
    return fromUrl;
  }
  return readStoredCampaign(storage, now);
}

function applyCampaign(url: string, campaign: GaCampaign): string {
  const parsed = new URL(url);
  for (const [field, param] of CAMPAIGN_FIELDS) {
    const value = campaign[field];
    if (value) parsed.searchParams.set(param, value);
  }
  return parsed.toString();
}

/**
 * Stripe replaces `{CHECKOUT_SESSION_ID}` only when it is not percent-encoded.
 * `URLSearchParams` would encode the braces, so the placeholder is appended
 * after the URL is serialized.
 */
export function appendCheckoutSessionPlaceholder(url: string): string {
  if (url.includes(`session_id=${CHECKOUT_SESSION_PLACEHOLDER}`)) return url;
  const hashAt = url.indexOf("#");
  const hash = hashAt >= 0 ? url.slice(hashAt) : "";
  const base = hashAt >= 0 ? url.slice(0, hashAt) : url;
  const joiner = base.includes("?") ? "&" : "?";
  return `${base}${joiner}session_id=${CHECKOUT_SESSION_PLACEHOLDER}${hash}`;
}

export function decorateCheckoutSuccessUrl(
  successUrl: string,
  landingHref: string | null | undefined,
  storage: GaCampaignStorage | null = browserCampaignStorage(),
  now = Date.now(),
): string {
  const campaign = rememberGaCampaign(landingHref, storage, now);
  const withCampaign = campaign ? applyCampaign(successUrl, campaign) : successUrl;
  return appendCheckoutSessionPlaceholder(withCampaign);
}
