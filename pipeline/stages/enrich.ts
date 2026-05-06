import { validateMermaidDiagram } from '../utils/mermaid-validator.js'
import { getDb } from '../db/client.js'
import { fetchWithTimeout } from '../utils/http.js'

export async function enrich(item: Record<string, unknown>): Promise<Record<string, unknown>> {
  const enriched = { ...item }

  // 1. Validate Mermaid diagram syntax (non-blocking)
  if (enriched.diagram) {
    try {
      const result = validateMermaidDiagram(enriched.diagram as string)
      if (!result.valid) {
        enriched.diagram = null
        enriched.diagramError = result.error
      }
    } catch {
      enriched.diagram = null
    }
  }

  // 2. Find 5 related question IDs via vector similarity (non-blocking)
  if (enriched.type === 'question' && enriched.id) {
    try {
      const db = await getDb()
      const related = await db.query(`
        SELECT id FROM content
        WHERE type = 'question' AND id != $1
        ORDER BY embedding <=> (SELECT embedding FROM content WHERE id = $1)
        LIMIT 5
      `, [enriched.id as string])
      enriched.relatedIds = related.rows.map(r => r.id)
    } catch {
      enriched.relatedIds = []
    }
  }

  // 3. For blog posts: validate source URLs are reachable (non-blocking)
  if (enriched.type === 'blog_post' && enriched.sources) {
    const sources = enriched.sources as Array<{ url: string; title: string }>
    const validatedSources = await Promise.all(
      sources.map(async (s) => {
        try {
          const res = await fetchWithTimeout(s.url, { method: 'HEAD' }, 5000)
          return res.ok ? s : { ...s, reachable: false }
        } catch {
          return { ...s, reachable: false }
        }
      })
    )
    enriched.sources = validatedSources
  }

  return enriched
}
