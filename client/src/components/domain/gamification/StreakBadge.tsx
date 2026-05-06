interface Props { streak: number }

export function StreakBadge({ streak }: Props) {
  if (streak === 0) return null
  return (
    <div
      style={{
        display: 'inline-flex', alignItems: 'center', gap: 4,
        background: 'rgba(251,191,36,0.12)', border: '1px solid rgba(251,191,36,0.30)',
        borderRadius: 20, padding: '4px 10px',
      }}
      aria-label={`${streak} day streak`}
    >
      <span aria-hidden>🔥</span>
      <span style={{ color: '#FBBF24', fontWeight: 600, fontSize: 14 }}>{streak}</span>
    </div>
  )
}
