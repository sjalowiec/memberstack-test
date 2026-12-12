import type { APIRoute } from "astro";

import { adminAuthErrorBody, requireAdminForRequest } from "../../../../../lib/admin/requireAdminRequest";
import { setEverydayHomepageFeature } from "../../../../../lib/knit-ables/everydayStore";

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
    return json({ ok: false, error: "Invalid JSON body." }, 400);
  }
  const record = body && typeof body === "object" ? (body as Record<string, unknown>) : {};
  if (!Object.prototype.hasOwnProperty.call(record, "slug")) {
    return json({ ok: false, error: "Choose a published Knit-able." }, 400);
  }

  try {
    const result = await setEverydayHomepageFeature(record.slug);
    if (!result.ok) {
      const status = result.error === "Unknown Knit-able." ? 404 : 400;
      return json({ ok: false, error: result.error }, status);
    }
    return json({ ok: true, feature: result.value });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unable to save the homepage feature.";
    return json({ ok: false, error: message }, 500);
  }
};
