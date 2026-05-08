// pipeline/orchestrator-20.ts
// 20-agent parallel orchestrator with resumable work queue

import { callOpencode, parseResponse } from './stages/generate.js'
import { getSchema } from './schema/content.js'
import { scoreContent } from './quality/scorer.js'
import { THRESHOLDS } from './quality/thresholds.js'
import { isDuplicate } from './quality/duplicate.js'
import { storeContent, isAlreadyRun } from './stages/store.js'
import { enrich } from './stages/enrich.js'
import { createHash } from 'crypto'
import { WorkerQueue, type WorkItem } from './queue/worker-queue.js'

interface GenerationOpts {
  type: string
  channels: string[]
  countPerChannel: number
  certIds?: string[]
  dryRun?: boolean
  resumeRunId?: string
  agents?: number
  onProgress?: (stats: any) => void
}

async function buildPrompt(item: WorkItem): Promise<string> {
  const { buildQuestionPrompt } = await import('./prompts/question.js')
  const { buildBlogPrompt } = await import('./prompts/blog-post.js')
  const { buildCertPrompt } = await import('./prompts/certification.js')
  const { buildFlashcardPrompt } = await import('./prompts/flashcard.js')
  const { buildChallengePrompt } = await import('./prompts/coding-challenge.js')

  switch (item.type) {
    case 'question':
      return buildQuestionPrompt(item.channel ?? 'system-design')
    case 'blog_post':
      return buildBlogPrompt(item.channel ?? 'system-design')
    case 'certification':
      return buildCertPrompt(item.certId ?? 'aws-saa', item.domain ?? 'General')
    case 'flashcard':
      return buildFlashcardPrompt() // no questionId — generate general flashcard
    case 'coding_challenge':
      return buildChallengePrompt(item.channel ?? 'Arrays & Hashing')
    default:
      throw new Error(`Unknown type: ${item.type}`)
  }
}

async function processItem(item: WorkItem, dryRun = false): Promise<boolean> {
  try {
    // Generate prompt
    const prompt = await buildPrompt(item)
    const hash = createHash('sha256').update(prompt).digest('hex')

    // Check if already run
    if (await isAlreadyRun(hash)) {
      return false // skip
    }

    // Generate content
    const raw = await callOpencode(prompt)
    const content = parseResponse(raw)
    if (!content) return false

    // Validate schema
    const schema = getSchema(item.type)
    const augmented = { ...(content as object), type: item.type, channel: item.channel }
    if (item.certId) (augmented as Record<string, unknown>).certId = item.certId
    if (item.domain) (augmented as Record<string, unknown>).domain = item.domain
    const result = schema.safeParse(augmented)
    if (!result.success) {
      console.error(`[${item.id}] Validation failed:`, result.error.issues)
      return false
    }

    // Check duplicate
    if (await isDuplicate(result.data as Record<string, unknown>, item.type)) {
      return false // skip duplicate
    }

    // Score content
    const score = scoreContent(result.data as Record<string, unknown>, item.type)
    const threshold = THRESHOLDS[item.type] ?? 75
    if (score < threshold) {
      return false // low quality
    }

    // Enrich and store
    const enriched = await enrich({ ...result.data as Record<string, unknown>, qualityScore: score, sourcePromptHash: hash })
    if (!dryRun) {
      await storeContent(enriched, hash)
    } else {
      console.log(`DRY RUN [${item.type}]: ${JSON.stringify(enriched).slice(0, 120)}...`)
    }

    return true
  } catch (err) {
    if ((err as any)?.isRefusal) return false
    console.error(`[${item.id}] Error:`, err)
    return false
  }
}

async function runAgent(queue: WorkerQueue, agentId: number, dryRun = false): Promise<{ processed: number; stored: number }> {
  let processed = 0
  let stored = 0

  while (true) {
    const item = queue.dequeue()
    if (!item) break

    try {
      const success = await processItem(item, dryRun)
      if (success) {
        queue.complete(item.id)
        stored++
      } else {
        queue.fail(item.id, 'Generation failed')
      }
      processed++
    } catch (err) {
      queue.fail(item.id, String(err))
    }

    if (processed % 5 === 0) {
      const stats = queue.stats()
      process.stdout.write(`\r[Agent ${agentId}] ${stats.completed}/${stats.total} completed (${stats.throughput.toFixed(2)}/s)`)
    }
  }

  return { processed, stored }
}

export async function generate20Agents(opts: GenerationOpts): Promise<any> {
  const agentCount = opts.agents ?? 20
  const runId = opts.resumeRunId ?? `gen-${opts.type}-${Date.now()}`
  
  // Load or create queue
  let queue = opts.resumeRunId ? WorkerQueue.resume(opts.resumeRunId) : null
  
  if (!queue) {
    queue = new WorkerQueue(runId)

    // Populate queue with work items
    const items: Omit<WorkItem, 'status' | 'attemptCount' | 'createdAt'>[] = []
    
    for (const channel of opts.channels) {
      for (let i = 0; i < opts.countPerChannel; i++) {
        items.push({
          id: `${opts.type}-${channel}-${i}`,
          type: opts.type as any,
          channel,
        })
      }
    }

    if (opts.certIds) {
      for (const certId of opts.certIds) {
        for (let i = 0; i < opts.countPerChannel; i++) {
          items.push({
            id: `${opts.type}-${certId}-${i}`,
            type: opts.type as any,
            certId,
            domain: 'General',
          })
        }
      }
    }

    queue.enqueue(items)
    console.log(`\n🚀 Created queue with ${items.length} items (${agentCount} agents)`)
  } else {
    console.log(`\n📋 Resuming queue with ${queue.stats().pending} pending items`)
  }

  // Spawn agents
  const agentPromises = Array.from({ length: agentCount }, (_, i) =>
    runAgent(queue!, i, opts.dryRun)
  )

  const results = await Promise.all(agentPromises)
  const totalProcessed = results.reduce((s, r) => s + r.processed, 0)
  const totalStored = results.reduce((s, r) => s + r.stored, 0)

  queue.markComplete()
  const stats = queue.stats()

  console.log(`\n✅ Generation complete:
  Total: ${stats.total}
  Completed: ${stats.completed}
  Failed: ${stats.failed}
  Throughput: ${stats.throughput.toFixed(2)}/s
  RunId: ${runId}
`)

  return { queue: runId, ...stats, totalProcessed, totalStored }
}
