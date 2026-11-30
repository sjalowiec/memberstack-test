import type { APIRoute } from "astro";

import { adminAuthErrorBody, requireAdminForRequest } from "../../../../../lib/admin/requireAdminRequest";
import { updateEverydayEmailTracking } from "../../../../../lib/knit-ables/everydayStore";
import { updateKnitAblePublishDate } from "../../../../../lib/knit-ables/scheduleStore";

export const prerender = false;

function json(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
  });
}

export const PATCH: APIRoute = async ({ request, cookies, params }) => {
  const auth = await requireAdminForRequest(request, cookies);
  if (!auth.ok) return json(adminAuthErrorBody(auth), auth.status);

  const slug = params.slug?.trim() || "";
  if (!slug) return json({ ok: false, error: "Knit-able slug is required." }, 400);

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return json({ ok: false, error: "Invalid JSON body." }, 400);
  }
  const record = body && typeof body === "object" ? (body as Record<string, unknown>) : {};
  const hasPublish = Object.prototype.hasOwnProperty.call(record, "publishDate");
  const hasEmail =
    Object.prototype.hasOwnProperty.call(record, "emailSendDate") ||
    Object.prototype.hasOwnProperty.call(record, "emailCampaignUrl");
  if (hasPublish === hasEmail) {
    return json(
      {
        ok: false,
        error: hasPublish
          ? "Save the publish date and the email record separately."
          : "Send a publish date, or send the email send date and campaign link.",
      },
      400,
    );
  }

  try {
    if (hasPublish) {
      const result = await updateKnitAblePublishDate(slug, record.publishDate);
      if (!result.ok) {
        const status = result.error === "Unknown Knit-able." ? 404 : 400;
        return json({ ok: false, error: result.error }, status);
      }
      return json({ ok: true, knitAble: result.value });
    }

    if (
      !Object.prototype.hasOwnProperty.call(record, "emailSendDate") ||
      !Object.prototype.hasOwnProperty.call(record, "emailCampaignUrl")
    ) {
      return json(
        {
          ok: false,
          error:
            "Send the email send date and the campaign link together. Use null to clear either one.",
        },
        400,
      );
    }
    const result = await updateEverydayEmailTracking(
      slug,
      record.emailSendDate,
      record.emailCampaignUrl,
    );
    if (!result.ok) {
      const status = result.error === "Unknown Knit-able." ? 404 : 400;
      return json({ ok: false, error: result.error }, status);
    }
    return json({ ok: true, email: result.value });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unable to save this Knit-able.";
    return json({ ok: false, error: message }, 500);
  }
};
