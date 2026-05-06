import { Link } from 'wouter'

interface Props {
  id: string
  name: string
  provider: string
  questionCount: number
}

export function CertificationCard({ id, name, provider, questionCount }: Props) {
  return (
    <Link
      href={`/learn/certs/${id}`}
      style={{
        display: 'block', background: 'var(--bg-elevated)', border: '1px solid var(--border)',
        borderRadius: 12, padding: 20, textDecoration: 'none',
      }}
    >
      <span style={{ color: 'var(--text-tertiary)', fontSize: 11, fontWeight: 600, textTransform: 'uppercase', letterSpacing: 1 }}>{provider}</span>
      <h3 style={{ color: 'var(--text-primary)', fontSize: 14, fontWeight: 600, margin: '4px 0 8px' }}>{name}</h3>
      <span style={{ color: 'var(--text-tertiary)', fontSize: 12 }}>{questionCount} practice questions</span>
    </Link>
  )
}
