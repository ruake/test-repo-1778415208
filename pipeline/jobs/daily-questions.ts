import { runPipeline } from '../orchestrator.js'
import { readFileSync, existsSync } from 'fs'
import { join } from 'path'

const CHANNELS_META = 'data/meta/channels.json'
const QUESTIONS_DIR = 'data/questions'

// Default targets if not in meta (first-run bootstrap)
const DEFAULT_TARGET = 80

interface ChannelMeta { id: string; questionCount: number }

function loadChannels(): ChannelMeta[] {
  if (!existsSync(CHANNELS_META)) return []
  try { return JSON.parse(readFileSync(CHANNELS_META, 'utf8')) as ChannelMeta[] } catch { return [] }
}

function currentCount(channel: string): number {
  const path = join(QUESTIONS_DIR, `${channel}.json`)
  if (!existsSync(path)) return 0
  try { return (JSON.parse(readFileSync(path, 'utf8')) as unknown[]).length } catch { return 0 }
}

export async function runDailyQuestions(totalCount = 20) {
  const channels = loadChannels()
  if (!channels.length) { console.log('[questions] No channels in meta yet — run export first'); return }

  const gaps = channels
    .map(ch => ({ channel: ch.id, gap: DEFAULT_TARGET - currentCount(ch.id) }))
    .filter(c => c.gap > 0)
    .sort((a, b) => b.gap - a.gap)

  if (!gaps.length) { console.log('[questions] All channels at target'); return }

  const totalGap = gaps.reduce((s, c) => s + c.gap, 0)
  let remaining = totalCount
  const tasks: Array<{ channel: string; count: number }> = []
  for (const { channel, gap } of gaps) {
    if (remaining <= 0) break
    const count = Math.min(Math.max(1, Math.round((gap / totalGap) * totalCount)), remaining, gap)
    tasks.push({ channel, count })
    remaining -= count
  }

  const results = await Promise.allSettled(
    tasks.map(({ channel, count }) =>
      runPipeline({ type: 'question', count, channel })
        .then(s => { console.log(`[questions/${channel}] stored=${s.stored} failed=${s.failed} ${s.throughput.toFixed(2)}/s`); return s })
    )
  )
  const totals = results.reduce((acc, r) => {
    if (r.status === 'fulfilled') { acc.stored += r.value.stored; acc.failed += r.value.failed }
    return acc
  }, { stored: 0, failed: 0 })
  console.log(`[questions] total stored=${totals.stored} failed=${totals.failed}`)
}

if (process.argv[1]?.endsWith('daily-questions.ts') || process.argv[1]?.endsWith('daily-questions.js')) {
  runDailyQuestions().catch(e => { console.error(e); process.exit(1) })
}
