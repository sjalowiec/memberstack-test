import type { APIRoute } from "astro";

import { adminAuthErrorBody, requireAdminForRequest } from "../../../../../lib/admin/requireAdminRequest";
import { matchDakOrderCustomer } from "../../../../../lib/watson/dakOrderFulfillment";
import {
  createDakFulfillmentStore,
  ensureDakCustomerLicenseSchema,
} from "../../../../../lib/watson/dakOrderFulfillmentStore";
import { queryWatson } from "../../../../../lib/watson/db";

export const prerender = false;

function json(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
  });
}

export const POST: APIRoute = async ({ request, cookies }) => {
  const auth = await requireAdminForRequest(request, cookies);
  if (!auth.ok) return json(adminAuthErrorBody(auth), auth.status);

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return json({ ok: false, attention: "Invalid JSON body." }, 400);
  }
  const record = body && typeof body === "object" ? (body as Record<string, unknown>) : {};

  try {
    await ensureDakCustomerLicenseSchema();
    const store = createDakFulfillmentStore(queryWatson);
    const match = await matchDakOrderCustomer(String(record.orderEmail ?? ""), {
      listLicenses: (memberid) => store.listForMember(memberid),
    });
    if (!match.ok) return json({ ok: false, attention: match.attention }, 409);
    return json({ ok: true, customer: match.customer });
  } catch (error) {
    const message = error instanceof Error ? error.message : "The customer lookup failed.";
    return json({ ok: false, attention: message }, 500);
  }
};
