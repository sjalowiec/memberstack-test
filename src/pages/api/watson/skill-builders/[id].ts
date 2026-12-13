import type { APIRoute } from "astro";

import { getSkillBuilderById, saveSkillBuilder } from "../../../../lib/skillBuilders/cms/store";
import {
  readWatsonJsonBody,
  requireWatsonSessionJson,
  watsonJsonResponse,
} from "../../../../lib/watson/watsonApiAuth";

export const prerender = false;

function isRecordId(value: string | undefined): value is string {
  return Boolean(value && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value));
}

export const GET: APIRoute = async (context) => {
  const auth = await requireWatsonSessionJson(context);
  if (!auth.ok) return auth;
  if (!isRecordId(context.params.id)) {
    return watsonJsonResponse({ ok: false, error: "That Skill Builder was not found." }, 404);
  }

  try {
    const record = await getSkillBuilderById(context.params.id);
    if (!record) {
      return watsonJsonResponse({ ok: false, error: "That Skill Builder was not found." }, 404);
    }
    return watsonJsonResponse({
      ok: true,
      builder: {
        id: record.id,
        title: record.title,
        slug: record.slug,
        status: record.status,
        reactionId: record.reactionId,
        document: record.document,
        updatedAt: record.updatedAt,
        publishedAt: record.publishedAt,
      },
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unable to open the Skill Builder.";
    return watsonJsonResponse({ ok: false, error: message }, 500);
  }
};

export const PUT: APIRoute = async (context) => {
  const auth = await requireWatsonSessionJson(context);
  if (!auth.ok) return auth;
  if (!isRecordId(context.params.id)) {
    return watsonJsonResponse({ ok: false, error: "That Skill Builder was not found." }, 404);
  }

  const bodyResult = await readWatsonJsonBody(context.request);
  if (!bodyResult.ok) return bodyResult.response;

  try {
    const result = await saveSkillBuilder(context.params.id, bodyResult.body);
    if (!result.ok) {
      const status = result.error === "That Skill Builder was not found." ? 404 : 400;
      return watsonJsonResponse(
        { ok: false, error: result.error, field: result.field ?? null },
        status,
      );
    }
    return watsonJsonResponse({
      ok: true,
      builder: {
        id: result.record.id,
        title: result.record.title,
        slug: result.record.slug,
        status: result.record.status,
        reactionId: result.record.reactionId,
        document: result.record.document,
        updatedAt: result.record.updatedAt,
        publishedAt: result.record.publishedAt,
      },
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unable to save the Skill Builder.";
    return watsonJsonResponse({ ok: false, error: message }, 500);
  }
};
