import { buildPrompt } from './base.js'
import { getRecentQuestions, getAllFlashcards } from '../utils/local-data.js'

const CHANNELS = [
  'algorithms', 'aws', 'backend', 'behavioral', 'data-engineering',
  'database', 'devops', 'docker', 'frontend', 'kubernetes',
  'linux', 'ml-ai', 'networking', 'python', 'security', 'sre',
  'system-design', 'terraform',
]

const FEW_SHOT_EXAMPLES = [
  JSON.stringify({
    front: "What is the difference between optimistic and pessimistic locking?",
    back: "Pessimistic locking acquires a DB lock before reading, blocking other transactions until released — best for high-contention writes. Optimistic locking reads without a lock and checks a version counter at write time, rolling back on conflict — best for low-contention, read-heavy workloads.",
    channel: "database",
    difficulty: "medium",
  }, null, 2),
  JSON.stringify({
    front: "What does 'idempotent' mean for an HTTP endpoint, and which methods must be idempotent?",
    back: "An idempotent operation produces the same result no matter how many times it is called. GET, PUT, DELETE, HEAD, and OPTIONS must be idempotent per RFC 7231. POST and PATCH are not required to be. Idempotency is critical for safe retries in distributed systems.",
    channel: "backend",
    difficulty: "easy",
  }, null, 2),
]

export function buildFlashcardPrompt(questionId?: string, channel?: string): string {
  if (questionId) {
    // Derived flashcard mode is handled by the orchestrator before this is called
    throw new Error('questionId-based flashcards should be built in the orchestrator directly')
  }

  // Pick a channel: prefer the caller-supplied one, fall back to random
  const ch = channel ?? CHANNELS[Math.floor(Math.random() * CHANNELS.length)]!

  // Get recent questions for this channel as inspiration
  const recentQs = getRecentQuestions(ch, 10)

  // Get existing flashcards to avoid duplication
  const existing = getAllFlashcards()
  const existingFronts = existing
    .filter(f => f['channel'] === ch)
    .slice(-10)
    .map(f => (f['front'] as string) ?? '')
    .filter(Boolean)

  const avoidList = existingFronts.length
    ? `AVOID fronts similar to these already-existing flashcards:\n${existingFronts.map((f, i) => `  ${i + 1}. ${f}`).join('\n')}`
    : ''

  const inspirationHint = recentQs.length
    ? `You may draw inspiration from these topics (but create a distinct card, not a direct copy):\n${recentQs.slice(0, 5).map((q, i) => `  ${i + 1}. ${q}`).join('\n')}`
    : ''

  return buildPrompt(
    `You are creating concise, high-quality flashcards for spaced-repetition study of ${ch} engineering concepts.`,
    `Create ONE flashcard about a specific ${ch} concept that is worth memorizing.

${avoidList}
${inspirationHint}

REQUIREMENTS:
- front: a crisp question or concept prompt, ≤ 120 chars. Self-contained — no context needed.
- back: the answer in 1–4 sentences, ≤ 400 chars. Concrete and precise. No vague generalities.
- Both sides must be self-contained (no "see above", no pronoun-only references).
- difficulty: choose based on how many years of experience are typically needed to answer confidently.`,
    JSON.stringify({
      front: "concise question or concept prompt (≤ 120 chars)",
      back: "precise answer in 1–4 sentences (≤ 400 chars)",
      channel: ch,
      difficulty: "easy|medium|hard",
    }, null, 2),
    FEW_SHOT_EXAMPLES,
  )
}
