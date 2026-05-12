/**
 * scripts/build-data.ts
 * Reads content from data/ (written by pipeline/stages/store.ts),
 * rebuilds meta files dynamically, then copies everything to the
 * artifact public dir for serving.
 *
 * If no root data/ directory exists the script exits cleanly — this
 * happens when data is already committed directly to
 * artifacts/open-interview/public/data/ (the normal local-dev case).
 */
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'fs'
import { join } from 'path'
import { createHash } from 'crypto'

const DATA = 'data'

// Guard: if no pipeline-generated data directory exists, the data is
// already in place inside public/data/ — nothing to do.
if (!existsSync(DATA)) {
  console.log('[build-data] No root data/ directory — skipping (data already in public/data/).')
  process.exit(0)
}

function readJSON<T = unknown>(path: string): T[] {
  if (!existsSync(path)) return []
  try { return JSON.parse(readFileSync(path, 'utf8')) as T[] } catch { return [] }
}

function writeJSON(path: string, data: unknown) {
  const dir = path.split('/').slice(0, -1).join('/')
  if (dir) mkdirSync(dir, { recursive: true })
  writeFileSync(path, JSON.stringify(data, null, 2))
}

// ── 1. Rebuild meta/channels.json from questions/ files ───────────────────────
const questionsDir = join(DATA, 'questions')

// Load existing channels so we can preserve manually authored fields (description, etc.)
const existingChannels = readJSON<Record<string, unknown>>(join(DATA, 'meta', 'channels.json'))
const existingChannelMap = new Map(existingChannels.map(c => [c['id'] as string, c]))

const channelsMeta: unknown[] = []
if (existsSync(questionsDir)) {
  // Skip synthetic files — 'all.json' is a merge artifact, 'due.json' is an SRS queue
  const channelFiles = readdirSync(questionsDir)
    .filter(f => f.endsWith('.json') && f !== 'all.json' && f !== 'due.json')
  for (const file of channelFiles) {
    const channel = file.replace('.json', '')
    const questions = readJSON<Record<string, unknown>>(join(questionsDir, file))
    const existing = existingChannelMap.get(channel) ?? {}
    channelsMeta.push({
      ...existing,
      id: channel,
      name: toTitle(channel),
      questionCount: questions.length,
    })
  }
}
writeJSON(join(DATA, 'meta', 'channels.json'), channelsMeta)
console.log(`✓ channels.json: ${channelsMeta.length} channels`)

// ── 2. Rebuild meta/certifications.json from certifications/ files ────────────
const certsDir = join(DATA, 'certifications', 'questions')
const certsMeta: unknown[] = []
if (existsSync(certsDir)) {
  for (const file of readdirSync(certsDir).filter(f => f.endsWith('.json'))) {
    const certId = file.replace('.json', '')
    const questions = readJSON<Record<string, unknown>>(join(certsDir, file))
    const domains = [...new Set(questions.map(q => q['domain'] as string).filter(Boolean))]
    certsMeta.push({ id: certId, name: toTitle(certId), questionCount: questions.length, domains })
  }
}
writeJSON(join(DATA, 'meta', 'certifications.json'), certsMeta)
console.log(`✓ certifications.json: ${certsMeta.length} certs`)

// ── 3. Rebuild blog-posts.json index from blog/slugs/ ─────────────────────────
const slugsDir = join(DATA, 'blog', 'slugs')
const blogIndex: unknown[] = []
if (existsSync(slugsDir)) {
  for (const file of readdirSync(slugsDir).filter(f => f.endsWith('.json'))) {
    const post = JSON.parse(readFileSync(join(slugsDir, file), 'utf8')) as Record<string, unknown>
    const { body: _body, ...meta } = post
    // Normalize pipeline-generated posts to match BlogPost interface
    if (meta['summary'] !== undefined && meta['excerpt'] === undefined) {
      meta['excerpt'] = meta['summary']
      delete meta['summary']
    }
    if (meta['readingTime'] !== undefined && meta['readingTimeMinutes'] === undefined) {
      meta['readingTimeMinutes'] = meta['readingTime']
      delete meta['readingTime']
    }
    if (meta['publishedAt'] === undefined) {
      meta['publishedAt'] = ''
    }
    blogIndex.push(meta)
  }
  blogIndex.sort((a, b) =>
    ((b as Record<string, unknown>)['qualityScore'] as number ?? 0) -
    ((a as Record<string, unknown>)['qualityScore'] as number ?? 0)
  )
}
writeJSON(join(DATA, 'blog-posts.json'), blogIndex)
console.log(`✓ blog-posts.json: ${blogIndex.length} posts`)

