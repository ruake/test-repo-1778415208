import { describe, it, expect } from 'vitest'
import { computeAdaptiveThreshold, getChannelBoost } from './thresholds.js'
import type { QualityRecord } from './history.js'

function makeRecord(totalScore: number): QualityRecord {
  return {
    contentId: 't',
    contentType: 'question',
    channel: 'system-design',
    promptHash: 'h',
    totalScore,
    dimensionScores: { structure: 80, depth: 80, accuracy: 80, uniqueness: 80, richness: 80 },
    generatedAt: '2026-05-11T00:00:00.000Z',
    thresholdAtTime: 75,
  }
}

describe('computeAdaptiveThreshold', () => {
  it('returns static threshold when history is empty', () => {
    expect(computeAdaptiveThreshold('question', [])).toBe(75)
  })

  it('returns static threshold when history is too small', () => {
    expect(computeAdaptiveThreshold('question', [makeRecord(80)])).toBe(75)
    expect(computeAdaptiveThreshold('question', [makeRecord(80), makeRecord(70)])).toBe(75)
  })

  it('computes threshold from rolling window of 3+ records', () => {
    const records = [
      makeRecord(80), makeRecord(85), makeRecord(90), makeRecord(88), makeRecord(82),
    ]
    const t = computeAdaptiveThreshold('question', records)
    expect(t).toBeGreaterThanOrEqual(65)
    expect(t).toBeLessThanOrEqual(85)
  })

  it('does not go below floor', () => {
    const records = Array.from({ length: 10 }, () => makeRecord(40))
    expect(computeAdaptiveThreshold('question', records)).toBe(65)
  })

  it('handles blog_post with different floor', () => {
    expect(computeAdaptiveThreshold('blog_post', [])).toBe(80)
  })

  it('handles flashcard with different floor', () => {
    expect(computeAdaptiveThreshold('flashcard', [])).toBe(70)
  })
})

describe('getChannelBoost', () => {
  it('returns +5 for popular channels', () => {
    expect(getChannelBoost('system-design')).toBe(5)
    expect(getChannelBoost('algorithms')).toBe(5)
  })

  it('returns -5 for sparse channels', () => {
    expect(getChannelBoost('data-engineering')).toBe(-5)
    expect(getChannelBoost('security')).toBe(-5)
  })

  it('returns 0 for unknown channels', () => {
    expect(getChannelBoost('obscure-channel')).toBe(0)
  })
})
