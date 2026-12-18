/**
 * GA4 `purchase` events for the tag already used in BaseLayout.
 *
 * Production sends a normal purchase. DEV sends the same event with
 * `debug_mode` so it can be checked in DebugView. Debug mode is how GA4
 * separates developer traffic from production reports once the Developer
 * traffic filter is active. Localhost does not send.
 *
 * The same transaction id is sent once. A reload or a second delivery of the
 * same paid session does not send another purchase.
 */

import { detectSiteEnvironment, type SiteEnvironment } from "../env/siteEnvironment";
import type { ConfirmedGa4Purchase } from "./stripePurchaseConfirmation";

/**
 * Production web stream for property 315918071. DEV does not send here.
 * kin-dev must set PUBLIC_GA4_ID to the separate test property.
 */
export const KIN_GA4_MEASUREMENT_ID = "G-WK4VG3CNQM";

export const PURCHASE_EVENT = "purchase";

const SENT_PREFIX = "kin_ga4_purchase_sent:";

export type PurchaseGaStorage = {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
};

type GtagCommand = (command: "event", name: string, params: Record<string, unknown>) => void;

export type PurchaseGaContext = {
  now?: number;
  hostname?: string | null;
  isViteDev?: boolean;
  publicSiteEnv?: string | null;
  measurementId?: string | null;
  gtag?: GtagCommand;
  storage?: PurchaseGaStorage | null;
  /** In-page guard when storage is unavailable. */
  sentIds?: Set<string>;
};

export type PurchaseSendResult =
  | { sent: true; debugMode: boolean; measurementId: string }
  | { sent: false; reason: "environment" | "not-configured" | "duplicate" | "invalid" | "gtag-failed" };

const memorySent = new Set<string>();

export function resetPurchaseGaForTests(): void {
  memorySent.clear();
}

export function purchaseEnvironment(input: {
  hostname?: string | null;
  isViteDev?: boolean;
  publicSiteEnv?: string | null;
}): SiteEnvironment {
  return detectSiteEnvironment(input.hostname, {
    isViteDev: input.isViteDev,
    publicSiteEnv: input.publicSiteEnv,
  });
}

/**
 * DEV may send a debug purchase to the measurement id configured for that
 * site. Production sends a real one. Localhost does not. DEV does not fall
 * back to the production measurement id. Debug mode is omitted on production.
 * Setting it to false does not turn it off.
 */
export function purchaseTransport(env: SiteEnvironment, configuredMeasurementId: string | null | undefined): {
  send: boolean;
  debugMode: boolean;
  measurementId: string | null;
} {
  if (env === "localhost") return { send: false, debugMode: false, measurementId: null };
  const measurementId = configuredMeasurementId?.trim() || null;
  if (!measurementId) return { send: false, debugMode: false, measurementId: null };
  if (env === "production") return { send: true, debugMode: false, measurementId };
  return { send: true, debugMode: true, measurementId };
}

function storageKey(transactionId: string): string {
  return `${SENT_PREFIX}${transactionId}`;
}

function alreadySent(
  transactionId: string,
  storage: PurchaseGaStorage | null | undefined,
  sentIds: Set<string>,
  now: number,
): boolean {
  if (sentIds.has(transactionId) || memorySent.has(transactionId)) return true;
  if (!storage) return false;
  let existing: string | null = null;
  try {
    existing = storage.getItem(storageKey(transactionId));
  } catch {
    return false;
  }
  if (existing === "sent") return true;
  if (existing?.startsWith("pending:")) {
    const at = Number(existing.slice("pending:".length));
    if (Number.isFinite(at) && now >= at && now - at < 15_000) return true;
  }
  return false;
}

function mark(
  transactionId: string,
  value: string,
  storage: PurchaseGaStorage | null | undefined,
  sentIds: Set<string>,
): void {
  sentIds.add(transactionId);
  memorySent.add(transactionId);
  if (!storage) return;
  try {
    storage.setItem(storageKey(transactionId), value);
  } catch {
    /* still guarded in memory for this page */
  }
}

function clearMark(
  transactionId: string,
  storage: PurchaseGaStorage | null | undefined,
  sentIds: Set<string>,
): void {
  sentIds.delete(transactionId);
  memorySent.delete(transactionId);
  if (!storage) return;
  try {
    storage.removeItem(storageKey(transactionId));
  } catch {
    /* ignore */
  }
}

export function reportConfirmedPurchase(
  purchase: ConfirmedGa4Purchase,
  context: PurchaseGaContext = {},
): PurchaseSendResult {
  if (!purchase.confirmed) return { sent: false, reason: "invalid" };
  const env = purchaseEnvironment(context);
  const transport = purchaseTransport(env, context.measurementId);
  if (!transport.send || !transport.measurementId) {
    return { sent: false, reason: env === "production" ? "not-configured" : "environment" };
  }
  if (!purchase.transactionId || !purchase.currency || !purchase.items.length) {
    return { sent: false, reason: "invalid" };
  }
  if (!Number.isFinite(purchase.value) || purchase.value <= 0) {
    return { sent: false, reason: "invalid" };
  }

  const now = context.now ?? Date.now();
  const sentIds = context.sentIds ?? new Set<string>();
  if (alreadySent(purchase.transactionId, context.storage, sentIds, now)) {
    return { sent: false, reason: "duplicate" };
  }
  if (typeof context.gtag !== "function") return { sent: false, reason: "gtag-failed" };

  mark(purchase.transactionId, `pending:${now}`, context.storage, sentIds);
  const params: Record<string, unknown> = {
    transaction_id: purchase.transactionId,
    value: purchase.value,
    currency: purchase.currency,
    items: purchase.items.map((item) => ({
      item_id: item.item_id,
      item_name: item.item_name,
      item_category: item.item_category,
      item_variant: item.item_variant,
      price: item.price,
      quantity: item.quantity,
    })),
    transport_type: "beacon",
  };
  if (transport.debugMode) params.debug_mode = true;

  try {
    context.gtag("event", PURCHASE_EVENT, params);
  } catch {
    clearMark(purchase.transactionId, context.storage, sentIds);
    return { sent: false, reason: "gtag-failed" };
  }

  mark(purchase.transactionId, "sent", context.storage, sentIds);
  return { sent: true, debugMode: transport.debugMode, measurementId: transport.measurementId };
}
