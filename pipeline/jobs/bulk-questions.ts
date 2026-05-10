import { runPipeline } from '../orchestrator.js'
import { readFileSync } from 'fs'

const channels: Array<{ id: string }> = JSON.parse(readFileSync('data/meta/channels.json', 'utf8'))

export async function runBulkQuestions(dryRun = true) {
  for (const { id } of channels) {
    const s = await runPipeline({ type: 'question', channel: id, count: 100, dryRun })
    console.log(`[bulk-questions/${id}] stored=${s.stored} failed=${s.failed} dryRun=${dryRun}`)
  }
}

if (process.argv[1]?.endsWith('bulk-questions.ts') || process.argv[1]?.endsWith('bulk-questions.js')) {
  const dryRun = !process.argv.includes('--no-dry-run')
  runBulkQuestions(dryRun).catch(e => { console.error(e); process.exit(1) })
}
