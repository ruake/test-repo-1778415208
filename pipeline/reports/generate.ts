import { writeFileSync, mkdirSync, readFileSync, existsSync } from 'fs'
import { join } from 'path'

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
