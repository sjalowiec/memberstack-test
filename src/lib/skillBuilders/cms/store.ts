/**
 * Watson Postgres store for Skill Builders created in /watson/skill-builders.
 * Drafts stay in this table. Only status=published is readable on the public site.
 */
import { queryWatson } from "../../watson/db";
import type { WatsonQueryFn } from "../../watson/memberSearch";
import {
  emptySkillBuilderDocument,
  validateSkillBuilderDocument,
  type CmsSkillBuilderDocument,
  type CmsSkillBuilderIntent,
} from "./document";
import { duplicateSkillBuilderSlug } from "./slug";

export const WATSON_SKILL_BUILDER_SCHEMA_SQL = [
  `CREATE TABLE IF NOT EXISTS watson_skill_builders (
  id TEXT PRIMARY KEY,
  slug TEXT,
  status TEXT NOT NULL DEFAULT 'draft',
  title TEXT NOT NULL DEFAULT '',
  catalog_description TEXT NOT NULL DEFAULT '',
  reaction_id TEXT NOT NULL,
  document JSONB NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  published_at TIMESTAMPTZ,
  CONSTRAINT watson_skill_builders_status_ok CHECK (status IN ('draft', 'published'))
)`,
  `CREATE UNIQUE INDEX IF NOT EXISTS idx_watson_skill_builders_reaction_id
ON watson_skill_builders (reaction_id)`,
  `CREATE UNIQUE INDEX IF NOT EXISTS idx_watson_skill_builders_slug
ON watson_skill_builders (lower(slug))`,
  `CREATE INDEX IF NOT EXISTS idx_watson_skill_builders_status
ON watson_skill_builders (status, updated_at DESC)`,
] as const;

const COLUMNS = `
  id,
  slug,
  status,
  title,
  catalog_description,
  reaction_id,
  document,
  created_at,
  updated_at,
  published_at
`;

export type SkillBuilderStatus = "draft" | "published";

export type SkillBuilderRecord = {
  id: string;
  slug: string;
  status: SkillBuilderStatus;
  title: string;
  catalogDescription: string;
  reactionId: string;
  document: CmsSkillBuilderDocument;
  createdAt: string;
  updatedAt: string;
  publishedAt: string | null;
};

export type SkillBuilderSaveResult =
  | { ok: true; record: SkillBuilderRecord }
  | { ok: false; error: string; field?: string };

export type SkillBuilderRepository = {
  ensureReady(): Promise<void>;
  listAll(): Promise<SkillBuilderRecord[]>;
  getById(id: string): Promise<SkillBuilderRecord | null>;
  getBySlug(slug: string): Promise<SkillBuilderRecord | null>;
  insert(record: SkillBuilderRecord): Promise<SkillBuilderRecord>;
  update(record: SkillBuilderRecord): Promise<SkillBuilderRecord | null>;
};

type DbRow = {
  id: string;
  slug: string | null;
  status: string;
  title: string;
  catalog_description: string;
  reaction_id: string;
  document: unknown;
  created_at: Date | string;
  updated_at: Date | string;
  published_at: Date | string | null;
};

function iso(value: Date | string | null | undefined): string {
  if (!value) return new Date(0).toISOString();
  if (value instanceof Date) return value.toISOString();
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? new Date(0).toISOString() : parsed.toISOString();
}

export function mapSkillBuilderRow(row: DbRow): SkillBuilderRecord | null {
  const raw = typeof row.document === "string" ? safeParse(row.document) : row.document;
  const validated = validateSkillBuilderDocument(raw, { intent: "draft" });
  if (!validated.ok) return null;
  const status: SkillBuilderStatus = row.status === "published" ? "published" : "draft";
  return {
    id: String(row.id),
    slug: validated.document.slug,
    status,
    title: validated.document.title,
    catalogDescription: validated.document.catalogDescription,
    reactionId: String(row.reaction_id || ""),
    document: validated.document,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
    publishedAt: row.published_at ? iso(row.published_at) : null,
  };
}

