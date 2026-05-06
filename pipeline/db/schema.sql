-- pipeline/db/schema.sql
-- Run once on fresh DB. Idempotent (IF NOT EXISTS everywhere).

-- ─────────────────────────────────────────────
-- Extensions
-- ─────────────────────────────────────────────
CREATE EXTENSION IF NOT EXISTS vector;       -- pgvector: similarity search
CREATE EXTENSION IF NOT EXISTS pg_trgm;      -- trigram: fast LIKE/ILIKE on text
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";  -- uuid_generate_v4()

-- ─────────────────────────────────────────────
-- ENUM types
-- ─────────────────────────────────────────────
DO $$ BEGIN
  CREATE TYPE content_type AS ENUM (
    'question', 'flashcard', 'blog_post', 'certification', 'coding_challenge'
  );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE difficulty_level AS ENUM ('easy', 'medium', 'hard', 'expert');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE pipeline_status AS ENUM ('stored', 'failed', 'skipped', 'superseded');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- ─────────────────────────────────────────────
-- TABLE: content
-- Central store for all generated content.
-- ─────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS content (
  -- Identity
  id               TEXT        PRIMARY KEY,          -- deterministic: "{type}-{slug}-{hash6}"
  type             content_type NOT NULL,
  pipeline_version TEXT        NOT NULL DEFAULT '2.0.0',

  -- Routing / filtering
  channel          TEXT,                             -- e.g. "system-design", "kubernetes"
  cert_id          TEXT,                             -- e.g. "cka", "aws-saa" (cert questions only)
  difficulty       difficulty_level,

  -- Content payload
  data             JSONB       NOT NULL,             -- full item, validated against Zod schema
  title_tsv        TSVECTOR    GENERATED ALWAYS AS   -- full-text search vector
                   (to_tsvector('english', coalesce(data->>'question', '') || ' ' ||
                                           coalesce(data->>'title', '') || ' ' ||
                                           coalesce(data->>'answer', ''))) STORED,

  -- Vector embedding (TF-IDF, 384-dim)
  embedding        vector(384),                      -- used for duplicate detection + semantic search

  -- Quality
  quality_score    SMALLINT    NOT NULL DEFAULT 0    -- 0–100; items below threshold excluded from export
                   CHECK (quality_score BETWEEN 0 AND 100),
  score_structure  SMALLINT    NOT NULL DEFAULT 0,   -- sub-score: required fields present
  score_depth      SMALLINT    NOT NULL DEFAULT 0,   -- sub-score: content length vs expected
  score_accuracy   SMALLINT    NOT NULL DEFAULT 0,   -- sub-score: no placeholders
  score_uniqueness SMALLINT    NOT NULL DEFAULT 0,   -- sub-score: 1 - cosine_similarity(nearest)

  -- Idempotency
  prompt_hash      TEXT        NOT NULL UNIQUE,      -- sha256(prompt) — skip if exists
  status           pipeline_status NOT NULL DEFAULT 'stored',

  -- Audit
  generated_at     TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at       TIMESTAMPTZ NOT NULL DEFAULT now(),
  exported_at      TIMESTAMPTZ,                      -- set when included in a JSON export

  -- Soft delete / supersede
  superseded_by    TEXT        REFERENCES content(id)
);

-- ─────────────────────────────────────────────
-- TABLE: content_tags
-- Normalised tags (avoids JSONB array scans)
-- ─────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS content_tags (
  content_id TEXT NOT NULL REFERENCES content(id) ON DELETE CASCADE,
  tag        TEXT NOT NULL,
  PRIMARY KEY (content_id, tag)
);

-- ─────────────────────────────────────────────
-- TABLE: content_companies
-- Normalised companies (same reason)
-- ─────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS content_companies (
  content_id TEXT NOT NULL REFERENCES content(id) ON DELETE CASCADE,
  company    TEXT NOT NULL,
  PRIMARY KEY (content_id, company)
);

-- ─────────────────────────────────────────────
-- TABLE: pipeline_runs
-- One row per CLI invocation. Audit trail.
-- ─────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS pipeline_runs (
  id           BIGSERIAL   PRIMARY KEY,
  run_id       TEXT        NOT NULL UNIQUE,  -- github.run_id or local UUID
  type         content_type NOT NULL,
  channel      TEXT,
  cert_id      TEXT,
  requested    SMALLINT    NOT NULL,         -- how many items were requested
  generated    SMALLINT    NOT NULL DEFAULT 0,
  stored       SMALLINT    NOT NULL DEFAULT 0,
  failed       SMALLINT    NOT NULL DEFAULT 0,
  skipped      SMALLINT    NOT NULL DEFAULT 0,
  avg_score    NUMERIC(5,2),
  dry_run      BOOLEAN     NOT NULL DEFAULT false,
  started_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
  finished_at  TIMESTAMPTZ,
  error        TEXT                          -- top-level error if run aborted
);

