// 4-dimension quality score: structure 30% + depth 25% + accuracy 25% + uniqueness 20%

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
  blog_post:        [{ field: 'body', min: 800, max: 5000 }, { field: 'summary', min: 50, max: 300 }],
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

export function scoreContent(item: Record<string, unknown>, type: string): number {
  if (!REQUIRED_FIELDS[type]) return 0
  const structure  = checkStructure(item, type)
  const depth      = checkDepth(item, type)
  const accuracy   = checkAccuracy(item, type)
  const uniqueness = uniquenessScore(item, type)

  return Math.round(structure * 0.30 + depth * 0.25 + accuracy * 0.25 + uniqueness * 0.20)
}
