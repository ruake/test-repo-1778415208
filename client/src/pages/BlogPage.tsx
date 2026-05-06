import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { fetchers } from '../lib/query-client'
import { PostCard } from '../components/domain/blog/PostCard'

interface Post { slug: string; title: string; summary: string; channel: string; readingTime: number; tags?: string[] }

export function BlogPage() {
  const { data: posts, isLoading } = useQuery({ queryKey: ['blog-posts'], queryFn: fetchers.blogPosts })
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState('')

  const all = (posts as Post[] | undefined) ?? []
  const filtered = all.filter(p =>
    (!search || p.title.toLowerCase().includes(search.toLowerCase()) || p.summary.toLowerCase().includes(search.toLowerCase())) &&
    (!filter || p.channel === filter)
  )

  const channels = [...new Set(all.map(p => p.channel))]

  return (
    <div data-testid="blog-page">
      <h1 data-testid="blog-heading" style={{ color: 'var(--text-primary)', fontSize: 24, fontWeight: 700, marginBottom: 24 }}>Blog</h1>

      <div style={{ display: 'flex', gap: 12, marginBottom: 24, flexWrap: 'wrap' }}>
        <input
          data-testid="blog-search"
          type="search"
          placeholder="Search articles…"
          value={search}
          onChange={e => setSearch(e.target.value)}
          aria-label="Search blog posts"
          style={{
            background: 'var(--bg-elevated)', border: '1px solid var(--border)',
            color: 'var(--text-primary)', borderRadius: 6, padding: '8px 12px', fontSize: 14, flex: 1, minWidth: 200,
          }}
        />
        <select
          data-testid="blog-filter"
          value={filter}
          onChange={e => setFilter(e.target.value)}
          aria-label="Filter by channel"
          style={{ background: 'var(--bg-elevated)', border: '1px solid var(--border)', color: 'var(--text-primary)', borderRadius: 6, padding: '8px 12px' }}
        >
          <option value="">All channels</option>
          {channels.map(c => <option key={c} value={c}>{c}</option>)}
        </select>
      </div>

      {isLoading && <div style={{ color: 'var(--text-secondary)' }}>Loading…</div>}
      {!isLoading && !filtered.length && <div style={{ color: 'var(--text-secondary)' }}>No posts found.</div>}

      <div data-testid="blog-posts-list" style={{ display: 'grid', gap: 16 }}>
        {filtered.map(p => <PostCard key={p.slug} {...p} />)}
      </div>
    </div>
  )
}
