#!/usr/bin/env node
/**
 * pipeline/generate.ts
 * Runs all daily generation jobs in parallel.
 * Usage: tsx pipeline/generate.ts [--questions N] [--blog N] [--flashcards N] [--certs N] [--challenges N]
 */
import { runDailyQuestions } from './jobs/daily-questions.js'
import { runDailyBlog } from './jobs/daily-blog.js'
import { runDailyFlashcards } from './jobs/daily-flashcards.js'
import { runDailyCerts } from './jobs/daily-certs.js'
import { runDailyChallenges } from './jobs/daily-challenges.js'

const args = process.argv.slice(2)
const get = (flag: string, def: number) => {
  const i = args.indexOf(flag)
  return i !== -1 ? parseInt(args[i + 1] ?? String(def), 10) : def
}

const counts = {
  questions:  get('--questions',  20),
  blog:       get('--blog',        3),
  flashcards: get('--flashcards', 10),
  certs:      get('--certs',      15),
  challenges: get('--challenges',  3),
}

console.log('🚀 Starting parallel generation:', counts)
const start = Date.now()

const results = await Promise.allSettled([
  runDailyQuestions(counts.questions),
  runDailyBlog(counts.blog),
  runDailyFlashcards(counts.flashcards),
  runDailyCerts(counts.certs),
  runDailyChallenges(counts.challenges),
])

results.forEach((r, i) => {
  if (r.status === 'rejected') console.error(`Job ${i} failed:`, r.reason)
})

console.log(`✓ Generation complete in ${((Date.now() - start) / 1000).toFixed(1)}s`)
