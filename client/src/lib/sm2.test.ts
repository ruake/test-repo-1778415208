import { describe, it, expect } from 'vitest'
import { calculateNextReview, buildSRSQueue, type ReviewCard } from './sm2'

describe('calculateNextReview', () => {
  const baseCard: ReviewCard = {
    questionId: 'q1',
    interval: 10,
    repetitions: 2,
    easeFactor: 2.5,
    dueDate: '2026-05-06',
    lastReview: '2026-05-01',
  }

  it('should reset interval and repetitions for "again" rating', () => {
    const result = calculateNextReview(baseCard, 'again')
    expect(result.interval).toBe(1)
    expect(result.repetitions).toBe(0)
  })

  it('should reset interval and repetitions for "hard" rating', () => {
    const result = calculateNextReview(baseCard, 'hard')
    expect(result.interval).toBe(1)
    expect(result.repetitions).toBe(0)
  })

  it('should increment interval and repetitions for "good" rating', () => {
    const result = calculateNextReview(baseCard, 'good')
    expect(result.repetitions).toBe(3)
    expect(result.interval).toBeGreaterThan(1)
  })

  it('should increment interval and repetitions for "easy" rating', () => {
    const result = calculateNextReview(baseCard, 'easy')
    expect(result.repetitions).toBe(3)
    expect(result.interval).toBeGreaterThan(1)
  })

  it('should handle first review (undefined card)', () => {
    const result = calculateNextReview(undefined, 'good')
    expect(result.questionId).toBe('')
    expect(result.repetitions).toBe(1)
    expect(result.interval).toBe(1)
  })

  it('should set interval to 1 for first repetition with good rating', () => {
    const card: ReviewCard = {
      questionId: 'q1',
      interval: 0,
      repetitions: 0,
      easeFactor: 2.5,
      dueDate: '2026-05-06',
      lastReview: '2026-05-01',
    }
    const result = calculateNextReview(card, 'good')
    expect(result.interval).toBe(1)
    expect(result.repetitions).toBe(1)
  })

  it('should set interval to 6 for second repetition with good rating', () => {
    const card: ReviewCard = {
      questionId: 'q1',
      interval: 1,
      repetitions: 1,
      easeFactor: 2.5,
      dueDate: '2026-05-06',
      lastReview: '2026-05-05',
    }
    const result = calculateNextReview(card, 'good')
    expect(result.interval).toBe(6)
    expect(result.repetitions).toBe(2)
  })

  it('should set due date in the future', () => {
    const result = calculateNextReview(baseCard, 'good')
    expect(result.dueDate).toBeTruthy()
    expect(new Date(result.dueDate) >= new Date()).toBe(true)
  })

  it('should never let ease factor go below 1.3', () => {
    const lowEaseCard: ReviewCard = {
      questionId: 'q1',
      interval: 1,
      repetitions: 1,
      easeFactor: 1.3,
      dueDate: '2026-05-06',
      lastReview: '2026-05-05',
    }
    const result = calculateNextReview(lowEaseCard, 'again')
    expect(result.easeFactor).toBeGreaterThanOrEqual(1.3)
  })

  it('should decrease ease factor for "again" rating', () => {
    const result = calculateNextReview(baseCard, 'again')
    expect(result.easeFactor).toBeLessThan(baseCard.easeFactor)
  })

  it('should increase ease factor for "easy" rating', () => {
    const result = calculateNextReview(baseCard, 'easy')
    expect(result.easeFactor).toBeGreaterThan(baseCard.easeFactor)
  })
})

describe('buildSRSQueue', () => {
  const today = new Date().toISOString().split('T')[0] ?? ''
  const yesterday = new Date()
  yesterday.setDate(yesterday.getDate() - 1)
  const yesterdayStr = yesterday.toISOString().split('T')[0] ?? ''

  const cards: Record<string, ReviewCard> = {
    'due1': { questionId: 'due1', interval: 1, repetitions: 1, easeFactor: 2.5, dueDate: yesterdayStr, lastReview: yesterdayStr },
    'due2': { questionId: 'due2', interval: 2, repetitions: 1, easeFactor: 2.5, dueDate: today, lastReview: yesterdayStr },
    'future': { questionId: 'future', interval: 10, repetitions: 2, easeFactor: 2.5, dueDate: '2026-06-01', lastReview: '2026-05-01' },
  }

  it('should return due cards first, then new cards', () => {
    const allIds = ['due1', 'due2', 'future', 'new1', 'new2', 'new3']
    const queue = buildSRSQueue(allIds, cards, 2)
    expect(queue[0]).toBe('due1')
    expect(queue[1]).toBe('due2')
    expect(queue).toContain('new1')
    expect(queue).toContain('new2')
    expect(queue).not.toContain('future')
  })

  it('should limit new cards to maxNew parameter', () => {
    const allIds = ['due1', 'new1', 'new2', 'new3', 'new4', 'new5']
    const queue = buildSRSQueue(allIds, cards, 2)
    const newCards = queue.filter(id => !cards[id])
    expect(newCards.length).toBe(2)
  })

  it('should include all due cards even if more than maxNew', () => {
    const allIds = ['due1', 'due2', 'new1']
    const queue = buildSRSQueue(allIds, cards, 0)
    expect(queue).toContain('due1')
    expect(queue).toContain('due2')
    expect(queue).not.toContain('new1')
  })

  it('should sort due cards by due date', () => {
    const allIds = ['due1', 'due2']
    const queue = buildSRSQueue(allIds, cards, 10)
    expect(queue[0]).toBe('due1')
    expect(queue[1]).toBe('due2')
  })

  it('should return due cards even when allIds is empty', () => {
    const queue = buildSRSQueue([], cards, 10)
    expect(queue).toEqual(['due1', 'due2'])
  })

  it('should handle empty cards', () => {
    const allIds = ['new1', 'new2', 'new3']
    const queue = buildSRSQueue(allIds, {}, 2)
    expect(queue).toEqual(['new1', 'new2'])
  })
})
