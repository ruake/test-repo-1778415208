#!/usr/bin/env node
import { runPipeline } from './orchestrator.js'

const args = process.argv.slice(2)
const get = (flag: string) => { const i = args.indexOf(flag); return i !== -1 ? args[i + 1] : undefined }
const has = (flag: string) => args.includes(flag)

const type    = get('--type') ?? 'question'
const count   = parseInt(get('--count') ?? '10', 10)
const channel = get('--channel')
const certId  = get('--cert-id')
const domain  = get('--domain')
const dryRun  = has('--dry-run')

console.log(`Running pipeline: type=${type} count=${count} channel=${channel ?? '-'} certId=${certId ?? '-'} dryRun=${dryRun}`)

runPipeline({ type, count, channel, certId, domain, dryRun })
  .then(stats => {
    console.log('Pipeline complete:', stats)
    process.exit(stats.failed > count * 0.5 ? 1 : 0)
  })
  .catch(e => { console.error(e); process.exit(1) })
