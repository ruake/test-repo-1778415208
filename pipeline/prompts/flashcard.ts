import { buildPrompt } from './base.js'
import { db } from '../db/client.js'

export async function buildFlashcardPrompt(questionId?: string): Promise<string> {
  if (questionId) {
    const { rows } = await db.pool.query(
      `SELECT data FROM content WHERE id = $1`, [questionId]
    )
    const q = rows[0]?.data
    if (!q) throw new Error(`Question ${questionId} not found`)

    return buildPrompt(
      `Convert this interview Q&A into a flashcard for spaced repetition study.`,
      `Question: ${q.question}
Answer: ${q.answer}
TLDR: ${q.tldr}

Requirements:
- Front: a concise question or concept prompt (max 120 chars)
- Back: the key answer in 1-3 sentences (max 400 chars)
- Must be self-contained — no "see above" references`,
      JSON.stringify({
        front: 'string max 120 chars',
        back: 'string max 400 chars',
        channel: q.channel,
        difficulty: q.difficulty,
        parentQuestionId: questionId,
      }, null, 2)
    )
  }

  return buildPrompt(
    `You are creating flashcards for spaced repetition study.`,
    `Topic: general technical concepts

Create ONE flashcard. Front: concise question/concept (max 120 chars). Back: key answer 1-3 sentences (max 400 chars). Must be self-contained.`,
    JSON.stringify({
      front: 'string max 120 chars',
      back: 'string max 400 chars',
      channel: 'general',
      difficulty: 'easy|medium|hard',
    }, null, 2)
  )
}
