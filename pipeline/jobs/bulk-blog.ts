import { runPipeline } from '../orchestrator.js'
import { readFileSync, existsSync } from 'fs'

const CHANNELS_META = 'data/meta/channels.json'

function loadChannelIds(): string[] {
  if (!existsSync(CHANNELS_META)) return ['system-design', 'algorithms', 'frontend', 'backend', 'kubernetes', 'aws', 'devops', 'database', 'python', 'security']
  try {
    return (JSON.parse(readFileSync(CHANNELS_META, 'utf8')) as Array<{ id: string }>).map(c => c.id)
  } catch { return [] }
}

export async function runBulkBlog(dryRun = true) {
  const channels = loadChannelIds()
  if (!channels.length) { console.log('[bulk-blog] No channels available'); return }

  // 2 per channel, up to 10 channels = 20 total
  const targets = channels.slice(0, 10)
  const tasks = targets.map(channel =>
    runPipeline({ type: 'blog_post', channel, count: 2, dryRun })
      .then(s => { console.log(`[blog/${channel}] stored=${s.stored} failed=${s.failed}`); return s })
  )

  const results = await Promise.allSettled(tasks)
  const totals = results.reduce((acc, r) => {
    if (r.status === 'fulfilled') { acc.stored += r.value.stored; acc.failed += r.value.failed }
    return acc
  }, { stored: 0, failed: 0 })
  console.log(`[bulk-blog] total stored=${totals.stored} failed=${totals.failed}`)
}

if (process.argv[1]?.endsWith('bulk-blog.ts') || process.argv[1]?.endsWith('bulk-blog.js')) {
  const dryRun = !process.argv.includes('--no-dry-run')
  runBulkBlog(dryRun).catch(e => { console.error(e); process.exit(1) })
}
