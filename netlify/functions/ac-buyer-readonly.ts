/**
 * Temporary production check for the Shopify buyer ActiveCampaign connection.
 * Reads the list, tag automations, two throwaway contacts, and failed syncs.
 * The header must match AC_READONLY_CHECK. Nothing here is part of the buyer flow.
 */
import { randomBytes } from "node:crypto";
import {
  createActiveCampaignClient,
  getActiveCampaignConfig,
  getActiveCampaignKinListId,
} from "../../src/lib/activecampaign/client";
import { decideShopifyMarketing } from "../../src/lib/watson/shopifyBuyerProvision";
import { closeWatsonPool, queryWatson } from "../../src/lib/watson/db";

const SHOPIFY_TAG = "Shopify customer";
const CUTOFF = "2026-12-04T00:00:00.000Z";

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
  });
}

function sanitize(text: string): string {
  return text
    .replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, "[email]")
    .replace(/(api[_-]?token|api[_-]?key)\s*[:=]\s*\S+/gi, "$1=[redacted]")
    .slice(0, 240);
}

function authorized(req: Request): boolean {
  const expected = (process.env.AC_READONLY_CHECK || "").trim();
  const provided = (req.headers.get("x-ac-readonly-check") || "").trim();
  return Boolean(expected) && provided === expected;
}

async function acFetch(path: string): Promise<{
  status: number;
  server: string | null;
  cfRay: string | null;
  body: string;
}> {
  const config = getActiveCampaignConfig();
  if (!config) {
    return { status: 0, server: null, cfRay: null, body: "not-configured" };
  }
  const response = await fetch(`${config.baseUrl}${path}`, {
    headers: { "Api-Token": config.apiKey, Accept: "application/json" },
  });
  return {
    status: response.status,
    server: response.headers.get("server"),
    cfRay: response.headers.get("cf-ray"),
    body: await response.text(),
  };
}

function valueMentionsTag(value: unknown, tagId: string | null): boolean {
  if (typeof value === "number") return tagId != null && String(value) === tagId;
  if (typeof value !== "string") return false;
  const trimmed = value.trim();
  return trimmed === SHOPIFY_TAG || (tagId != null && trimmed === tagId);
}

function triggerMentionsTag(payload: unknown, tagId: string | null): boolean {
  if (Array.isArray(payload)) return payload.some((item) => triggerMentionsTag(item, tagId));
  if (!payload || typeof payload !== "object") return false;
  for (const [key, value] of Object.entries(payload as Record<string, unknown>)) {
    if (/tag/i.test(key) && valueMentionsTag(value, tagId)) return true;
    if (triggerMentionsTag(value, tagId)) return true;
  }
  return false;
}

async function listCheck() {
  const listId = getActiveCampaignKinListId();
  const response = await acFetch("/api/3/lists?limit=20");
  if (response.status !== 200) {
    return {
      ok: false,
      listId,
      status: response.status,
      server: response.server,
      cfRay: response.cfRay,
      body: sanitize(response.body),
    };
  }
  const parsed = JSON.parse(response.body) as {
    lists?: Array<{ id?: string | number; name?: string }>;
  };
  const lists = (parsed.lists ?? []).map((list) => ({
    id: String(list.id ?? ""),
    name: list.name ?? "",
  }));
  const selected = lists.find((list) => list.id === listId) ?? null;
  return {
    ok: true,
    status: 200,
    server: response.server,
    listId,
    listName: selected?.name ?? null,
    lists,
  };
}

async function tagCheck() {
  const config = getActiveCampaignConfig();
  const client = config ? createActiveCampaignClient(config) : null;
  if (!client) return { ok: false, error: "not-configured" };
  const tagId = await client.resolveTagId(SHOPIFY_TAG, { create: false });
  const deadline = Date.now() + 20000;
  const matches: Array<{ id: string; name: string; active: boolean }> = [];
  let scanned = 0;
  let truncated = false;
  let triggersReadable = true;
  let offset = 0;
  for (let page = 0; page < 3; page += 1) {
    const response = await acFetch(`/api/3/automations?limit=100&offset=${offset}`);
    if (response.status !== 200) {
      return {
        ok: false,
        tagId,
        status: response.status,
        server: response.server,
        body: sanitize(response.body),
      };
    }
    const parsed = JSON.parse(response.body) as {
      automations?: Array<{ id?: string; name?: string; status?: string | number }>;
    };
    const batch = parsed.automations ?? [];
    for (const automation of batch) {
      if (!automation.id) continue;
      if (Date.now() > deadline) {
        truncated = true;
        break;
      }
      scanned += 1;
      const triggers = await acFetch(`/api/3/automations/${encodeURIComponent(automation.id)}/triggers`);
      if (triggers.status !== 200) {
        triggersReadable = false;
        continue;
      }
      let payload: unknown = null;
      try {
        payload = JSON.parse(triggers.body);
      } catch {
        triggersReadable = false;
        continue;
      }
      if (!triggerMentionsTag(payload, tagId)) continue;
      matches.push({
        id: String(automation.id),
        name: automation.name ?? "",
        active: automation.status === 1 || automation.status === "1",
      });
    }
    if (truncated || batch.length < 100) break;
    offset += batch.length;
    if (page === 2 && batch.length === 100) truncated = true;
  }
  return {
    ok: true,
    tagId,
    tagExists: Boolean(tagId),
    scanned,
    truncated,
    triggersReadable,
    matches,
  };
}

