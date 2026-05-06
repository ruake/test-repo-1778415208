import { Link } from 'wouter'

interface Props {
  id: string
  title: string
  description: string
  topicCount: number
  estimatedHours: number
}

export function LearningPathCard({ id, title, description, topicCount, estimatedHours }: Props) {
  return (
    <Link
      href={`/learn/paths/${id}`}
      style={{
        display: 'block', background: 'var(--bg-elevated)', border: '1px solid var(--border)',
        borderRadius: 12, padding: 20, textDecoration: 'none',
      }}
    >
      <h3 style={{ color: 'var(--text-primary)', fontSize: 15, fontWeight: 600, margin: '0 0 8px' }}>{title}</h3>
      <p style={{ color: 'var(--text-secondary)', fontSize: 13, margin: '0 0 12px' }}>{description}</p>
      <div style={{ display: 'flex', gap: 16 }}>
        <span style={{ color: 'var(--text-tertiary)', fontSize: 12 }}>{topicCount} topics</span>
        <span style={{ color: 'var(--text-tertiary)', fontSize: 12 }}>{estimatedHours}h estimated</span>
      </div>
    </Link>
  )
}
