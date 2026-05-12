import { runPipeline } from '../orchestrator.js'
import { readFileSync, existsSync } from 'fs'

const CHANNELS_META = 'data/meta/channels.json'

function loadChannelIds(): string[] {
  if (!existsSync(CHANNELS_META)) return ['system-design', 'algorithms', 'frontend', 'backend', 'kubernetes', 'aws', 'devops', 'database', 'python', 'security']
  try {
    return (JSON.parse(readFileSync(CHANNELS_META, 'utf8')) as Array<{ id: string }>).map(c => c.id)
  } catch { return [] }
}

export async function runBulkFlashcards() {
  const channels = loadChannelIds()
  if (!channels.length) { console.log('[bulk-flashcards] No channels available'); return }

  // 5 per channel, up to 10 channels = 50 total
  const targets = channels.slice(0, 10)
  const tasks = targets.map(channel =>
    runPipeline({ type: 'flashcard', channel, count: 5, dryRun: true })
      .then(s => { console.log(`[flashcard/${channel}] stored=${s.stored} failed=${s.failed}`); return s })
  )

  const results = await Promise.allSettled(tasks)
  const totals = results.reduce((acc, r) => {
    if (r.status === 'fulfilled') { acc.stored += r.value.stored; acc.failed += r.value.failed }
    return acc
  }, { stored: 0, failed: 0 })
  console.log(`[bulk-flashcards] total stored=${totals.stored} failed=${totals.failed}`)
}

if (process.argv[1]?.endsWith('bulk-flashcards.ts') || process.argv[1]?.endsWith('bulk-flashcards.js')) {
  runBulkFlashcards().catch(e => { console.error(e); process.exit(1) })
}
