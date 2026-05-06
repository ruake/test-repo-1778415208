import { buildPrompt } from './base.js'
import { db } from '../db/client.js'

export async function buildCertPrompt(certId: string, domain: string): Promise<string> {
  const { rows } = await db.pool.query(`
    SELECT data->>'question' AS q FROM content
    WHERE type = 'certification' AND cert_id = $1 AND data->>'domain' = $2
    ORDER BY generated_at DESC LIMIT 10
  `, [certId, domain])
  const recent = rows.map((r: any) => r.q).join(' | ')

  return buildPrompt(
    `You are a certified ${certId.toUpperCase()} exam author with 10+ years writing scenario-based questions.`,
    `Domain: ${domain}
AVOID questions similar to: ${recent || 'none yet'}

Requirements:
- Scenario-based: describe a real situation, then ask what to do
- All 4 options must be plausible (no obviously wrong answers)
- Explanation must say WHY correct AND why each wrong option is wrong
- Difficulty: mix of medium and hard`,
    JSON.stringify({
      certId,
      domain,
      question: 'scenario-based question ending with ?',
      options: ['A: ...', 'B: ...', 'C: ...', 'D: ...'],
      correctIndex: 0,
      explanation: '100+ chars explaining correct answer and why others are wrong',
      difficulty: 'medium|hard',
    }, null, 2)
  )
}
