import { useQuery } from '@tanstack/react-query'
import { useProgressStore } from '../store/progress.store'
import { fetchers } from '../lib/query-client'
import type { Question } from '../components/domain/question/QuestionCard'

export function BookmarksPage() {
  const { bookmarks } = useProgressStore()
  const { data: questions } = useQuery({
    queryKey: ['questions', 'system-design'],
    queryFn: () => fetchers.questions('system-design'),
  })

  const qs = ((questions as Question[] | undefined) ?? []).filter(q => bookmarks.includes(q.id))

  return (
    <div>
      <h1 style={{ color: 'var(--text-primary)', fontSize: 24, fontWeight: 700, marginBottom: 24 }}>Bookmarks</h1>
      <p style={{ color: 'var(--text-secondary)', marginBottom: 24 }}>{bookmarks.length} saved questions</p>

      {!bookmarks.length && (
        <p style={{ color: 'var(--text-tertiary)' }}>No bookmarks yet. Press B during practice to save a question.</p>
      )}

      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        {qs.map(q => (
          <div key={q.id} style={{ background: 'var(--bg-elevated)', border: '1px solid var(--border)', borderRadius: 8, padding: 16 }}>
            <span style={{ color: 'var(--text-tertiary)', fontSize: 12 }}>#{q.channel}</span>
            <p style={{ color: 'var(--text-primary)', margin: '8px 0 0', fontSize: 14 }}>{q.question}</p>
          </div>
        ))}
      </div>
    </div>
  )
}