function safeParse(value: string): unknown {
  try {
    return JSON.parse(value);
  } catch {
    return null;
  }
}

function isUniqueViolation(error: unknown): boolean {
  return Boolean(
    error &&
      typeof error === "object" &&
      "code" in error &&
      (error as { code?: string }).code === "23505",
  );
}

export function createPostgresSkillBuilderRepository(
  queryFn: WatsonQueryFn = queryWatson,
): SkillBuilderRepository {
  return {
    async ensureReady() {
      for (const sql of WATSON_SKILL_BUILDER_SCHEMA_SQL) {
        await queryFn(sql);
      }
    },
    async listAll() {
      const rows = await queryFn<DbRow>(
        `SELECT ${COLUMNS} FROM watson_skill_builders ORDER BY updated_at DESC, title ASC`,
      );
      return rows.map(mapSkillBuilderRow).filter((row): row is SkillBuilderRecord => row !== null);
    },
    async getById(id: string) {
      const rows = await queryFn<DbRow>(
        `SELECT ${COLUMNS} FROM watson_skill_builders WHERE id = $1 LIMIT 1`,
        [id],
      );
      return rows[0] ? mapSkillBuilderRow(rows[0]) : null;
    },
    async getBySlug(slug: string) {
      const rows = await queryFn<DbRow>(
        `SELECT ${COLUMNS} FROM watson_skill_builders WHERE lower(slug) = lower($1) LIMIT 1`,
        [slug],
      );
      return rows[0] ? mapSkillBuilderRow(rows[0]) : null;
    },
    async insert(record) {
      try {
        const rows = await queryFn<DbRow>(
          `INSERT INTO watson_skill_builders (
            id, slug, status, title, catalog_description, reaction_id, document, created_at, updated_at, published_at
          ) VALUES (
            $1, NULLIF($2, ''), $3, $4, $5, $6, $7::jsonb, $8::timestamptz, $9::timestamptz, $10::timestamptz
          )
          RETURNING ${COLUMNS}`,
          recordParams(record),
        );
        const mapped = rows[0] ? mapSkillBuilderRow(rows[0]) : null;
        if (!mapped) throw new Error("Unable to save the Skill Builder.");
        return mapped;
      } catch (error) {
        if (isUniqueViolation(error)) {
          throw new Error("That address is already used by an existing Skill Builder. Choose a different URL slug.");
        }
        throw error;
      }
    },
    async update(record) {
      try {
        const rows = await queryFn<DbRow>(
          `UPDATE watson_skill_builders SET
            slug = NULLIF($2, ''),
            status = $3,
            title = $4,
            catalog_description = $5,
            reaction_id = $6,
            document = $7::jsonb,
            created_at = $8::timestamptz,
            updated_at = $9::timestamptz,
            published_at = $10::timestamptz
          WHERE id = $1
          RETURNING ${COLUMNS}`,
          recordParams(record),
        );
        return rows[0] ? mapSkillBuilderRow(rows[0]) : null;
      } catch (error) {
        if (isUniqueViolation(error)) {
          throw new Error("That address is already used by an existing Skill Builder. Choose a different URL slug.");
        }
        throw error;
      }
    },
  };
}

function recordParams(record: SkillBuilderRecord): unknown[] {
  return [
    record.id,
    record.slug,
    record.status,
    record.title,
    record.catalogDescription,
    record.reactionId,
    JSON.stringify(record.document),
    record.createdAt,
    record.updatedAt,
    record.publishedAt,
  ];
}

