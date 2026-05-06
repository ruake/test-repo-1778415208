function Skeleton({ width, height, borderRadius = 4, style }: { width?: number | string; height?: number | string; borderRadius?: number | string; style?: React.CSSProperties }) {
  return (
    <div
      style={{
        background: 'var(--bg-subtle)',
        borderRadius,
        width: width ?? '100%',
        height: height ?? 16,
        animation: 'pulse 1.5s ease-in-out infinite',
        ...style,
      }}
      aria-hidden="true"
    />
  )
}

export function HomePageSkeleton() {
  return (
    <div>
      <Skeleton width={200} height={32} style={{ marginBottom: 24 }} />

      <div style={{ display: 'flex', gap: 24, alignItems: 'center', marginBottom: 32, flexWrap: 'wrap' }}>
        <Skeleton width={80} height={80} borderRadius={999} />
        <Skeleton width={60} height={48} />
        <Skeleton width={80} height={40} />
        <Skeleton width={160} height={40} borderRadius={6} />
      </div>

      <Skeleton width={180} height={24} style={{ marginBottom: 16 }} />

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: 16, marginBottom: 40 }}>
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} style={{ background: 'var(--bg-elevated)', border: '1px solid var(--border)', borderRadius: 12, padding: 20 }}>
            <Skeleton width={28} height={28} style={{ marginBottom: 8 }} />
            <Skeleton width="80%" height={18} style={{ marginBottom: 4 }} />
            <Skeleton width="100%" height={40} style={{ marginBottom: 12 }} />
            <Skeleton width={90} height={12} />
          </div>
        ))}
      </div>

      <Skeleton width={160} height={24} style={{ marginBottom: 16 }} />

      <div style={{ display: 'grid', gap: 16 }}>
        {Array.from({ length: 3 }).map((_, i) => (
          <div key={i} style={{ background: 'var(--bg-elevated)', border: '1px solid var(--border)', borderRadius: 12, padding: 20 }}>
            <div style={{ display: 'flex', gap: 8, marginBottom: 8 }}>
              <Skeleton width={60} height={12} />
              <Skeleton width={8} height={12} />
              <Skeleton width={70} height={12} />
            </div>
            <Skeleton width="90%" height={18} style={{ marginBottom: 8 }} />
            <Skeleton width="100%" height={40} />
          </div>
        ))}
      </div>
    </div>
  )
}

export function PracticePageSkeleton() {
  return (
    <div>
      <Skeleton width={240} height={28} style={{ marginBottom: 24 }} />
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: 16 }}>
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} style={{ background: 'var(--bg-elevated)', border: '1px solid var(--border)', borderRadius: 12, padding: 20 }}>
            <Skeleton width={28} height={28} style={{ marginBottom: 8 }} />
            <Skeleton width="60%" height={18} style={{ marginBottom: 4 }} />
            <Skeleton width="100%" height={32} />
          </div>
        ))}
      </div>
    </div>
  )
}

export function BlogPageSkeleton() {
  return (
    <div>
      <Skeleton width={100} height={32} style={{ marginBottom: 24 }} />
      <div style={{ display: 'flex', gap: 12, marginBottom: 24, flexWrap: 'wrap' }}>
        <Skeleton width="60%" height={36} style={{ flex: 1, minWidth: 200 }} />
        <Skeleton width={140} height={36} />
      </div>
      <div style={{ display: 'grid', gap: 16 }}>
        {Array.from({ length: 3 }).map((_, i) => (
          <div key={i} style={{ background: 'var(--bg-elevated)', border: '1px solid var(--border)', borderRadius: 12, padding: 20 }}>
            <div style={{ display: 'flex', gap: 8, marginBottom: 8 }}>
              <Skeleton width={60} height={12} />
              <Skeleton width={8} height={12} />
              <Skeleton width={70} height={12} />
            </div>
            <Skeleton width="90%" height={18} style={{ marginBottom: 8 }} />
            <Skeleton width="100%" height={40} />
          </div>
        ))}
      </div>
    </div>
  )
}

export { Skeleton }
