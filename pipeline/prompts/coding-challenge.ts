import { buildPrompt } from './base.js'
import { db } from '../db/client.js'

export async function buildChallengePrompt(category: string): Promise<string> {
  const { rows } = await db.pool.query(`
    SELECT data->>'title' AS title FROM content
    WHERE type = 'coding_challenge' AND data->>'category' = $1
    ORDER BY generated_at DESC LIMIT 10
  `, [category])
  const recent = rows.map((r: any) => r.title).join(', ')

  return buildPrompt(
    `You are a senior engineer writing a coding challenge for technical interviews.`,
    `Category: ${category}
AVOID challenges similar to: ${recent || 'none yet'}

Requirements:
- Real-world framing (not "given an array, find X")
- Working solution in BOTH JavaScript and Python
- 4-6 test cases covering: happy path, edge cases, large input
- Difficulty: mix of medium and hard`,
    JSON.stringify({
      title: 'PascalCase descriptive title',
      description: '100+ chars with examples',
      difficulty: 'medium|hard|expert',
      category,
      solutionJs: 'complete working JS function',
      solutionPy: 'complete working Python function',
      testCases: [{ input: '...', expected: '...', isHidden: false }],
      companies: ['0-3 companies known to ask this type'],
    }, null, 2)
  )
}
