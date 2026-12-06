import type { APIRoute } from "astro";
import {
  ASSESSMENT_SIGNUP_MESSAGES,
  handleAssessmentSignupRequest,
  toPublicAssessmentSignupResponse,
  type AssessmentSignupBody,
} from "../../../lib/machineKnitting/assessmentSignup";
import { getClientIpFromHeaders } from "../../../lib/security/ipRateLimit";

export const prerender = false;

function jsonResponse(data: unknown, status: number): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

export const POST: APIRoute = async ({ request, url }) => {
  const contentType = request.headers.get("content-type") || "";
  if (!contentType.includes("application/json")) {
    return jsonResponse({ ok: false, error: "Content-Type must be application/json" }, 400);
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return jsonResponse({ ok: false, error: "Invalid request body." }, 400);
  }
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return jsonResponse({ ok: false, error: "Invalid request body." }, 400);
  }

  const result = await handleAssessmentSignupRequest(body as AssessmentSignupBody, {
    origin: url.origin,
    clientIp: getClientIpFromHeaders(request.headers),
  });
  const publicBody = toPublicAssessmentSignupResponse(result);
  if (result.ok) return jsonResponse(publicBody, result.status);
  if (result.status >= 500) {
    return jsonResponse({ ok: false, error: ASSESSMENT_SIGNUP_MESSAGES.genericFailure }, result.status);
  }
  return jsonResponse(publicBody, result.status);
};
