// 5-dimension quality score: structure 25% + depth 20% + accuracy 20% + uniqueness 20% + richness 15%

import { uniquenessScore } from './duplicate.js'

const REQUIRED_FIELDS: Record<string, string[]> = {
  question:         ['question', 'answer', 'tldr', 'eli5', 'channel', 'difficulty', 'tags'],
  flashcard:        ['front', 'back', 'channel', 'difficulty'],
  blog_post:        ['title', 'slug', 'summary', 'body', 'channel', 'tags', 'readingTime'],
  certification:    ['certId', 'domain', 'question', 'options', 'correctIndex', 'explanation'],
  coding_challenge: ['title', 'description', 'difficulty', 'category', 'solutionJs', 'solutionPy', 'testCases'],
}

const DEPTH_TARGETS: Record<string, { field: string; min: number; max: number }[]> = {
  question:         [{ field: 'answer', min: 150, max: 500 }, { field: 'tldr', min: 20, max: 150 }],
  flashcard:        [{ field: 'back', min: 20, max: 400 }],
  blog_post:        [{ field: 'body', min: 2000, max: 8000 }, { field: 'summary', min: 100, max: 400 }],
  certification:    [{ field: 'explanation', min: 100, max: 1000 }],
  coding_challenge: [{ field: 'description', min: 100, max: 2000 }, { field: 'solutionJs', min: 50, max: 5000 }],
}

function checkStructure(item: Record<string, unknown>, type: string): number {
  const required = REQUIRED_FIELDS[type] ?? []
  if (!required.length) return 100
  const present = required.filter(f => {
    const v = item[f]
    return v !== undefined && v !== null && v !== ''
  })
  return Math.round((present.length / required.length) * 100)
}

function checkDepth(item: Record<string, unknown>, type: string): number {
  const targets = DEPTH_TARGETS[type] ?? []
  if (!targets.length) return 80
  const scores = targets.map(({ field, min, max }) => {
    const val = item[field]
    if (typeof val !== 'string') return 0
    const len = val.length
    if (len < min) return Math.round((len / min) * 70)
    if (len > max) return 80
    return 100
  })
  return Math.round(scores.reduce((a, b) => a + b, 0) / scores.length)
}

function checkAccuracy(item: Record<string, unknown>, _type: string): number {
  const str = JSON.stringify(item)
  return /(?:^|[^a-z])(?:TODO|PLACEHOLDER|FIXME|TBD)(?:[^a-z]|$)/i.test(str) ? 0 : 100
}

const ANALOGY_PATTERNS = /\b(imagine|think of it as|is like|similar to|much like|analogy|picture this|compare this to|in other words|just as|think about it like|put simply|in simpler terms)\b/i

function checkRichness(item: Record<string, unknown>, type: string): number {
  if (type !== 'blog_post') return 100
  const body = (item.body as string) ?? ''
  let score = 0

  // 1. Mermaid diagram (0-30 points): ```mermaid ... ```
  const hasMermaid = /```mermaid[\s\S]*?```/i.test(body)
  if (hasMermaid) score += 30

  // 2. Code blocks (0-25 points): 2+ fenced code blocks with language tags
  const codeBlocks = body.match(/```\w+[\s\S]*?```/g)
  if (codeBlocks && codeBlocks.length >= 2) score += 25
  else if (codeBlocks && codeBlocks.length === 1) score += 12

  // 3. Analogies (0-25 points): analogy patterns in body
  if (ANALOGY_PATTERNS.test(body)) score += 25

  // 4. Flow / architecture narrative (0-20 points):
  //    Look for step indicators or process descriptions
  const flowPatterns = /\b(steps? to |process of |workflow|architecture|pipeline|sequence|follow these|first[,:]|second[,:]|finally[,:]|phase [0-9]|step [0-9])\b/i
  if (flowPatterns.test(body)) score += 20

  return score
}

export function scoreContent(item: Record<string, unknown>, type: string): number {
  if (!REQUIRED_FIELDS[type]) return 0
  const structure  = checkStructure(item, type)
  const depth      = checkDepth(item, type)
  const accuracy   = checkAccuracy(item, type)
  const uniqueness = uniquenessScore(item, type)
  const richness   = checkRichness(item, type)

  return Math.round(structure * 0.25 + depth * 0.20 + accuracy * 0.20 + uniqueness * 0.20 + richness * 0.15)
}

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
