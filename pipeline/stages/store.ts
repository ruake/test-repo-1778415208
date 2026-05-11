import { readFileSync, writeFileSync, mkdirSync, existsSync, renameSync, unlinkSync, copyFileSync } from 'fs'
import { join, dirname } from 'path'
import { tmpdir } from 'os'
import { appendQualityRecord } from '../quality/history.js'

const DATA_DIR = process.env.DATA_DIR ?? join(process.cwd(), 'data')
const MANIFEST_PATH = join(DATA_DIR, 'pipeline-manifest.json')

function readJSON<T = unknown>(path: string): T[] {
  if (!existsSync(path)) return []
  try { return JSON.parse(readFileSync(path, 'utf8')) as T[] } catch { return [] }
}

let pendingTmpFiles: string[] = []

function atomicWriteJSON(path: string, data: unknown) {
  mkdirSync(dirname(path), { recursive: true })
  const tmpPath = join(tmpdir(), `pipeline-${Date.now()}-${Math.random().toString(36).slice(2)}.json`)
  pendingTmpFiles.push(tmpPath)
  writeFileSync(tmpPath, JSON.stringify(data, null, 2))
  try {
    renameSync(tmpPath, path)
  } catch (err: any) {
    if (err.code === 'EXDEV') {
      copyFileSync(tmpPath, path)
      unlinkSync(tmpPath)
    } else {
      throw err
    }
  }
  pendingTmpFiles = pendingTmpFiles.filter(p => p !== tmpPath)
}

export function cleanupTmpFiles() {
  for (const p of pendingTmpFiles) {
    try { unlinkSync(p) } catch { /* ignore */ }
  }
  pendingTmpFiles = []
}

// ── Manifest cache (Set for O(1) dedup checks) ────────────────────────────────
let manifestCache: Set<string> | null = null
let manifestList: Array<{ id: unknown; type: string; promptHash: string; generatedAt: string; score: unknown }> = []

function loadManifest() {
  if (manifestCache) return
  manifestList = readJSON<{ id: unknown; type: string; promptHash: string; generatedAt: string; score: unknown }>(MANIFEST_PATH)
  manifestCache = new Set(manifestList.map(m => m.promptHash))
}

export async function isAlreadyRun(promptHash: string): Promise<boolean> {
  loadManifest()
  return manifestCache!.has(promptHash)
}

// ── Content storage ────────────────────────────────────────────────────────────
export async function storeContent(item: Record<string, unknown>, promptHash: string): Promise<void> {
  const type    = item['type']    as string
  const channel = item['channel'] as string | undefined
  const certId  = item['certId']  as string | undefined
  const slug    = item['slug']    as string | undefined

  let filePath: string

  switch (type) {
    case 'question':
      filePath = join(DATA_DIR, 'questions', `${channel ?? 'general'}.json`)
      break

    case 'flashcard':
      filePath = join(DATA_DIR, 'flashcards', 'all.json')
      break

    case 'blog_post':
      // Full post in slugs/<slug>.json; metadata index in posts.json
      if (slug) {
        atomicWriteJSON(join(DATA_DIR, 'blog', 'slugs', `${slug}.json`), item)
      }
      // Only store metadata (sans heavy body) in the posts index
      const { body: _body, ...postMeta } = item
      filePath = join(DATA_DIR, 'blog', 'posts.json')
      const existingPosts = readJSON<Record<string, unknown>>(filePath)
      // Replace if slug already exists, otherwise append
      const slugIdx = existingPosts.findIndex(p => p['slug'] === slug)
      if (slugIdx >= 0) existingPosts[slugIdx] = postMeta
      else existingPosts.push(postMeta)
      atomicWriteJSON(filePath, existingPosts)
      updateManifest(item, promptHash)
      return

    case 'certification':
      filePath = join(DATA_DIR, 'certifications', 'questions', `${certId ?? 'general'}.json`)
      break

    case 'coding_challenge':
      filePath = join(DATA_DIR, 'coding-challenges.json')
      break

    case 'learning_path':
      filePath = join(DATA_DIR, 'learning-paths.json')
      break

    default:
      filePath = join(DATA_DIR, `${type}.json`)
  }

  const existing = readJSON<Record<string, unknown>>(filePath)
  existing.push(item)
  atomicWriteJSON(filePath, existing)

  updateManifest(item, promptHash)

  if (typeof item['qualityScore'] === 'number') {
    appendQualityRecord({
      contentId: String(item['id'] ?? promptHash),
      contentType: type,
      channel: channel ?? 'general',
      promptHash,
      totalScore: item['qualityScore'] as number,
      dimensionScores: {
        structure: (item['_dimStructure'] as number) ?? 0,
        depth: (item['_dimDepth'] as number) ?? 0,
        accuracy: (item['_dimAccuracy'] as number) ?? 0,
        uniqueness: (item['_dimUniqueness'] as number) ?? 0,
        richness: (item['_dimRichness'] as number) ?? 0,
      },
      generatedAt: new Date().toISOString(),
      thresholdAtTime: (item['_thresholdAt'] as number) ?? 0,
    })
  }
}

function updateManifest(item: Record<string, unknown>, promptHash: string) {
  loadManifest()
  manifestList.push({
    id:          item['id'],
    type:        item['type'] as string,
    promptHash,
    generatedAt: new Date().toISOString(),
    score:       item['qualityScore'],
  })
  manifestCache!.add(promptHash)
  atomicWriteJSON(MANIFEST_PATH, manifestList)
}
