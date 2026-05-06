import { useMemo } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Link } from 'wouter'
import { fetchers } from '../lib/query-client'
import { useProgressStore } from '../store/progress.store'
import { CertificationCard } from '../components/domain/learning/CertificationCard'
import { LearningPathCard } from '../components/domain/learning/LearningPathCard'
import { buildSRSQueue } from '../lib/sm2'

function SkeletonCard({ h = 100 }: { h?: number }) {
  return (
    <div
      style={{
        background: 'var(--bg-elevated)',
        border: '1px solid var(--border)',
        borderRadius: 8,
        height: h,
        padding: 16,
        position: 'relative',
        overflow: 'hidden',
      }}
      data-testid="skeleton"
    >
      <div
        style={{
          position: 'absolute',
          inset: 0,
          background: 'linear-gradient(90deg, transparent 0%, var(--bg-subtle) 50%, transparent 100%)',
          animation: 'shimmer 1.5s infinite',
        }}
      />
    </div>
  )
}

export function LearnPage() {
  const { srsCards } = useProgressStore()
  const { data: certs, isLoading: certsLoading } = useQuery({ queryKey: ['certifications'], queryFn: fetchers.certifications })
  const { data: paths, isLoading: pathsLoading } = useQuery({ queryKey: ['learning-paths'], queryFn: fetchers.learningPaths })

  const dueCards = buildSRSQueue([], srsCards)
  const dueCount = dueCards.length

  const certsByProvider = useMemo(() => {
    const certsArr = certs as Array<{ id: string; name: string; provider: string; questionCount: number }> | undefined
    if (!certsArr) return {}
    return certsArr.reduce<Record<string, typeof certsArr>>((acc, cert) => {
      ;(acc[cert.provider] ||= []).push(cert)
      return acc
    }, {})
  }, [certs])

  return (
    <div data-testid="learn-page">
      <h1 style={{ color: 'var(--text-primary)', fontSize: 24, fontWeight: 700, marginBottom: 24 }}>
        Learn
      </h1>

      {dueCount > 0 && (
        <Link
          href="/flashcards"
          data-testid="srs-review-prompt"
          style={{
            display: 'block',
            background: 'var(--brand-subtle)',
            border: '1px solid rgba(124,58,237,0.30)',
            borderRadius: 8,
            padding: '12px 16px',
            marginBottom: 24,
            color: 'var(--brand)',
            textDecoration: 'none',
            fontSize: 14,
            fontWeight: 600,
          }}
        >
          {dueCount} flashcard{dueCount !== 1 ? 's' : ''} due for review →
        </Link>
      )}

      <div style={{ display: 'flex', gap: 12, marginBottom: 32, flexWrap: 'wrap' }}>
        <Link
          href="/flashcards"
          data-testid="flashcards-link"
          style={{
            background: 'var(--brand-subtle)',
            color: 'var(--brand)',
            border: '1px solid rgba(124,58,237,0.30)',
            borderRadius: 6,
            padding: '8px 16px',
            textDecoration: 'none',
            fontSize: 14,
          }}
        >
          📇 Flashcards
        </Link>
        <Link
          href="/practice"
          data-testid="practice-link"
          style={{
            background: 'var(--bg-elevated)',
            color: 'var(--text-primary)',
            border: '1px solid var(--border)',
            borderRadius: 6,
            padding: '8px 16px',
            textDecoration: 'none',
            fontSize: 14,
          }}
        >
          🎯 Practice
        </Link>
      </div>

      <section data-testid="learning-paths" style={{ marginBottom: 40 }}>
        <h2 style={{ color: 'var(--text-primary)', fontSize: 18, fontWeight: 600, marginBottom: 16 }}>
          Learning Paths
        </h2>
        {pathsLoading ? (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: 16 }}>
            {Array.from({ length: 3 }).map((_, i) => (
              <SkeletonCard key={i} h={140} />
            ))}
          </div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: 16 }}>
            {(paths as Array<{ id: string; title: string; description: string; topicCount: number; estimatedHours: number }> | undefined)
              ?.map(p => (
                <LearningPathCard key={p.id} {...p} />
              ))}
          </div>
        )}
      </section>

      <section data-testid="certifications">
        <h2 style={{ color: 'var(--text-primary)', fontSize: 18, fontWeight: 600, marginBottom: 16 }}>
          Certifications
        </h2>
        {certsLoading ? (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: 16 }}>
            {Array.from({ length: 4 }).map((_, i) => (
              <SkeletonCard key={i} h={120} />
            ))}
          </div>
        ) : (
          <div>
            {Object.entries(certsByProvider).map(([provider, provCerts]) => (
              <div key={provider} data-testid={`cert-provider-${provider.toLowerCase().replace(/\s+/g, '-')}`} style={{ marginBottom: 24 }}>
                <h3 style={{ color: 'var(--text-secondary)', fontSize: 14, fontWeight: 600, marginBottom: 12, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                  {provider}
                </h3>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: 16 }}>
                  {provCerts.map(c => (
                    <CertificationCard key={c.id} {...c} />
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  )
}
