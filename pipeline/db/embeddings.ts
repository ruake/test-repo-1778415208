// pipeline/db/embeddings.ts
// Deterministic TF-IDF bag-of-words → 384-dim unit vector
// Sufficient for cosine duplicate detection (threshold 0.12 = ~88% similar)

export function embed(text: string): number[] {
  const tokens = tokenize(text)
  const tf = new Map<string, number>()
  for (const t of tokens) tf.set(t, (tf.get(t) ?? 0) + 1)

  const vec = new Float32Array(384).fill(0)
  for (const [token, freq] of tf) {
    // Hash token to bucket (djb2)
    let h = 5381
    for (let i = 0; i < token.length; i++) h = ((h << 5) + h) ^ token.charCodeAt(i)
    vec[Math.abs(h) % 384]! += freq / tokens.length  // TF weight
  }

  // L2 normalize → unit vector for cosine similarity
  const norm = Math.sqrt(vec.reduce((s, v) => s + v * v, 0)) || 1
  return Array.from(vec).map(v => v / norm)
}

function tokenize(text: string): string[] {
  return text.toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter(t => t.length > 2)  // drop stop words by length
}

// Build embedding text per content type
export function embeddingText(item: Record<string, unknown>): string {
  switch (item.type) {
    case 'question':
      return [item.question, item.answer, item.tldr, ...(item.tags as string[] ?? [])].join(' ')
    case 'blog_post':
      return [item.title, item.summary, ...(item.tags as string[] ?? [])].join(' ')
    case 'certification':
      return [item.question, ...(item.options as string[] ?? [])].join(' ')
    case 'flashcard':
      return [item.front, item.back].join(' ')
    case 'coding_challenge':
      return [item.title, item.description].join(' ')
    default:
      return JSON.stringify(item)
  }
}
