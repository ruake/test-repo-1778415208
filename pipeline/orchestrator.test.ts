import { describe, it, expect, vi, beforeEach } from 'vitest'

// Mock all external dependencies
vi.mock('./stages/generate.js', () => ({
  callOpencode: vi.fn(),
  parseResponse: vi.fn(),
}))
vi.mock('./schema/content.js', () => ({
  getSchema: vi.fn(),
}))
vi.mock('./quality/scorer.js', () => ({
  scoreContent: vi.fn(),
}))
vi.mock('./quality/thresholds.js', () => ({
  THRESHOLDS: { question: 60, blog_post: 60, certification: 60, flashcard: 60, coding_challenge: 60 },
}))
vi.mock('./quality/duplicate.js', () => ({
  isDuplicate: vi.fn(),
}))
vi.mock('./stages/store.js', () => ({
  storeContent: vi.fn(),
  isAlreadyRun: vi.fn(),
}))
vi.mock('./stages/enrich.js', () => ({
  enrich: vi.fn(),
}))
vi.mock('./prompts/question.js', () => ({ buildQuestionPrompt: vi.fn(() => 'question prompt') }))
vi.mock('./prompts/blog-post.js', () => ({ buildBlogPrompt: vi.fn(() => 'blog prompt') }))
vi.mock('./prompts/certification.js', () => ({ buildCertPrompt: vi.fn(() => 'cert prompt') }))
vi.mock('./prompts/flashcard.js', () => ({ buildFlashcardPrompt: vi.fn(() => 'flashcard prompt') }))
vi.mock('./prompts/coding-challenge.js', () => ({ buildChallengePrompt: vi.fn(() => 'challenge prompt') }))

import { runPipeline } from './orchestrator.js'
import { callOpencode, parseResponse } from './stages/generate.js'
import { getSchema } from './schema/content.js'
import { scoreContent } from './quality/scorer.js'
import { isDuplicate } from './quality/duplicate.js'
import { storeContent, isAlreadyRun } from './stages/store.js'
import { enrich } from './stages/enrich.js'

const mockCallOpencode = callOpencode as ReturnType<typeof vi.fn>
const mockParseResponse = parseResponse as ReturnType<typeof vi.fn>
const mockGetSchema = getSchema as ReturnType<typeof vi.fn>
const mockScoreContent = scoreContent as ReturnType<typeof vi.fn>
const mockIsDuplicate = isDuplicate as ReturnType<typeof vi.fn>
const mockStoreContent = storeContent as ReturnType<typeof vi.fn>
const mockIsAlreadyRun = isAlreadyRun as ReturnType<typeof vi.fn>
const mockEnrich = enrich as ReturnType<typeof vi.fn>

const validParsedData = { id: 'q1', type: 'question', question: 'What is CAP?', channel: 'system-design' }

function setupHappyPath() {
  mockIsAlreadyRun.mockResolvedValue(false)
  mockCallOpencode.mockResolvedValue('{"id":"q1"}')
  mockParseResponse.mockReturnValue(validParsedData)
  mockGetSchema.mockReturnValue({ safeParse: vi.fn(() => ({ success: true, data: validParsedData })) })
  mockIsDuplicate.mockReturnValue(false)
  mockScoreContent.mockReturnValue(80)
  mockEnrich.mockResolvedValue({ ...validParsedData, qualityScore: 80 })
  mockStoreContent.mockResolvedValue(undefined)
}

beforeEach(() => {
  vi.clearAllMocks()
})

