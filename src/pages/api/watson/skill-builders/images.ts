import type { APIRoute } from "astro";

import { saveHelpHubImage } from "../../../../lib/helpHub/imageStore";
import {
  readWatsonJsonBody,
  requireWatsonSessionJson,
  watsonJsonResponse,
} from "../../../../lib/watson/watsonApiAuth";

export const prerender = false;

/** Thumbnail upload using the existing Help Hub image store, with Watson sign-in. */
export const POST: APIRoute = async (context) => {
  const auth = await requireWatsonSessionJson(context);
  if (!auth.ok) return auth;

  const bodyResult = await readWatsonJsonBody(context.request);
  if (!bodyResult.ok) return bodyResult.response;

  const filename = typeof bodyResult.body.filename === "string" ? bodyResult.body.filename : "";
  const mimeType = typeof bodyResult.body.mimeType === "string" ? bodyResult.body.mimeType : "";
  const dataBase64 = typeof bodyResult.body.dataBase64 === "string" ? bodyResult.body.dataBase64 : "";
  if (!filename || !dataBase64) {
    return watsonJsonResponse({ ok: false, error: "Choose an image file to upload." }, 400);
  }

  try {
    const saved = await saveHelpHubImage({ filename, mimeType, dataBase64 });
    return watsonJsonResponse({ ok: true, url: saved.url, filename: saved.filename });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not save the image.";
    const status = /too large|empty|JPG, PNG, WebP, or GIF|required|unique image name/i.test(message)
      ? 400
      : 500;
    return watsonJsonResponse({ ok: false, error: message }, status);
  }
};
