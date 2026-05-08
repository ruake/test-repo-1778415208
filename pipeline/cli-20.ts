#!/usr/bin/env node
// pipeline/cli-20.ts
// 20-agent parallel generation CLI with resume support

import { generate20Agents } from './orchestrator-20.js'
import { WorkerQueue } from './queue/worker-queue.js'

const args = process.argv.slice(2)
const get = (flag: string) => { const i = args.indexOf(flag); return i !== -1 ? args[i + 1] : undefined }
const has = (flag: string) => args.includes(flag)

// Commands
const cmd = args[0]

if (cmd === 'generate') {
  const type = get('--type') ?? 'question'
  const channels = (get('--channels') ?? 'system-design').split(',')
  const count = parseInt(get('--count') ?? '2', 10)
  const agents = parseInt(get('--agents') ?? '20', 10)
  const dryRun = has('--dry-run')
  const resume = get('--resume')

  console.log(`🏭 20-Agent Generation: type=${type} channels=${channels.join(',')} count=${count}/channel agents=${agents}`)
  
  generate20Agents({
    type,
    channels,
    countPerChannel: count,
    dryRun,
    resumeRunId: resume,
    agents,
  }).catch(e => { console.error(e); process.exit(1) })
} else if (cmd === 'resume') {
  const runId = args[1]
  if (!runId) {
    console.log('Usage: cli-20.ts resume <runId>')
    console.log('\nAvailable queues:')
    WorkerQueue.listQueues().forEach(q => console.log(`  ${q}`))
    process.exit(1)
  }

  console.log(`📋 Resuming queue: ${runId}`)
  generate20Agents({ type: 'question', channels: [], countPerChannel: 0, resumeRunId: runId })
    .catch(e => { console.error(e); process.exit(1) })
} else if (cmd === 'list') {
  console.log('Available queues:')
  WorkerQueue.listQueues().forEach(q => console.log(`  ${q}`))
} else {
  console.log(`
CLI-20: 20-Agent Parallel Generation

Usage:
  cli-20.ts generate --type <type> --channels <list> --count <n> [--agents 20] [--dry-run] [--resume <runId>]
  cli-20.ts resume <runId>
  cli-20.ts list

Examples:
  # Generate 3 questions per channel (18 channels × 3 = 54 total)
  cli-20.ts generate --type question --channels system-design,algorithms,frontend --count 3 --agents 20

  # Generate 2 questions per all channels
  cli-20.ts generate --type question --channels "*" --count 2

  # Resume previous run
  cli-20.ts resume gen-question-1234567890

  # List active queues
  cli-20.ts list
`)
}
