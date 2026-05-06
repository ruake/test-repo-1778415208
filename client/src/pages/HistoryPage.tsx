import { useEffect, useState } from 'react'
import { useIDB, type AnswerRecord } from '../hooks/use-idb'

export function HistoryPage() {
  const { getHistory } = useIDB()
  const [history, setHistory] = useState<AnswerRecord[]>([])

  useEffect(() => { getHistory().then(setHistory) }, [getHistory])

  const RATING_COLORS: Record<string, string> = {
    again: '#FB7185', hard: '#FBBF24', good: '#38BDF8', easy: '#34D399',
  }

  return (
    <div>
      <h1 style={{ color: 'var(--text-primary)', fontSize: 24, fontWeight: 700, marginBottom: 24 }}>History</h1>
      <p style={{ color: 'var(--text-secondary)', marginBottom: 24 }}>{history.length} answers recorded</p>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        {history.slice().reverse().slice(0, 100).map(h => (
          <div key={h.id} style={{ background: 'var(--bg-elevated)', border: '1px solid var(--border)', borderRadius: 8, padding: '12px 16px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div>
              <span style={{ color: 'var(--text-secondary)', fontSize: 12 }}>#{h.channel}</span>
              <span style={{ color: 'var(--text-tertiary)', fontSize: 12, marginLeft: 8 }}>{new Date(h.answeredAt).toLocaleDateString()}</span>
            </div>
            <span style={{ color: RATING_COLORS[h.rating], fontSize: 12, fontWeight: 600, textTransform: 'capitalize' }}>{h.rating}</span>
          </div>
        ))}
      </div>
    </div>
  )
}
