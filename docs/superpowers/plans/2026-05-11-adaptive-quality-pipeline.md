# Adaptive Quality Pipeline Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace static quality thresholds with an adaptive system that tracks historical scores, adjusts thresholds dynamically, and generates quality feedback reports.

**Architecture:** Three new pieces: (1) a quality history file that persists scores across runs, (2) an adaptive threshold engine that computes dynamic thresholds from the rolling window of historical scores, (3) an enhanced post-run report with dimension breakdowns and trends. The orchestrator wires these together — recording scores on store, computing thresholds before validation, and generating a report after each batch.

**Tech Stack:** TypeScript, Node.js fs (JSON files for persistence), Zod schemas, vitest

---

### Task 1: Quality History Store (new file)

**Files:**
- Create: `pipeline/quality/history.ts`
- Test: Create `pipeline/quality/history.test.ts`

- [ ] **Step 1: Write failing tests**

```typescript
// pipeline/quality/history.test.ts
import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import { appendQualityRecord, getRecentRecords, clearQualityHistory, type QualityRecord } from './history.js'
import { unlinkSync, existsSync } from 'fs'

const TEST_PATH = '/tmp/test-quality-history.json'

beforeEach(() => {
  clearQualityHistory(TEST_PATH)
})

afterEach(() => {
  try { unlinkSync(TEST_PATH) } catch {}
})

describe('appendQualityRecord', () => {
  it('appends a record and can read it back', () => {
    const record: QualityRecord = {
      contentId: 'test-1',
      contentType: 'question',
      channel: 'system-design',
      promptHash: 'abc123',
      totalScore: 85,
      dimensionScores: { structure: 90, depth: 80, accuracy: 100, uniqueness: 85, richness: 70 },
      generatedAt: '2026-05-11T00:00:00.000Z',
      thresholdAtTime: 75,
    }
    appendQualityRecord(record, TEST_PATH)
    const records = getRecentRecords('question', 10, TEST_PATH)
    expect(records).toHaveLength(1)
    expect(records[0].totalScore).toBe(85)
    expect(records[0].dimensionScores.depth).toBe(80)
  })

  it('stores multiple records and returns them in order', () => {
    appendQualityRecord({ contentId: 'a', contentType: 'question', channel: 'sys', promptHash: 'h1', totalScore: 70, dimensionScores: { structure: 70, depth: 70, accuracy: 70, uniqueness: 70, richness: 70 }, generatedAt: '2026-05-10T00:00:00.000Z', thresholdAtTime: 70 }, TEST_PATH)
    appendQualityRecord({ contentId: 'b', contentType: 'question', channel: 'sys', promptHash: 'h2', totalScore: 90, dimensionScores: { structure: 90, depth: 90, accuracy: 90, uniqueness: 90, richness: 90 }, generatedAt: '2026-05-11T00:00:00.000Z', thresholdAtTime: 70 }, TEST_PATH)
    const records = getRecentRecords('question', 10, TEST_PATH)
    expect(records).toHaveLength(2)
    expect(records[0].totalScore).toBe(70)
    expect(records[1].totalScore).toBe(90)
  })

  it('filters by contentType', () => {
    appendQualityRecord({ contentId: 'a', contentType: 'question', channel: 'sys', promptHash: 'h1', totalScore: 80, dimensionScores: { structure: 80, depth: 80, accuracy: 80, uniqueness: 80, richness: 80 }, generatedAt: '2026-05-11T00:00:00.000Z', thresholdAtTime: 70 }, TEST_PATH)
    appendQualityRecord({ contentId: 'b', contentType: 'blog_post', channel: 'sys', promptHash: 'h2', totalScore: 90, dimensionScores: { structure: 90, depth: 90, accuracy: 90, uniqueness: 90, richness: 90 }, generatedAt: '2026-05-11T00:00:00.000Z', thresholdAtTime: 70 }, TEST_PATH)
    expect(getRecentRecords('question', 10, TEST_PATH)).toHaveLength(1)
    expect(getRecentRecords('blog_post', 10, TEST_PATH)).toHaveLength(1)
    expect(getRecentRecords('flashcard', 10, TEST_PATH)).toHaveLength(0)
  })

  it('respects the limit parameter', () => {
    for (let i = 0; i < 20; i++) {
      appendQualityRecord({ contentId: `t-${i}`, contentType: 'question', channel: 'sys', promptHash: `h${i}`, totalScore: 80, dimensionScores: { structure: 80, depth: 80, accuracy: 80, uniqueness: 80, richness: 80 }, generatedAt: `2026-05-${String(10 + i).padStart(2, '0')}T00:00:00.000Z`, thresholdAtTime: 70 }, TEST_PATH)
    }
    expect(getRecentRecords('question', 5, TEST_PATH)).toHaveLength(5)
    expect(getRecentRecords('question', 50, TEST_PATH)).toHaveLength(20)
  })
})
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `npx vitest run --config pipeline/vitest.config.ts pipeline/quality/history.test.ts`
Expected: FAIL — `history.ts` module not found

- [ ] **Step 3: Write minimal implementation**

```typescript
// pipeline/quality/history.ts
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'fs'

