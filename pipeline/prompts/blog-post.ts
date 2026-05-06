import { buildPrompt } from './base.js'
import { db } from '../db/client.js'

export async function buildBlogPrompt(channel: string): Promise<string> {
  const { rows } = await db.pool.query(`
    SELECT data->>'title' AS title
    FROM content
    WHERE type = 'blog_post' AND channel = $1
    ORDER BY generated_at DESC LIMIT 10
  `, [channel])
  const recentTitles = rows.map((r: any) => r.title).join(', ')

  return buildPrompt(
    `You are a senior ${channel} engineer writing a technical blog post.`,
    `Write a deep-dive technical article about a specific ${channel} concept, pattern, or real-world problem.

AVOID topics similar to: ${recentTitles || 'none yet'}

Requirements:
- Title: specific and searchable (not generic like "Introduction to X")
- Body: 800-2000 words of markdown
- Include at least one real-world example (company name + scenario)
- Include one Mermaid diagram if it helps explain architecture/flow
- 3-5 sources: real URLs (docs, papers, engineering blogs)
- Reading time: estimate in minutes`,
    JSON.stringify({
      title: 'specific title',
      slug: 'kebab-case-slug',
      summary: '50-300 chars, what the reader will learn',
      body: 'full markdown body 800-2000 words',
      channel,
      tags: ['3-8 tags'],
      readingTime: 5,
      sources: [{ url: 'https://...', title: 'Source title' }],
    }, null, 2)
  )
}
