import { useEffect, useRef } from 'react'

interface Props {
  answer: string
  tldr: string
  eli5?: string
  revealed: boolean
}

export function AnswerPanel({ answer, tldr, eli5, revealed }: Props) {
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!ref.current) return
    if (revealed) {
      ref.current.style.maxHeight = '600px'
      ref.current.style.opacity = '1'
    } else {
      ref.current.style.maxHeight = '0'
      ref.current.style.opacity = '0'
    }
  }, [revealed])

  return (
    <div
      data-testid="answer-panel"
      ref={ref}
      style={{
        maxHeight: 0, opacity: 0, overflow: 'hidden',
        transition: 'max-height 300ms cubic-bezier(0.0,0.0,0.2,1), opacity 300ms cubic-bezier(0.0,0.0,0.2,1)',
      }}
      aria-hidden={!revealed}
    >
      <div style={{ paddingTop: 16, borderTop: '1px solid var(--border)' }}>
        <p style={{ color: 'var(--text-primary)', fontSize: 15, lineHeight: 1.625, margin: 0 }}>{answer}</p>
        {tldr && (
          <p style={{ color: 'var(--brand-accent)', fontSize: 13, marginTop: 12, fontWeight: 500 }}>
            TL;DR: {tldr}
          </p>
        )}
        {eli5 && (
          <details style={{ marginTop: 12 }}>
            <summary style={{ color: 'var(--text-secondary)', fontSize: 13, cursor: 'pointer' }}>ELI5</summary>
            <p style={{ color: 'var(--text-secondary)', fontSize: 13, marginTop: 8 }}>{eli5}</p>
          </details>
        )}
      </div>
    </div>
  )
}