export function createMemorySkillBuilderRepository(
  seed: SkillBuilderRecord[] = [],
): SkillBuilderRepository {
  const rows = seed.map((row) => ({ ...row, document: structuredClone(row.document) }));
  return {
    async ensureReady() {},
    async listAll() {
      return rows
        .map((row) => ({ ...row, document: structuredClone(row.document) }))
        .sort((a, b) => (a.updatedAt < b.updatedAt ? 1 : a.updatedAt > b.updatedAt ? -1 : a.title.localeCompare(b.title)));
    },
    async getById(id) {
      const found = rows.find((row) => row.id === id);
      return found ? { ...found, document: structuredClone(found.document) } : null;
    },
    async getBySlug(slug) {
      const found = rows.find((row) => row.slug.toLowerCase() === slug.toLowerCase());
      return found ? { ...found, document: structuredClone(found.document) } : null;
    },
    async insert(record) {
      if (rows.some((row) => row.id === record.id || row.reactionId === record.reactionId)) {
        throw new Error("That address is already used by an existing Skill Builder. Choose a different URL slug.");
      }
      if (record.slug && rows.some((row) => row.slug.toLowerCase() === record.slug.toLowerCase())) {
        throw new Error("That address is already used by an existing Skill Builder. Choose a different URL slug.");
      }
      rows.push({ ...record, document: structuredClone(record.document) });
      return { ...record, document: structuredClone(record.document) };
    },
    async update(record) {
      const index = rows.findIndex((row) => row.id === record.id);
      if (index < 0) return null;
      if (
        record.slug &&
        rows.some((row) => row.id !== record.id && row.slug.toLowerCase() === record.slug.toLowerCase())
      ) {
        throw new Error("That address is already used by an existing Skill Builder. Choose a different URL slug.");
      }
      rows[index] = { ...record, document: structuredClone(record.document) };
      return { ...record, document: structuredClone(record.document) };
    },
  };
}

function takenSlugs(records: SkillBuilderRecord[]): Map<string, string> {
  const map = new Map<string, string>();
  for (const record of records) {
    if (record.slug) map.set(record.slug, record.id);
  }
  return map;
}

function newId(): string {
  return crypto.randomUUID();
}

function reactionIdFor(id: string): string {
  return `skill-builder-cms-${id}`;
}

function buildRecord(input: {
  id: string;
  reactionId: string;
  status: SkillBuilderStatus;
  document: CmsSkillBuilderDocument;
  createdAt: string;
  updatedAt: string;
  publishedAt: string | null;
}): SkillBuilderRecord {
  return {
    id: input.id,
    reactionId: input.reactionId,
    status: input.status,
    slug: input.document.slug,
    title: input.document.title,
    catalogDescription: input.document.catalogDescription,
    document: input.document,
    createdAt: input.createdAt,
    updatedAt: input.updatedAt,
    publishedAt: input.publishedAt,
  };
}

async function withRepo<T>(
  repo: SkillBuilderRepository,
  work: () => Promise<T>,
): Promise<T> {
  await repo.ensureReady();
  try {
    return await work();
  } catch (error) {
    const message = error instanceof Error ? error.message : "";
    if (/already used by an existing Skill Builder/i.test(message)) {
      return { ok: false, error: message, field: "slug" } as T;
    }
    throw error;
  }
}

export async function listSkillBuilders(
  repo: SkillBuilderRepository = createPostgresSkillBuilderRepository(),
): Promise<SkillBuilderRecord[]> {
  return withRepo(repo, () => repo.listAll());
}

export async function getSkillBuilderById(
  id: string,
  repo: SkillBuilderRepository = createPostgresSkillBuilderRepository(),
): Promise<SkillBuilderRecord | null> {
  const trimmed = id.trim();
  if (!trimmed) return null;
  return withRepo(repo, () => repo.getById(trimmed));
}

export async function getSkillBuilderBySlug(
  slug: string,
  repo: SkillBuilderRepository = createPostgresSkillBuilderRepository(),
): Promise<SkillBuilderRecord | null> {
  const trimmed = slug.trim().toLowerCase();
  if (!trimmed) return null;
  return withRepo(repo, () => repo.getBySlug(trimmed));
}

export async function listPublishedSkillBuilders(
  repo: SkillBuilderRepository = createPostgresSkillBuilderRepository(),
): Promise<SkillBuilderRecord[]> {
  const records = await listSkillBuilders(repo);
  return records
    .filter((record) => record.status === "published" && record.slug)
    .sort((a, b) => {
      const left = a.publishedAt ?? "";
      const right = b.publishedAt ?? "";
      if (left !== right) return left < right ? -1 : 1;
      return a.title.localeCompare(b.title);
    });
}

