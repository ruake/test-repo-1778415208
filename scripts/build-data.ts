import { cpSync, existsSync, readdirSync, readFileSync, writeFileSync } from 'fs'
import { join } from 'path'
import { serveBlogPosts } from '../pipeline/stages/serve.ts'

// Aggregate blog posts from slugs into blog-posts.json
await serveBlogPosts()
console.log('✓ Aggregated blog posts → data/blog-posts.json')

// Backup artifact all.json before cpSync overwrites it
const artifactAllPath = 'artifacts/open-interview/public/data/questions/all.json'
let existingQuestions: Record<string, unknown>[] = []
if (existsSync(artifactAllPath)) {
  try {
    existingQuestions = JSON.parse(readFileSync(artifactAllPath, 'utf8'))
    console.log(`Backed up ${existingQuestions.length} existing questions`)
  } catch {}
}

// Copy data/ → artifacts/open-interview/public/data/
cpSync('data', 'artifacts/open-interview/public/data', { recursive: true })
console.log('✓ Copied data/ → artifacts/open-interview/public/data/')

// Validate root data/ before merging
let errors = 0
function validateDir(dir: string) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name)
    if (entry.isDirectory()) { validateDir(path); continue }
    if (!entry.name.endsWith('.json')) continue
    try {
      JSON.parse(readFileSync(path, 'utf8'))
    } catch (e) {
      console.error(`✗ Invalid JSON: ${path}`, e)
      errors++
    }
  }
}
validateDir('data')
if (errors > 0) { console.error(`${errors} JSON validation errors`); process.exit(1) }
console.log('✓ All JSON files valid')

// Merge all questions: pipeline per-channel files + existing artifact all.json
const allById = new Map<string, Record<string, unknown>>()

// 1. Load pipeline-generated per-channel questions from root data/
const rootQuestionsDir = 'data/questions'
if (existsSync(rootQuestionsDir)) {
  for (const file of readdirSync(rootQuestionsDir)) {
    if (!file.endsWith('.json') || file === 'all.json') continue
    try {
      const qs = JSON.parse(readFileSync(join(rootQuestionsDir, file), 'utf8')) as Record<string, unknown>[]
      for (const q of qs) {
        if (q.id) allById.set(q.id as string, q)
      }
    } catch { /* skip unreadable */ }
  }
}

// 2. Add backed-up existing artifact questions
for (const q of existingQuestions) {
  if (q.id) allById.set(q.id as string, q)
}

const merged = Array.from(allById.values())
const artifactQuestionsDir = 'artifacts/open-interview/public/data/questions'
writeFileSync(join(artifactQuestionsDir, 'all.json'), JSON.stringify(merged, null, 2))
console.log(`✓ Merged ${merged.length} questions into questions/all.json (from pipeline + existing)`)

// Generate due.json: pick up to 5 questions spanning different channels
const channelBuckets = new Map<string, Record<string, unknown>[]>()
for (const q of merged) {
  const ch = (q.channel as string) || 'general'
  if (!channelBuckets.has(ch)) channelBuckets.set(ch, [])
  channelBuckets.get(ch)!.push(q)
}
const dueSelection: Record<string, unknown>[] = []
const channels = Array.from(channelBuckets.keys()).sort()
for (let i = 0; dueSelection.length < 5 && dueSelection.length < merged.length; i++) {
  const ch = channels[i % channels.length]
  const bucket = channelBuckets.get(ch)!
  if (bucket.length > 0) {
    // Pick a random unselected question from this channel
    const idx = Math.floor(Math.random() * bucket.length)
    dueSelection.push(bucket.splice(idx, 1)[0])
  }
}
writeFileSync(join(artifactQuestionsDir, 'due.json'), JSON.stringify(dueSelection, null, 2))
console.log(`✓ Generated due.json with ${dueSelection.length} questions (${channels.length} channels)`)
