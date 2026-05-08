import { cpSync, existsSync, readdirSync, readFileSync, writeFileSync } from 'fs'
import { join } from 'path'
import { exportAll } from '../pipeline/export.ts'

// 1. Pull all content from DB → data/
console.log('Exporting from DB…')
await exportAll()
console.log('✓ DB export complete')

// 2. Aggregate blog posts into blog-posts.json (already done by exportAll)

// 3. Copy data/ → artifacts/open-interview/public/data/
cpSync('data', 'artifacts/open-interview/public/data', { recursive: true })
console.log('✓ Copied data/ → artifacts/open-interview/public/data/')

// 4. Validate all JSON files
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
validateDir('data')
if (errors > 0) { console.error(`${errors} JSON validation errors`); process.exit(1) }
console.log('✓ All JSON files valid')

// 5. Merge all questions into all.json for the artifact
const allById = new Map<string, Record<string, unknown>>()
const questionsDir = 'data/questions'
if (existsSync(questionsDir)) {
  for (const file of readdirSync(questionsDir)) {
    if (!file.endsWith('.json') || file === 'all.json') continue
    try {
      const qs = JSON.parse(readFileSync(join(questionsDir, file), 'utf8')) as Record<string, unknown>[]
      for (const q of qs) if (q.id) allById.set(q.id as string, q)
    } catch { /* skip */ }
  }
}
const merged = Array.from(allById.values())
writeFileSync('artifacts/open-interview/public/data/questions/all.json', JSON.stringify(merged, null, 2))
console.log(`✓ Merged ${merged.length} questions → questions/all.json`)

// 6. Generate due.json: up to 5 questions spanning different channels
const channelBuckets = new Map<string, Record<string, unknown>[]>()
for (const q of merged) {
  const ch = (q.channel as string) || 'general'
  if (!channelBuckets.has(ch)) channelBuckets.set(ch, [])
  channelBuckets.get(ch)!.push(q)
}
const due: Record<string, unknown>[] = []
const chs = Array.from(channelBuckets.keys()).sort()
for (let i = 0; due.length < 5 && due.length < merged.length; i++) {
  const ch = chs[i % chs.length]!
  const bucket = channelBuckets.get(ch)!
  if (bucket.length > 0) due.push(bucket.splice(Math.floor(Math.random() * bucket.length), 1)[0]!)
}
writeFileSync('artifacts/open-interview/public/data/questions/due.json', JSON.stringify(due, null, 2))
console.log(`✓ Generated due.json with ${due.length} questions`)
