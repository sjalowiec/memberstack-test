import type { APIRoute } from "astro";

import { loadPublicGlossaryEntries } from "../../../../lib/glossary/loadGlossaryEntries";
import {
  buildGlossaryPickerCatalog,
  filterGlossaryPickerRows,
} from "../../../../lib/glossary/glossaryPickerCatalog";
import { requireWatsonSessionJson, watsonJsonResponse } from "../../../../lib/watson/watsonApiAuth";

export const prerender = false;

/** Search existing glossary entries while editing a Skill Builder step. */
export const GET: APIRoute = async (context) => {
  const auth = await requireWatsonSessionJson(context);
  if (!auth.ok) return auth;

  const query = context.url.searchParams.get("q") ?? "";
  try {
    const entries = await loadPublicGlossaryEntries();
    const rows = filterGlossaryPickerRows(
      buildGlossaryPickerCatalog(entries).filter((row) => row.active),
      query,
      query.trim() ? 12 : 0,
    );
    return watsonJsonResponse({
      ok: true,
      entries: rows.map((row) => ({ term: row.term, slug: row.slug })),
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "The glossary could not be searched.";
    return watsonJsonResponse({ ok: false, error: message }, 500);
  }
};