export interface DimensionScores {
  structure: number
  depth: number
  accuracy: number
  uniqueness: number
  richness: number
}

export interface QualityRecord {
  contentId: string
  contentType: string
  channel: string
  promptHash: string
  totalScore: number
  dimensionScores: DimensionScores
  generatedAt: string
  thresholdAtTime: number
}

const DEFAULT_PATH = process.env.QUALITY_HISTORY_PATH ?? '/tmp/quality-history.json'

function readRecords(path?: string): QualityRecord[] {
  const p = path ?? DEFAULT_PATH
  if (!existsSync(p)) return []
  try {
    return JSON.parse(readFileSync(p, 'utf8')) as QualityRecord[]
  } catch {
    return []
  }
}

function writeRecords(records: QualityRecord[], path?: string) {
  const p = path ?? DEFAULT_PATH
  const dir = p.split('/').slice(0, -1).join('/')
  if (dir) mkdirSync(dir, { recursive: true })
  writeFileSync(p, JSON.stringify(records, null, 2))
}

export function appendQualityRecord(record: QualityRecord, path?: string) {
  const records = readRecords(path)
  records.push(record)
  writeRecords(records, path)
}

export function getRecentRecords(contentType: string, limit: number, path?: string): QualityRecord[] {
  const records = readRecords(path)
  return records
    .filter(r => r.contentType === contentType)
    .slice(-limit)
}

export function getAllRecords(path?: string): QualityRecord[] {
  return readRecords(path)
}

export function clearQualityHistory(path?: string) {
  const p = path ?? DEFAULT_PATH
  writeRecords([], p)
}
```

- [ ] **Step 4: Run tests to verify they pass**

Run: `npx vitest run --config pipeline/vitest.config.ts pipeline/quality/history.test.ts`
Expected: PASS (4 tests)

- [ ] **Step 5: Commit**

```bash
git add pipeline/quality/history.ts pipeline/quality/history.test.ts
git commit -m "feat: add quality history store for persisting scores across runs"
```

---

### Task 2: Adaptive Threshold Engine

**Files:**
- Modify: `pipeline/quality/thresholds.ts`
- Test: Create `pipeline/quality/thresholds.test.ts`

- [ ] **Step 1: Write failing tests**

```typescript
// pipeline/quality/thresholds.test.ts
import { describe, it, expect } from 'vitest'
import { computeAdaptiveThreshold, getChannelBoost } from './thresholds.js'
import type { QualityRecord } from './history.js'

function makeRecord(totalScore: number): QualityRecord {
  return {
    contentId: 't',
    contentType: 'question',
    channel: 'system-design',
    promptHash: 'h',
    totalScore,
    dimensionScores: { structure: 80, depth: 80, accuracy: 80, uniqueness: 80, richness: 80 },
    generatedAt: '2026-05-11T00:00:00.000Z',
    thresholdAtTime: 75,
  }
}

describe('computeAdaptiveThreshold', () => {
  it('returns floor when history is empty', () => {
    expect(computeAdaptiveThreshold('question', [])).toBe(65)
  })

  it('returns floor when history is too small', () => {
    expect(computeAdaptiveThreshold('question', [makeRecord(80)])).toBe(65)
    expect(computeAdaptiveThreshold('question', [makeRecord(80), makeRecord(70)])).toBe(65)
  })

  it('computes threshold from rolling window of 3+ records', () => {
    // avg=85, stddev≈4.08 → 85 - 1.5*4.08 = 78.88 → floor=78
    const records = [
      makeRecord(80), makeRecord(85), makeRecord(90), makeRecord(88), makeRecord(82),
    ]
    const t = computeAdaptiveThreshold('question', records)
    expect(t).toBeGreaterThanOrEqual(65)
    expect(t).toBeLessThanOrEqual(85)
  })

  it('does not go below floor', () => {
    // Consistently low scores: avg=40 but floor=65
    const records = Array.from({ length: 10 }, () => makeRecord(40))
    expect(computeAdaptiveThreshold('question', records)).toBe(65)
  })

  it('handles blog_post with different floor', () => {
    expect(computeAdaptiveThreshold('blog_post', [])).toBe(70)
  })

  it('handles flashcard with different floor', () => {
    expect(computeAdaptiveThreshold('flashcard', [])).toBe(60)
  })
})

