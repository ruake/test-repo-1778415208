import { buildPrompt } from './base.js'
import { db } from '../db/client.js'

export async function buildQuestionPrompt(channel: string): Promise<string> {
  const { rows } = await db.pool.query(`
    SELECT data->>'question' AS q
    FROM content
    WHERE type = 'question' AND channel = $1 AND quality_score >= 75
    ORDER BY generated_at DESC LIMIT 20
  `, [channel])
  const recentTitles = rows.map((r: any) => r.q).join(' | ')

  return buildPrompt(
    `You are a senior ${channel} engineer with 15+ years experience at FAANG companies.`,
    `Write ONE original technical interview question about ${channel}.

AVOID questions similar to: ${recentTitles || 'none yet'}

REQUIREMENTS:
- Scenario-based: start with "You are designing...", "A system is experiencing...", or "Your team needs to..."
- Tests deep understanding, not surface recall
- Answer must be 150-500 chars of plain text (no markdown, no bullet points)
- TLDR must start with a verb
- Include a Mermaid diagram only if it genuinely clarifies the concept (null otherwise)
- voiceSuitable: true only if the answer can be spoken naturally without code`,
    JSON.stringify({
      question: 'string ending with ?',
      answer: '150-500 chars plain text',
      tldr: '20-150 chars, starts with verb',
      eli5: '50-500 chars, simple analogy, no jargon',
      difficulty: 'easy|medium|hard|expert',
      tags: ['2-8 specific technical tags'],
      companies: ['0-5 real company names where this is relevant'],
      diagram: 'mermaid syntax string | null',
      voiceKeywords: ['5-10 key terms an interviewer would listen for'],
      voiceSuitable: true,
    }, null, 2)
  )
}
