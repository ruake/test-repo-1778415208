import { describe, it, expect } from 'vitest'
import { calculateNextReview, buildSRSQueue, ReviewCard } from './sm2'

const baseCard: ReviewCard = {
  questionId: 'q1',
  interval: 6,
  repetitions: 2,
  easeFactor: 2.5,
  dueDate: '2024-01-01',
  lastReview: '2023-12-26',
}

describe('calculateNextReview', () => {
  it("'again' resets interval to 1", () => {
    const result = calculateNextReview(baseCard, 'again')
    expect(result.interval).toBe(1)
  })

  it("'again' resets repetitions to 0", () => {
    const result = calculateNextReview(baseCard, 'again')
    expect(result.repetitions).toBe(0)
  })

  it("'easy' increases interval beyond current", () => {
    const result = calculateNextReview(baseCard, 'easy')
    expect(result.interval).toBeGreaterThan(baseCard.interval)
  })

  it("'good' increases interval", () => {
    const result = calculateNextReview(baseCard, 'good')
    expect(result.interval).toBeGreaterThan(baseCard.interval)
  })

  it("'hard' resets interval to 1 (quality < 3)", () => {
    const result = calculateNextReview(baseCard, 'hard')
    expect(result.interval).toBe(1)
  })

  it('easeFactor stays >= 1.3 after repeated again ratings', () => {
    let card: ReviewCard | undefined = baseCard
    for (let i = 0; i < 10; i++) {
      card = calculateNextReview(card, 'again')
    }
    expect(card.easeFactor).toBeGreaterThanOrEqual(1.3)
  })

  it('works with undefined card (new card)', () => {
    const result = calculateNextReview(undefined, 'good')
    expect(result.interval).toBe(1)
    expect(result.repetitions).toBe(1)
  })

  it('second good review gives interval 6', () => {
    const firstReview = calculateNextReview(undefined, 'good')
    const secondReview = calculateNextReview(firstReview, 'good')
    expect(secondReview.interval).toBe(6)
  })

  it('sets dueDate and lastReview to today or future', () => {
    const today = new Date().toISOString().slice(0, 10)
    const result = calculateNextReview(baseCard, 'easy')
    expect(result.lastReview).toBe(today)
    expect(result.dueDate >= today).toBe(true)
  })
})

describe('buildSRSQueue', () => {
  const today = new Date().toISOString().slice(0, 10)
  const yesterday = new Date(Date.now() - 86400000).toISOString().slice(0, 10)
  const tomorrow = new Date(Date.now() + 86400000).toISOString().slice(0, 10)

  it('due cards come before new cards', () => {
    const cards: Record<string, ReviewCard> = {
      q1: { questionId: 'q1', interval: 1, repetitions: 1, easeFactor: 2.5, dueDate: yesterday, lastReview: yesterday },
    }
    const result = buildSRSQueue(['q1', 'q2', 'q3'], cards)
    expect(result.indexOf('q1')).toBeLessThan(result.indexOf('q2'))
  })

  it('new cards (not in cards map) are appended after due cards', () => {
    const cards: Record<string, ReviewCard> = {
      q1: { questionId: 'q1', interval: 1, repetitions: 1, easeFactor: 2.5, dueDate: today, lastReview: yesterday },
    }
    const result = buildSRSQueue(['q1', 'q2'], cards)
    expect(result).toEqual(['q1', 'q2'])
  })

  it('future cards are excluded', () => {
    const cards: Record<string, ReviewCard> = {
      q1: { questionId: 'q1', interval: 5, repetitions: 2, easeFactor: 2.5, dueDate: tomorrow, lastReview: today },
    }
    const result = buildSRSQueue(['q1', 'q2'], cards)
    expect(result).not.toContain('q1')
    expect(result).toContain('q2')
  })

  it('respects maxNew limit', () => {
    const cards: Record<string, ReviewCard> = {}
    const allIds = ['a', 'b', 'c', 'd', 'e']
    const result = buildSRSQueue(allIds, cards, 2)
    expect(result.length).toBe(2)
  })
})
