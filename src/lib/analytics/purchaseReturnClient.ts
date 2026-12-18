/**
 * After Stripe returns, confirm the Checkout Session and send one purchase.
 *
 * Runs on the membership thank-you page and on Pattern Builder return pages.
 * A success query param alone does not count. Free email signups do not
 * include a Checkout Session id, so they do not send a purchase.
 */

import { detectSiteEnvironment } from "../env/siteEnvironment";
import {
  browserCheckoutReferenceStorage,
  checkoutReferenceFromReturn,
  isCheckoutReference,
} from "./checkoutReference";
import { reportConfirmedPurchase, type PurchaseGaStorage } from "./purchaseGa";
import {
  isStripeCheckoutSessionId,
  type ConfirmedGa4Purchase,
  type Ga4PurchaseItem,
} from "./stripePurchaseConfirmation";

type DataLayer = unknown[];

type GtagPage = Window & {
  dataLayer?: DataLayer;
  gtag?: (...args: unknown[]) => void;
};

type CheckoutReferenceReader = {
  getItem: (key: string) => string | null;
};

export type PurchaseReturnDeps = {
  fetchSession?: (sessionId: string) => Promise<unknown>;
  fetchCheckoutReference?: (reference: string) => Promise<unknown>;
  /** Test override. Undefined reads the reference from the return URL and session storage. */
  checkoutReference?: string | null;
  referenceStorage?: CheckoutReferenceReader | null;
  hostname?: string;
  href?: string;
  isViteDev?: boolean;
  publicSiteEnv?: string | null;
  measurementId?: string | null;
  storage?: PurchaseGaStorage | null;
  gtag?: (command: "event", name: string, params: Record<string, unknown>) => void;
  installGtag?: (measurementId: string, debugMode: boolean) => void;
  now?: number;
};

function browserStorage(): PurchaseGaStorage | null {
  try {
    if (typeof localStorage === "undefined") return null;
    return localStorage;
  } catch {
    return null;
  }
}

export function sessionIdFromHref(href: string | null | undefined): string | null {
  if (!href) return null;
  try {
    const value = new URL(href, "https://knititnow.com").searchParams.get("session_id");
    return isStripeCheckoutSessionId(value) ? value : null;
  } catch {
    return null;
  }
}

async function fetchConfirmation(query: string): Promise<unknown> {
  const response = await fetch(`/.netlify/functions/ga4-purchase-confirmation?${query}`, {
    headers: { Accept: "application/json" },
    credentials: "same-origin",
  });
  if (!response.ok) throw new Error("purchase confirmation unavailable");
  return response.json();
}

async function defaultFetchSession(sessionId: string): Promise<unknown> {
  return fetchConfirmation(`session_id=${encodeURIComponent(sessionId)}`);
}

async function defaultFetchCheckoutReference(reference: string): Promise<unknown> {
  return fetchConfirmation(`checkout_ref=${encodeURIComponent(reference)}`);
}

/**
 * gtag.js only drains an Arguments queue. A plain array push is ignored.
 * The layout keeps its queue on window.dataLayer and does not publish window.gtag.
 */
