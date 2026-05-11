// TF-IDF cosine similarity duplicate detection (no external deps)
// Threshold: cosine distance < 0.12 → duplicate (similarity > 0.88)

import { existsSync, readFileSync, readdirSync } from 'fs'
import { join } from 'path'

const DUPLICATE_DISTANCE_THRESHOLD = 0.12

function tokenize(text: string): string[] {
  return text.toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter(t => t.length > 2)
}

function buildTF(tokens: string[]): Map<string, number> {
  const tf = new Map<string, number>()
  for (const t of tokens) tf.set(t, (tf.get(t) ?? 0) + 1)
  for (const [k, v] of tf) tf.set(k, v / tokens.length)
  return tf
}

function embed(text: string): Map<string, number> {
  return buildTF(tokenize(text))
}

export function cosineDistancePublic(a: Map<string, number>, b: Map<string, number>): number {
  return cosineDistance(a, b)
}

function cosineDistance(a: Map<string, number>, b: Map<string, number>): number {
  let dot = 0, normA = 0, normB = 0
  for (const [k, v] of a) {
    dot += v * (b.get(k) ?? 0)
    normA += v * v
  }
  for (const [, v] of b) normB += v * v
  const denom = Math.sqrt(normA) * Math.sqrt(normB)
  return denom === 0 ? 1 : 1 - dot / denom
}

function extractText(item: Record<string, unknown>, type: string): string {
  switch (type) {
    case 'question':
      return [item['question'], item['answer'], item['tldr'], ...(item['tags'] as string[] ?? [])].join(' ')
    case 'blog_post':
      return [item['title'], item['summary'], ...(item['tags'] as string[] ?? [])].join(' ')
    case 'certification':
      return [item['question'], ...(item['options'] as string[] ?? [])].join(' ')
    case 'flashcard':
      return [item['front'], item['back']].join(' ')
    case 'coding_challenge':
      return [item['title'], item['description']].join(' ')
    default:
      return JSON.stringify(item)
  }
}

// Exported corpus — also used by enrich.ts for related-item lookup
export const corpus: Array<{ id: string; vec: Map<string, number>; type: string }> = []

export function isDuplicate(item: Record<string, unknown>, type: string): boolean {
  const text = extractText(item, type)
  const vec  = embed(text)

  for (const entry of corpus) {
    if (entry.type !== type) continue
    if (cosineDistance(vec, entry.vec) < DUPLICATE_DISTANCE_THRESHOLD) return true
  }

  corpus.push({ id: String(item['id'] ?? ''), vec, type })
  return false
}

/**
 * Returns uniqueness score 0–100 (100 = completely unique, 0 = exact duplicate).
 * Read-only: does not add the item to the corpus.
 */
export function uniquenessScore(item: Record<string, unknown>, type: string): number {
  const text = extractText(item, type)
  const vec  = embed(text)

  let minDist = 1
  for (const entry of corpus) {
    if (entry.type !== type) continue
    const dist = cosineDistance(vec, entry.vec)
    if (dist < minDist) minDist = dist
  }
  return Math.round(Math.min(minDist, 1) * 100)
}

export function buildCorpus(items: Array<Record<string, unknown>>, type: string): void {
  for (const item of items) {
    const text = extractText(item, type)
    corpus.push({ id: String(item['id'] ?? ''), vec: embed(text), type })
  }
}

export function clearCorpus(): void {
  corpus.length = 0
}

// ── Pre-load corpus from existing disk data ───────────────────────────────────

function safeReadJSON<T>(path: string): T[] {
  if (!existsSync(path)) return []
  try { return JSON.parse(readFileSync(path, 'utf8')) as T[] } catch { return [] }
}

/**
 * Pre-populate the in-memory corpus with all existing content from DATA_DIR.
 * Call this once at pipeline startup to prevent regenerating near-duplicate content.
 */
export function loadCorpusFromDisk(dataDir?: string): void {
  const dir = dataDir ?? process.env.DATA_DIR ?? join(process.cwd(), 'data')

  let questionCount = 0
  let otherCount = 0

  // Questions: scan each channel file
  const questionsDir = join(dir, 'questions')
  if (existsSync(questionsDir)) {
    for (const file of readdirSync(questionsDir)) {
      if (!file.endsWith('.json') || file === 'all.json' || file === 'due.json') continue
      const items = safeReadJSON<Record<string, unknown>>(join(questionsDir, file))
      buildCorpus(items, 'question')
      questionCount += items.length
    }
  }

  // Flashcards
  const flashcards = safeReadJSON<Record<string, unknown>>(join(dir, 'flashcards', 'all.json'))
  buildCorpus(flashcards, 'flashcard')
  otherCount += flashcards.length

  // Blog posts
  const posts = safeReadJSON<Record<string, unknown>>(join(dir, 'blog', 'posts.json'))
  buildCorpus(posts, 'blog_post')
  otherCount += posts.length

  // Coding challenges
  const challenges = safeReadJSON<Record<string, unknown>>(join(dir, 'coding-challenges.json'))
  buildCorpus(challenges, 'coding_challenge')
  otherCount += challenges.length

  console.log(`[corpus] Pre-loaded ${questionCount} questions + ${otherCount} other items from disk`)
}
