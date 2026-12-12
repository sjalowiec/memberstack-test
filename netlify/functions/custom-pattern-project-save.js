/**
 * POST /.netlify/functions/custom-pattern-project-save
 * Create a saved Custom Pattern project from the current kbm_current_pattern payload.
 *
 * Auth: Bearer JWT. Sweater, hat, and other builder saves still require active membership.
 * Quick Hand Warmers and Mile-a-Minute Hats can be saved by any signed-in account.
 * Client entitlement flags are ignored.
 */
import {
  buildProjectRecord,
  getProjectsStore,
  jsonResponse,
  parseJsonBody,
  projectBlobKey,
  publicProject,
  upsertProjectSummaryInIndex,
  withCors,
} from "./lib/custom-pattern-projects-store.js";
import { isMileAMinuteHatsPattern, isQuickHandWarmersPattern } from "./lib/pattern-system-id.js";
import {
  requirePatternProjectAccess,
  requirePatternProjectIdentity,
} from "./lib/require-member-access.js";
import {
  KIN_DEV_MEASUREMENT_COPY_PROJECT_ID,
  KIN_DEV_SLEEVELESS_NOTICE_PROJECT_ID,
  setInSleeveDevTestWriteError,
} from "./lib/kin-dev-set-in-sleeve-testing.js";

export default async (req) => {
  if (req.method === "OPTIONS") {
    return withCors(new Response(null, { status: 204 }));
  }
  if (req.method !== "POST") {
    return withCors(jsonResponse({ ok: false, error: "Method not allowed" }, 405));
  }

  let body;
  try {
    body = parseJsonBody(await req.json());
  } catch {
    return withCors(jsonResponse({ ok: false, error: "Invalid JSON body." }, 400));
  }
  if (!body.ok) {
    return withCors(jsonResponse({ ok: false, error: body.error }, 400));
  }

  const access =
    isQuickHandWarmersPattern(body.data.pattern) || isMileAMinuteHatsPattern(body.data.pattern)
      ? await requirePatternProjectIdentity(req)
      : await requirePatternProjectAccess(req);
  if (!access.ok) {
    return withCors(jsonResponse({ ok: false, error: access.error }, access.status));
  }

  const built = buildProjectRecord(body.data, access.userId);
  if (!built.ok) {
    return withCors(jsonResponse({ ok: false, error: built.error }, 400));
  }

  const project = built.project;
  if (
    access.devTest === "set-in-sleeve" &&
    (body.data?.id === KIN_DEV_MEASUREMENT_COPY_PROJECT_ID ||
      body.data?.id === KIN_DEV_SLEEVELESS_NOTICE_PROJECT_ID)
  ) {
    project.id = body.data.id;
    if (typeof body.data.createdAt === "string" && body.data.createdAt) {
      project.createdAt = body.data.createdAt;
    }
    if (typeof body.data.version === "number" && Number.isFinite(body.data.version)) {
      project.version = body.data.version;
    }
  }
  const setInDevError = setInSleeveDevTestWriteError(access, project);
  if (setInDevError) {
    return withCors(jsonResponse({ ok: false, error: setInDevError }, 403));
  }
  const store = getProjectsStore();
  const key = projectBlobKey(project.family, access.userId, project.id);

  try {
    await store.set(key, JSON.stringify(publicProject(project)), {
      metadata: {
        userId: access.userId,
        family: project.family,
        projectId: project.id,
        updatedAt: project.updatedAt,
      },
    });
    await upsertProjectSummaryInIndex(store, project.family, access.userId, project);
    return withCors(
      jsonResponse({
        ok: true,
        project: publicProject(project),
        authMode: access.mode,
      }),
    );
  } catch (err) {
    console.error("custom-pattern-project-save failed:", err);
    return withCors(jsonResponse({ ok: false, error: "Failed to save project." }, 500));
  }
};
