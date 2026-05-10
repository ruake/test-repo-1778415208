import { describe, it, expect, vi, beforeEach } from 'vitest'

// Mock external dependencies before importing enrich
vi.mock('../db/client.js', () => ({
  db: {
    pool: {
      query: vi.fn(),
    },
  },
}))

vi.mock('../utils/http.js', () => ({
  fetchWithTimeout: vi.fn(),
}))

vi.mock('../utils/mermaid-validator.js', () => ({
  validateMermaidDiagram: vi.fn(),
}))

import { enrich } from './enrich.js'
import { db } from '../db/client.js'
import { fetchWithTimeout } from '../utils/http.js'
import { validateMermaidDiagram } from '../utils/mermaid-validator.js'

const mockDb = db as unknown as { pool: { query: ReturnType<typeof vi.fn> } }
const mockFetch = fetchWithTimeout as ReturnType<typeof vi.fn>
const mockValidate = validateMermaidDiagram as ReturnType<typeof vi.fn>

beforeEach(() => {
  vi.clearAllMocks()
})

describe('enrich', () => {
  describe('diagram validation', () => {
    it('keeps valid diagram unchanged', async () => {
      mockValidate.mockReturnValue({ valid: true })
      const item = { type: 'question', diagram: 'graph TD; A-->B' }
      const result = await enrich(item)
      expect(result.diagram).toBe('graph TD; A-->B')
      expect(result.diagramError).toBeUndefined()
    })

    it('nullifies invalid diagram and sets diagramError', async () => {
      mockValidate.mockReturnValue({ valid: false, error: 'Syntax error at line 1' })
      const item = { type: 'question', diagram: 'invalid mermaid' }
      const result = await enrich(item)
      expect(result.diagram).toBeNull()
      expect(result.diagramError).toBe('Syntax error at line 1')
    })

    it('nullifies diagram when validator throws', async () => {
      mockValidate.mockImplementation(() => { throw new Error('crash') })
      const item = { type: 'question', diagram: 'graph TD; A-->B' }
      const result = await enrich(item)
      expect(result.diagram).toBeNull()
    })

    it('skips diagram validation when no diagram field', async () => {
      const item = { type: 'question', id: '1' }
      const result = await enrich(item)
      expect(mockValidate).not.toHaveBeenCalled()
      expect(result.diagram).toBeUndefined()
    })
  })

  describe('related questions (vector similarity)', () => {
    it('populates relatedIds for question type', async () => {
      mockDb.pool.query.mockResolvedValue({ rows: [{ id: 'q2' }, { id: 'q3' }] })
      const item = { type: 'question', id: 'q1' }
      const result = await enrich(item)
      expect(result.relatedIds).toEqual(['q2', 'q3'])
    })

    it('sets relatedIds to empty array on DB error', async () => {
      mockDb.pool.query.mockRejectedValue(new Error('DB connection failed'))
      const item = { type: 'question', id: 'q1' }
      const result = await enrich(item)
      expect(result.relatedIds).toEqual([])
    })

    it('skips related query when no id', async () => {
      const item = { type: 'question' }
      const result = await enrich(item)
      expect(mockDb.pool.query).not.toHaveBeenCalled()
      expect(result.relatedIds).toBeUndefined()
    })

    it('skips related query for non-question types', async () => {
      const item = { type: 'blog_post', id: 'b1' }
      await enrich(item)
      expect(mockDb.pool.query).not.toHaveBeenCalled()
    })
  })

  describe('blog post source URL validation', () => {
    it('keeps reachable sources unchanged', async () => {
      mockFetch.mockResolvedValue({ ok: true })
      const item = {
        type: 'blog_post',
        sources: [{ url: 'https://example.com', title: 'Example' }],
      }
      const result = await enrich(item)
      expect(result.sources).toEqual([{ url: 'https://example.com', title: 'Example' }])
    })

    it('marks unreachable sources with reachable: false', async () => {
      mockFetch.mockResolvedValue({ ok: false })
      const item = {
        type: 'blog_post',
        sources: [{ url: 'https://dead.example.com', title: 'Dead' }],
      }
      const result = await enrich(item)
      const sources = result.sources as Array<{ url: string; title: string; reachable?: boolean }>
      expect(sources[0]!.reachable).toBe(false)
    })

    it('marks sources as unreachable when fetch throws', async () => {
      mockFetch.mockRejectedValue(new Error('Network error'))
      const item = {
        type: 'blog_post',
        sources: [{ url: 'https://timeout.example.com', title: 'Timeout' }],
      }
      const result = await enrich(item)
      const sources = result.sources as Array<{ url: string; title: string; reachable?: boolean }>
      expect(sources[0]!.reachable).toBe(false)
    })

    it('handles multiple sources with mixed reachability', async () => {
      mockFetch
        .mockResolvedValueOnce({ ok: true })
        .mockResolvedValueOnce({ ok: false })
      const item = {
        type: 'blog_post',
        sources: [
          { url: 'https://good.com', title: 'Good' },
          { url: 'https://bad.com', title: 'Bad' },
        ],
      }
      const result = await enrich(item)
      const sources = result.sources as Array<{ url: string; title: string; reachable?: boolean }>
      expect(sources[0]!).not.toHaveProperty('reachable')
      expect(sources[1]!.reachable).toBe(false)
    })

    it('skips source validation for non-blog_post types', async () => {
      const item = { type: 'question', id: 'q1', sources: [{ url: 'https://example.com', title: 'X' }] }
      mockDb.pool.query.mockResolvedValue({ rows: [] })
      await enrich(item)
      expect(mockFetch).not.toHaveBeenCalled()
    })

    it('skips source validation when no sources field', async () => {
      const item = { type: 'blog_post', id: 'b1' }
      await enrich(item)
      expect(mockFetch).not.toHaveBeenCalled()
    })
  })

  describe('passthrough', () => {
    it('returns all original fields unchanged', async () => {
      const item = { type: 'flashcard', id: 'f1', front: 'Q', back: 'A', qualityScore: 90 }
      const result = await enrich(item)
      expect(result.id).toBe('f1')
      expect(result.front).toBe('Q')
      expect(result.back).toBe('A')
      expect(result.qualityScore).toBe(90)
    })

    it('does not mutate the original item', async () => {
      const item = { type: 'flashcard', id: 'f1', front: 'Q', back: 'A' }
      const original = { ...item }
      await enrich(item)
      expect(item).toEqual(original)
    })
  })
})
