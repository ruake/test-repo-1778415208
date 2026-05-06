import { lazy, Suspense } from 'react'

const ReactMarkdown = lazy(() => import('react-markdown'))

interface Props { body: string }

export function PostBody({ body }: Props) {
  return (
    <Suspense fallback={<div style={{ color: 'var(--text-secondary)' }}>Loading…</div>}>
      <div style={{ color: 'var(--text-primary)', lineHeight: 1.75, fontSize: 15, maxWidth: 700 }}>
        <ReactMarkdown
          components={{
            h2: ({ children, ...props }) => (
              <h2 id={(children as string)?.toLowerCase().replace(/\s+/g, '-')} style={{ color: 'var(--text-primary)', fontSize: 20, fontWeight: 600, marginTop: 32, marginBottom: 16 }} {...props}>{children}</h2>
            ),
            h3: ({ children, ...props }) => (
              <h3 id={(children as string)?.toLowerCase().replace(/\s+/g, '-')} style={{ color: 'var(--text-primary)', fontSize: 17, fontWeight: 600, marginTop: 24, marginBottom: 12 }} {...props}>{children}</h3>
            ),
            code: ({ className, children, ...props }) => {
              const match = /language-(\w+)/.exec(className || '')
              return match ? (
                <pre style={{ background: 'var(--bg-overlay)', border: '1px solid var(--border)', borderRadius: 8, padding: 16, overflowX: 'auto', margin: '16px 0' }}>
                  <code className={className} style={{ fontFamily: 'var(--font-mono, monospace)', fontSize: 13 }} {...props}>{children}</code>
                </pre>
              ) : (
                <code style={{ background: 'var(--bg-subtle)', padding: '2px 6px', borderRadius: 4, fontFamily: 'var(--font-mono, monospace)', fontSize: 13 }} {...props}>{children}</code>
              )
            },
            a: ({ children, ...props }) => (
              <a style={{ color: 'var(--brand)', textDecoration: 'underline' }} {...props}>{children}</a>
            ),
            blockquote: ({ children, ...props }) => (
              <blockquote style={{ borderLeft: '3px solid var(--brand)', paddingLeft: 16, color: 'var(--text-secondary)', margin: '16px 0', fontStyle: 'italic' }} {...props}>{children}</blockquote>
            ),
          }}
        >
          {body}
        </ReactMarkdown>
      </div>
    </Suspense>
  )
}
