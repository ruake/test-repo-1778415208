/**
 * pipeline/export.ts
 * Queries the DB for all stored content and writes static JSON files
 * consumed by the frontend. Run after every pipeline batch.
 *
 * Outputs:
 *   data/questions/{channel}.json          — per-channel question arrays
 *   data/flashcards/all.json               — all flashcards
 *   data/blog/slugs/{slug}.json            — individual blog post files
 *   data/blog-posts.json                   — blog index (no body)
 *   data/coding-challenges.json            — all coding challenges
 *   data/certifications/{certId}/questions.json — per-cert question arrays
 *   data/meta/channels.json                — channel list with live questionCount
 *   data/meta/certifications.json          — cert list with live questionCount
 */

import { mkdirSync, writeFileSync } from 'fs'
import { join } from 'path'
import { db } from './db/client.js'

const DATA = 'data'

function write(path: string, data: unknown) {
  const dir = path.split('/').slice(0, -1).join('/')
  if (dir) mkdirSync(dir, { recursive: true })
  writeFileSync(path, JSON.stringify(data, null, 2))
}

async function query(type: string, opts: { channel?: string; certId?: string } = {}) {
  return db.queryForExport(type, { ...opts, minScore: 70 })
}

// ── 1. Questions per channel ──────────────────────────────────────────────────
async function exportQuestions() {
  const { rows } = await db.pool.query<{ channel: string }>(
    `SELECT DISTINCT channel FROM content WHERE type = 'question' AND status = 'stored' AND quality_score >= 70 AND channel IS NOT NULL`
  )
  const channels: string[] = rows.map((r: { channel: string }) => r.channel)

  for (const channel of channels) {
    const items = await query('question', { channel })
    write(join(DATA, 'questions', `${channel}.json`), items)
  }
  console.log(`✓ questions: ${channels.length} channels`)
  return channels
}

// ── 2. Flashcards ─────────────────────────────────────────────────────────────
async function exportFlashcards() {
  const items = await query('flashcard')
  write(join(DATA, 'flashcards', 'all.json'), items)
  console.log(`✓ flashcards: ${items.length}`)
}

// ── 3. Blog posts ─────────────────────────────────────────────────────────────
async function exportBlog() {
  const posts = await query('blog_post')
  mkdirSync(join(DATA, 'blog', 'slugs'), { recursive: true })

  const index = posts.map(p => {
    const { body: _body, ...meta } = p as Record<string, unknown>
    // Write individual slug file
    const slug = (p as Record<string, unknown>).slug as string
    if (slug) write(join(DATA, 'blog', 'slugs', `${slug}.json`), p)
    return meta
  })

  write(join(DATA, 'blog-posts.json'), index)
  console.log(`✓ blog: ${posts.length} posts`)
}

// ── 4. Coding challenges ──────────────────────────────────────────────────────
async function exportChallenges() {
  const items = await query('coding_challenge')
  write(join(DATA, 'coding-challenges.json'), items)
  console.log(`✓ coding-challenges: ${items.length}`)
}

// ── 5. Certifications ─────────────────────────────────────────────────────────
async function exportCertifications() {
  const { rows } = await db.pool.query<{ cert_id: string }>(
    `SELECT DISTINCT cert_id FROM content WHERE type = 'certification' AND status = 'stored' AND quality_score >= 70 AND cert_id IS NOT NULL`
  )
  const certIds = rows.map((r: { cert_id: string }) => r.cert_id)

  for (const certId of certIds) {
    const items = await query('certification', { certId })
    write(join(DATA, 'certifications', certId, 'questions.json'), items)
  }
  console.log(`✓ certifications: ${certIds.length} certs`)
  return certIds
}

// ── 6. channels.json meta ─────────────────────────────────────────────────────
async function exportChannelsMeta(_channels: string[]) {
  const { rows } = await db.pool.query<{ channel: string; question_count: string; avg_quality: string }>(
    `SELECT channel, count(*) AS question_count, round(avg(quality_score),1) AS avg_quality
     FROM content WHERE type = 'question' AND status = 'stored' AND quality_score >= 70 AND channel IS NOT NULL
     GROUP BY channel ORDER BY channel`
  )

  const meta = rows.map(r => ({
    id: r.channel,
    name: toTitle(r.channel),
    questionCount: parseInt(r.question_count),
    avgQuality: parseFloat(r.avg_quality),
  }))

  write(join(DATA, 'meta', 'channels.json'), meta)
  console.log(`✓ channels meta: ${meta.length}`)
}

// ── 7. certifications.json meta ───────────────────────────────────────────────
async function exportCertsMeta() {
  const { rows } = await db.pool.query<{ cert_id: string; question_count: string; domains: string }>(
    `SELECT cert_id,
            count(*) AS question_count,
            array_agg(DISTINCT data->>'domain') FILTER (WHERE data->>'domain' IS NOT NULL) AS domains
     FROM content WHERE type = 'certification' AND status = 'stored' AND quality_score >= 70 AND cert_id IS NOT NULL
     GROUP BY cert_id ORDER BY cert_id`
  )

  const meta = rows.map(r => ({
    id: r.cert_id,
    name: toTitle(r.cert_id),
    questionCount: parseInt(r.question_count),
    domains: r.domains ?? [],
  }))

  write(join(DATA, 'meta', 'certifications.json'), meta)
  console.log(`✓ certifications meta: ${meta.length}`)
}

function toTitle(id: string) {
  return id.replace(/-/g, ' ').replace(/\b\w/g, c => c.toUpperCase())
}

// ── Main ──────────────────────────────────────────────────────────────────────
export async function exportAll() {
  const [channels] = await Promise.all([
    exportQuestions(),
    exportFlashcards(),
    exportBlog(),
    exportChallenges(),
    exportCertifications(),
  ])
  await Promise.all([
    exportChannelsMeta(channels),
    exportCertsMeta(),
  ])
}

if (import.meta.url === `file://${process.argv[1]}`) {
  exportAll()
    .then(() => { console.log('Export complete'); process.exit(0) })
    .catch(e => { console.error(e); process.exit(1) })
    .finally(() => db.pool.end())
}
