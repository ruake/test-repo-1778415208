import { Link } from 'wouter'

interface Props {
  id: string
  name: string
  description: string
  icon: string
  questionCount: number
}

export function ChannelCard({ id, name, description, icon, questionCount }: Props) {
  return (
    <Link
      href={`/channels/${id}`}
      style={{
        display: 'block', background: 'var(--bg-elevated)', border: '1px solid var(--border)',
        borderRadius: 12, padding: 20, textDecoration: 'none',
        transition: 'border-color 150ms',
      }}
      onMouseEnter={e => (e.currentTarget.style.borderColor = 'var(--border-strong)')}
      onMouseLeave={e => (e.currentTarget.style.borderColor = 'var(--border)')}
    >
      <div style={{ fontSize: 28, marginBottom: 8 }}>{icon}</div>
      <h3 style={{ color: 'var(--text-primary)', fontSize: 15, fontWeight: 600, margin: '0 0 4px' }}>{name}</h3>
      <p style={{ color: 'var(--text-secondary)', fontSize: 13, margin: '0 0 12px', lineHeight: 1.5 }}>{description}</p>
      <span style={{ color: 'var(--text-tertiary)', fontSize: 12 }}>{questionCount} questions</span>
    </Link>
  )
}