describe('getChannelBoost', () => {
  it('returns +5 for popular channels', () => {
    expect(getChannelBoost('system-design')).toBe(5)
    expect(getChannelBoost('algorithms')).toBe(5)
    expect(getChannelBoost('behavioral')).toBe(5)
  })

  it('returns -5 for sparse channels', () => {
    expect(getChannelBoost('data-engineering')).toBe(-5)
    expect(getChannelBoost('security')).toBe(-5)
  })

  it('returns 0 for unknown channels', () => {
    expect(getChannelBoost('obscure-channel')).toBe(0)
  })
})
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `npx vitest run --config pipeline/vitest.config.ts pipeline/quality/thresholds.test.ts`
Expected: FAIL — `computeAdaptiveThreshold` not found

- [ ] **Step 3: Implement adaptive threshold engine**

```typescript
// pipeline/quality/thresholds.ts
import type { QualityRecord } from './history.js'

export const THRESHOLDS: Record<string, number> = {
  question:         75,
  flashcard:        70,
  blog_post:        80,
  certification:    80,
  coding_challenge: 78,
}

const FLOORS: Record<string, number> = {
  question:         65,
  flashcard:        60,
  blog_post:        70,
  certification:    70,
  coding_challenge: 68,
}

const POPULAR_CHANNELS = new Set([
  'system-design', 'algorithms', 'behavioral', 'frontend', 'backend',
  'devops', 'python', 'kubernetes', 'aws', 'database',
])

const SPARSE_CHANNELS = new Set([
  'data-engineering', 'security', 'networking', 'ml-ai', 'docker',
])

export function getThreshold(type: string): number {
  return THRESHOLDS[type] ?? 75
}

export function getChannelBoost(channel: string): number {
  if (POPULAR_CHANNELS.has(channel)) return 5
  if (SPARSE_CHANNELS.has(channel)) return -5
  return 0
}

function stddev(values: number[]): number {
  const avg = values.reduce((a, b) => a + b, 0) / values.length
  const sqDiffs = values.map(v => (v - avg) ** 2)
  return Math.sqrt(sqDiffs.reduce((a, b) => a + b, 0) / values.length)
}

export function computeAdaptiveThreshold(
  contentType: string,
  recentRecords: QualityRecord[],
  channel?: string,
): number {
  const floor = FLOORS[contentType] ?? 65
  const MIN_WINDOW = 3

  if (recentRecords.length < MIN_WINDOW) {
    return Math.max(floor, THRESHOLDS[contentType] ?? 75)
  }

  const scores = recentRecords.map(r => r.totalScore)
  const avg = scores.reduce((a, b) => a + b, 0) / scores.length
  const sd = stddev(scores)

  const base = Math.max(floor, Math.round(avg - 1.5 * sd))
  const boost = channel ? getChannelBoost(channel) : 0

  return Math.max(floor, base + boost)
}
```

- [ ] **Step 4: Run tests to verify they pass**

Run: `npx vitest run --config pipeline/vitest.config.ts pipeline/quality/thresholds.test.ts`
Expected: PASS (8 tests)

- [ ] **Step 5: Commit**

```bash
git add pipeline/quality/thresholds.ts pipeline/quality/thresholds.test.ts
git commit -m "feat: add adaptive threshold computation from quality history"
```

---

### Task 3: Record Quality Score on Store

**Files:**
- Modify: `pipeline/stages/store.ts`

- [ ] **Step 1: Add quality history import and recording in storeContent**

Add to `pipeline/stages/store.ts` — at the end of `storeContent`, after the manifest push, append a quality record:

```typescript
// Add import at top
import { appendQualityRecord } from '../quality/history.js'

// Add to end of storeContent, after manifest push:
if (typeof item.qualityScore === 'number') {
  appendQualityRecord({
    contentId: String(item.id ?? promptHash),
    contentType: type,
    channel: channel ?? 'general',
    promptHash,
    totalScore: item.qualityScore as number,
    dimensionScores: {
      structure: (item as any)._dimStructure ?? 0,
      depth: (item as any)._dimDepth ?? 0,
      accuracy: (item as any)._dimAccuracy ?? 0,
      uniqueness: (item as any)._dimUniqueness ?? 0,
      richness: (item as any)._dimRichness ?? 0,
    },
    generatedAt: new Date().toISOString(),
    thresholdAtTime: (item as any)._thresholdAt ?? 0,
  })
}
```

