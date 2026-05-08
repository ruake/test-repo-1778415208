import { runPipeline } from '../orchestrator.js'
import { readFileSync, existsSync } from 'fs'

const CHANNELS_META = 'data/meta/channels.json'

function loadChannelIds(): string[] {
  if (!existsSync(CHANNELS_META)) return ['system-design', 'kubernetes', 'aws', 'frontend', 'backend']
  try {
    return (JSON.parse(readFileSync(CHANNELS_META, 'utf8')) as Array<{ id: string }>).map(c => c.id)
  } catch { return [] }
}

export async function runDailyBlog(count = 3) {
  const channels = loadChannelIds()
  if (!channels.length) { console.log('[blog] No channels available'); return }

  const dayOffset = Math.floor(Date.now() / 86400000) % channels.length
  const tasks = Array.from({ length: count }, (_, i) => {
    const channel = channels[(dayOffset + i) % channels.length]!
    return runPipeline({ type: 'blog_post', count: 1, channel })
      .then(s => { console.log(`[blog/${channel}] stored=${s.stored} ${s.throughput.toFixed(2)}/s`); return s })
  })

  const results = await Promise.allSettled(tasks)
  const totals = results.reduce((acc, r) => {
    if (r.status === 'fulfilled') { acc.stored += r.value.stored; acc.failed += r.value.failed }
    return acc
  }, { stored: 0, failed: 0 })
  console.log(`[blog] total stored=${totals.stored} failed=${totals.failed}`)
}

if (process.argv[1]?.endsWith('daily-blog.ts') || process.argv[1]?.endsWith('daily-blog.js')) {
  runDailyBlog().catch(e => { console.error(e); process.exit(1) })
}
