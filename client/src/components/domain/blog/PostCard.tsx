import { Link } from 'wouter'

interface Props {
  slug: string
  title: string
  summary: string
  channel: string
  readingTime: number
  tags?: string[]
}

export function PostCard({ slug, title, summary, channel, readingTime, tags }: Props) {
  return (
    <Link
      href={`/blog/${slug}`}
      data-testid={`blog-post-${slug}`}
      style={{
        display: 'block', background: 'var(--bg-elevated)', border: '1px solid var(--border)',
        borderRadius: 12, padding: 20, textDecoration: 'none',
      }}
    >
      <div style={{ display: 'flex', gap: 8, marginBottom: 8 }}>
        <span style={{ color: 'var(--text-tertiary)', fontSize: 12 }}>#{channel}</span>
        <span style={{ color: 'var(--text-tertiary)', fontSize: 12 }}>·</span>
        <span style={{ color: 'var(--text-tertiary)', fontSize: 12 }}>{readingTime} min read</span>
      </div>
      <h3 style={{ color: 'var(--text-primary)', fontSize: 15, fontWeight: 600, margin: '0 0 8px' }}>{title}</h3>
      <p style={{ color: 'var(--text-secondary)', fontSize: 13, margin: 0, lineHeight: 1.5 }}>{summary}</p>
      {tags && (
        <div style={{ display: 'flex', gap: 6, marginTop: 12, flexWrap: 'wrap' }}>
          {tags.slice(0, 4).map(t => (
            <span key={t} style={{ background: 'var(--bg-subtle)', color: 'var(--text-tertiary)', borderRadius: 4, padding: '2px 6px', fontSize: 11 }}>{t}</span>
          ))}
        </div>
      )}
    </Link>
  )
}