describe('runPipeline', () => {
  describe('happy path', () => {
    it('generates, enriches, and stores content', async () => {
      setupHappyPath()
      const stats = await runPipeline({ type: 'question', count: 1, channel: 'system-design' })
      expect(stats.generated).toBe(1)
      expect(stats.stored).toBe(1)
      expect(stats.failed).toBe(0)
      expect(stats.skipped).toBe(0)
      expect(mockStoreContent).toHaveBeenCalledOnce()
    })

    it('runs multiple items in parallel', async () => {
      setupHappyPath()
      const stats = await runPipeline({ type: 'question', count: 3, channel: 'system-design', _prompt: 'test prompt' })
      expect(stats.generated).toBe(3)
      expect(stats.stored).toBe(3)
    })

    it('uses _prompt override when provided', async () => {
      setupHappyPath()
      await runPipeline({ type: 'question', count: 1, _prompt: 'custom prompt' })
      expect(mockCallOpencode).toHaveBeenCalledWith('custom prompt')
    })

    it('does not call storeContent in dryRun mode', async () => {
      setupHappyPath()
      const stats = await runPipeline({ type: 'question', count: 1, dryRun: true })
      expect(mockStoreContent).not.toHaveBeenCalled()
      expect(stats.stored).toBe(1) // still counts as stored in dry run
    })
  })

  describe('skipping', () => {
    it('skips when isAlreadyRun returns true', async () => {
      mockIsAlreadyRun.mockResolvedValue(true)
      const stats = await runPipeline({ type: 'question', count: 1 })
      expect(stats.skipped).toBe(1)
      expect(stats.generated).toBe(0)
      expect(mockCallOpencode).not.toHaveBeenCalled()
    })

    it('skips when isDuplicate returns true', async () => {
      mockIsAlreadyRun.mockResolvedValue(false)
      mockCallOpencode.mockResolvedValue('raw')
      mockParseResponse.mockReturnValue(validParsedData)
      mockGetSchema.mockReturnValue({ safeParse: vi.fn(() => ({ success: true, data: validParsedData })) })
      mockIsDuplicate.mockReturnValue(true)
      const stats = await runPipeline({ type: 'question', count: 1 })
      expect(stats.skipped).toBe(1)
      expect(mockStoreContent).not.toHaveBeenCalled()
    })
  })

  describe('failure cases', () => {
    it('counts failure when parseResponse returns null', async () => {
      mockIsAlreadyRun.mockResolvedValue(false)
      mockCallOpencode.mockResolvedValue('not json')
      mockParseResponse.mockReturnValue(null)
      const stats = await runPipeline({ type: 'question', count: 1 })
      expect(stats.failed).toBe(1)
      expect(stats.generated).toBe(0)
    })

    it('counts failure when schema validation fails', async () => {
      mockIsAlreadyRun.mockResolvedValue(false)
      mockCallOpencode.mockResolvedValue('raw')
      mockParseResponse.mockReturnValue({ bad: 'data' })
      mockGetSchema.mockReturnValue({
        safeParse: vi.fn(() => ({ success: false, error: { issues: [{ message: 'required' }] } })),
      })
      const stats = await runPipeline({ type: 'question', count: 1 })
      expect(stats.failed).toBe(1)
    })

    it('counts failure when score is below threshold', async () => {
      mockIsAlreadyRun.mockResolvedValue(false)
      mockCallOpencode.mockResolvedValue('raw')
      mockParseResponse.mockReturnValue(validParsedData)
      mockGetSchema.mockReturnValue({ safeParse: vi.fn(() => ({ success: true, data: validParsedData })) })
      mockIsDuplicate.mockReturnValue(false)
      mockScoreContent.mockReturnValue(30) // below threshold of 60
      const stats = await runPipeline({ type: 'question', count: 1 })
      expect(stats.failed).toBe(1)
      expect(mockStoreContent).not.toHaveBeenCalled()
    })

    it('counts failure when callOpencode throws', async () => {
      mockIsAlreadyRun.mockResolvedValue(false)
      mockCallOpencode.mockRejectedValue(new Error('LLM unavailable'))
      const stats = await runPipeline({ type: 'question', count: 1 })
      expect(stats.failed).toBe(1)
    })

    it('counts failure for unknown type', async () => {
      mockIsAlreadyRun.mockResolvedValue(false)
      const stats = await runPipeline({ type: 'unknown_type', count: 1 })
      expect(stats.failed).toBe(1)
    })
  })

  describe('content types', () => {
    const types = [
      { type: 'question', channel: 'system-design' },
      { type: 'blog_post', channel: 'system-design' },
      { type: 'certification', certId: 'aws-saa', domain: 'Compute' },
      { type: 'flashcard', channel: 'system-design' },
      { type: 'coding_challenge', channel: 'Arrays & Hashing' },
    ]

    for (const opts of types) {
      it(`handles type: ${opts.type}`, async () => {
        setupHappyPath()
        const stats = await runPipeline({ ...opts, count: 1 })
        expect(stats.generated).toBe(1)
      })
    }
  })

  describe('stats aggregation', () => {
    it('correctly aggregates mixed results', async () => {
      let callCount = 0
      mockIsAlreadyRun.mockResolvedValue(false)
      mockCallOpencode.mockImplementation(() => {
        callCount++
        if (callCount === 2) return Promise.reject(new Error('fail'))
        return Promise.resolve('raw')
      })
      mockParseResponse.mockReturnValue(validParsedData)
      mockGetSchema.mockReturnValue({ safeParse: vi.fn(() => ({ success: true, data: validParsedData })) })
      mockIsDuplicate.mockReturnValue(false)
      mockScoreContent.mockReturnValue(80)
      mockEnrich.mockResolvedValue({ ...validParsedData, qualityScore: 80 })
      mockStoreContent.mockResolvedValue(undefined)

      const stats = await runPipeline({ type: 'question', count: 3 })
      expect(stats.generated).toBe(2)
      expect(stats.stored).toBe(2)
      expect(stats.failed).toBe(1)
    })
  })
})
