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

REQUIRED FORMAT (all of the following are mandatory):
1. **Mermaid diagram** — Include at least one Mermaid diagram (flowchart, sequence diagram, architecture diagram) to illustrate the architecture or flow. Wrap it in \`\`\`mermaid ... \`\`\`.
2. **Code blocks** — Include 2+ code snippets with language tags (e.g. \`\`\`typescript, \`\`\`yaml, \`\`\`bash). Show real implementation patterns.
3. **Real-world analogy** — Use at least one analogy or metaphor to make the concept intuitive (e.g. "think of it as...", "much like...", "imagine...").
4. **Flow explanation** — Describe the step-by-step flow or architecture using paragraph narrative, not just a diagram.
5. **Real-world example** — Reference a specific company, case study, or production scenario.

Content guidelines:
- Title: specific and searchable (not generic like "Introduction to X")
- Body: 1500-4000 words of rich markdown
- 3-5 sources: real URLs (docs, papers, engineering blogs)
- Reading time: estimate in minutes`,
    JSON.stringify({
      title: 'specific title (30-120 chars)',
      slug: 'kebab-case-slug',
      summary: '100-400 chars, what the reader will learn',
      body: 'full markdown body with mermaid diagrams, code blocks, analogies, and flow explanations (1500-4000 words)',
      channel,
      tags: ['3-8 tags'],
      readingTime: 8,
      sources: [{ url: 'https://...', title: 'Source title' }],
    }, null, 2)
  )
}
