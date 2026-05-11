import { callOpencode, parseResponse } from './pipeline/stages/generate.js'
import { getSchema } from './pipeline/schema/content.js'
import { scoreContent } from './pipeline/quality/scorer.js'
import { THRESHOLDS } from './pipeline/quality/thresholds.js'

async function main() {
  const prompt = `You are a senior kubernetes engineer writing a technical blog post.

Write a short technical article about Kubernetes Pod Disruption Budgets.

Return ONLY valid JSON matching this exact structure:
{
  "title": "...",
  "slug": "...",
  "summary": "2-3 sentences",
  "body": "markdown body with mermaid diagram, code blocks, analogy",
  "channel": "kubernetes",
  "tags": ["tag1", "tag2"],
  "readingTime": 5,
  "sources": [{"url": "https://...", "title": "..."}]
}
Rules: output ONLY the JSON object, no markdown, no explanation.`

  try {
    console.log('Calling opencode...')
    const raw = await callOpencode(prompt)
    console.log('Raw response length:', raw.length)
    const parsed = parseResponse(raw)
    if (!parsed) {
      console.error('Failed to parse response')
      console.log('Raw:', raw.slice(0, 500))
      return
    }
    console.log('Parsed OK:', JSON.stringify(parsed).slice(0, 200))
    
    const schema = getSchema('blog_post')
    const result = schema.safeParse({ ...(parsed as object), type: 'blog_post', channel: 'kubernetes' })
    if (!result.success) {
      console.error('Schema validation failed:', result.error.issues)
      return
    }
    console.log('Schema valid')
    
    const score = scoreContent(result.data as Record<string, unknown>, 'blog_post')
    const threshold = THRESHOLDS['blog_post'] ?? 0
    console.log('Score:', score, 'Threshold:', threshold, score >= threshold ? 'PASS' : 'FAIL')
    
    if (score >= threshold) {
      console.log('QUALITY PASSED! Blog post meets standards.')
    }
  } catch (e) {
    console.error('Error:', e)
  }
}
main()
