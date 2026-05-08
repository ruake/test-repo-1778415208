import { callOpencode, parseResponse } from './stages/generate.js'
import { getSchema } from './schema/content.js'
import { scoreContent } from './quality/scorer.js'
import { THRESHOLDS } from './quality/thresholds.js'
import { isDuplicate } from './quality/duplicate.js'
import { storeContent, isAlreadyRun } from './stages/store.js'
import { enrich } from './stages/enrich.js'
import { db } from './db/client.js'
import { createHash } from 'crypto'

class Semaphore {
  private q: Array<() => void> = []
  constructor(private n: number) {}
  acquire() { return this.n > 0 ? (this.n--, Promise.resolve()) : new Promise<void>(r => this.q.push(r)) }
  release() { this.n++; this.q.shift()?.() }
}

export interface PipelineOpts {
  type: string
  count: number
  channel?: string
  certId?: string
  domain?: string
  dryRun?: boolean
  _prompt?: string  // override prompt (used by flashcard job)
}

export async function runPipeline(opts: PipelineOpts) {
  const sem = new Semaphore(3)
  const stats = { generated: 0, stored: 0, failed: 0, skipped: 0 }

  try {
  await Promise.all(Array.from({ length: opts.count }, async () => {
    await sem.acquire()
    try {
      let prompt = opts._prompt ?? ''
      if (!prompt) {
        const { buildQuestionPrompt } = await import('./prompts/question.js')
        const { buildBlogPrompt } = await import('./prompts/blog-post.js')
        const { buildCertPrompt } = await import('./prompts/certification.js')
        const { buildFlashcardPrompt } = await import('./prompts/flashcard.js')
        const { buildChallengePrompt } = await import('./prompts/coding-challenge.js')

        switch (opts.type) {
          case 'question':      prompt = buildQuestionPrompt(opts.channel ?? 'system-design'); break
          case 'blog_post':     prompt = buildBlogPrompt(opts.channel ?? 'system-design'); break
          case 'certification': prompt = buildCertPrompt(opts.certId ?? 'aws-saa', opts.domain ?? 'General'); break
          case 'flashcard':     prompt = buildFlashcardPrompt(opts.channel ?? 'system-design'); break
          case 'coding_challenge': prompt = buildChallengePrompt(opts.channel ?? 'Arrays & Hashing'); break
          default: stats.failed++; return
        }
      }

      const hash = createHash('sha256').update(prompt).digest('hex')
      if (await isAlreadyRun(hash)) { stats.skipped++; return }

      const raw = await callOpencode(prompt)
      const content = parseResponse(raw)
      if (!content) { stats.failed++; return }
      stats.generated++

      const schema = getSchema(opts.type)
      const parsed = schema.safeParse(content)
      if (!parsed.success) { console.error('Validation failed:', parsed.error.issues); stats.failed++; return }

      if (await isDuplicate(parsed.data as Record<string, unknown>, opts.type)) { stats.skipped++; return }

      const score = scoreContent(parsed.data as Record<string, unknown>, opts.type)
      if (score < THRESHOLDS[opts.type]) { stats.failed++; return }

      const enriched = await enrich({ ...parsed.data as Record<string, unknown>, qualityScore: score, sourcePromptHash: hash })

      if (!opts.dryRun) {
        await storeContent(enriched, hash)
        stats.stored++
      } else {
        console.log('DRY RUN:', JSON.stringify(enriched, null, 2).slice(0, 500))
        stats.stored++
      }
    } catch (e) {
      console.error('Pipeline error:', e)
      stats.failed++
    } finally {
      sem.release()
    }
  }))

  } finally {
    await db.pool.end()
  }

  return stats
}
