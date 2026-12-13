import type { APIRoute } from "astro";

import { createSkillBuilder, listSkillBuilders } from "../../../../lib/skillBuilders/cms/store";
import {
  readWatsonJsonBody,
  requireWatsonSessionJson,
  watsonJsonResponse,
} from "../../../../lib/watson/watsonApiAuth";

export const prerender = false;

export const GET: APIRoute = async (context) => {
  const auth = await requireWatsonSessionJson(context);
  if (!auth.ok) return auth;

  try {
    const builders = await listSkillBuilders();
    return watsonJsonResponse({
      ok: true,
      builders: builders.map(summary),
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unable to list Skill Builders.";
    return watsonJsonResponse({ ok: false, error: message }, 500);
  }
};

export const POST: APIRoute = async (context) => {
  const auth = await requireWatsonSessionJson(context);
  if (!auth.ok) return auth;

  const bodyResult = await readWatsonJsonBody(context.request);
  if (!bodyResult.ok) return bodyResult.response;

  try {
    const result = await createSkillBuilder(bodyResult.body);
    if (!result.ok) {
      return watsonJsonResponse(
        { ok: false, error: result.error, field: result.field ?? null },
        400,
      );
    }
    return watsonJsonResponse({ ok: true, builder: detail(result.record) }, 201);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unable to save the Skill Builder.";
    return watsonJsonResponse({ ok: false, error: message }, 500);
  }
};

function summary(record: {
  id: string;
  title: string;
  slug: string;
  status: string;
  updatedAt: string;
}) {
  return {
    id: record.id,
    title: record.title,
    slug: record.slug,
    status: record.status,
    updatedAt: record.updatedAt,
  };
}

function detail(record: {
  id: string;
  title: string;
  slug: string;
  status: string;
  reactionId: string;
  document: unknown;
  updatedAt: string;
  publishedAt: string | null;
}) {
  return {
    id: record.id,
    title: record.title,
    slug: record.slug,
    status: record.status,
    reactionId: record.reactionId,
    document: record.document,
    updatedAt: record.updatedAt,
    publishedAt: record.publishedAt,
  };
}
