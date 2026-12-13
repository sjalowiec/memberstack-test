import type { APIRoute } from "astro";

import { duplicateSkillBuilder } from "../../../../../lib/skillBuilders/cms/store";
import { requireWatsonSessionJson, watsonJsonResponse } from "../../../../../lib/watson/watsonApiAuth";

export const prerender = false;

export const POST: APIRoute = async (context) => {
  const auth = await requireWatsonSessionJson(context);
  if (!auth.ok) return auth;

  const id = context.params.id;
  if (!id || !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)) {
    return watsonJsonResponse({ ok: false, error: "That Skill Builder was not found." }, 404);
  }

  try {
    const result = await duplicateSkillBuilder(id);
    if (!result.ok) {
      const status = result.error === "That Skill Builder was not found." ? 404 : 400;
      return watsonJsonResponse({ ok: false, error: result.error }, status);
    }
    return watsonJsonResponse(
      {
        ok: true,
        builder: {
          id: result.record.id,
          title: result.record.title,
          slug: result.record.slug,
          status: result.record.status,
          document: result.record.document,
          updatedAt: result.record.updatedAt,
        },
      },
      201,
    );
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unable to duplicate the Skill Builder.";
    return watsonJsonResponse({ ok: false, error: message }, 500);
  }
};
