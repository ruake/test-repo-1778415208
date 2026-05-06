import { useEffect, useRef, Suspense } from 'react'

interface Props { diagram: string }

function MermaidRenderer({ diagram }: Props) {
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    let cancelled = false
    import('mermaid').then(({ default: mermaid }) => {
      if (cancelled || !ref.current) return
      mermaid.initialize({ startOnLoad: false, theme: 'dark' })
      mermaid.render('diagram-' + Math.random().toString(36).slice(2), diagram)
        .then(({ svg }) => { if (!cancelled && ref.current) ref.current.innerHTML = svg })
        .catch(() => { if (!cancelled && ref.current) ref.current.textContent = 'Diagram unavailable' })
    })
    return () => { cancelled = true }
  }, [diagram])

  return <div ref={ref} style={{ overflowX: 'auto', marginTop: 16 }} aria-label="Diagram" />
}

export function DiagramViewer({ diagram }: Props) {
  if (!diagram) return null
  return (
    <Suspense fallback={<div style={{ color: 'var(--text-tertiary)', fontSize: 13 }}>Loading diagram…</div>}>
      <MermaidRenderer diagram={diagram} />
    </Suspense>
  )
}
