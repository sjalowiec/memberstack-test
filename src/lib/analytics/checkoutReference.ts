/**
 * A checkout reference identifies one trip to Stripe.
 * Customer and price are not unique: a member can buy the same plan again.
 * Memberstack keeps metadataForCheckout on the Checkout Session, and drops
 * query strings on the success URL, so the reference travels in metadata.
 */

export const CHECKOUT_REFERENCE_METADATA_KEY = "kin_checkout_ref";
export const CHECKOUT_REFERENCE_STORAGE_KEY = "kin_checkout_ref";

const CHECKOUT_REFERENCE_PATTERN = /^kin_[a-f0-9]{32}$/;

type ReferenceStorage = {
  getItem: (key: string) => string | null;
  setItem?: (key: string, value: string) => void;
};

export function isCheckoutReference(value: string | null | undefined): value is string {
  return typeof value === "string" && CHECKOUT_REFERENCE_PATTERN.test(value);
}

export function createCheckoutReference(bytes?: Uint8Array): string {
  const source = bytes ?? randomReferenceBytes();
  if (source.length !== 16) {
    throw new Error("A checkout reference needs 16 random bytes.");
  }
  const hex = Array.from(source, (byte) => byte.toString(16).padStart(2, "0")).join("");
  return `kin_${hex}`;
}

function randomReferenceBytes(): Uint8Array {
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  return bytes;
}

export function rememberCheckoutReference(
  reference: string,
  storage: ReferenceStorage | null | undefined,
): void {
  if (!isCheckoutReference(reference) || !storage?.setItem) return;
  try {
    storage.setItem(CHECKOUT_REFERENCE_STORAGE_KEY, reference);
  } catch {
    /* the return can still match if the page keeps the reference */
  }
}

export function readCheckoutReference(storage: ReferenceStorage | null | undefined): string | null {
  if (!storage) return null;
  try {
    const value = storage.getItem(CHECKOUT_REFERENCE_STORAGE_KEY);
    return isCheckoutReference(value) ? value : null;
  } catch {
    return null;
  }
}

export function browserCheckoutReferenceStorage(): ReferenceStorage | null {
  try {
    if (typeof sessionStorage === "undefined") return null;
    return sessionStorage;
  } catch {
    return null;
  }
}

/**
 * Memberstack adds fromCheckout=true on a paid return and removes our query
 * string. A thank-you visit without that flag is not a sale, even if this
 * tab still has a reference from an earlier checkout.
 */
export function checkoutReferenceFromReturn(
  href: string | null | undefined,
  storage: ReferenceStorage | null | undefined,
): string | null {
  if (!href) return null;
  try {
    const params = new URL(href, "https://knititnow.com").searchParams;
    if (params.get("fromCheckout") !== "true") return null;
  } catch {
    return null;
  }
  return readCheckoutReference(storage);
}

function referenceOnSession(session: unknown): string | null {
  if (!session || typeof session !== "object") return null;
  const metadata = (session as { metadata?: unknown }).metadata;
  if (!metadata || typeof metadata !== "object" || Array.isArray(metadata)) return null;
  const value = (metadata as Record<string, unknown>)[CHECKOUT_REFERENCE_METADATA_KEY];
  return typeof value === "string" ? value : null;
}

/**
 * Keep a session only when its metadata reference is exactly this checkout.
 * Zero matches and more than one match are not a sale.
 */
export function sessionMatchingCheckoutReference(
  sessions: readonly unknown[],
  reference: string,
): { ok: true; session: unknown } | { ok: false; reason: "invalid-reference" | "not-found" | "ambiguous" } {
  if (!isCheckoutReference(reference)) return { ok: false, reason: "invalid-reference" };
  const matches = sessions.filter((session) => referenceOnSession(session) === reference);
  if (matches.length === 0) return { ok: false, reason: "not-found" };
  if (matches.length > 1) return { ok: false, reason: "ambiguous" };
  return { ok: true, session: matches[0] };
}
