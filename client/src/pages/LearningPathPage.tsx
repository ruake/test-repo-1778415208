import { useQuery } from '@tanstack/react-query'
import { useParams, Link } from 'wouter'
import { fetchers } from '../lib/query-client'

type LearningPath = {
  id: string
  title: string
  description: string
  topics: string[]
  estimatedTime?: string
}

export function LearningPathPage() {
  const { id } = useParams<{ id: string }>()
  const { data: paths, isLoading } = useQuery({ 
    queryKey: ['learning-paths'], 
    queryFn: fetchers.learningPaths 
  })
  const path = (paths as LearningPath[] | undefined)?.find(p => p.id === id)

  const completedTopics = 0
  const totalTopics = path?.topics?.length ?? 0
  const progressPercent = totalTopics > 0 ? Math.round((completedTopics / totalTopics) * 100) : 0

  if (isLoading) {
    return <div data-testid="learning-path-loading" style={{ color: 'var(--text-secondary)', padding: 20 }}>Loading learning path...</div>
  }

  if (!path) {
    return <div data-testid="learning-path-not-found" style={{ color: 'var(--text-secondary)', padding: 20 }}>Learning path not found</div>
  }

  const firstTopicId = path.topics?.[0]

  return (
    <div data-testid="learning-path" style={{ maxWidth: 800, margin: '0 auto', padding: 20 }}>
      <Link href="/learn" style={{ color: 'var(--text-secondary)', fontSize: 13, textDecoration: 'none', display: 'inline-block', marginBottom: 16 }}>← Learn</Link>
      
      <h1 style={{ color: 'var(--text-primary)', fontSize: 24, fontWeight: 700, margin: '16px 0 4px' }}>{path.title}</h1>
      <p style={{ color: 'var(--text-secondary)', fontSize: 14, marginBottom: 16 }}>{path.description}</p>

      <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap', marginBottom: 24, alignItems: 'center' }}>
        {path.estimatedTime && (
          <span style={{ color: 'var(--text-tertiary)', fontSize: 13 }}>⏱ {path.estimatedTime}</span>
        )}
        <span style={{ color: 'var(--text-tertiary)', fontSize: 13 }}>{completedTopics}/{totalTopics} topics completed</span>
        
        {firstTopicId && (
          <Link href={`/practice?channel=${firstTopicId}`} data-testid="start-path-btn" style={{ display: 'inline-block', background: 'var(--brand)', color: '#fff', borderRadius: 6, padding: '10px 20px', textDecoration: 'none', fontWeight: 600, marginLeft: 'auto' }}>
            Start Path
          </Link>
        )}
      </div>

      <div style={{ height: 4, background: 'var(--border)', borderRadius: 2, marginBottom: 24, overflow: 'hidden' }}>
        <div style={{ width: `${progressPercent}%`, height: '100%', background: 'var(--brand)', borderRadius: 2 }} />
      </div>

      <h2 style={{ color: 'var(--text-primary)', fontSize: 16, fontWeight: 600, marginBottom: 12 }}>Topics</h2>
      {path.topics?.map((topicId, i) => (
        <Link key={topicId} href={`/channel/${topicId}`} data-testid="topic-item" style={{ display: 'block', background: 'var(--bg-elevated)', border: '1px solid var(--border)', borderRadius: 8, padding: 16, marginTop: 12, textDecoration: 'none', color: 'inherit' }}>
          <span style={{ color: 'var(--text-tertiary)', fontSize: 12, marginRight: 8 }}>{i + 1}.</span>
          <span style={{ color: 'var(--text-primary)' }}>{topicId}</span>
        </Link>
      ))}
    </div>
  )
}