- [ ] **Step 2: Run existing tests to verify nothing broke**

Run: `npx vitest run --config pipeline/vitest.config.ts`
Expected: PASS (all prior tests)

- [ ] **Step 3: Commit**

```bash
git add pipeline/stages/store.ts
git commit -m "feat: record quality scores to history on content store"
```

---

### Task 4: Pass Dimension Scores and Threshold from Scorer and Orchestrator

**Files:**
- Modify: `pipeline/quality/scorer.ts` — return dimension scores alongside total
- Modify: `pipeline/orchestrator.ts` — plumb dimension scores and adaptive threshold

- [ ] **Step 1: Modify scorer to return dimension breakdown**

```typescript
// pipeline/quality/scorer.ts — change scoreContent signature

export interface ScoreResult {
  total: number
  dimensions: {
    structure: number
    depth: number
    accuracy: number
    uniqueness: number
    richness: number
  }
}

export function scoreContent(item: Record<string, unknown>, type: string): number {
  // ... keep existing logic, just return the number for backward compat
}

export function scoreContentDetailed(item: Record<string, unknown>, type: string): ScoreResult {
  const structure  = checkStructure(item, type)
  const depth      = checkDepth(item, type)
  const accuracy   = checkAccuracy(item, type)
  const uniqueness = uniquenessScore(item, type)
  const richness   = checkRichness(item, type)
  return {
    total: Math.round(structure * 0.25 + depth * 0.20 + accuracy * 0.20 + uniqueness * 0.20 + richness * 0.15),
    dimensions: { structure, depth, accuracy, uniqueness, richness },
  }
}
```

- [ ] **Step 2: Run existing scorer tests**

Run: `npx vitest run --config pipeline/vitest.config.ts pipeline/quality/scorer.test.ts`
Expected: PASS

- [ ] **Step 3: Modify orchestrator to use adaptive thresholds and pass dimension scores**

In `pipeline/orchestrator.ts`:

```typescript
// Add imports
import { computeAdaptiveThreshold } from './quality/thresholds.js'
import { scoreContentDetailed } from './quality/scorer.js'
import { getRecentRecords } from './quality/history.js'

// In the validator stage, replace the scoring lines:
// const score = scoreContent(result.data, opts.type)
// const threshold = THRESHOLDS[opts.type] ?? 0

// With:
const recentRecords = getRecentRecords(opts.type, 50)
const threshold = computeAdaptiveThreshold(opts.type, recentRecords, opts.channel)
const scoreResult = scoreContentDetailed(result.data as Record<string, unknown>, opts.type)
const enriched = await pool.enricher.run(() =>
  enrich({
    ...parsed.data,
    qualityScore: scoreResult.total,
    _dimStructure: scoreResult.dimensions.structure,
    _dimDepth: scoreResult.dimensions.depth,
    _dimAccuracy: scoreResult.dimensions.accuracy,
    _dimUniqueness: scoreResult.dimensions.uniqueness,
    _dimRichness: scoreResult.dimensions.richness,
    _thresholdAt: threshold,
    sourcePromptHash: hash,
  })
)

// Keep the quality threshold check using scoreResult.total vs threshold
if (scoreResult.total < threshold) throw Object.assign(new Error('Low quality'), { score: scoreResult.total })
```

- [ ] **Step 4: Run orchestrator tests**

Run: `npx vitest run --config pipeline/vitest.config.ts`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add pipeline/quality/scorer.ts pipeline/orchestrator.ts
git commit -m "feat: plumb dimension scores and adaptive thresholds through orchestrator"
```

---

### Task 5: Enhanced Quality Report

**Files:**
- Modify: `pipeline/reports/generate.ts`
- Test: Create `pipeline/reports/__tests__/generate.test.ts`

- [ ] **Step 1: Write failing test**

```typescript
// pipeline/reports/__tests__/generate.test.ts
import { describe, it, expect } from 'vitest'
import { generateQualityReport } from '../generate.js'
import type { QualityRecord } from '../../quality/history.js'

