import type { APIRoute } from "astro";

import { resolveCmsCatalogVideo } from "../../../../../lib/skillBuilders/cms/videos";
import { requireWatsonSessionJson, watsonJsonResponse } from "../../../../../lib/watson/watsonApiAuth";

export const prerender = false;

/** Title and thumbnail for a Learning Library video ID. */
export const GET: APIRoute = async (context) => {
  const auth = await requireWatsonSessionJson(context);
  if (!auth.ok) return auth;

  const contentId = typeof context.params.contentId === "string" ? context.params.contentId.trim() : "";
  if (!/^\d{1,12}$/.test(contentId)) {
    return watsonJsonResponse(
      { ok: false, error: "Enter the Knit it Now video ID. It is a number." },
      400,
    );
  }

  const video = resolveCmsCatalogVideo(contentId);
  if (!video) {
    return watsonJsonResponse(
      { ok: false, error: `No published video found for ID ${contentId}.` },
      404,
    );
  }

  return watsonJsonResponse({
    ok: true,
    video: {
      contentId: video.contentId,
      title: video.title,
      thumbnailUrl: video.thumbnailUrl,
      accessLevel: video.accessLevel,
    },
  });
};