export function installPurchaseGtag(measurementId: string, debugMode: boolean, doc: Document = document): void {
  const page = window as GtagPage;
  const dataLayer: DataLayer = (page.dataLayer = page.dataLayer || []);
  const alreadyLoaded = Boolean(doc.querySelector('script[src*="googletagmanager.com/gtag/js"]'));
  function gtag() {
    dataLayer.push(arguments);
  }
  if (!alreadyLoaded) {
    gtag("js", new Date());
    const config: Record<string, unknown> = {};
    if (debugMode) config.debug_mode = true;
    gtag("config", measurementId, config);
    const script = doc.createElement("script");
    script.async = true;
    script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(measurementId)}`;
    doc.head.appendChild(script);
  }
  page.gtag = function gtagEvent() {
    dataLayer.push(arguments);
  };
}

function queueGtag(page: GtagPage): (command: "event", name: string, params: Record<string, unknown>) => void {
  const dataLayer: DataLayer = (page.dataLayer = page.dataLayer || []);
  return function gtag() {
    dataLayer.push(arguments);
  } as (command: "event", name: string, params: Record<string, unknown>) => void;
}

function purchaseItem(value: unknown): Ga4PurchaseItem | null {
  if (!value || typeof value !== "object") return null;
  const row = value as Record<string, unknown>;
  const itemId = typeof row.item_id === "string" ? row.item_id.trim() : "";
  const itemName = typeof row.item_name === "string" ? row.item_name.trim() : "";
  const itemVariant = typeof row.item_variant === "string" ? row.item_variant.trim() : "";
  const category = row.item_category;
  if (!itemId || itemId.length > 120 || !itemName || itemName.length > 120) return null;
  if (!itemVariant || itemVariant.length > 40) return null;
  if (category !== "membership" && category !== "pattern" && category !== "ebook" && category !== "pdf") {
    return null;
  }
  if (typeof row.price !== "number" || !Number.isFinite(row.price) || row.price <= 0) return null;
  if (typeof row.quantity !== "number" || !Number.isInteger(row.quantity) || row.quantity <= 0) {
    return null;
  }
  return {
    item_id: itemId,
    item_name: itemName,
    item_category: category,
    item_variant: itemVariant,
    price: row.price,
    quantity: row.quantity,
  };
}

function purchaseFromConfirmation(body: unknown, sessionId: string | null): ConfirmedGa4Purchase | null {
  const record = body && typeof body === "object" ? (body as Record<string, unknown>) : null;
  if (!record || record.confirmed !== true) return null;
  const transactionId = typeof record.transactionId === "string" ? record.transactionId : "";
  if (!isStripeCheckoutSessionId(transactionId)) return null;
  if (sessionId && transactionId !== sessionId) return null;
  const currency = typeof record.currency === "string" ? record.currency.trim().toUpperCase() : "";
  if (!/^[A-Z]{3}$/.test(currency)) return null;
  if (typeof record.value !== "number" || !Number.isFinite(record.value) || record.value <= 0) {
    return null;
  }
  if (!Array.isArray(record.items) || record.items.length === 0) return null;
  const items = record.items.map(purchaseItem);
  if (items.some((item) => item === null)) return null;
  return {
    confirmed: true,
    transactionId,
    value: record.value,
    currency,
    items: items as Ga4PurchaseItem[],
  };
}

/**
 * Confirm the session in the current URL and send at most one purchase.
 * Returns false when there is nothing to send.
 */
export async function reportPurchaseReturn(deps: PurchaseReturnDeps = {}): Promise<boolean> {
  const href = deps.href ?? (typeof location !== "undefined" ? location.href : "");
  const sessionId = sessionIdFromHref(href);
  const checkoutReference = sessionId
    ? null
    : deps.checkoutReference !== undefined
      ? isCheckoutReference(deps.checkoutReference) ? deps.checkoutReference : null
      : checkoutReferenceFromReturn(
          href,
          deps.referenceStorage === undefined ? browserCheckoutReferenceStorage() : deps.referenceStorage,
        );
  if (!sessionId && !checkoutReference) return false;

  const hostname = deps.hostname ?? (typeof location !== "undefined" ? location.hostname : "");
  const env = detectSiteEnvironment(hostname, {
    isViteDev: deps.isViteDev ?? import.meta.env.DEV === true,
    publicSiteEnv: deps.publicSiteEnv ?? import.meta.env.PUBLIC_SITE_ENV,
  });
  if (env === "localhost") return false;

  let body: unknown;
  try {
    body = sessionId
      ? await (deps.fetchSession ?? defaultFetchSession)(sessionId)
      : await (deps.fetchCheckoutReference ?? defaultFetchCheckoutReference)(checkoutReference as string);
  } catch {
    return false;
  }
  const purchase = purchaseFromConfirmation(body, sessionId);
  if (!purchase) return false;

  const measurementId =
    deps.measurementId ??
    (typeof import.meta.env.PUBLIC_GA4_ID === "string" ? import.meta.env.PUBLIC_GA4_ID : "");
  const resolvedId = measurementId.trim();
  if (!resolvedId) return false;
  const debugMode = env !== "production";

  if (!deps.gtag) {
    if (deps.installGtag) deps.installGtag(resolvedId, debugMode);
    else if (typeof document !== "undefined") {
      const loaded = Boolean(document.querySelector('script[src*="googletagmanager.com/gtag/js"]'));
      if (!loaded) installPurchaseGtag(resolvedId, debugMode);
    }
  }

  const gtag =
    deps.gtag ??
    (typeof window !== "undefined" ? queueGtag(window as GtagPage) : undefined);
  if (!gtag) return false;

  const result = reportConfirmedPurchase(purchase, {
    now: deps.now,
    hostname,
    isViteDev: deps.isViteDev ?? import.meta.env.DEV === true,
    publicSiteEnv: deps.publicSiteEnv ?? import.meta.env.PUBLIC_SITE_ENV,
    measurementId: resolvedId,
    gtag,
    storage: deps.storage === undefined ? browserStorage() : deps.storage,
  });
  return result.sent;
}

let bootStarted = false;

export function resetPurchaseReturnBootForTests(): void {
  bootStarted = false;
}

export function bootGa4PurchaseReturn(): void {
  if (bootStarted || typeof document === "undefined") return;
  bootStarted = true;
  const run = () => {
    void reportPurchaseReturn();
  };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", run);
  else run();
}
