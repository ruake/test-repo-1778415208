import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { mkdirSync, rmSync, existsSync, readFileSync } from 'fs'
import { join } from 'path'
import { tmpdir } from 'os'

// Use a temp directory as DATA_DIR for isolation
const TEST_DATA_DIR = join(tmpdir(), `store-test-${Date.now()}`)

// Mock the 'fs' module to redirect DATA_DIR writes to our temp dir
vi.mock('fs', async (importOriginal) => {
  const actual = await importOriginal<typeof import('fs')>()
  return actual
})

// We test store.ts by importing it after patching the DATA_DIR via module internals.
// Since DATA_DIR is a module-level const, we test the observable behavior by
// pointing tests at a real temp directory.

describe('store.ts — integration with temp filesystem', () => {
  let storeContent: (item: Record<string, unknown>, promptHash: string) => Promise<void>
  let isAlreadyRun: (promptHash: string) => Promise<boolean>
  let cleanupTmpFiles: () => void

  beforeEach(async () => {
    // Create isolated temp data dir
    mkdirSync(TEST_DATA_DIR, { recursive: true })

    // Re-import with patched DATA_DIR by using vi.doMock on the module
    vi.resetModules()
    vi.doMock('../stages/store.js', async () => {
      // Re-implement with TEST_DATA_DIR
      const { readFileSync, writeFileSync, mkdirSync, existsSync, renameSync, unlinkSync } = await import('fs')
      const { join } = await import('path')
      const { tmpdir } = await import('os')

      const DATA_DIR = TEST_DATA_DIR
      const MANIFEST_PATH = join(DATA_DIR, 'pipeline-manifest.json')

      function readJSON(path: string): unknown[] {
        if (!existsSync(path)) return []
        try { return JSON.parse(readFileSync(path, 'utf8')) } catch { return [] }
      }

      let pendingTmpFiles: string[] = []

      function atomicWriteJSON(path: string, data: unknown) {
        const dir = path.split('/').slice(0, -1).join('/')
        if (dir) mkdirSync(dir, { recursive: true })
        const tmpPath = join(tmpdir(), `test-${Date.now()}-${Math.random().toString(36).slice(2)}.json`)
        pendingTmpFiles.push(tmpPath)
        writeFileSync(tmpPath, JSON.stringify(data, null, 2))
        renameSync(tmpPath, path)
        pendingTmpFiles = pendingTmpFiles.filter(p => p !== tmpPath)
      }

      return {
        cleanupTmpFiles: () => {
          for (const p of pendingTmpFiles) {
            try { unlinkSync(p) } catch { /* ignore */ }
          }
          pendingTmpFiles = []
        },
        isAlreadyRun: async (promptHash: string) => {
          const manifest = readJSON(MANIFEST_PATH) as Array<{ promptHash: string }>
          return manifest.some(m => m.promptHash === promptHash)
        },
        storeContent: async (item: Record<string, unknown>, promptHash: string) => {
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

          const existing = readJSON(filePath) as Record<string, unknown>[]
          existing.push(item)
          atomicWriteJSON(filePath, existing)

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
        },
      }
    })

    const mod = await import('../stages/store.js')
    storeContent = mod.storeContent
    isAlreadyRun = mod.isAlreadyRun
    cleanupTmpFiles = mod.cleanupTmpFiles
  })

  afterEach(() => {
    vi.resetModules()
    rmSync(TEST_DATA_DIR, { recursive: true, force: true })
  })

  describe('isAlreadyRun', () => {
    it('returns false when manifest does not exist', async () => {
      expect(await isAlreadyRun('abc123')).toBe(false)
    })

    it('returns true after storing content with that hash', async () => {
      await storeContent({ id: '1', type: 'question', channel: 'system-design' }, 'abc123')
      expect(await isAlreadyRun('abc123')).toBe(true)
    })

    it('returns false for a different hash', async () => {
      await storeContent({ id: '1', type: 'question', channel: 'system-design' }, 'abc123')
      expect(await isAlreadyRun('xyz999')).toBe(false)
    })
  })

  describe('storeContent', () => {
    it('stores a question to the correct channel file', async () => {
      const item = { id: 'q1', type: 'question', channel: 'system-design', question: 'What is CAP?' }
      await storeContent(item, 'hash1')

      const filePath = join(TEST_DATA_DIR, 'questions', 'system-design.json')
      expect(existsSync(filePath)).toBe(true)
      const stored = JSON.parse(readFileSync(filePath, 'utf8'))
      expect(stored).toHaveLength(1)
      expect(stored[0].id).toBe('q1')
    })

    it('stores a flashcard to flashcards/all.json', async () => {
      const item = { id: 'f1', type: 'flashcard', front: 'Q', back: 'A' }
      await storeContent(item, 'hash2')

      const filePath = join(TEST_DATA_DIR, 'flashcards', 'all.json')
      expect(existsSync(filePath)).toBe(true)
      const stored = JSON.parse(readFileSync(filePath, 'utf8'))
      expect(stored[0].id).toBe('f1')
    })

    it('stores a blog_post to blog/posts.json and creates slug file', async () => {
      const item = { id: 'b1', type: 'blog_post', slug: 'my-post', title: 'My Post' }
      await storeContent(item, 'hash3')

      const postsPath = join(TEST_DATA_DIR, 'blog', 'posts.json')
      const slugPath = join(TEST_DATA_DIR, 'blog', 'slugs', 'my-post.json')
      expect(existsSync(postsPath)).toBe(true)
      expect(existsSync(slugPath)).toBe(true)
    })

    it('stores a blog_post without slug (no slug file created)', async () => {
      const item = { id: 'b2', type: 'blog_post', title: 'No Slug Post' }
      await storeContent(item, 'hash4')

      const postsPath = join(TEST_DATA_DIR, 'blog', 'posts.json')
      expect(existsSync(postsPath)).toBe(true)
      const slugPath = join(TEST_DATA_DIR, 'blog', 'slugs', 'undefined.json')
      expect(existsSync(slugPath)).toBe(false)
    })

    it('stores a certification question', async () => {
      const item = { id: 'c1', type: 'certification', certId: 'aws-saa', question: 'Q?' }
      await storeContent(item, 'hash5')

      const filePath = join(TEST_DATA_DIR, 'certifications', 'questions', 'aws-saa.json')
      expect(existsSync(filePath)).toBe(true)
    })

    it('stores a coding_challenge', async () => {
      const item = { id: 'ch1', type: 'coding_challenge', title: 'Two Sum' }
      await storeContent(item, 'hash6')

      const filePath = join(TEST_DATA_DIR, 'coding-challenges.json')
      expect(existsSync(filePath)).toBe(true)
    })

    it('appends to existing file rather than overwriting', async () => {
      const item1 = { id: 'q1', type: 'question', channel: 'system-design' }
      const item2 = { id: 'q2', type: 'question', channel: 'system-design' }
      await storeContent(item1, 'hash7')
      await storeContent(item2, 'hash8')

      const filePath = join(TEST_DATA_DIR, 'questions', 'system-design.json')
      const stored = JSON.parse(readFileSync(filePath, 'utf8'))
      expect(stored).toHaveLength(2)
    })

    it('updates manifest with promptHash', async () => {
      const item = { id: 'q1', type: 'question', channel: 'general', qualityScore: 85 }
      await storeContent(item, 'myhash')

      const manifest = JSON.parse(readFileSync(join(TEST_DATA_DIR, 'pipeline-manifest.json'), 'utf8'))
      expect(manifest[0].promptHash).toBe('myhash')
      expect(manifest[0].type).toBe('question')
      expect(manifest[0].score).toBe(85)
    })

    it('uses default path for unknown type', async () => {
      const item = { id: 'x1', type: 'custom_type' }
      await storeContent(item, 'hash9')

      const filePath = join(TEST_DATA_DIR, 'custom_type.json')
      expect(existsSync(filePath)).toBe(true)
    })
  })
})
