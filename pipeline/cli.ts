#!/usr/bin/env node
/**
 * Content generation pipeline CLI
 *
 * Usage:
 *   tsx pipeline/cli.ts --type question --count 5 --channel aws
 *   tsx pipeline/cli.ts --type flashcard --count 10 --channel database
 *   tsx pipeline/cli.ts --type blog_post --count 2 --channel system-design
 *   tsx pipeline/cli.ts --type coding_challenge --count 3 --channel "Arrays & Hashing"
 *   tsx pipeline/cli.ts --type learning_path --count 1
 *   tsx pipeline/cli.ts bulk --type questions --no-dry-run
 *
 * Flags:
 *   --type              question | flashcard | blog_post | certification | coding_challenge | learning_path
 *   --count             number of items to generate (default: 10)
 *   --channel           topic/channel (type-specific)
 *   --cert-id           certification ID (for certification type)
 *   --domain            domain within cert (for certification type)
 *   --model             opencode model name (default: opencode/big-pickle)
 *   --workers           number of parallel AI generators (default: 6)
 *   --dry-run           validate and score but do not write to disk
 *   --no-preload        skip corpus preloading (faster but may produce duplicates)
 *   --self-critique     send each item back through the model for a quality review pass
 *   --critique-model    model to use for critique (defaults to same as --model)
 */
import { runPipeline, type PipelineStats } from './orchestrator.js'

const args = process.argv.slice(2)
const get  = (flag: string) => { const i = args.indexOf(flag); return i !== -1 ? args[i + 1] : undefined }
const has  = (flag: string) => args.includes(flag)

const type          = get('--type')    ?? 'question'
const count         = parseInt(get('--count')   ?? '10', 10)
const channel       = get('--channel')
const certId        = get('--cert-id')
const domain        = get('--domain')
const model         = get('--model')
const dryRun        = has('--dry-run')
const generators    = parseInt(get('--workers') ?? '6', 10)
const preload       = !has('--no-preload')
const selfCritique  = has('--self-critique')
const critiqueModel = get('--critique-model')

// ── Dashboard renderer ────────────────────────────────────────────────────────

const isTTY = process.stdout.isTTY

function bar(n: number, total: number, width = 28): string {
  const filled = total > 0 ? Math.round((n / total) * width) : 0
  return `[${'█'.repeat(filled)}${'░'.repeat(width - filled)}]`
}

function fmt(s: PipelineStats): string {
  const done   = s.stored + s.failed + s.skipped
  const pct    = s.total > 0 ? Math.round((done / s.total) * 100) : 0
  const etaStr = s.eta > 0 ? `ETA ${s.eta.toFixed(0)}s` : 'ETA --'
  const tpStr  = `${s.throughput.toFixed(2)}/s`
  const modelStr = model ? ` model=${model}` : ''

  const header   = `\n  ┌─ Pipeline: ${s.type.padEnd(18)} ${bar(done, s.total)} ${pct}% (${done}/${s.total})${modelStr}`
  const row1     = `  │  ✅ stored=${s.stored}  ❌ failed=${s.failed}  ⏭  skipped=${s.skipped}`
  const row2     = `  │  ⏱  elapsed=${s.elapsed.toFixed(1)}s  🚀 ${tpStr}  ${etaStr}`

  const workerRows = s.workerStats.map(w =>
    `  │  [${w.role.padEnd(9)}] active=${w.active} done=${w.processed} fail=${w.failed} avg=${w.avgMs}ms`,
  ).join('\n')

  return [header, row1, row2, workerRows, '  └─'].join('\n')
}

let lastLines = 0

function render(s: PipelineStats) {
  if (!isTTY) {
    const done = s.stored + s.failed + s.skipped
    process.stdout.write(`\r[${s.type}] ${done}/${s.total} stored=${s.stored} failed=${s.failed} ${s.throughput.toFixed(2)}/s ETA=${s.eta.toFixed(0)}s    `)
    return
  }
  if (lastLines > 0) process.stdout.write(`\x1b[${lastLines}A\x1b[0J`)
  const output = fmt(s)
  process.stdout.write(output + '\n')
  lastLines = output.split('\n').length + 1
}

// ── Bulk command ──────────────────────────────────────────────────────────────

if (args[0] === 'bulk') {
  const bulkType = get('--type') ?? 'all'
  const noDryRun = has('--no-dry-run')
  const { runBulkQuestions }  = await import('./jobs/bulk-questions.js')
  const { runBulkFlashcards } = await import('./jobs/bulk-flashcards.js')
  const { runBulkBlog }       = await import('./jobs/bulk-blog.js')

  if (bulkType === 'questions' || bulkType === 'all') await runBulkQuestions(!noDryRun)
  if (bulkType === 'flashcards' || bulkType === 'all') await runBulkFlashcards()
  if (bulkType === 'blog' || bulkType === 'all') await runBulkBlog(!noDryRun)
  process.exit(0)
}

// ── Main ──────────────────────────────────────────────────────────────────────

const critiqueLabel = selfCritique
  ? `  critique=on  critiqueModel=${critiqueModel ?? model ?? 'opencode/big-pickle'}`
  : ''

console.log(`\n  🏭  Data Generation Pipeline`)
console.log(`  type=${type}  count=${count}  channel=${channel ?? '-'}  model=${model ?? 'opencode/big-pickle'}`)
console.log(`  dryRun=${dryRun}  generators=${generators}  preloadCorpus=${preload}${critiqueLabel}\n`)

runPipeline({
  type, count, channel, certId, domain, dryRun, model, preloadCorpus: preload,
  selfCritique, critiqueModel,
  workers: { generators },
  onProgress: render,
})
  .then(stats => {
    if (!isTTY) process.stdout.write('\n')
    render(stats)
    const successRate = stats.total > 0 ? ((stats.stored / stats.total) * 100).toFixed(0) : '0'
    console.log(`\n  ✔  Pipeline complete — ${stats.stored}/${stats.total} stored (${successRate}% success rate)\n`)
    process.exit(stats.failed > stats.total * 0.5 ? 1 : 0)
  })
  .catch(e => {
    console.error('\n  ✖  Fatal error:', e instanceof Error ? e.message : e)
    process.exit(1)
  })
