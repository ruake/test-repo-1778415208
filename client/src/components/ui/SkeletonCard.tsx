import { Skeleton } from './SkeletonPage'

export function QuestionCardSkeleton() {
  return (
    <div
      style={{
        background: 'var(--bg-elevated)',
        border: '1px solid var(--border)',
        borderRadius: 12,
        padding: 24,
        position: 'relative',
      }}
      aria-hidden="true"
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 12 }}>
        <Skeleton width={80} height={14} />
        <Skeleton width={16} height={16} />
      </div>
      <Skeleton width="100%" height={60} style={{ marginBottom: 16 }} />
      <Skeleton width={120} height={36} borderRadius={6} />
    </div>
  )
}

export function ChannelCardSkeleton() {
  return (
    <div
      style={{
        background: 'var(--bg-elevated)',
        border: '1px solid var(--border)',
        borderRadius: 12,
        padding: 20,
      }}
      aria-hidden="true"
    >
      <Skeleton width={28} height={28} style={{ marginBottom: 8 }} />
      <Skeleton width="80%" height={18} style={{ marginBottom: 4 }} />
      <Skeleton width="100%" height={40} style={{ marginBottom: 12 }} />
      <Skeleton width={90} height={12} />
    </div>
  )
}

export function PostCardSkeleton() {
  return (
    <div
      style={{
        background: 'var(--bg-elevated)',
        border: '1px solid var(--border)',
        borderRadius: 12,
        padding: 20,
      }}
      aria-hidden="true"
    >
      <div style={{ display: 'flex', gap: 8, marginBottom: 8 }}>
        <Skeleton width={60} height={12} />
        <Skeleton width={8} height={12} />
        <Skeleton width={70} height={12} />
      </div>
      <Skeleton width="90%" height={18} style={{ marginBottom: 8 }} />
      <Skeleton width="100%" height={40} style={{ marginBottom: 12 }} />
      <div style={{ display: 'flex', gap: 6 }}>
        <Skeleton width={50} height={20} borderRadius={4} />
        <Skeleton width={60} height={20} borderRadius={4} />
        <Skeleton width={45} height={20} borderRadius={4} />
      </div>
    </div>
  )
}
