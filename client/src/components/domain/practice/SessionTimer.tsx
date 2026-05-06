import { useEffect, useState } from 'react'

interface Props {
  seconds: number
  onExpire?: () => void
}

export function SessionTimer({ seconds, onExpire }: Props) {
  const [remaining, setRemaining] = useState(seconds)

  useEffect(() => {
    if (remaining <= 0) { onExpire?.(); return }
    const t = setTimeout(() => setRemaining(r => r - 1), 1000)
    return () => clearTimeout(t)
  }, [remaining, onExpire])

  const m = Math.floor(remaining / 60)
  const s = remaining % 60
  const urgent = remaining < 60

  return (
    <div
      data-testid="exam-timer"
      aria-live="polite"
      aria-label={`${m}:${s.toString().padStart(2, '0')} remaining`}
      style={{
        fontFamily: 'var(--font-mono, monospace)',
        fontSize: 20, fontWeight: 600,
        color: urgent ? 'var(--error)' : 'var(--text-primary)',
      }}
    >
      {m}:{s.toString().padStart(2, '0')}
    </div>
  )
}
