import { runPipeline } from '../orchestrator.js'
import { readFileSync, existsSync } from 'fs'

const CHALLENGES_FILE = 'data/coding-challenges.json'

// Bootstrap categories for first run
const BOOTSTRAP_CATEGORIES = [
  'Arrays & Hashing', 'Two Pointers', 'Sliding Window', 'Stack', 'Binary Search',
  'Linked List', 'Trees', 'Heap / Priority Queue', 'Backtracking', 'Graphs',
  'Dynamic Programming', 'Greedy', 'Intervals', 'System Design Coding', 'Concurrency',
]

function loadCategories(): string[] {
  if (!existsSync(CHALLENGES_FILE)) return BOOTSTRAP_CATEGORIES
  try {
    const items = JSON.parse(readFileSync(CHALLENGES_FILE, 'utf8')) as Array<{ category?: string }>
    const cats = [...new Set(items.map(c => c.category).filter(Boolean) as string[])]
    return cats.length ? cats : BOOTSTRAP_CATEGORIES
  } catch { return BOOTSTRAP_CATEGORIES }
}

export async function runDailyChallenges(count = 3) {
  const categories = loadCategories()

  const tasks = Array.from({ length: count }, (_, i) => {
    const channel = categories[i % categories.length]!
    return runPipeline({ type: 'coding_challenge', count: 1, channel })
      .then(s => { console.log(`[challenge/${channel}] stored=${s.stored} ${s.throughput.toFixed(2)}/s`); return s })
  })

  const results = await Promise.allSettled(tasks)
  const totals = results.reduce((acc, r) => {
    if (r.status === 'fulfilled') { acc.stored += r.value.stored; acc.failed += r.value.failed }
    return acc
  }, { stored: 0, failed: 0 })
  console.log(`[challenges] total stored=${totals.stored} failed=${totals.failed}`)
}

if (process.argv[1]?.endsWith('daily-challenges.ts') || process.argv[1]?.endsWith('daily-challenges.js')) {
  runDailyChallenges().catch(e => { console.error(e); process.exit(1) })
}