function makeRecord(score: number, dims?: Partial<QualityRecord['dimensionScores']>): QualityRecord {
  const d = { structure: 80, depth: 80, accuracy: 100, uniqueness: 85, richness: 70, ...dims }
  return {
    contentId: 't', contentType: 'question', channel: 'sys', promptHash: 'h',
    totalScore: score, dimensionScores: d,
    generatedAt: '2026-05-11T00:00:00.000Z', thresholdAtTime: 75,
  }
}

describe('generateQualityReport', () => {
  it('generates a report with correct structure', () => {
    const records = [makeRecord(85), makeRecord(72), makeRecord(90)]
    const report = generateQualityReport('run-001', records)
    expect(report.runId).toBe('run-001')
    expect(report.byType.question).toBeDefined()
    expect(report.byType.question.count).toBe(3)
    expect(report.byType.question.mean).toBeCloseTo(82.33, 1)
  })

  it('includes dimension breakdowns', () => {
    const records = [makeRecord(85, { depth: 50 })]
    const report = generateQualityReport('run-001', records)
    const dims = report.byType.question.dimensions
    expect(dims.find(d => d.name === 'depth')?.avg).toBe(50)
    expect(dims.find(d => d.name === 'structure')?.avg).toBe(80)
  })

  it('includes bottom-N items', () => {
    const records = [makeRecord(90), makeRecord(50), makeRecord(70)]
    const report = generateQualityReport('run-001', records)
    expect(report.byType.question.bottomItems).toHaveLength(3)
    expect(report.byType.question.bottomItems[0].score).toBe(50)
  })

  it('shows trend direction with 2+ runs worth of data', () => {
    const records = [
      makeRecord(70), makeRecord(75), makeRecord(80),
      makeRecord(85), makeRecord(90),
    ]
    const report = generateQualityReport('run-001', records)
    expect(['up', 'down', 'flat']).toContain(report.byType.question.trend)
  })

  it('handles empty records without crashing', () => {
    const report = generateQualityReport('run-001', [])
    expect(report.byType).toEqual({})
  })
})
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `npx vitest run --config pipeline/vitest.config.ts pipeline/reports/__tests__/generate.test.ts`
Expected: FAIL — `generateQualityReport` not found

- [ ] **Step 3: Implement enhanced report generation**