export async function createSkillBuilder(
  input: { intent?: unknown; document?: unknown },
  repo: SkillBuilderRepository = createPostgresSkillBuilderRepository(),
): Promise<SkillBuilderSaveResult> {
  return withRepo(repo, async () => {
    const intent = normalizeIntent(input.intent, "draft");
    const siblings = await repo.listAll();
    const validated = validateSkillBuilderDocument(input.document ?? input, {
      intent,
      takenSlugs: takenSlugs(siblings),
      assignSlug: true,
    });
    if (!validated.ok) return validated;
    const now = new Date().toISOString();
    const id = newId();
    const status: SkillBuilderStatus = intent === "publish" ? "published" : "draft";
    const record = buildRecord({
      id,
      reactionId: reactionIdFor(id),
      status,
      document: validated.document,
      createdAt: now,
      updatedAt: now,
      publishedAt: status === "published" ? now : null,
    });
    return { ok: true, record: await repo.insert(record) };
  });
}

export async function saveSkillBuilder(
  id: string,
  input: { intent?: unknown; document?: unknown },
  repo: SkillBuilderRepository = createPostgresSkillBuilderRepository(),
): Promise<SkillBuilderSaveResult> {
  return withRepo(repo, async () => {
    const existing = await repo.getById(id.trim());
    if (!existing) return { ok: false, error: "That Skill Builder was not found." };
    const intent = normalizeIntent(input.intent, existing.status === "published" ? "publish" : "draft");
    const siblings = await repo.listAll();
    const validated = validateSkillBuilderDocument(input.document ?? existing.document, {
      intent,
      takenSlugs: takenSlugs(siblings),
      currentId: existing.id,
      assignSlug: true,
    });
    if (!validated.ok) return validated;
    const now = new Date().toISOString();
    const status: SkillBuilderStatus = intent === "publish" ? "published" : "draft";
    const record = buildRecord({
      id: existing.id,
      reactionId: existing.reactionId,
      status,
      document: validated.document,
      createdAt: existing.createdAt,
      updatedAt: now,
      publishedAt: status === "published" ? existing.publishedAt ?? now : existing.publishedAt,
    });
    const updated = await repo.update(record);
    if (!updated) return { ok: false, error: "That Skill Builder was not found." };
    return { ok: true, record: updated };
  });
}

export async function duplicateSkillBuilder(
  id: string,
  repo: SkillBuilderRepository = createPostgresSkillBuilderRepository(),
): Promise<SkillBuilderSaveResult> {
  return withRepo(repo, async () => {
    const existing = await repo.getById(id.trim());
    if (!existing) return { ok: false, error: "That Skill Builder was not found." };
    const siblings = await repo.listAll();
    const taken = new Set(siblings.map((row) => row.slug).filter(Boolean));
    const copy = structuredClone(existing.document);
    const baseTitle = copy.title.trim() || "Untitled";
    copy.title = `${baseTitle} (copy)`.slice(0, 160);
    copy.slug = duplicateSkillBuilderSlug(existing.slug, taken);
    const validated = validateSkillBuilderDocument(copy, {
      intent: "draft",
      takenSlugs: takenSlugs(siblings),
      assignSlug: true,
    });
    if (!validated.ok) return validated;
    const now = new Date().toISOString();
    const newRecordId = newId();
    const record = buildRecord({
      id: newRecordId,
      reactionId: reactionIdFor(newRecordId),
      status: "draft",
      document: validated.document,
      createdAt: now,
      updatedAt: now,
      publishedAt: null,
    });
    return { ok: true, record: await repo.insert(record) };
  });
}

function normalizeIntent(value: unknown, fallback: CmsSkillBuilderIntent): CmsSkillBuilderIntent {
  if (value === "draft" || value === "publish" || value === "unpublish") return value;
  return fallback;
}

export function publicSkillBuilderHref(slug: string): string {
  return `/learn/skill-builders/${slug}`;
}

export { emptySkillBuilderDocument };
