import type { APIRoute } from "astro";

import { toPublicSkillBuilderCatalogItems } from "../../../lib/skillBuilders/cms/catalog";
import { listPublishedSkillBuilders } from "../../../lib/skillBuilders/cms/store";

export const prerender = false;

/** Published Skill Builders for the public catalog. Drafts are not included. */
export const GET: APIRoute = async () => {
  try {
    const records = await listPublishedSkillBuilders();
    return new Response(
      JSON.stringify({ ok: true, items: toPublicSkillBuilderCatalogItems(records) }),
      {
        status: 200,
        headers: {
          "Content-Type": "application/json",
          "Cache-Control": "no-store",
        },
      },
    );
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unable to load Skill Builders.";
    return new Response(JSON.stringify({ ok: false, error: message, items: [] }), {
      status: 500,
      headers: {
        "Content-Type": "application/json",
        "Cache-Control": "no-store",
      },
    });
  }
};
