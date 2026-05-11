import type { QualityRecord } from './history.js'

export const THRESHOLDS: Record<string, number> = {
  question:         75,
  flashcard:        70,
  blog_post:        80,
  certification:    80,
  coding_challenge: 78,
}

const FLOORS: Record<string, number> = {
  question:         65,
  flashcard:        60,
  blog_post:        70,
  certification:    70,
  coding_challenge: 68,
}

const ADAPTIVE_STDDEV_MULTIPLIER = 1.5

const POPULAR_CHANNELS = new Set([
  'system-design', 'algorithms', 'behavioral', 'frontend', 'backend',
  'devops', 'python', 'kubernetes', 'aws', 'database',
])

const SPARSE_CHANNELS = new Set([
  'data-engineering', 'security', 'networking', 'ml-ai', 'docker',
])

export function getThreshold(type: string): number {
  return THRESHOLDS[type] ?? 75
}

export function getChannelBoost(channel: string): number {
  if (POPULAR_CHANNELS.has(channel)) return 5
  if (SPARSE_CHANNELS.has(channel)) return -5
  return 0
}

function stddev(values: number[]): number {
  const avg = values.reduce((a, b) => a + b, 0) / values.length
  const sqDiffs = values.map(v => (v - avg) ** 2)
  return Math.sqrt(sqDiffs.reduce((a, b) => a + b, 0) / values.length)
}

export function computeAdaptiveThreshold(
  contentType: string,
  recentRecords: QualityRecord[],
  channel?: string,
): number {
  const floor = FLOORS[contentType] ?? 65
  const MIN_WINDOW = 3

  if (recentRecords.length < MIN_WINDOW) {
    return Math.max(floor, getThreshold(contentType))
  }

  const scores = recentRecords.map(r => r.totalScore)
  const avg = scores.reduce((a, b) => a + b, 0) / scores.length
  const sd = stddev(scores)

  const base = Math.max(floor, Math.round(avg - ADAPTIVE_STDDEV_MULTIPLIER * sd))
  const boost = channel ? getChannelBoost(channel) : 0

  return Math.max(floor, base + boost)
}
