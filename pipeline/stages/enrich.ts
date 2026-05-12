import { validateMermaidDiagram } from '../utils/mermaid-validator.js'
import { fetchWithTimeout } from '../utils/http.js'
import { corpus } from '../quality/duplicate.js'

/**
 * Enrich a content item with:
 * 1. Mermaid diagram validation (cleans/nulls bad diagrams)
 * 2. Related question IDs via in-memory TF-IDF corpus (no DB needed)
 * 3. Blog post source URL reachability check (best-effort, non-blocking)
 */
export async function enrich(item: Record<string, unknown>): Promise<Record<string, unknown>> {
  const enriched = { ...item }

  // 1. Validate Mermaid diagram syntax
  if (enriched['diagram'] && typeof enriched['diagram'] === 'string') {
    try {
      const result = validateMermaidDiagram(enriched['diagram'])
      if (!result.valid) {
        console.log(`[enrich] Mermaid invalid (${result.error}) — nulling diagram`)
        enriched['diagram'] = null
        enriched['diagramError'] = result.error
      } else {
        enriched['diagram'] = result.cleaned
      }
    } catch {
      enriched['diagram'] = null
    }
  }

  // 2. Find related question IDs using in-memory TF-IDF corpus (DB-free)
  if (enriched['type'] === 'question') {
    try {
      const currentId  = enriched['id'] as string | undefined
      const textParts  = [
        enriched['question'],
        enriched['answer'],
        ...(enriched['tags'] as string[] ?? []),
      ]
      enriched['relatedIds'] = findRelated(textParts.join(' '), currentId, 5)
    } catch {
      enriched['relatedIds'] = []
    }
  }

  // 3. Validate blog post source URLs (best-effort, 5s timeout each)
  if (enriched['type'] === 'blog_post' && Array.isArray(enriched['sources'])) {
    const sources = enriched['sources'] as Array<{ url: string; title: string }>
    enriched['sources'] = await Promise.all(
      sources.map(async (s) => {
        try {
          const res = await fetchWithTimeout(s.url, { method: 'HEAD' }, 5000)
          return res.ok ? s : { ...s, reachable: false }
        } catch {
          return { ...s, reachable: false }
        }
      }),
    )
  }

  return enriched
}

// ── In-memory TF-IDF related-item lookup ─────────────────────────────────────

function tokenize(text: string): string[] {
  return text.toLowerCase().replace(/[^a-z0-9\s]/g, ' ').split(/\s+/).filter(t => t.length > 2)
}

function buildTF(tokens: string[]): Map<string, number> {
  const tf = new Map<string, number>()
  for (const t of tokens) tf.set(t, (tf.get(t) ?? 0) + 1)
  for (const [k, v] of tf) tf.set(k, v / tokens.length)
  return tf
}

function cosine(a: Map<string, number>, b: Map<string, number>): number {
  let dot = 0, normA = 0, normB = 0
  for (const [k, v] of a) { dot += v * (b.get(k) ?? 0); normA += v * v }
  for (const [, v] of b) normB += v * v
  const denom = Math.sqrt(normA) * Math.sqrt(normB)
  return denom === 0 ? 1 : 1 - dot / denom
}

function findRelated(text: string, excludeId: string | undefined, limit: number): string[] {
  if (corpus.length === 0) return []
  const vec = buildTF(tokenize(text))
  const scored: Array<{ id: string; dist: number }> = []
  for (const entry of corpus) {
    if (entry.type !== 'question') continue
    if (excludeId && entry.id === excludeId) continue
    scored.push({ id: entry.id, dist: cosine(vec, entry.vec) })
  }
  return scored.sort((a, b) => a.dist - b.dist).slice(0, limit).map(s => s.id)
}
