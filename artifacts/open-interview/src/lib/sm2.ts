export const QUALITY = { again: 0, hard: 2, good: 4, easy: 5 }
export type Rating = 'again' | 'hard' | 'good' | 'easy'
export type ReviewCard = { interval: number; repetitions: number; easeFactor: number; dueDate: string; lastReview: string }

export function calculateNextReview(card: ReviewCard | undefined, rating: Rating): ReviewCard {
  const q = QUALITY[rating]
  let { interval = 1, repetitions = 0, easeFactor = 2.5 } = card ?? {}
  if (q < 3) { interval = 1; repetitions = 0 }
  else {
    interval = repetitions === 0 ? 1 : repetitions === 1 ? 6 : Math.round(interval * easeFactor)
    repetitions++
  }
  easeFactor = Math.max(1.3, easeFactor + 0.1 - (5 - q) * (0.08 + (5 - q) * 0.02))
  const due = new Date(); due.setDate(due.getDate() + interval)
  return { interval, repetitions, easeFactor, dueDate: due.toISOString().split('T')[0], lastReview: new Date().toISOString().split('T')[0] }
}