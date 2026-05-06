import { useState } from 'react'

interface Props {
  front: string
  back: string
  difficulty?: string
  channel?: string
  flipped?: boolean
  onFlip?: (flipped: boolean) => void
}

const difficultyColors: Record<string, string> = {
  easy: '#10B981',
  medium: '#F59E0B',
  hard: '#EF4444',
}

export function FlashCard({ front, back, difficulty, channel, flipped: controlledFlipped, onFlip }: Props) {
  const [internalFlipped, setInternalFlipped] = useState(false)
  const flipped = controlledFlipped ?? internalFlipped
  const setFlipped = (v: boolean) => {
    if (onFlip) onFlip(v)
    else setInternalFlipped(v)
  }

  return (
    <div
      data-testid="flashcard"
      onClick={() => setFlipped(!flipped)}
      role="button"
      tabIndex={0}
      onKeyDown={e => e.key === 'Enter' && setFlipped(!flipped)}
      aria-label={flipped ? `Answer: ${back}` : `Question: ${front}. Press to reveal.`}
      style={{
        perspective: 1000,
        cursor: 'pointer',
        minHeight: 280,
        touchAction: 'manipulation',
      }}
    >
      <div style={{
        position: 'relative',
        width: '100%',
        minHeight: 280,
        transformStyle: 'preserve-3d',
        transform: flipped ? 'rotateY(180deg)' : 'rotateY(0)',
        transition: 'transform 400ms cubic-bezier(0.4,0,0.2,1)',
      }}>
        {/* Front */}
        <div style={{
          position: 'absolute',
          inset: 0,
          backfaceVisibility: 'hidden',
          background: 'var(--bg-elevated)',
          border: '1px solid var(--border)',
          borderRadius: 12,
          padding: 32,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 16,
        }}>
          {channel && (
            <span style={{
              position: 'absolute',
              top: 16,
              left: 16,
              color: 'var(--text-tertiary)',
              fontSize: 12,
              textTransform: 'capitalize',
            }}>#{channel}</span>
          )}
          {difficulty && (
            <span style={{
              position: 'absolute',
              top: 16,
              right: 16,
              background: difficultyColors[difficulty] ?? 'var(--text-tertiary)',
              color: '#fff',
              borderRadius: 4,
              padding: '2px 8px',
              fontSize: 11,
              fontWeight: 600,
              textTransform: 'uppercase',
            }}>{difficulty}</span>
          )}
          <p style={{ color: 'var(--text-primary)', fontSize: 18, textAlign: 'center', margin: 0, lineHeight: 1.5 }}>{front}</p>
          <p style={{ color: 'var(--text-tertiary)', fontSize: 12, margin: 0 }}>Tap to reveal answer</p>
        </div>
        {/* Back */}
        <div style={{
          position: 'absolute',
          inset: 0,
          backfaceVisibility: 'hidden',
          transform: 'rotateY(180deg)',
          background: 'var(--bg-overlay)',
          border: '1px solid var(--border-strong)',
          borderRadius: 12,
          padding: 32,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
        }}>
          <p style={{ color: 'var(--text-primary)', fontSize: 16, textAlign: 'center', margin: 0, lineHeight: 1.6 }}>{back}</p>
        </div>
      </div>
    </div>
  )
}
