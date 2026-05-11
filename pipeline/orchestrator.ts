import { callOpencode, parseResponse } from './stages/generate.js'
import { getSchema } from './schema/content.js'
import { scoreContentDetailed } from './quality/scorer.js'
import { computeAdaptiveThreshold } from './quality/thresholds.js'
import { isDuplicate, loadCorpusFromDisk } from './quality/duplicate.js'
import { storeContent, isAlreadyRun } from './stages/store.js'
import { enrich } from './stages/enrich.js'
import { critiqueItem, CritiqueFailError } from './stages/critique.js'
import { getAllRecords, getRecentRecords } from './quality/history.js'

import { generateQualityReport } from './reports/generate.js'
import { writeFileSync, mkdirSync } from 'fs'
import { join } from 'path'
import { createHash } from 'crypto'
import { WorkerPool, type PoolConfig } from './workers/pool.js'

export interface PipelineOpts {
  type: string
  count: number
  channel?: string
  certId?: string
  domain?: string
  dryRun?: boolean
  selfCritique?: boolean
  critiqueModel?: string
  _prompt?: string
  workers?: PoolConfig
  model?: string
  preloadCorpus?: boolean
  onProgress?: (stats: PipelineStats) => void
}

export interface PipelineStats {
  type: string
  generated: number
  stored: number
  failed: number
  skipped: number
  total: number
  elapsed: number
  throughput: number
  eta: number
  workerStats: ReturnType<WorkerPool['allStats']>
}

async function buildPrompt(opts: PipelineOpts): Promise<string> {
  if (opts._prompt) return opts._prompt

  const { buildQuestionPrompt }     = await import('./prompts/question.js')
  const { buildBlogPrompt }         = await import('./prompts/blog-post.js')
  const { buildCertPrompt }         = await import('./prompts/certification.js')
  const { buildFlashcardPrompt }    = await import('./prompts/flashcard.js')
  const { buildChallengePrompt }    = await import('./prompts/coding-challenge.js')
  const { buildLearningPathPrompt } = await import('./prompts/learning-path.js')

  switch (opts.type) {
    case 'question':
      return buildQuestionPrompt(opts.channel ?? 'system-design')
    case 'blog_post':
      return buildBlogPrompt(opts.channel ?? 'system-design')
    case 'certification':
      return buildCertPrompt(opts.certId ?? 'aws-saa', opts.domain ?? 'General')
    case 'flashcard':
      return buildFlashcardPrompt(undefined, opts.channel)
    case 'coding_challenge':
      return buildChallengePrompt(opts.channel ?? 'Design & Implementation')
    case 'learning_path':
      return buildLearningPathPrompt(opts.channel)
    default:
      throw new Error(`Unknown content type: ${opts.type}`)
  }
}

