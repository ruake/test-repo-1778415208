import { runPipeline } from '../orchestrator.js'
import { readFileSync, existsSync } from 'fs'

const CHANNELS_META = 'data/meta/channels.json'

function loadChannelIds(): string[] {
  if (!existsSync(CHANNELS_META)) return ['system-design', 'algorithms', 'frontend', 'backend', 'kubernetes', 'aws']
  try {
    return (JSON.parse(readFileSync(CHANNELS_META, 'utf8')) as Array<{ id: string }>).map(c => c.id)
  } catch { return [] }
}

export async function runDailyFlashcards(count = 10) {
  const channels = loadChannelIds()
  if (!channels.length) { console.log('[flashcards] No channels available'); return }

  const tasks = Array.from({ length: count }, (_, i) => {
    const channel = channels[i % channels.length]!
    const prompt = `You are creating a ${channel} technical flashcard for spaced repetition study. Create ONE flashcard. Front: a concise question or concept prompt (max 120 chars). Back: the key answer in 1-3 sentences (max 400 chars). Must be self-contained. Output JSON with fields: front (string max 120), back (string max 400), channel (exactly "${channel}"), difficulty (easy|medium|hard), tags (array of strings).`
    return runPipeline({ type: 'flashcard', count: 1, channel, _prompt: prompt })
      .then(s => { console.log(`[flashcard/${channel}] stored=${s.stored} ${s.throughput.toFixed(2)}/s`); return s })
  })

  const results = await Promise.allSettled(tasks)
  const totals = results.reduce((acc, r) => {
    if (r.status === 'fulfilled') { acc.stored += r.value.stored; acc.failed += r.value.failed }
    return acc
  }, { stored: 0, failed: 0 })
  console.log(`[flashcards] total stored=${totals.stored} failed=${totals.failed}`)
}

if (process.argv[1]?.endsWith('daily-flashcards.ts') || process.argv[1]?.endsWith('daily-flashcards.js')) {
  runDailyFlashcards().catch(e => { console.error(e); process.exit(1) })
}
