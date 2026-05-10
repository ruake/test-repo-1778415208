import { runPipeline } from '../orchestrator.js'

export async function runBulkLearningPaths() {
  const stats = await runPipeline({ type: 'learning_path', count: 10, dryRun: true })
  console.log(`[learning_paths] stored=${stats.stored} failed=${stats.failed} skipped=${stats.skipped}`)
  return stats
}

if (process.argv[1]?.endsWith('bulk-learning-paths.ts') || process.argv[1]?.endsWith('bulk-learning-paths.js')) {
  runBulkLearningPaths().catch(e => { console.error(e); process.exit(1) })
}
