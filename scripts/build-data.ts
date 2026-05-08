/**
 * scripts/build-data.ts
 * Reads content from data/ (written by pipeline/stages/store.ts),
 * rebuilds meta files dynamically, then copies everything to the
 * client public dir and artifact for serving.
 */
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'fs'
import { join } from 'path'

const DATA = 'data'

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
const channelsMeta: unknown[] = []
if (existsSync(questionsDir)) {
  for (const file of readdirSync(questionsDir).filter(f => f.endsWith('.json') && f !== 'all.json')) {
    const channel = file.replace('.json', '')
    const questions = readJSON<Record<string, unknown>>(join(questionsDir, file))
    channelsMeta.push({ id: channel, name: toTitle(channel), questionCount: questions.length })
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
const allById = new Map<string, Record<string, unknown>>()
if (existsSync(questionsDir)) {
  for (const file of readdirSync(questionsDir).filter(f => f.endsWith('.json') && f !== 'all.json' && f !== 'due.json')) {
    for (const q of readJSON<Record<string, unknown>>(join(questionsDir, file))) {
      const key = (q['id'] ?? q['sourcePromptHash'] ?? q['question']) as string | undefined
      if (key) allById.set(key, q)
    }
  }
}
const allQuestions = Array.from(allById.values())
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

// ── 7. Copy to client public/ and artifact ────────────────────────────────────
cpSync(DATA, 'client/public/data', { recursive: true })
console.log('✓ Copied → client/public/data/')

if (existsSync('artifacts/open-interview/public/data')) {
  cpSync(DATA, 'artifacts/open-interview/public/data', { recursive: true })
  console.log('✓ Copied → artifacts/open-interview/public/data/')
}

function toTitle(id: string) {
  return id.replace(/-/g, ' ').replace(/\b\w/g, c => c.toUpperCase())
}