// ── 4. Merge all questions into questions/all.json ────────────────────────────
// Dedup by question text (always unique) — sourcePromptHash is NOT reliable
// (the pipeline sometimes emits identical hashes for different questions).
// Also assign a stable 12-char hex ID to any question that lacks one.
function makeQuestionId(q: Record<string, unknown>, channel: string, idx: number): string {
  const text = (q['question'] as string ?? '') + channel + idx
  return createHash('sha256').update(text).digest('hex').slice(0, 12)
}

const allByText = new Map<string, Record<string, unknown>>()
if (existsSync(questionsDir)) {
  for (const file of readdirSync(questionsDir).filter(f => f.endsWith('.json') && f !== 'all.json' && f !== 'due.json')) {
    const channel = file.replace('.json', '')
    const questions = readJSON<Record<string, unknown>>(join(questionsDir, file))
    questions.forEach((q, idx) => {
      const text = (q['question'] as string ?? '').trim()
      if (!text) return
      if (!allByText.has(text)) {
        // Assign id if missing or if it would collide with an existing question's id
        const id = (q['id'] as string) || makeQuestionId(q, channel, idx)
        allByText.set(text, { ...q, id, channel })
      }
    })
  }
}
const allQuestions = Array.from(allByText.values())
writeJSON(join(questionsDir, 'all.json'), allQuestions)
console.log(`✓ questions/all.json: ${allQuestions.length} total`)

// ── 5. Generate due.json (up to 5, one per channel) ───────────────────────────
const buckets = new Map<string, Record<string, unknown>[]>()
for (const q of allQuestions) {
  const ch = (q['channel'] as string) || 'general'
  if (!buckets.has(ch)) buckets.set(ch, [])
  buckets.get(ch)!.push(q)
}
const due: Record<string, unknown>[] = []
const chs = [...buckets.keys()].sort()
for (let i = 0; due.length < 5 && due.length < allQuestions.length; i++) {
  const bucket = buckets.get(chs[i % chs.length]!)!
  if (bucket.length) due.push(bucket.splice(Math.floor(Math.random() * bucket.length), 1)[0]!)
}
writeJSON(join(questionsDir, 'due.json'), due)
console.log(`✓ questions/due.json: ${due.length} due`)

// ── 6. Validate all JSON ──────────────────────────────────────────────────────
let errors = 0
function validateDir(dir: string) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name)
    if (entry.isDirectory()) { validateDir(path); continue }
    if (!entry.name.endsWith('.json')) continue
    try { JSON.parse(readFileSync(path, 'utf8')) }
    catch (e) { console.error(`✗ Invalid JSON: ${path}`, e); errors++ }
  }
}
validateDir(DATA)
if (errors > 0) { console.error(`${errors} JSON errors`); process.exit(1) }
console.log('✓ All JSON valid')

// ── 7. Copy to artifact public/data/ ─────────────────────────────────────────
if (existsSync('artifacts/open-interview/public/data')) {
  cpSync(DATA, 'artifacts/open-interview/public/data', { recursive: true })
  console.log('✓ Copied → artifacts/open-interview/public/data/')

  // flashcards: data/flashcards/all.json → artifacts/.../data/flashcards.json
  const flashcardsAll = join(DATA, 'flashcards', 'all.json')
  if (existsSync(flashcardsAll)) {
    cpSync(flashcardsAll, 'artifacts/open-interview/public/data/flashcards.json')
    console.log('✓ Copied → artifacts/open-interview/public/data/flashcards.json')
  }

  // blog-posts index: data/blog-posts.json → artifacts/.../data/blog-posts.json
  const blogPostsJson = join(DATA, 'blog-posts.json')
  if (existsSync(blogPostsJson)) {
    cpSync(blogPostsJson, 'artifacts/open-interview/public/data/blog-posts.json')
    console.log('✓ Copied → artifacts/open-interview/public/data/blog-posts.json')
  }

  // blog slugs: data/blog/slugs/ → artifacts/.../data/blog/
  if (existsSync(slugsDir)) {
    mkdirSync('artifacts/open-interview/public/data/blog', { recursive: true })
    cpSync(slugsDir, 'artifacts/open-interview/public/data/blog', { recursive: true })
    console.log('✓ Copied → artifacts/open-interview/public/data/blog/')
  }

  // learning paths + coding challenges
  for (const file of ['learning-paths.json', 'coding-challenges.json']) {
    const src = join(DATA, file)
    if (existsSync(src)) {
      cpSync(src, `artifacts/open-interview/public/data/${file}`)
      console.log(`✓ Copied → artifacts/open-interview/public/data/${file}`)
    }
  }
}

function toTitle(id: string) {
  return id.replace(/-/g, ' ').replace(/\b\w/g, c => c.toUpperCase())
}
