import { useQuery } from '@tanstack/react-query'
import { useParams, Link } from 'wouter'
import { fetchers } from '../lib/query-client'
import type { Question } from '../components/domain/question/QuestionCard'

export function ChannelDetailPage() {
  const { id } = useParams<{ id: string }>()
  const { data: questions, isLoading } = useQuery({
    queryKey: ['questions', id],
    queryFn: () => fetchers.questions(id),
    enabled: !!id,
  })

  const qs = (questions as Question[] | undefined) ?? []

  return (
    <div>
      <Link href="/channels" style={{ color: 'var(--text-secondary)', fontSize: 13, textDecoration: 'none' }}>← Channels</Link>
      <h1 style={{ color: 'var(--text-primary)', fontSize: 24, fontWeight: 700, margin: '16px 0 8px', textTransform: 'capitalize' }}>
        {id?.replace(/-/g, ' ')}
      </h1>
      <p style={{ color: 'var(--text-secondary)', marginBottom: 24 }}>{qs.length} questions</p>

      <Link
        href={`/practice?channel=${id}`}
        style={{
          display: 'inline-block', background: 'var(--brand)', color: '#fff',
          borderRadius: 6, padding: '10px 20px', textDecoration: 'none', fontWeight: 600, marginBottom: 32,
        }}
      >
        Start Practice
      </Link>

      {isLoading && <div style={{ color: 'var(--text-secondary)' }}>Loading…</div>}

      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        {qs.slice(0, 20).map(q => (
          <div key={q.id} style={{ background: 'var(--bg-elevated)', border: '1px solid var(--border)', borderRadius: 8, padding: 16 }}>
            <p style={{ color: 'var(--text-primary)', margin: 0, fontSize: 14 }}>{q.question}</p>
          </div>
        ))}
      </div>
    </div>
  )
}
