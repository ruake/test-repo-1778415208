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

export interface TypeReportEntry {
  count: number
  mean: number
  median: number
  stddev: number
  trend: 'up' | 'down' | 'flat'
  dimensions: { name: string; avg: number }[]
  bottomItems: { id: string; score: number; failingDimensions: string[] }[]
}

export interface QualityReportResult {
  runId: string
  generatedAt: string
  byType: Record<string, TypeReportEntry>
}

export function generateQualityReport(runId: string, records: QualityRecord[]): QualityReportResult {
  const result: QualityReportResult = { runId, generatedAt: new Date().toISOString(), byType: {} }

  const grouped: Record<string, QualityRecord[]> = {}
  for (const r of records) {
    if (!grouped[r.contentType]) grouped[r.contentType] = []
    grouped[r.contentType].push(r)
  }

  for (const [type, typeRecords] of Object.entries(grouped)) {
    const scores = typeRecords.map(r => r.totalScore)
    const sorted = [...scores].sort((a, b) => a - b)
    const count = scores.length
    const mean = Math.round((scores.reduce((a, b) => a + b, 0) / count) * 10) / 10
    const median = count % 2 === 0
      ? (sorted[count / 2 - 1] + sorted[count / 2]) / 2
      : sorted[Math.floor(count / 2)]
    const variance = scores.reduce((sum, s) => sum + (s - mean) ** 2, 0) / count
    const stddev = Math.round(Math.sqrt(variance) * 10) / 10

    // Trend: compare first half vs second half
    const half = Math.floor(count / 2)
    let trend: 'up' | 'down' | 'flat' = 'flat'
    if (count >= 4) {
      const firstHalf = sorted.slice(0, half).reduce((a, b) => a + b, 0) / half
      const secondHalf = sorted.slice(-half).reduce((a, b) => a + b, 0) / half
      const diff = secondHalf - firstHalf
      trend = diff > 2 ? 'up' : diff < -2 ? 'down' : 'flat'
    }

    // Dimension averages
    const dimNames = ['structure', 'depth', 'accuracy', 'uniqueness', 'richness'] as const
    const dimensions = dimNames.map(name => ({
      name,
      avg: Math.round(typeRecords.reduce((s, r) => s + r.dimensionScores[name], 0) / count * 10) / 10,
    }))

    // Bottom 5 items with failing dimensions
    const bottomItems = [...typeRecords]
      .sort((a, b) => a.totalScore - b.totalScore)
      .slice(0, 5)
      .map(r => ({
        id: r.contentId,
        score: r.totalScore,
        failingDimensions: dimNames.filter(d => r.dimensionScores[d] < 70),
      }))

    result.byType[type] = { count, mean, median, stddev, trend, dimensions, bottomItems }
  }

  return result
}
