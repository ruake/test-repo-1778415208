interface Props {
  current: number
  goal: number
  size?: number
}

export function DailyGoalRing({ current, goal, size = 80 }: Props) {
  const pct = Math.min(1, current / Math.max(1, goal))
  const r = (size - 8) / 2
  const circ = 2 * Math.PI * r
  const dash = circ * pct

  return (
    <svg width={size} height={size} aria-label={`Daily goal: ${current} of ${goal}`} role="img">
      <circle cx={size/2} cy={size/2} r={r} fill="none" stroke="var(--bg-subtle)" strokeWidth={6} />
      <circle
        cx={size/2} cy={size/2} r={r} fill="none"
        stroke="var(--brand)" strokeWidth={6}
        strokeDasharray={`${dash} ${circ}`}
        strokeLinecap="round"
        transform={`rotate(-90 ${size/2} ${size/2})`}
        style={{ transition: 'stroke-dasharray 600ms var(--ease-standard)' }}
      />
      <text x={size/2} y={size/2 + 5} textAnchor="middle" fill="var(--text-primary)" fontSize={14} fontWeight={600}>
        {current}/{goal}
      </text>
    </svg>
  )
}
