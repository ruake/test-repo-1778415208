import { useQuery } from '@tanstack/react-query'
import { Link } from 'wouter'
import { fetchers } from '../lib/query-client'
import { useProgressStore } from '../store/progress.store'
import { DailyGoalRing } from '../components/domain/gamification/DailyGoalRing'
import { StreakBadge } from '../components/domain/gamification/StreakBadge'
import { ChannelCard } from '../components/domain/learning/ChannelCard'
import { PostCard } from '../components/domain/blog/PostCard'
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

export function HomePage() {
  const { xp, level, streak, dailyCount, dailyGoal, srsCards } = useProgressStore()
  const { data: channels, isLoading: chLoading } = useQuery({ queryKey: ['channels'], queryFn: fetchers.channels })
  const { data: posts, isLoading: pLoading } = useQuery({ queryKey: ['blog-posts'], queryFn: fetchers.blogPosts })

  const dueCards = buildSRSQueue([], srsCards)
  const dueCount = dueCards.length

  const sortedChannels = channels
    ? [...(channels as Array<{ id: string; name: string; description: string; icon: string; questionCount: number }>)]
        .sort((a, b) => b.questionCount - a.questionCount)
        .slice(0, 6)
    : []

  return (
    <div data-testid="home-page">
      <h1 style={{ color: 'var(--text-primary)', fontSize: 24, fontWeight: 700, marginBottom: 24 }}>
        Open Interview
      </h1>

      {dueCount > 0 && (
        <Link
          href="/flashcards"
          data-testid="srs-review-banner"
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

      <div
        data-testid="stats-row"
        style={{ display: 'flex', gap: 24, alignItems: 'center', marginBottom: 32, flexWrap: 'wrap' }}
      >
        <div data-testid="daily-goal">
          <DailyGoalRing current={dailyCount} goal={dailyGoal} />
        </div>
        <div data-testid="streak-badge">
          <StreakBadge streak={streak} />
        </div>
        <div data-testid="xp-display">
          <div style={{ color: 'var(--text-secondary)', fontSize: 12 }}>Level {level}</div>
          <div style={{ color: 'var(--text-primary)', fontWeight: 600 }}>{xp} XP</div>
        </div>
        <Link
          href="/practice"
          data-testid="start-practice-btn"
          style={{
            background: 'var(--brand)',
            color: '#fff',
            borderRadius: 6,
            padding: '10px 20px',
            textDecoration: 'none',
            fontWeight: 600,
            fontSize: 14,
            touchAction: 'manipulation',
            marginLeft: 'auto',
          }}
        >
          Start Practice →
        </Link>
      </div>

      <section data-testid="featured-channels" style={{ marginBottom: 40 }}>
        <h2 style={{ color: 'var(--text-primary)', fontSize: 18, fontWeight: 600, marginBottom: 16 }}>
          Featured Channels
        </h2>
        {chLoading ? (
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))',
              gap: 16,
            }}
          >
            {Array.from({ length: 6 }).map((_, i) => (
              <SkeletonCard key={i} h={120} />
            ))}
          </div>
        ) : (
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))',
              gap: 16,
            }}
          >
            {sortedChannels.map(ch => (
              <ChannelCard key={ch.id} {...ch} />
            ))}
          </div>
        )}
      </section>

      <section data-testid="recent-articles">
        <h2 style={{ color: 'var(--text-primary)', fontSize: 18, fontWeight: 600, marginBottom: 16 }}>
          Recent Articles
        </h2>
        {pLoading ? (
          <div style={{ display: 'grid', gap: 16 }}>
            {Array.from({ length: 3 }).map((_, i) => (
              <SkeletonCard key={i} h={100} />
            ))}
          </div>
        ) : (
          <div style={{ display: 'grid', gap: 16 }}>
            {(posts as Array<{ slug: string; title: string; summary: string; channel: string; readingTime: number; tags?: string[] }> | undefined)
              ?.slice(0, 3)
              .map(p => (
                <PostCard key={p.slug} {...p} />
              ))}
          </div>
        )}
      </section>
    </div>
  )
}
