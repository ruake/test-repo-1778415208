import { writeFileSync, mkdirSync, readFileSync, existsSync } from 'fs'
import { join } from 'path'
import type { QualityRecord } from '../quality/history.js'

export async function generateReport(runId: string, stats: Record<string, unknown>): Promise<void> {
  mkdirSync('pipeline/reports', { recursive: true })

  const manifest = existsSync('data/pipeline-manifest.json')
    ? JSON.parse(readFileSync('data/pipeline-manifest.json', 'utf8')) as Array<{ score: number; type: string }>
    : []

  const recent = manifest.slice(-100)
  const byType: Record<string, { count: number; totalScore: number }> = {}
  for (const item of recent) {
    let entry = byType[item.type]
    if (!entry) {
      entry = { count: 0, totalScore: 0 }
      byType[item.type] = entry
    }
    entry.count++
    entry.totalScore += item.score ?? 0
  }

  const scores = Object.entries(byType).map(([type, { count, totalScore }]) => ({
    type, total: count, avg_score: Math.round(totalScore / count * 10) / 10,
  }))

  const report = { runId, stats, scores, generatedAt: new Date().toISOString() }
  const path = join('pipeline/reports', `${runId}.json`)
  writeFileSync(path, JSON.stringify(report, null, 2))
  console.table(scores)
  console.log(`Report written to ${path}`)
}

export interface QualityReportEntry {
  mean: number
  median: number
  stddev: number
  trend: string
  count: number
}

export interface QualityReportResult {
  runId: string
  byType: Record<string, QualityReportEntry>
}

export function generateQualityReport(runId: string, records: QualityRecord[]): QualityReportResult {
  const byType: Record<string, number[]> = {}
  for (const r of records) {
    if (!byType[r.contentType]) byType[r.contentType] = []
    byType[r.contentType].push(r.totalScore)
  }

  const result: QualityReportResult = { runId, byType: {} }
  for (const [type, scores] of Object.entries(byType)) {
    const sorted = [...scores].sort((a, b) => a - b)
    const count = scores.length
    const mean = Math.round((scores.reduce((a, b) => a + b, 0) / count) * 10) / 10
    const median = count % 2 === 0
      ? (sorted[count / 2 - 1] + sorted[count / 2]) / 2
      : sorted[Math.floor(count / 2)]
    const variance = scores.reduce((sum, s) => sum + (s - mean) ** 2, 0) / count
    const stddev = Math.round(Math.sqrt(variance) * 10) / 10

    const mid = Math.floor(count / 2)
    const firstHalf = scores.slice(0, mid).reduce((a, b) => a + b, 0) / (mid || 1)
    const secondHalf = scores.slice(mid).reduce((a, b) => a + b, 0) / (count - mid || 1)
    const trend = secondHalf > firstHalf * 1.01 ? 'up' : secondHalf < firstHalf * 0.99 ? 'down' : 'stable'

    result.byType[type] = { mean, median, stddev, trend, count }
  }
  return result
}
