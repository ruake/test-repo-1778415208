import { describe, it, expect, vi, beforeEach } from 'vitest'

// Mock all external dependencies
vi.mock('./stages/critique.js', () => ({
  CritiqueFailError: class CritiqueFailError extends Error {
    score: number
    issues: string[]
    constructor(issues: string[], score: number) {
      super(`Critique failed: ${issues.join('; ')}`)
      this.score = score
      this.issues = issues
    }
  },
}))
vi.mock('./stages/generate.js', () => ({
  callOpencode: vi.fn(),
  parseResponse: vi.fn(),
}))
vi.mock('./schema/content.js', () => ({
  getSchema: vi.fn(),
}))
vi.mock('./quality/scorer.js', () => ({
  scoreContent: vi.fn(),
  scoreContentDetailed: vi.fn(),
}))
vi.mock('./quality/thresholds.js', () => ({
  THRESHOLDS: { question: 60, blog_post: 60, certification: 60, flashcard: 60, coding_challenge: 60 },
  computeAdaptiveThreshold: vi.fn(),
}))
vi.mock('./quality/history.js', () => ({
  getAllRecords: vi.fn(),
  getRecentRecords: vi.fn(),
}))
vi.mock('./reports/generate.js', () => ({
  generateQualityReport: vi.fn(),
}))
vi.mock('fs', () => ({
  existsSync: vi.fn(() => false),
  readFileSync: vi.fn(),
  readdirSync: vi.fn(() => []),
  writeFileSync: vi.fn(),
  mkdirSync: vi.fn(),
}))
vi.mock('path', () => ({
  join: vi.fn((...args: string[]) => args.join('/')),
}))
vi.mock('./quality/duplicate.js', () => ({
  isDuplicate: vi.fn(),
  loadCorpusFromDisk: vi.fn(),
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
import { scoreContentDetailed } from './quality/scorer.js'
import { isDuplicate } from './quality/duplicate.js'
import { storeContent, isAlreadyRun } from './stages/store.js'
import { enrich } from './stages/enrich.js'
import { computeAdaptiveThreshold } from './quality/thresholds.js'
import { getAllRecords, getRecentRecords } from './quality/history.js'
import { generateQualityReport } from './reports/generate.js'

const mockCallOpencode = callOpencode as ReturnType<typeof vi.fn>
const mockParseResponse = parseResponse as ReturnType<typeof vi.fn>
const mockGetSchema = getSchema as ReturnType<typeof vi.fn>
const mockScoreContentDetailed = scoreContentDetailed as ReturnType<typeof vi.fn>
const mockIsDuplicate = isDuplicate as ReturnType<typeof vi.fn>
const mockStoreContent = storeContent as ReturnType<typeof vi.fn>
const mockIsAlreadyRun = isAlreadyRun as ReturnType<typeof vi.fn>
const mockEnrich = enrich as ReturnType<typeof vi.fn>
const mockComputeAdaptiveThreshold = computeAdaptiveThreshold as ReturnType<typeof vi.fn>
const mockGetRecentRecords = getRecentRecords as ReturnType<typeof vi.fn>
const mockGetAllRecords = getAllRecords as ReturnType<typeof vi.fn>
const mockGenerateQualityReport = generateQualityReport as ReturnType<typeof vi.fn>

const validParsedData = { id: 'q1', type: 'question', question: 'What is CAP?', channel: 'system-design' }

function setupHappyPath() {
  mockIsAlreadyRun.mockResolvedValue(false)
  mockCallOpencode.mockResolvedValue('{"id":"q1"}')
  mockParseResponse.mockReturnValue(validParsedData)
  mockGetSchema.mockReturnValue({ safeParse: vi.fn(() => ({ success: true, data: validParsedData })) })
  mockIsDuplicate.mockReturnValue(false)
  mockScoreContentDetailed.mockReturnValue({ total: 80, dimensions: { structure: 80, depth: 80, accuracy: 80, uniqueness: 80, richness: 80 } })
  mockGetRecentRecords.mockReturnValue([])
  mockComputeAdaptiveThreshold.mockReturnValue(75)
  mockEnrich.mockImplementation((data: Record<string, unknown>) => Promise.resolve({ ...validParsedData, ...data }))
  mockStoreContent.mockResolvedValue(undefined)
  mockGetAllRecords.mockReturnValue([])
  mockGenerateQualityReport.mockReturnValue({ runId: 'test', byType: {} })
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
      expect(mockCallOpencode).toHaveBeenCalledWith('custom prompt', 'opencode/big-pickle')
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
      mockScoreContentDetailed.mockReturnValue({ total: 30, dimensions: { structure: 30, depth: 30, accuracy: 30, uniqueness: 30, richness: 30 } })
      mockGetRecentRecords.mockReturnValue([])
      mockComputeAdaptiveThreshold.mockReturnValue(75)
      const stats = await runPipeline({ type: 'question', count: 1 })
      expect(stats.failed).toBe(1)
      expect(mockStoreContent).not.toHaveBeenCalled()
      expect(mockScoreContentDetailed).toHaveBeenCalled()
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
      mockScoreContentDetailed.mockReturnValue({ total: 80, dimensions: { structure: 80, depth: 80, accuracy: 80, uniqueness: 80, richness: 80 } })
      mockGetRecentRecords.mockReturnValue([])
      mockComputeAdaptiveThreshold.mockReturnValue(75)
      mockEnrich.mockImplementation((data: Record<string, unknown>) => Promise.resolve({ ...validParsedData, ...data }))
      mockStoreContent.mockResolvedValue(undefined)
      mockGetAllRecords.mockReturnValue([])
      mockGenerateQualityReport.mockReturnValue({ runId: 'test', byType: {} })

      const stats = await runPipeline({ type: 'question', count: 3 })
      expect(stats.generated).toBe(2)
      expect(stats.stored).toBe(2)
      expect(stats.failed).toBe(1)
    })
  })
})
