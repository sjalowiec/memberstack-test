import type { APIRoute } from "astro";

import { adminAuthErrorBody, requireAdminForRequest } from "../../../../../lib/admin/requireAdminRequest";
import { fulfillDakOrder } from "../../../../../lib/watson/dakOrderFulfillment";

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
    const result = await fulfillDakOrder({
      orderEmail: record.orderEmail,
      firstName: record.firstName,
      version: record.version,
      licenseNumber: record.licenseNumber,
      emailSubject: record.emailSubject,
      emailBody: record.emailBody,
    });
    const status = result.ok ? 200 : result.attention ? 409 : 500;
    return json(result, status);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Fulfillment failed.";
    return json({ ok: false, attention: message }, 500);
  }
};
