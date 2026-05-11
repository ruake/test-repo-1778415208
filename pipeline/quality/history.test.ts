import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import { appendQualityRecord, getRecentRecords, getAllRecords, clearQualityHistory, type QualityRecord } from './history.js'
import { unlinkSync } from 'fs'

const TEST_PATH = '/tmp/test-quality-history.json'

beforeEach(() => {
  clearQualityHistory(TEST_PATH)
})

afterEach(() => {
  try { unlinkSync(TEST_PATH) } catch {}
})

describe('appendQualityRecord', () => {
  it('appends a record and can read it back', () => {
    const record: QualityRecord = {
      contentId: 'test-1',
      contentType: 'question',
      channel: 'system-design',
      promptHash: 'abc123',
      totalScore: 85,
      dimensionScores: { structure: 90, depth: 80, accuracy: 100, uniqueness: 85, richness: 70 },
      generatedAt: '2026-05-11T00:00:00.000Z',
      thresholdAtTime: 75,
    }
    appendQualityRecord(record, TEST_PATH)
    const records = getRecentRecords('question', 10, TEST_PATH)
    expect(records).toHaveLength(1)
    expect(records[0].totalScore).toBe(85)
    expect(records[0].dimensionScores.depth).toBe(80)
  })

  it('stores multiple records and returns them in order', () => {
    appendQualityRecord({ contentId: 'a', contentType: 'question', channel: 'sys', promptHash: 'h1', totalScore: 70, dimensionScores: { structure: 70, depth: 70, accuracy: 70, uniqueness: 70, richness: 70 }, generatedAt: '2026-05-10T00:00:00.000Z', thresholdAtTime: 70 }, TEST_PATH)
    appendQualityRecord({ contentId: 'b', contentType: 'question', channel: 'sys', promptHash: 'h2', totalScore: 90, dimensionScores: { structure: 90, depth: 90, accuracy: 90, uniqueness: 90, richness: 90 }, generatedAt: '2026-05-11T00:00:00.000Z', thresholdAtTime: 70 }, TEST_PATH)
    const records = getRecentRecords('question', 10, TEST_PATH)
    expect(records).toHaveLength(2)
    expect(records[0].totalScore).toBe(70)
    expect(records[1].totalScore).toBe(90)
  })

  it('filters by contentType', () => {
    appendQualityRecord({ contentId: 'a', contentType: 'question', channel: 'sys', promptHash: 'h1', totalScore: 80, dimensionScores: { structure: 80, depth: 80, accuracy: 80, uniqueness: 80, richness: 80 }, generatedAt: '2026-05-11T00:00:00.000Z', thresholdAtTime: 70 }, TEST_PATH)
    appendQualityRecord({ contentId: 'b', contentType: 'blog_post', channel: 'sys', promptHash: 'h2', totalScore: 90, dimensionScores: { structure: 90, depth: 90, accuracy: 90, uniqueness: 90, richness: 90 }, generatedAt: '2026-05-11T00:00:00.000Z', thresholdAtTime: 70 }, TEST_PATH)
    expect(getRecentRecords('question', 10, TEST_PATH)).toHaveLength(1)
    expect(getRecentRecords('blog_post', 10, TEST_PATH)).toHaveLength(1)
    expect(getRecentRecords('flashcard', 10, TEST_PATH)).toHaveLength(0)
  })

  it('respects the limit parameter', () => {
    for (let i = 0; i < 20; i++) {
      appendQualityRecord({ contentId: `t-${i}`, contentType: 'question', channel: 'sys', promptHash: `h${i}`, totalScore: 80, dimensionScores: { structure: 80, depth: 80, accuracy: 80, uniqueness: 80, richness: 80 }, generatedAt: `2026-05-${String(10 + i).padStart(2, '0')}T00:00:00.000Z`, thresholdAtTime: 70 }, TEST_PATH)
    }
    expect(getRecentRecords('question', 5, TEST_PATH)).toHaveLength(5)
    expect(getRecentRecords('question', 50, TEST_PATH)).toHaveLength(20)
  })
})

describe('getAllRecords', () => {
  it('returns all records across content types', () => {
    appendQualityRecord({ contentId: 'a', contentType: 'question', channel: 'sys', promptHash: 'h1', totalScore: 80, dimensionScores: { structure: 80, depth: 80, accuracy: 80, uniqueness: 80, richness: 80 }, generatedAt: '2026-05-11T00:00:00.000Z', thresholdAtTime: 70 }, TEST_PATH)
    appendQualityRecord({ contentId: 'b', contentType: 'blog_post', channel: 'sys', promptHash: 'h2', totalScore: 90, dimensionScores: { structure: 90, depth: 90, accuracy: 90, uniqueness: 90, richness: 90 }, generatedAt: '2026-05-11T00:00:00.000Z', thresholdAtTime: 70 }, TEST_PATH)
    const all = getAllRecords(TEST_PATH)
    expect(all).toHaveLength(2)
  })
})
