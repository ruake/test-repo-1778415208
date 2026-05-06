import { haptics } from '../../../lib/haptics'

type Rating = 'again' | 'hard' | 'good' | 'easy'

interface Props {
  onRate: (r: Rating) => void
}

const BUTTONS: Array<{ rating: Rating; label: string; kbd: string; style: React.CSSProperties }> = [
  { rating: 'again', label: 'Again', kbd: '1', style: { background: 'rgba(244,63,94,0.12)', color: '#FB7185', border: '1px solid rgba(244,63,94,0.30)' } },
  { rating: 'hard',  label: 'Hard',  kbd: '2', style: { background: 'rgba(245,158,11,0.12)', color: '#FBBF24', border: '1px solid rgba(245,158,11,0.30)' } },
  { rating: 'good',  label: 'Good',  kbd: '3', style: { background: 'rgba(6,182,212,0.12)',  color: '#38BDF8', border: '1px solid rgba(6,182,212,0.30)' } },
  { rating: 'easy',  label: 'Easy',  kbd: '4', style: { background: 'rgba(16,185,129,0.12)', color: '#34D399', border: '1px solid rgba(16,185,129,0.30)' } },
]

export function RecallRating({ onRate }: Props) {
  const handle = (r: Rating) => {
    haptics[r]()
    onRate(r)
  }

  return (
    <div data-testid="recall-buttons" style={{ display: 'flex', gap: 8, marginTop: 20 }}>
      {BUTTONS.map(({ rating, label, kbd, style }) => (
        <button
          key={rating}
          data-testid={`recall-${rating}`}
          data-recall={rating}
          onClick={() => handle(rating)}
          aria-label={`Rate ${label} (${kbd})`}
          style={{
            ...style,
            height: 36, minWidth: 72, borderRadius: 6,
            fontSize: 13, fontWeight: 500, cursor: 'pointer',
            flex: 1, touchAction: 'manipulation',
          }}
        >
          {label} <span style={{ opacity: 0.6, fontSize: 11 }}>[{kbd}]</span>
        </button>
      ))}
    </div>
  )
}
