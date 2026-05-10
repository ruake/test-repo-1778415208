#!/usr/bin/env node
/**
 * Real-time pipeline CLI dashboard
 * Usage: tsx pipeline/cli.ts --type question --count 20 [--channel aws] [--dry-run] [--workers 8]
 */
import { runPipeline, type PipelineStats } from './orchestrator.js'

const args = process.argv.slice(2)
const get = (flag: string) => { const i = args.indexOf(flag); return i !== -1 ? args[i + 1] : undefined }
const has = (flag: string) => args.includes(flag)

const type      = get('--type')    ?? 'question'
const count     = parseInt(get('--count')   ?? '10', 10)
const channel   = get('--channel')
const certId    = get('--cert-id')
const domain    = get('--domain')
const dryRun    = has('--dry-run')
const generators = parseInt(get('--workers') ?? '6', 10)

// ── Dashboard renderer ────────────────────────────────────────────────────────

const isTTY = process.stdout.isTTY

function bar(n: number, total: number, width = 24): string {
  const filled = total > 0 ? Math.round((n / total) * width) : 0
  return `[${'█'.repeat(filled)}${'░'.repeat(width - filled)}]`
}

function fmt(s: PipelineStats): string {
  const pct = s.total > 0 ? Math.round(((s.stored + s.failed + s.skipped) / s.total) * 100) : 0
  const done = s.stored + s.failed + s.skipped
  const etaStr = s.eta > 0 ? `ETA ${s.eta.toFixed(0)}s` : 'ETA --'
  const tpStr  = `${s.throughput.toFixed(2)}/s`

  const header = `\n  ┌─ Pipeline: ${s.type.padEnd(20)} ${bar(done, s.total)} ${pct}% (${done}/${s.total})`
  const row1   = `  │  ✅ stored=${s.stored}  ❌ failed=${s.failed}  ⏭  skipped=${s.skipped}`
  const row2   = `  │  ⏱  elapsed=${s.elapsed.toFixed(1)}s  🚀 ${tpStr}  ${etaStr}`

  const workerRows = s.workerStats.map(w =>
    `  │  [${w.role.padEnd(9)}] active=${w.active} done=${w.processed} fail=${w.failed} avg=${w.avgMs}ms`
  ).join('\n')

  return [header, row1, row2, workerRows, '  └─'].join('\n')
}

let lastLines = 0

function render(s: PipelineStats) {
  if (!isTTY) {
    // Non-TTY: just print a single progress line
    const done = s.stored + s.failed + s.skipped
    process.stdout.write(`\r[${s.type}] ${done}/${s.total} stored=${s.stored} failed=${s.failed} ${s.throughput.toFixed(2)}/s ETA=${s.eta.toFixed(0)}s`)
    return
  }
  // TTY: clear previous output and redraw
  if (lastLines > 0) {
    process.stdout.write(`\x1b[${lastLines}A\x1b[0J`)
  }
  const output = fmt(s)
  process.stdout.write(output + '\n')
  lastLines = output.split('\n').length + 1
}

// ── Bulk command ─────────────────────────────────────────────────────────────

if (args[0] === 'bulk') {
  const bulkType = get('--type') ?? 'all'
  const { runBulkQuestions } = await import('./jobs/bulk-questions.js')
  const { runBulkFlashcards } = await import('./jobs/bulk-flashcards.js')
  const { runBulkBlog } = await import('./jobs/bulk-blog.js')
  const noDryRun = has('--no-dry-run')
  if (bulkType === 'questions' || bulkType === 'all') await runBulkQuestions(!noDryRun)
  if (bulkType === 'flashcards' || bulkType === 'all') await runBulkFlashcards()
  if (bulkType === 'blog' || bulkType === 'all') await runBulkBlog(!noDryRun)
  process.exit(0)
}

// ── Main ──────────────────────────────────────────────────────────────────────

console.log(`\n  🏭  Data Generation Pipeline`)
console.log(`  type=${type}  count=${count}  channel=${channel ?? '-'}  certId=${certId ?? '-'}  dryRun=${dryRun}  generators=${generators}\n`)

runPipeline({
  type, count, channel, certId, domain, dryRun,
  workers: { generators },
  onProgress: render,
})
  .then(stats => {
    if (!isTTY) process.stdout.write('\n')
    render(stats)
    console.log('\n  ✔  Pipeline complete\n')
    process.exit(stats.failed > count * 0.5 ? 1 : 0)
  })
  .catch(e => { console.error('\n  ✖  Fatal:', e); process.exit(1) })