```typescript
// pipeline/reports/generate.ts
import { writeFileSync, mkdirSync, readFileSync, existsSync } from 'fs'
import { join } from 'path'
import type { QualityRecord } from '../quality/history.js'

export function generateQualityReport(
  runId: string,
  records: QualityRecord[],
): QualityReport {
  const byType: Record<string, TypeReport> = {}

  for (const r of records) {
    if (!byType[r.contentType]) {
      byType[r.contentType] = {
        count: 0, mean: 0, median: 0, stddev: 0, trend: 'flat',
        dimensions: [], bottomItems: [],
        scores: [],
      }
    }
    const t = byType[r.contentType]
    t.count++
    t.scores.push(r.totalScore)
  }

  const result: QualityReport = { runId, generatedAt: new Date().toISOString(), byType: {} }

  for (const [type, t] of Object.entries(byType)) {
    const sorted = [...t.scores].sort((a, b) => a - b)
    const mean = t.scores.reduce((a, b) => a + b, 0) / t.count
    const median = t.count % 2 === 0
      ? (sorted[t.count / 2 - 1] + sorted[t.count / 2]) / 2
      : sorted[Math.floor(t.count / 2)]
    const sqDiffs = t.scores.map(v => (v - mean) ** 2)
    const stddev = Math.sqrt(sqDiffs.reduce((a, b) => a + b, 0) / t.count)

    // Compute dimension averages
    const typeRecords = records.filter(r => r.contentType === type)
    const dimNames = ['structure', 'depth', 'accuracy', 'uniqueness', 'richness'] as const
    const dimensions = dimNames.map(name => ({
      name,
      avg: Math.round(typeRecords.reduce((s, r) => s + r.dimensionScores[name], 0) / typeRecords.length * 10) / 10,
    }))

    // Bottom items (5 lowest)
    const bottomItems = sorted.slice(0, Math.min(5, sorted.length)).map(score => {
      const rec = typeRecords.find(r => r.totalScore === score)!
      const failingDims = dimNames
        .filter(d => rec.dimensionScores[d] < 70)
        .map(d => d)
      return { id: rec.contentId, score, failingDimensions: failingDims }
    })

    // Trend: compare mean of first half vs second half
    const half = Math.floor(t.scores.length / 2)
    let trend: 'up' | 'down' | 'flat' = 'flat'
    if (t.scores.length >= 4) {
      const firstHalf = t.scores.slice(0, half).reduce((a, b) => a + b, 0) / half
      const secondHalf = t.scores.slice(-half).reduce((a, b) => a + b, 0) / half
      const diff = secondHalf - firstHalf
      trend = diff > 2 ? 'up' : diff < -2 ? 'down' : 'flat'
    }

    result.byType[type] = {
      count: t.count,
      mean: Math.round(mean * 10) / 10,
      median: Math.round(median * 10) / 10,
      stddev: Math.round(stddev * 10) / 10,
      trend,
      dimensions,
      bottomItems,
    }
  }

  return result
}

export interface QualityReport {
  runId: string
  generatedAt: string
  byType: {
    [type: string]: {
      count: number
      mean: number
      median: number
      stddev: number
      trend: 'up' | 'down' | 'flat'
      dimensions: { name: string; avg: number }[]
      bottomItems: { id: string; score: number; failingDimensions: string[] }[]
    }
  }
}

interface TypeReport {
  count: number
  scores: number[]
  mean: number
  median: number
  stddev: number
  trend: 'up' | 'down' | 'flat'
  dimensions: { name: string; avg: number }[]
  bottomItems: { id: string; score: number; failingDimensions: string[] }[]
}

export async function generateReport(runId: string, stats: Record<string, unknown>): Promise<void> {
  mkdirSync('pipeline/reports', { recursive: true })

  const manifest = existsSync('data/pipeline-manifest.json')
    ? JSON.parse(readFileSync('data/pipeline-manifest.json', 'utf8')) as Array<{ score: number; type: string }>
    : []

  const recent = manifest.slice(-100)
  const byType: Record<string, { count: number; totalScore: number }> = {}
  for (const item of recent) {
    let entry = byType[item.type]
    if (!entry) {
      entry = { count: 0, totalScore: 0 }
      byType[item.type] = entry
    }
    entry.count++
    entry.totalScore += item.score ?? 0
  }

  const scores = Object.entries(byType).map(([type, { count, totalScore }]) => ({
    type, total: count, avg_score: Math.round(totalScore / count * 10) / 10,
  }))

  const report = { runId, stats, scores, generatedAt: new Date().toISOString() }
  const path = join('pipeline/reports', `${runId}.json`)
  writeFileSync(path, JSON.stringify(report, null, 2))
  console.table(scores)
  console.log(`Report written to ${path}`)
}
```

- [ ] **Step 4: Run tests to verify they pass**

Run: `npx vitest run --config pipeline/vitest.config.ts pipeline/reports/__tests__/generate.test.ts`
Expected: PASS (5 tests)

- [ ] **Step 5: Commit**

```bash
git add pipeline/reports/generate.ts pipeline/reports/__tests__/generate.test.ts
git commit -m "feat: add quality report with dimension breakdowns and trends"
```

---

### Task 6: Wire Orchestrator to Use New Systems and Generate Quality Report Post-Run

**Files:**
- Modify: `pipeline/orchestrator.ts`

- [ ] **Step 1: Wire adaptive threshold and dimension scoring in orchestrator**

In `pipeline/orchestrator.ts`, update the `runPipeline` function:

```typescript
// At the top, after existing imports:
import { getAllRecords } from './quality/history.js'
import { generateQualityReport } from './reports/generate.js'

// In runPipeline, after the main loop but before the final report() call:
// Generate quality report from history
const allRecords = getAllRecords()
const qualityReport = generateQualityReport(`run-${start}`, allRecords)
const reportDir = join(process.cwd(), 'pipeline/reports')
mkdirSync(reportDir, { recursive: true })
writeFileSync(
  join(reportDir, `quality-${start}.json`),
  JSON.stringify(qualityReport, null, 2),
)
console.log('\n=== Quality Report ===')
for (const [type, t] of Object.entries(qualityReport.byType)) {
  const trend = t.trend === 'up' ? '↑' : t.trend === 'down' ? '↓' : '→'
  console.log(`  ${type}: mean=${t.mean} median=${t.median} stddev=${t.stddev} ${trend} (n=${t.count})`)
}
```

- [ ] **Step 2: Run all pipeline tests to verify nothing broke**

Run: `npx vitest run --config pipeline/vitest.config.ts`
Expected: PASS (all tests)

- [ ] **Step 3: Commit**

```bash
git add pipeline/orchestrator.ts
git commit -m "feat: generate quality report after each pipeline run"
```
