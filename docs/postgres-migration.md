# PostgreSQL Migration Plan: Off-Repo to Managed Instance

## Current State

### What's committed to git and why

**`pipeline/db/schema.sql`** — The full DDL for the pipeline database (tables, indexes, views, triggers, extensions). Committed so CI can bootstrap a fresh ephemeral Postgres container on every run.

**`pipeline/db/dumps/`** — A directory with a `.gitkeep` placeholder. The CI workflow (`content-pipeline.yml`) writes gzipped `pg_dump` snapshots here (`question.sql.gz`, `content_tags.sql.gz`, `content_companies.sql.gz`) and commits them back to the repo after each generation run. This is the primary problem: the DB state lives in git.

**`docker-compose.yml`** — Spins up `pgvector/pgvector:pg16` locally, mounts `schema.sql` as an init script. Used for local development.

### Connection setup

Two separate DB clients exist:

| Location | Driver | How it connects |
|---|---|---|
| `pipeline/db/client.ts` | `pg` (node-postgres) | `process.env.DATABASE_URL` with fallback to `postgresql://oi:oi@localhost:5432/openinterview` |
| `lib/db/src/index.ts` | `drizzle-orm/node-postgres` | `process.env.DATABASE_URL` — **throws if unset** (no fallback) |
| `lib/db/drizzle.config.ts` | drizzle-kit | `process.env.DATABASE_URL` — **throws if unset** |

The `pipeline/db/client.ts` fallback to a hardcoded local URL is the only place that doesn't require `DATABASE_URL` to be set.

### CI bootstrap (content-pipeline.yml)

1. Spins up a `pgvector/pgvector:pg16` service container with hardcoded credentials (`oi`/`oi`).
2. Sets `DATABASE_URL=postgresql://oi:oi@localhost:5432/openinterview` as a job-level env var.
3. Runs `node pipeline/db/migrate.ts` to apply `schema.sql`.
4. Restores the relevant `pipeline/db/dumps/*.sql.gz` files from the repo.
5. Runs generation, exports JSON, dumps updated tables back to `pipeline/db/dumps/`, and commits.

---

## Target State

Replace the ephemeral CI Postgres + git-committed dumps with a **persistent managed instance** (Neon, Supabase, or Railway). The pipeline accumulates state across runs in the managed DB; no dumps are committed to git.

Recommended provider: **Neon** (serverless Postgres, free tier, native pgvector support, branching for CI isolation).

---

## Step-by-Step Migration

### Step 1 — Provision the managed instance

1. Create a Neon project (or Supabase/Railway equivalent).
2. Enable the `pgvector` extension in the project settings.
3. Run `pipeline/db/schema.sql` once against the new instance:
   ```bash
   psql $DATABASE_URL -f pipeline/db/schema.sql
   ```
4. Note the connection string — it will look like:
   `postgresql://user:password@host.neon.tech/dbname?sslmode=require`

### Step 2 — Restore existing data (one-time)

If there are existing `.sql.gz` dumps in `pipeline/db/dumps/`:
```bash
for f in pipeline/db/dumps/*.sql.gz; do
  gunzip -c "$f" | psql $DATABASE_URL
done
```

### Step 3 — Add secrets to GitHub

In the repository **Settings → Secrets and variables → Actions**, add:

| Secret name | Value |
|---|---|
| `DATABASE_URL` | Full connection string from Step 1 |

### Step 4 — Update `content-pipeline.yml`

Remove the `services.postgres` block and the hardcoded `DATABASE_URL` env var. Replace with the secret:

```yaml
# REMOVE this entire block:
# services:
#   postgres:
#     image: pgvector/pgvector:pg16
#     ...

env:
  DATABASE_URL: ${{ secrets.DATABASE_URL }}   # ← add this
  OPENCODE_MODEL: opencode/gpt-5-nano
```

Remove the "Restore DB chunks" and "Dump updated DB chunks" steps entirely.

Remove `pipeline/db/dumps/` from the `git add` in the "Commit changes" step:
```yaml
# Change:
git add data/ pipeline/db/dumps/
# To:
git add data/
```

### Step 5 — Remove dump artifacts from git

```bash
git rm -r --cached pipeline/db/dumps/
echo 'pipeline/db/dumps/*.sql.gz' >> .gitignore
git commit -m "chore: remove committed DB dumps — state now in managed Postgres"
```

Keep `pipeline/db/dumps/.gitkeep` if you want to preserve the directory structure, or remove it entirely.

### Step 6 — Update the pipeline client fallback (optional hardening)

Remove the hardcoded fallback in `pipeline/db/client.ts` so it fails loudly when `DATABASE_URL` is missing, matching the behaviour of `lib/db/src/index.ts`:

```typescript
// Before:
connectionString: process.env.DATABASE_URL ?? 'postgresql://oi:oi@localhost:5432/openinterview',

// After:
connectionString: process.env.DATABASE_URL,
```

Add a guard at the top of the file:
```typescript
if (!process.env.DATABASE_URL) {
  throw new Error('DATABASE_URL must be set');
}
```

### Step 7 — Local development

Developers can either:
- Keep using `docker-compose up` (no change needed — `docker-compose.yml` still works).
- Or point `DATABASE_URL` at a personal Neon branch.

Copy `.env.example` to `.env` and fill in `DATABASE_URL`.

---

## Required Environment Variables

| Variable | Where needed | Description |
|---|---|---|
| `DATABASE_URL` | All environments | Full Postgres connection string, e.g. `postgresql://user:pass@host/db?sslmode=require` |

For local dev, the default in `.env.example` (`postgresql://oi:oi@localhost:5432/openinterview`) works with `docker-compose up`.

For CI and production, set `DATABASE_URL` as a GitHub Actions secret.

---

## CI/CD Changes Needed

### `content-pipeline.yml`

| Change | Action |
|---|---|
| Remove `services.postgres` block | Delete the entire `services:` section |
| Remove hardcoded `DATABASE_URL` env | Replace with `${{ secrets.DATABASE_URL }}` |
| Remove "Restore DB chunks" step | Delete — managed DB persists across runs |
| Remove "Dump updated DB chunks" step | Delete — no more git-committed dumps |
| Update `git add` in "Commit changes" | Remove `pipeline/db/dumps/` from the staged paths |

### `ci.yml`

No DB-related steps currently. No changes needed.

### `deploy.yml`

No DB dependency. No changes needed.

---

## Rollback Plan

If the managed instance becomes unavailable or the migration causes issues:

1. **Immediate rollback**: Revert `content-pipeline.yml` to restore the `services.postgres` block and hardcoded `DATABASE_URL`. The old dumps in git history can be restored with `git checkout <commit> -- pipeline/db/dumps/`.

2. **Data recovery**: The managed instance can be dumped at any time:
   ```bash
   pg_dump $DATABASE_URL --data-only | gzip > pipeline/db/dumps/full-backup.sql.gz
   ```
   This file can be restored to a local Postgres or a new managed instance.

3. **Schema recovery**: `pipeline/db/schema.sql` remains in the repo and is the authoritative schema definition. It can be applied to any fresh Postgres instance.

4. **Git history**: The last committed dumps before migration are preserved in git history and can be restored if needed.

---

## Notes

- The `lib/db` package (Drizzle ORM) is used by the API server, not the pipeline. It already requires `DATABASE_URL` with no fallback — no changes needed there.
- The `pgvector` extension is required. Confirm your chosen provider supports it before provisioning (Neon, Supabase, and Railway all do).
- Neon supports database branching, which can be used to give each CI run an isolated DB branch — useful if you want to avoid pipeline runs interfering with each other.
