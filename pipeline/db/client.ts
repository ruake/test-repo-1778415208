// pipeline/db/client.ts
import * as pg from 'pg'
import { readFileSync } from 'fs'

if (!process.env.DATABASE_URL) {
  throw new Error('DATABASE_URL must be set. Copy .env.example to .env and fill in the value.')
}

const pool = new pg.Pool({
  connectionString: process.env.DATABASE_URL,
  max: 5,
  idleTimeoutMillis: 30_000,
  connectionTimeoutMillis: 5_000,
})

interface ExistsRow {
  exists: number
}

interface NearestRow {
  id: string
  dist: string
}

interface ExportRow {
  data: Record<string, unknown>
}

export async function migrate(): Promise<void> {
  await pool.query(readFileSync('pipeline/db/schema.sql', 'utf8'))
}

export async function isAlreadyRun(promptHash: string): Promise<boolean> {
  const { rows } = await pool.query<ExistsRow>('SELECT 1 AS exists FROM content WHERE prompt_hash = $1', [promptHash])
  return rows.length > 0
}

export async function storeContent(
  item: Record<string, unknown>,
  promptHash: string,
  embedding: number[],
  scores: { structure: number; depth: number; accuracy: number; uniqueness: number; overall: number }
): Promise<void> {
  const client = await pool.connect()
  try {
    await client.query('BEGIN')

    await client.query(`
      INSERT INTO content
        (id, type, channel, cert_id, difficulty, data, embedding,
         quality_score, score_structure, score_depth, score_accuracy, score_uniqueness, prompt_hash)
      VALUES ($1,$2,$3,$4,$5,$6,$7::vector,$8,$9,$10,$11,$12,$13)
      ON CONFLICT (prompt_hash) DO NOTHING
    `, [
      item.id, item.type, item.channel ?? null, item.certId ?? null,
      item.difficulty ?? null, JSON.stringify(item),
      `[${embedding.join(',')}]`,
      scores.overall, scores.structure, scores.depth, scores.accuracy, scores.uniqueness,
      promptHash,
    ])

    // Normalise tags
    if (Array.isArray(item.tags)) {
      for (const tag of item.tags as string[]) {
        await client.query(
          'INSERT INTO content_tags (content_id, tag) VALUES ($1,$2) ON CONFLICT DO NOTHING',
          [item.id, tag]
        )
      }
    }

    // Normalise companies
    if (Array.isArray(item.companies)) {
      for (const company of item.companies as string[]) {
        await client.query(
          'INSERT INTO content_companies (content_id, company) VALUES ($1,$2) ON CONFLICT DO NOTHING',
          [item.id, company]
        )
      }
    }

    await client.query('COMMIT')
  } catch (e) {
    await client.query('ROLLBACK')
    throw e
  } finally {
    client.release()
  }
}

export async function findNearestDuplicate(
  embedding: number[], type: string, threshold = 0.12
): Promise<{ isDuplicate: boolean; nearestId?: string; distance?: number }> {
  const { rows } = await pool.query<NearestRow>(`
    SELECT id, (embedding <=> $1::vector) AS dist
    FROM content
    WHERE type = $2 AND embedding IS NOT NULL AND quality_score >= 70
    ORDER BY embedding <=> $1::vector
    LIMIT 1
  `, [`[${embedding.join(',')}]`, type])

  if (rows.length === 0) return { isDuplicate: false }
  const row = rows[0] as NearestRow
  const dist = parseFloat(row.dist)
  return { isDuplicate: dist < threshold, nearestId: row.id, distance: dist }
}

export async function queryForExport(
  type: string,
  opts: { channel?: string; certId?: string; minScore?: number }
): Promise<Record<string, unknown>[]> {
  const where = ['type = $1', 'status = \'stored\'', `quality_score >= ${opts.minScore ?? 70}`]
  const params: unknown[] = [type]
  if (opts.channel) { params.push(opts.channel); where.push(`channel = $${params.length}`) }
  if (opts.certId)  { params.push(opts.certId);  where.push(`cert_id = $${params.length}`) }

  const { rows } = await pool.query<ExportRow>(
    `SELECT data FROM content WHERE ${where.join(' AND ')} ORDER BY quality_score DESC, generated_at DESC`,
    params
  )
  return rows.map((r: ExportRow) => r.data)
}

export async function markExported(ids: string[]): Promise<void> {
  await pool.query(
    'UPDATE content SET exported_at = now() WHERE id = ANY($1)',
    [ids]
  )
}

export async function logRun(run: {
  runId: string; type: string; channel?: string; certId?: string
  requested: number; generated: number; stored: number; failed: number; skipped: number
  avgScore: number; dryRun: boolean
}): Promise<void> {
  await pool.query(`
    INSERT INTO pipeline_runs
      (run_id, type, channel, cert_id, requested, generated, stored, failed, skipped, avg_score, dry_run, finished_at)
    VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,now())
  `, [run.runId, run.type, run.channel ?? null, run.certId ?? null,
      run.requested, run.generated, run.stored, run.failed, run.skipped,
      run.avgScore, run.dryRun])
}

export async function logDuplicateCheck(check: {
  candidateHash: string; nearestId?: string; distance?: number
  threshold: number; isDuplicate: boolean
}): Promise<void> {
  await pool.query(`
    INSERT INTO duplicate_checks (candidate_hash, nearest_id, cosine_distance, threshold, is_duplicate)
    VALUES ($1,$2,$3,$4,$5)
  `, [check.candidateHash, check.nearestId ?? null, check.distance ?? null,
      check.threshold, check.isDuplicate])
}

export const db = { migrate, isAlreadyRun, storeContent, findNearestDuplicate,
                    queryForExport, markExported, logRun, logDuplicateCheck, pool }
