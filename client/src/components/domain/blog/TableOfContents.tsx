import { useEffect, useState } from 'react'

interface Heading { id: string; text: string; level: number }

interface Props {
  headings: Heading[]
}

export function TableOfContents({ headings, ...rest }: Props & React.HTMLAttributes<HTMLElement>) {
  const [active, setActive] = useState('')

  useEffect(() => {
    if (!headings.length) return
    const els = headings.map(h => document.getElementById(h.id)).filter((el): el is HTMLElement => !!el)
    const obs = new IntersectionObserver(entries => {
      const visible = entries.find(e => e.isIntersecting)
      if (visible) setActive(visible.target.id)
    }, { rootMargin: '-20% 0px -70% 0px' })

    els.forEach(el => obs.observe(el))
    return () => obs.disconnect()
  }, [headings])

  if (!headings.length) return null

  return (
    <nav aria-label="Table of contents" style={{ position: 'sticky', top: 24 }} data-testid="table-of-contents" {...rest}>
      <p style={{ color: 'var(--text-tertiary)', fontSize: 11, fontWeight: 600, textTransform: 'uppercase', letterSpacing: 1, marginBottom: 12 }}>Contents</p>
      <ul style={{ listStyle: 'none', padding: 0, margin: 0 }}>
        {headings.map(h => (
          <li key={h.id} style={{ paddingLeft: h.level >= 3 ? 12 : 0 }}>
            <a
              href={`#${h.id}`}
              style={{
                display: 'block', padding: '4px 0', fontSize: 13,
                color: active === h.id ? 'var(--brand)' : 'var(--text-secondary)',
                textDecoration: 'none',
              }}
            >
              {h.text}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  )
}
