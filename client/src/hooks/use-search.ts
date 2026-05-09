import { useState, useCallback } from 'react'

export interface SearchResult {
  url: string
  title: string
  excerpt: string
}

export function useSearch() {
  const [results, setResults] = useState<SearchResult[]>([])
  const [loading, setLoading] = useState(false)

  const search = useCallback(async (query: string) => {
    if (!query.trim()) { setResults([]); return }
    setLoading(true)
    try {
      // Try Pagefind first
      const pf = (window as unknown as Record<string, unknown>).pagefind as { search?: (q: string) => Promise<{ results: Array<{ data: () => Promise<SearchResult> }> }> } | undefined
      if (pf?.search) {
        const res = await pf.search(query)
        const data = await Promise.all(res.results.slice(0, 10).map(r => r.data()))
        setResults(data)
        return
      }
    } catch { /* fallback */ }

    // Fuzzy fallback: filter channels.json + blog posts
    try {
      const q = query.toLowerCase()
      const [channels, blogPosts] = await Promise.all([
        fetch('/data/meta/channels.json').then(r => r.json() as Promise<Array<{ id: string; name: string; description?: string; questionCount: number }>>).catch(() => []),
        fetch('/data/blog/posts.json').then(r => r.json() as Promise<Array<{ title: string; slug: string; summary: string; tags?: string[] }>>).catch(() => []),
      ])
      const results: SearchResult[] = []
      for (const c of channels) {
        if (c.name.toLowerCase().includes(q) || (c.description?.toLowerCase() ?? '').includes(q)) {
          results.push({ url: `/channels/${c.id}`, title: c.name, excerpt: c.description ?? `${c.questionCount} questions` })
        }
      }
      for (const p of blogPosts) {
        if (p.title.toLowerCase().includes(q) || p.summary.toLowerCase().includes(q) || p.tags?.some(t => t.toLowerCase().includes(q))) {
          results.push({ url: `/blog/${p.slug}`, title: p.title, excerpt: p.summary })
        }
      }
      setResults(results.slice(0, 10))
    } catch { setResults([]) }
    finally { setLoading(false) }
  }, [])

  return { search, results, loading }
}
