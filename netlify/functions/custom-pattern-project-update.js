/**
 * PUT /.netlify/functions/custom-pattern-project-update
 * Update an existing saved Custom Pattern project.
 *
 * Auth: Bearer JWT. Sweater updates still require active membership.
 * A signed-in account can update its own Quick Hand Warmers or Mile-a-Minute Hats project.
 * Client entitlement flags are ignored.
 * Ownership: blob key is scoped to the verified member id (404 if not owned).
 */
import {
  buildProjectRecord,
  getProjectsStore,
  jsonResponse,
  memberNotesOnlyProject,
  parseJsonBody,
  preserveStoredMemberNotes,
  projectBlobKey,
  publicProject,
  readProjectJson,
  upsertProjectSummaryInIndex,
  withCors,
} from "./lib/custom-pattern-projects-store.js";
import { isMileAMinuteHatsPattern, isQuickHandWarmersPattern } from "./lib/pattern-system-id.js";
import {
  requirePatternProjectAccess,
  requirePatternProjectIdentity,
} from "./lib/require-member-access.js";
import { setInSleeveDevTestWriteError } from "./lib/kin-dev-set-in-sleeve-testing.js";

export default async (req) => {
  if (req.method === "OPTIONS") {
    return withCors(new Response(null, { status: 204 }));
  }
  if (req.method !== "PUT" && req.method !== "POST") {
    return withCors(jsonResponse({ ok: false, error: "Method not allowed" }, 405));
  }

  const identity = await requirePatternProjectIdentity(req);
  if (!identity.ok) {
    return withCors(jsonResponse({ ok: false, error: identity.error }, identity.status));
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

  const id = typeof body.data.id === "string" ? body.data.id.trim() : "";
  if (!id) {
    return withCors(jsonResponse({ ok: false, error: "id is required for update." }, 400));
  }

  const family =
    typeof body.data.family === "string" && body.data.family.trim()
      ? body.data.family.trim()
      : "sleeveless";
  const key = projectBlobKey(family, identity.userId, id);
  const store = getProjectsStore();
  const existing = await readProjectJson(store, key);
  if (!existing) {
    return withCors(jsonResponse({ ok: false, error: "Project not found." }, 404));
  }
  const existingFreePattern =
    isQuickHandWarmersPattern(existing.pattern) || isMileAMinuteHatsPattern(existing.pattern);
  const incomingFreePattern =
    isQuickHandWarmersPattern(body.data.pattern) || isMileAMinuteHatsPattern(body.data.pattern);
  const freeAccountMayWrite =
    existingFreePattern &&
    (incomingFreePattern || body.data.memberNotesOnly === true || body.data.workflowOnly === true);
  const access = freeAccountMayWrite ? identity : await requirePatternProjectAccess(req);
  if (!access.ok) {
    return withCors(jsonResponse({ ok: false, error: access.error }, access.status));
  }
  const existingSetInError = setInSleeveDevTestWriteError(access, existing);
  if (existingSetInError) {
    return withCors(jsonResponse({ ok: false, error: existingSetInError }, 403));
  }

  if (body.data.memberNotesOnly === true) {
    const builtNotes = memberNotesOnlyProject(existing, body.data.memberNotes);
    if (!builtNotes.ok) {
      return withCors(jsonResponse({ ok: false, error: builtNotes.error }, 400));
    }
    const project = builtNotes.project;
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
      console.error("custom-pattern-project-update memberNotesOnly failed:", err);
      return withCors(jsonResponse({ ok: false, error: "Failed to update project." }, 500));
    }
  }

  if (body.data.workflowOnly === true) {
    const readingWorkflow = body.data.readingWorkflow;
    if (!readingWorkflow || typeof readingWorkflow !== "object" || Array.isArray(readingWorkflow)) {
      return withCors(
        jsonResponse({ ok: false, error: "readingWorkflow object is required for workflowOnly." }, 400),
      );
    }
    const project = {
      ...existing,
      readingWorkflow,
      updatedAt: existing.updatedAt,
      version: existing.version,
    };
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
      console.error("custom-pattern-project-update workflowOnly failed:", err);
      return withCors(jsonResponse({ ok: false, error: "Failed to update project." }, 500));
    }
  }

  const mergedInput = {
    ...body.data,
    createdAt: existing.createdAt,
    version: existing.version,
    family: existing.family ?? family,
    readingWorkflow: existing.readingWorkflow,
  };

  const built = buildProjectRecord(mergedInput, access.userId, id);
  if (!built.ok) {
    return withCors(jsonResponse({ ok: false, error: built.error }, 400));
  }

  const project = preserveStoredMemberNotes(built.project, existing);
  const setInDevError = setInSleeveDevTestWriteError(access, project);
  if (setInDevError) {
    return withCors(jsonResponse({ ok: false, error: setInDevError }, 403));
  }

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
    console.error("custom-pattern-project-update failed:", err);
    return withCors(jsonResponse({ ok: false, error: "Failed to update project." }, 500));
  }
};
