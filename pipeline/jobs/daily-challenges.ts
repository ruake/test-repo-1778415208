import { runPipeline } from '../orchestrator.js'

const CATEGORIES = [
  'Arrays & Hashing', 'Two Pointers', 'Sliding Window', 'Stack', 'Binary Search',
  'Linked List', 'Trees', 'Heap / Priority Queue', 'Backtracking', 'Graphs',
  'Dynamic Programming', 'Greedy', 'Intervals', 'System Design Coding', 'Concurrency',
]

export async function runDailyChallenges(count = 3) {
  for (let i = 0; i < count; i++) {
    const channel = CATEGORIES[i % CATEGORIES.length]
    await runPipeline({ type: 'coding_challenge', count: 1, channel })
  }
}

if (process.argv[1]?.endsWith('daily-challenges.ts') || process.argv[1]?.endsWith('daily-challenges.js')) {
  runDailyChallenges().catch(e => { console.error(e); process.exit(1) })
}