async function deleteContact(contactId: string): Promise<boolean> {
  const response = await acFetch(`/api/3/contacts/${encodeURIComponent(contactId)}`);
  if (response.status === 404) return true;
  const config = getActiveCampaignConfig();
  if (!config) return false;
  const deleted = await fetch(`${config.baseUrl}/api/3/contacts/${encodeURIComponent(contactId)}`, {
    method: "DELETE",
    headers: { "Api-Token": config.apiKey, Accept: "application/json" },
  });
  return deleted.ok || deleted.status === 404;
}

async function contactChecks() {
  const config = getActiveCampaignConfig();
  const listId = getActiveCampaignKinListId();
  if (!config || !listId) return { ok: false, error: "not-configured" };
  const client = createActiveCampaignClient(config);
  const optedInEmail = `ac-optin-${randomBytes(3).toString("hex")}@example.com`;
  const unsubscribedEmail = `ac-unsub-${randomBytes(3).toString("hex")}@example.com`;
  const created: string[] = [];
  try {
    const optedIn = await client.syncContact({ email: optedInEmail });
    created.push(optedIn.id);
    const before = await client.getListStatus(optedIn.id, listId);
    const decision = decideShopifyMarketing({
      buyerAcceptsMarketing: true,
      listStatus: before,
    });
    if (decision === "subscribe") await client.subscribeToList(optedIn.id, listId);
    const afterOptIn = await client.getListStatus(optedIn.id, listId);

    const unsubscribed = await client.syncContact({ email: unsubscribedEmail });
    created.push(unsubscribed.id);
    const unsubscribe = await fetch(`${config.baseUrl}/api/3/contactLists`, {
      method: "POST",
      headers: {
        "Api-Token": config.apiKey,
        Accept: "application/json",
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        contactList: { list: listId, contact: unsubscribed.id, status: 2 },
      }),
    });
    const unsubscribedStatus = await client.getListStatus(unsubscribed.id, listId);
    const unsubscribedDecision = decideShopifyMarketing({
      buyerAcceptsMarketing: true,
      listStatus: unsubscribedStatus,
    });
    const afterDecision = await client.getListStatus(unsubscribed.id, listId);
    const deleted = [];
    for (const contactId of created) deleted.push(await deleteContact(contactId));
    created.length = 0;
    return {
      ok:
        unsubscribe.ok &&
        afterOptIn === "active" &&
        afterDecision === "unsubscribed" &&
        deleted.every(Boolean),
      optedIn: { before, decision, after: afterOptIn },
      unsubscribed: {
        setupStatus: unsubscribe.status,
        status: unsubscribedStatus,
        decision: unsubscribedDecision,
        after: afterDecision,
      },
      contactsDeleted: deleted.every(Boolean),
    };
  } finally {
    for (const contactId of created) await deleteContact(contactId);
  }
}

async function retryFailedSyncs() {
  const rows = await queryWatson<{
    shopify_order_id: string;
    order_number: string;
    account_status: string;
    ac_status: string;
  }>(
    `SELECT p.shopify_order_id, p.order_number, p.account_status, p.ac_status
       FROM watson_shopify_buyer_provisions p
       JOIN watson_shopify_orders o ON o.shopify_order_id = p.shopify_order_id
      WHERE o.processed_at > $1::timestamptz
        AND p.order_number IS DISTINCT FROM '1059'
        AND p.ac_status IN ('failed', 'pending')
        AND p.account_status IN ('created', 'linked')`,
    [CUTOFF],
  );
  if (rows.length === 0) {
    await closeWatsonPool();
    return { ok: true, retried: [] };
  }
  const { provisionShopifyBuyer } = await import("../../src/lib/watson/shopifyBuyerProvision");
  const { loadShopifyBuyerOrders, createPostgresBuyerProvisionStore, createLiveShopifyBuyerDeps } =
    await import("../../src/lib/watson/shopifyBuyerProvisionStore");
  const orders = await loadShopifyBuyerOrders({ processedAfter: CUTOFF });
  const store = createPostgresBuyerProvisionStore();
  const deps = createLiveShopifyBuyerDeps();
  const retried = [];
  for (const row of rows) {
    const order = orders.find((item) => item.shopifyOrderId === row.shopify_order_id);
    if (!order) continue;
    const result = await provisionShopifyBuyer(order, store, deps, "live");
    retried.push({
      orderNumber: result.orderNumber,
      accountStatus: result.state.accountStatus,
      acStatus: result.state.acStatus,
      acAction: result.acAction,
    });
  }
  await closeWatsonPool();
  return { ok: true, retried };
}

export default async (req: Request): Promise<Response> => {
  if (!authorized(req)) return json({ ok: false }, 404);
  const part = new URL(req.url).searchParams.get("part") || "list";
  try {
    if (part === "list") return json(await listCheck());
    if (part === "tag") return json(await tagCheck());
    if (part === "contacts") return json(await contactChecks());
    if (part === "retry") return json(await retryFailedSyncs());
    return json({ ok: false, error: "unknown-part" }, 404);
  } catch (error) {
    return json(
      { ok: false, error: sanitize(error instanceof Error ? error.message : "check-failed") },
      502,
    );
  }
};
