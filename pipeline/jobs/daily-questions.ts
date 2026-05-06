import { runPipeline } from '../orchestrator.js'
import { readFileSync, existsSync } from 'fs'
import { join } from 'path'

const CHANNEL_TARGETS: Record<string, number> = {
  'system-design': 150, 'algorithms': 120, 'frontend': 100, 'backend': 100,
  'database': 80, 'devops': 80, 'kubernetes': 80, 'aws': 80, 'terraform': 60,
  'security': 60, 'sre': 60, 'ml-ai': 80, 'networking': 50, 'linux': 50,
  'docker': 50, 'python': 60, 'data-engineering': 60, 'behavioral': 40,
}

function getCount(channel: string): number {
  const path = join('data', 'questions', `${channel}.json`)
  if (!existsSync(path)) return 0
  try { return (JSON.parse(readFileSync(path, 'utf8')) as unknown[]).length } catch { return 0 }
}

export async function runDailyQuestions(totalCount = 20) {
  const gaps = Object.entries(CHANNEL_TARGETS)
    .map(([channel, target]) => ({ channel, target, current: getCount(channel), gap: target - getCount(channel) }))
    .filter(c => c.gap > 0)
    .sort((a, b) => b.gap - a.gap)

  if (!gaps.length) { console.log('All channels at target'); return }

  const totalGap = gaps.reduce((s, c) => s + c.gap, 0)
  let remaining = totalCount

  for (const { channel, gap } of gaps) {
    if (remaining <= 0) break
    const count = Math.min(Math.max(1, Math.round((gap / totalGap) * totalCount)), remaining, gap)
    await runPipeline({ type: 'question', count, channel })
    remaining -= count
  }
}

if (process.argv[1]?.endsWith('daily-questions.ts') || process.argv[1]?.endsWith('daily-questions.js')) {
  runDailyQuestions().catch(e => { console.error(e); process.exit(1) })
}
