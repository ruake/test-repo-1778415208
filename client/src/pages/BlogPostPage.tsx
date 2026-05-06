import { useQuery } from '@tanstack/react-query'
import { useParams, Link } from 'wouter'
import { useState, useEffect } from 'react'
import { fetchers } from '../lib/query-client'
import { PostBody } from '../components/domain/blog/PostBody'
import { TableOfContents } from '../components/domain/blog/TableOfContents'

const extractHeadings = (body: string) => {
  const headings: Array<{ id: string; text: string; level: number }> = []
  const regex = /^#{1,6}\s+(.+)$/gm
  let match: RegExpExecArray | null
  while ((match = regex.exec(body)) !== null) {
    if (!match) continue
    const level = match[0].trimStart().indexOf(' ')
    const text = (match[1] ?? '').trim()
    const id = text.toLowerCase().replace(/\s+/g, '-').replace(/[^\w-]/g, '')
    headings.push({ id, text, level })
  }
  return headings
}

export function BlogPostPage() {
  const { slug } = useParams<{ slug: string }>()
  const { data: post, isLoading } = useQuery({
    queryKey: ['blog-post', slug],
    queryFn: () => fetchers.blogPost(slug!),
    enabled: !!slug,
  })

  const [scrollProgress, setScrollProgress] = useState(0)

  useEffect(() => {
    const handleScroll = () => {
      const scrollTop = window.scrollY
      const docHeight = document.documentElement.scrollHeight - window.innerHeight
      const progress = docHeight > 0 ? (scrollTop / docHeight) * 100 : 0
      setScrollProgress(progress)
    }
    window.addEventListener('scroll', handleScroll)
    return () => window.removeEventListener('scroll', handleScroll)
  }, [])

  const typedPost = post as {
    title: string
    body: string
    channel: string
    readingTime: number
    tags?: string[]
    sources?: Array<{ url: string; title: string }>
    relatedPostIds?: string[]
  } | undefined

  const headings = typedPost ? extractHeadings(typedPost.body) : []

  if (isLoading) {
    return (
      <div style={{ maxWidth: 1100, margin: '0 auto', padding: 24 }} data-testid="blog-post-skeleton">
        <div style={{ height: 32, width: '70%', background: 'var(--bg-elevated)', borderRadius: 8, marginBottom: 16 }} />
        <div style={{ height: 16, width: '40%', background: 'var(--bg-elevated)', borderRadius: 8, marginBottom: 32 }} />
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} style={{ height: 16, width: i % 3 === 0 ? '100%' : '80%', background: 'var(--bg-elevated)', borderRadius: 8, marginBottom: 12 }} />
        ))}
      </div>
    )
  }

  if (!typedPost) return null

  return (
    <>
      <style>{`
        .blog-post-layout {
          display: grid;
          gap: 48px;
          max-width: 1100px;
          margin: 0 auto;
          padding: 24px 16px;
          grid-template-columns: 1fr;
        }
        .toc-sidebar {
          display: none;
        }
        @media (min-width: 1024px) {
          .blog-post-layout {
            grid-template-columns: 1fr 240px;
          }
          .toc-sidebar {
            display: block !important;
          }
        }
      `}</style>
      <div style={{ position: 'fixed', top: 0, left: 0, width: `${scrollProgress}%`, height: 4, background: 'var(--brand)', zIndex: 100, transition: 'width 0.1s ease' }} />
      <div className="blog-post-layout" data-testid="blog-post-page">
        <article>
          <Link href="/blog" style={{ color: 'var(--text-secondary)', fontSize: 13, textDecoration: 'none' }} data-testid="back-to-blog">← Blog</Link>
          <h1 style={{ color: 'var(--text-primary)', fontSize: 28, fontWeight: 700, margin: '16px 0 8px' }} data-testid="post-title">{typedPost.title}</h1>
          <div style={{ color: 'var(--text-tertiary)', fontSize: 13, marginBottom: 32 }}>
            #{typedPost.channel} · {typedPost.readingTime} min read
          </div>
          {typedPost.tags?.length ? (
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 32 }} data-testid="post-tags">
              {typedPost.tags.map(tag => (
                <span key={tag} style={{ background: 'var(--bg-elevated)', padding: '4px 12px', borderRadius: 16, fontSize: 13, color: 'var(--text-secondary)' }}>{tag}</span>
              ))}
            </div>
          ) : null}
          <PostBody body={typedPost.body} />
          {typedPost.relatedPostIds?.length ? (
            <section style={{ marginTop: 40, borderTop: '1px solid var(--border)', paddingTop: 24 }} data-testid="related-posts">
              <h2 style={{ color: 'var(--text-primary)', fontSize: 16, fontWeight: 600, marginBottom: 12 }}>Related Posts</h2>
              <ul style={{ paddingLeft: 20 }}>
                {typedPost.relatedPostIds.map(id => (
                  <li key={id} style={{ marginBottom: 8 }}>
                    <Link href={`/blog/${id}`} style={{ color: 'var(--brand)', fontSize: 14, textDecoration: 'none' }}>{id}</Link>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}
          {typedPost.sources?.length ? (
            <section style={{ marginTop: 40, borderTop: '1px solid var(--border)', paddingTop: 24 }} data-testid="post-sources">
              <h2 style={{ color: 'var(--text-primary)', fontSize: 16, fontWeight: 600, marginBottom: 12 }}>Sources</h2>
              <ul style={{ paddingLeft: 20 }}>
                {typedPost.sources.map(s => (
                  <li key={s.url} style={{ marginBottom: 8 }}>
                    <a href={s.url} target="_blank" rel="noopener noreferrer" style={{ color: 'var(--brand)', fontSize: 14 }}>{s.title}</a>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}
        </article>
        <aside className="toc-sidebar">
          <TableOfContents headings={headings} data-testid="table-of-contents" />
        </aside>
      </div>
    </>
  )
}
