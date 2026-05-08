import { readFileSync, writeFileSync, mkdirSync, existsSync, renameSync, unlinkSync, copyFileSync } from 'fs'
import { join } from 'path'
import { tmpdir } from 'os'

const DATA_DIR = process.env.DATA_DIR ?? join(process.cwd(), 'data')
const MANIFEST_PATH = join(DATA_DIR, 'pipeline-manifest.json')

function readJSON(path: string): unknown[] {
  if (!existsSync(path)) return []
  try { return JSON.parse(readFileSync(path, 'utf8')) } catch { return [] }
}

function isTmpFile(path: string): boolean {
  return path.startsWith(tmpdir())
}

let pendingTmpFiles: string[] = []

function atomicWriteJSON(path: string, data: unknown) {
  const dir = path.split('/').slice(0, -1).join('/')
  if (dir) mkdirSync(dir, { recursive: true })

  const tmpPath = join(tmpdir(), `opencode-${Date.now()}-${Math.random().toString(36).slice(2)}.json`)
  pendingTmpFiles.push(tmpPath)
  writeFileSync(tmpPath, JSON.stringify(data, null, 2))
  
  try {
    renameSync(tmpPath, path)  // Fast path: same filesystem
  } catch (err: any) {
    if (err.code === 'EXDEV') {
      // Cross-device link: copy then delete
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

export async function isAlreadyRun(promptHash: string): Promise<boolean> {
  const manifest = readJSON(MANIFEST_PATH) as Array<{ promptHash: string }>
  return manifest.some(m => m.promptHash === promptHash)
}

export async function storeContent(item: Record<string, unknown>, promptHash: string): Promise<void> {
  const type = item.type as string
  const channel = item.channel as string | undefined
  const certId = item.certId as string | undefined
  const slug = item.slug as string | undefined

  let filePath: string
  switch (type) {
    case 'question':
      filePath = join(DATA_DIR, 'questions', `${channel ?? 'general'}.json`)
      break
    case 'flashcard':
      filePath = join(DATA_DIR, 'flashcards', 'all.json')
      break
    case 'blog_post':
      // Blog posts: metadata in posts.json, full content in slugs/{slug}.json
      if (slug) {
        const slugPath = join(DATA_DIR, 'blog', 'slugs', `${slug}.json`)
        atomicWriteJSON(slugPath, item)
      }
      filePath = join(DATA_DIR, 'blog', 'posts.json')
      break
    case 'certification':
      filePath = join(DATA_DIR, 'certifications', 'questions', `${certId ?? 'general'}.json`)
      break
    case 'coding_challenge':
      filePath = join(DATA_DIR, 'coding-challenges.json')
      break
    default:
      filePath = join(DATA_DIR, `${type}.json`)
  }

  // Group questions by channel - append to existing file
  const existing = readJSON(filePath) as Record<string, unknown>[]
  existing.push(item)
  atomicWriteJSON(filePath, existing)

  // Update pipeline-manifest.json for idempotency
  const manifest = readJSON(MANIFEST_PATH) as Array<{
    id: unknown; type: string; promptHash: string; generatedAt: string; score: unknown
  }>
  manifest.push({
    id: item.id,
    type,
    promptHash,
    generatedAt: new Date().toISOString(),
    score: item.qualityScore,
  })
  atomicWriteJSON(MANIFEST_PATH, manifest)
}