-- ─────────────────────────────────────────────
-- TABLE: duplicate_checks
-- Log every duplicate check for analysis.
-- ─────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS duplicate_checks (
  id              BIGSERIAL   PRIMARY KEY,
  candidate_hash  TEXT        NOT NULL,     -- prompt_hash of candidate item
  nearest_id      TEXT        REFERENCES content(id),
  cosine_distance NUMERIC(6,4),             -- lower = more similar
  threshold       NUMERIC(6,4) NOT NULL,
  is_duplicate    BOOLEAN     NOT NULL,
  checked_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ─────────────────────────────────────────────
-- TABLE: linkedin_publishes
-- ─────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS linkedin_publishes (
  id           BIGSERIAL   PRIMARY KEY,
  content_id   TEXT        REFERENCES content(id),
  linkedin_urn TEXT,
  type         TEXT        NOT NULL CHECK (type IN ('post', 'poll')),
  dry_run      BOOLEAN     NOT NULL DEFAULT false,
  published_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ─────────────────────────────────────────────
-- INDEXES
-- ─────────────────────────────────────────────

-- Filtering by type + channel (most common query pattern)
CREATE INDEX IF NOT EXISTS idx_content_type_channel
  ON content(type, channel)
  WHERE status = 'stored';

-- Filtering by type + cert (cert question export)
CREATE INDEX IF NOT EXISTS idx_content_type_cert
  ON content(type, cert_id)
  WHERE status = 'stored';

-- Quality threshold filtering (export queries always filter by score)
CREATE INDEX IF NOT EXISTS idx_content_quality
  ON content(type, quality_score DESC)
  WHERE status = 'stored';

-- Idempotency lookup (hot path — every generation checks this)
CREATE UNIQUE INDEX IF NOT EXISTS idx_content_prompt_hash
  ON content(prompt_hash);

-- Full-text search
CREATE INDEX IF NOT EXISTS idx_content_fts
  ON content USING gin(title_tsv);

-- Trigram index for fuzzy title search
CREATE INDEX IF NOT EXISTS idx_content_title_trgm
  ON content USING gin((data->>'question') gin_trgm_ops)
  WHERE type = 'question';

-- Vector index — IVFFlat, cosine distance
-- lists = sqrt(row_count); rebuild when row count doubles
CREATE INDEX IF NOT EXISTS idx_content_embedding
  ON content USING ivfflat (embedding vector_cosine_ops)
  WITH (lists = 100);

-- Tag lookup
CREATE INDEX IF NOT EXISTS idx_content_tags_tag
  ON content_tags(tag);

-- Company lookup
CREATE INDEX IF NOT EXISTS idx_content_companies_company
  ON content_companies(company);

-- Export tracking (find items not yet exported)
CREATE INDEX IF NOT EXISTS idx_content_exported
  ON content(type, exported_at)
  WHERE exported_at IS NULL AND status = 'stored';

-- ─────────────────────────────────────────────
-- TRIGGER: updated_at auto-update
-- ─────────────────────────────────────────────
CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN NEW.updated_at = now(); RETURN NEW; END;
$$;

DROP TRIGGER IF EXISTS trg_content_updated_at ON content;
CREATE TRIGGER trg_content_updated_at
  BEFORE UPDATE ON content
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- ─────────────────────────────────────────────
-- VIEWS
-- ─────────────────────────────────────────────

-- Export-ready questions per channel
CREATE OR REPLACE VIEW v_export_questions AS
  SELECT c.channel, c.data, c.quality_score, c.generated_at
  FROM content c
  WHERE c.type = 'question'
    AND c.status = 'stored'
    AND c.quality_score >= 75
  ORDER BY c.channel, c.quality_score DESC, c.generated_at DESC;

-- Export-ready blog posts (metadata only — body excluded)
CREATE OR REPLACE VIEW v_export_blog_meta AS
  SELECT
    data - 'body' AS meta,   -- strip body for index file
    quality_score,
    generated_at
  FROM content
  WHERE type = 'blog_post'
    AND status = 'stored'
    AND quality_score >= 72
  ORDER BY generated_at DESC;

-- Channel stats (used by export to build channels.json)
CREATE OR REPLACE VIEW v_channel_stats AS
  SELECT
    channel,
    count(*)                                    AS question_count,
    round(avg(quality_score), 1)                AS avg_quality,
    max(generated_at)                           AS last_generated
  FROM content
  WHERE type = 'question' AND status = 'stored' AND quality_score >= 75
  GROUP BY channel;

-- Duplicate check summary
CREATE OR REPLACE VIEW v_duplicate_rate AS
  SELECT
    date_trunc('day', checked_at) AS day,
    count(*)                       AS total_checks,
    sum(is_duplicate::int)         AS duplicates,
    round(avg(cosine_distance), 4) AS avg_distance
  FROM duplicate_checks
  GROUP BY 1
  ORDER BY 1 DESC;