export async function runPipeline(opts: PipelineOpts): Promise<PipelineStats> {
  // Pre-load existing content into the TF-IDF corpus so duplicates are caught
  // even on the first item of a new run.
  if (opts.preloadCorpus !== false) {
    loadCorpusFromDisk()
  }

  const pool  = new WorkerPool(opts.workers)
  const model = opts.model ?? 'opencode/big-pickle'
  const start = Date.now()
  const stats: PipelineStats = {
    type: opts.type, generated: 0, stored: 0, failed: 0, skipped: 0,
    total: opts.count, elapsed: 0, throughput: 0, eta: 0,
    workerStats: pool.allStats(),
  }

  const report = () => {
    stats.elapsed    = (Date.now() - start) / 1000
    stats.throughput = stats.elapsed > 0 ? stats.stored / stats.elapsed : 0
    const done       = stats.stored + stats.failed + stats.skipped
    stats.eta        = stats.throughput > 0 ? (opts.count - done) / stats.throughput : 0
    stats.workerStats = pool.allStats()
    opts.onProgress?.(stats)
  }

  await Promise.all(Array.from({ length: opts.count }, async () => {
    try {
      // Stage 1: Build prompt
      const prompt = await pool.prompter.run(() => buildPrompt(opts))
      const hash   = createHash('sha256').update(prompt).digest('hex')

      if (await isAlreadyRun(hash)) {
        stats.skipped++; report(); return
      }

      // Stage 2: Generate (AI — main bottleneck)
      const raw     = await pool.generator.run(() => callOpencode(prompt, model))
      const content = parseResponse(raw)
      if (!content) {
        console.error(`[pipeline] Failed to parse response for type=${opts.type}`)
        stats.failed++; report(); return
      }
      stats.generated++

      // Stage 3: Validate + dedup + score
      const parsed = await pool.validator.run(async () => {
        const schema    = getSchema(opts.type)
        const augmented = { ...(content as object), type: opts.type, channel: opts.channel }
        if (opts.certId) (augmented as Record<string, unknown>)['certId'] = opts.certId
        if (opts.domain) (augmented as Record<string, unknown>)['domain'] = opts.domain

        const result = schema.safeParse(augmented)
        if (!result.success) {
          const issues = result.error.issues.map(i => `${i.path.join('.')}: ${i.message}`).join('; ')
          throw Object.assign(new Error(`Validation failed: ${issues}`), { isValidation: true })
        }

        const data = result.data as Record<string, unknown>

        if (isDuplicate(data, opts.type)) {
          throw Object.assign(new Error('Duplicate'), { isDuplicate: true })
        }

        const recentRecords = getRecentRecords(opts.type, 50)
        const threshold = computeAdaptiveThreshold(opts.type, recentRecords, opts.channel)
        const scoreResult = scoreContentDetailed(data, opts.type)
        if (scoreResult.total < threshold) {
          throw Object.assign(
            new Error(`Low quality score: ${scoreResult.total} < ${threshold}`),
            { isLowQuality: true, score: scoreResult.total },
          )
        }

        return { data, scoreResult, threshold }
      })

      // Stage 4: Enrich
      const enriched = await pool.enricher.run(() =>
        enrich({
          ...parsed.data,
          qualityScore: parsed.scoreResult.total,
          _dimStructure: parsed.scoreResult.dimensions.structure,
          _dimDepth: parsed.scoreResult.dimensions.depth,
          _dimAccuracy: parsed.scoreResult.dimensions.accuracy,
          _dimUniqueness: parsed.scoreResult.dimensions.uniqueness,
          _dimRichness: parsed.scoreResult.dimensions.richness,
          _thresholdAt: parsed.threshold,
          sourcePromptHash: hash,
        }),
      )

      // Stage 4.5: Self-critique (optional — enabled by --self-critique flag)
      const critiqued = opts.selfCritique
        ? await pool.critiquer.run(() =>
            critiqueItem(
              enriched,
              opts.type,
              opts.critiqueModel ?? model,
            )
          )
        : enriched

      // Stage 5: Store
      await pool.storer.run(async () => {
        if (opts.dryRun) {
          const critiqueInfo = opts.selfCritique
            ? ` critique=${(critiqued as Record<string, unknown>)['critiqueScore'] ?? '?'}`
            : ''
          process.stdout.write(
            `DRY RUN [${opts.type}] score=${parsed.scoreResult.total}${critiqueInfo}: ${JSON.stringify(critiqued).slice(0, 120)}\n`,
          )
        } else {
          await storeContent(critiqued, hash)
        }
      })

      stats.stored++
    } catch (e: unknown) {
      const err = e as Record<string, unknown>
      if (err['isDuplicate']) {
        stats.skipped++; report(); return
      } else if (e instanceof CritiqueFailError) {
        console.error(`[pipeline] Critique failed (score=${e.score}): ${e.issues.join('; ')}`)
      } else if (err['isValidation']) {
        console.error(`[pipeline] Validation: ${(e as Error).message}`)
      } else if (err['isLowQuality']) {
        console.error(`[pipeline] Low quality (score=${err['score']}) — dropping item`)
      } else {
        console.error(`[pipeline] Error:`, (e as Error).message ?? e)
      }
      stats.failed++
    }
    report()
  }))

  report()

  const allRecords = getAllRecords()
  const qualityReport = generateQualityReport(`run-${start}`, allRecords)
  mkdirSync('pipeline/reports', { recursive: true })
  writeFileSync(
    join('pipeline/reports', `quality-${start}.json`),
    JSON.stringify(qualityReport, null, 2),
  )
  console.log('\n=== Quality Report ===')
  for (const [type, t] of Object.entries(qualityReport.byType)) {
    const trend = t.trend === 'up' ? '↑' : t.trend === 'down' ? '↓' : '→'
    console.log(`  ${type}: mean=${t.mean} median=${t.median} stddev=${t.stddev} ${trend} (n=${t.count})`)
  }

  return stats
}
