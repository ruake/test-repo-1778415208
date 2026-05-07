export const QUALITY = { again: 0, hard: 3, good: 4, easy: 5 } as const
export type Rating = 'again' | 'hard' | 'good' | 'easy'

export interface ReviewCard {
  questionId:  string
  interval:    number
  repetitions: number
  easeFactor:  number
  dueDate:     string
  lastReview:  string
}

export function calculateNextReview(card: ReviewCard | undefined, rating: Rating): ReviewCard {
  const q = QUALITY[rating]
  let { interval = 1, repetitions = 0, easeFactor = 2.5 } = card ?? {}

  if (q < 3) {
    interval = 1
    repetitions = 0
  } else {
    interval = repetitions === 0 ? 1 : repetitions === 1 ? 6 : Math.round(interval * easeFactor)
    repetitions++
    easeFactor = Math.max(1.3, easeFactor + 0.1 - (5 - q) * (0.08 + (5 - q) * 0.02))
  }

  const due = new Date()
  due.setDate(due.getDate() + interval)

  return {
    questionId:  card?.questionId ?? '',
    interval,
    repetitions,
    easeFactor,
    dueDate:    due.toISOString().slice(0, 10),
    lastReview: new Date().toISOString().slice(0, 10),
  }
}

export function buildSRSQueue(allIds: string[], cards: Record<string, ReviewCard>, maxNew = 20): string[] {
  const today = new Date().toISOString().slice(0, 10)
  const due   = Object.values(cards)
    .filter(c => c.dueDate <= today)
    .sort((a, b) => a.dueDate.localeCompare(b.dueDate) || a.questionId.localeCompare(b.questionId))
    .map(c => c.questionId)
  const seen  = new Set(Object.keys(cards))
  const fresh = allIds.filter(id => !seen.has(id)).slice(0, maxNew)
  return [...due, ...fresh]
}
