-- Watson Skill Builders created in /watson/skill-builders.
-- The app also runs this DDL with CREATE TABLE IF NOT EXISTS on first use
-- (see src/lib/skillBuilders/cms/store.ts) so a new builder can be saved
-- without a separate migration step.

CREATE TABLE IF NOT EXISTS watson_skill_builders (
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
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_watson_skill_builders_reaction_id
  ON watson_skill_builders (reaction_id);

CREATE UNIQUE INDEX IF NOT EXISTS idx_watson_skill_builders_slug
  ON watson_skill_builders (lower(slug));

CREATE INDEX IF NOT EXISTS idx_watson_skill_builders_status
  ON watson_skill_builders (status, updated_at DESC);
