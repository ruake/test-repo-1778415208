export const THRESHOLDS: Record<string, number> = {
  question:         75,
  flashcard:        70,
  blog_post:        72,
  certification:    80,
  coding_challenge: 78,
}

export function getThreshold(type: string): number {
  return THRESHOLDS[type] ?? 75
}
