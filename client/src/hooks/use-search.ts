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

    // Fuzzy fallback: filter channels.json
    try {
      const channels = await fetch('/data/meta/channels.json').then(r => r.json()) as Array<{ id: string; name: string; description: string }>
      const q = query.toLowerCase()
      setResults(
        channels
          .filter(c => c.name.toLowerCase().includes(q) || c.description.toLowerCase().includes(q))
          .slice(0, 5)
          .map(c => ({ url: `/channels/${c.id}`, title: c.name, excerpt: c.description }))
      )
    } catch { setResults([]) }
    finally { setLoading(false) }
  }, [])

  return { search, results, loading }
}
