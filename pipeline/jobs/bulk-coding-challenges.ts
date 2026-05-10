import { runPipeline } from '../orchestrator.js'

export async function runBulkCodingChallenges() {
  const stats = await runPipeline({ type: 'coding_challenge', count: 50, dryRun: true })
  console.log(`[coding_challenges] stored=${stats.stored} failed=${stats.failed} skipped=${stats.skipped}`)
  return stats
}

if (process.argv[1]?.endsWith('bulk-coding-challenges.ts') || process.argv[1]?.endsWith('bulk-coding-challenges.js')) {
  runBulkCodingChallenges().catch(e => { console.error(e); process.exit(1) })
}
