import { useState, useCallback, useMemo } from 'react'
import { useQuery } from '@tanstack/react-query'
import { fetchers } from '../lib/query-client'
import { FlashCard } from '../components/domain/learning/FlashCard'
import { useProgressStore } from '../store/progress.store'
import { buildSRSQueue } from '../lib/sm2'
import { useSwipe } from '../hooks/use-swipe'

interface Flashcard { id: string; front: string; back: string; channel: string; difficulty: string }

const ratingConfig = {
  again: { label: 'Again', color: '#EF4444', bg: 'rgba(239,68,68,0.12)' },
  hard:  { label: 'Hard',  color: '#F59E0B', bg: 'rgba(245,158,11,0.12)' },
  good:  { label: 'Good',  color: '#10B981', bg: 'rgba(16,185,129,0.12)' },
  easy:  { label: 'Easy',  color: '#8B5CF6', bg: 'rgba(139,92,246,0.12)' },
} as const

export function FlashcardsPage() {
  const { data: cards } = useQuery({ queryKey: ['flashcards'], queryFn: fetchers.flashcards })
  const { srsCards, recordAnswer } = useProgressStore()

  const [idx, setIdx] = useState(0)
  const [flipped, setFlipped] = useState(false)
  const [reviewed, setReviewed] = useState(0)
  const [filterChannel, setFilterChannel] = useState<string>('all')

  const all = useMemo(() => (cards as Flashcard[] | undefined) ?? [], [cards])

  const channels = useMemo(
    () => ['all', ...Array.from(new Set(all.map(c => c.channel)))],
    [all]
  )

  const filtered = useMemo(
    () => filterChannel === 'all' ? all : all.filter(c => c.channel === filterChannel),
    [all, filterChannel]
  )

  const queue = useMemo(
    () => buildSRSQueue(filtered.map(c => c.id), srsCards, 20),
    [filtered, srsCards]
  )

  const ordered = useMemo(
    () => queue.map(id => filtered.find(c => c.id === id)).filter(Boolean) as Flashcard[],
    [queue, filtered]
  )

  const current = ordered[idx]
  const isDone = idx >= ordered.length

  const dueCount = useMemo(() => {
    const today = new Date().toISOString().split('T')[0] ?? ''
    return Object.values(srsCards).filter(c => c.dueDate <= today).length
  }, [srsCards])

  const handleRating = useCallback((rating: keyof typeof ratingConfig) => {
    if (!current) return
    recordAnswer(current.id, rating)
    setReviewed(r => r + 1)
    setFlipped(false)
    setIdx(i => i + 1)
  }, [current, recordAnswer])

  const swipeHandlers = useSwipe({
    onSwipeRight: () => handleRating('easy'),
    onSwipeLeft: () => handleRating('again'),
  })

  if (!all.length) return (
    <div style={{ color: 'var(--text-secondary)', padding: 24 }} data-testid="flashcards-empty">
      No flashcards yet. Generate some via the pipeline!
    </div>
  )

  if (isDone) return (
    <div style={{ textAlign: 'center', padding: 48 }} data-testid="flashcards-complete">
      <h1 style={{ color: 'var(--text-primary)', fontSize: 24, fontWeight: 700, marginBottom: 8 }}>Session Complete! 🎉</h1>
      <p style={{ color: 'var(--text-secondary)', fontSize: 16, marginBottom: 24 }}>
        You reviewed {reviewed} card{reviewed !== 1 ? 's' : ''} this session.
      </p>
      <button
        onClick={() => { setIdx(0); setReviewed(0); setFlipped(false) }}
        style={{ background: 'var(--brand)', color: '#fff', border: 'none', borderRadius: 6, padding: '10px 24px', cursor: 'pointer', fontSize: 14, fontWeight: 600 }}
        data-testid="flashcards-restart"
      >
        Review Again
      </button>
    </div>
  )

  return (
    <div data-testid="flashcards-page">
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8, flexWrap: 'wrap', gap: 8 }}>
        <h1 style={{ color: 'var(--text-primary)', fontSize: 24, fontWeight: 700, margin: 0 }}>Flashcards</h1>
        <select
          value={filterChannel}
          onChange={e => { setFilterChannel(e.target.value); setIdx(0); setFlipped(false) }}
          style={{ background: 'var(--bg-elevated)', border: '1px solid var(--border)', color: 'var(--text-primary)', borderRadius: 6, padding: '6px 10px', fontSize: 13 }}
          data-testid="flashcards-channel-filter"
        >
          {channels.map(ch => (
            <option key={ch} value={ch}>{ch === 'all' ? 'All Channels' : ch}</option>
          ))}
        </select>
      </div>

      <div style={{ display: 'flex', gap: 16, alignItems: 'center', marginBottom: 16, flexWrap: 'wrap' }}>
        <p style={{ color: 'var(--text-secondary)', margin: 0, fontSize: 14 }} data-testid="flashcards-due-count">
          Due for review: <strong>{dueCount}</strong> cards
        </p>
        <p style={{ color: 'var(--text-secondary)', margin: 0, fontSize: 14 }} data-testid="flashcards-progress">
          Progress: {reviewed} / {ordered.length} reviewed
        </p>
      </div>

      {!current && <div style={{ color: 'var(--text-secondary)', padding: 24 }}>No card found</div>}
      {current && (
      <div
        {...swipeHandlers}
        style={{ cursor: 'pointer', touchAction: 'pan-y' }}
        data-testid="flashcard-container"
      >
        <FlashCard
          front={current.front}
          back={current.back}
          difficulty={current.difficulty}
          channel={current.channel}
          flipped={flipped}
          onFlip={setFlipped}
        />
      </div>
      )}

      <div style={{ display: 'flex', justifyContent: 'center', marginTop: 16, fontSize: 12, color: 'var(--text-tertiary)' }}>
        Swipe ← Again · Easy →
      </div>

      {flipped && (
        <div style={{ display: 'flex', gap: 8, marginTop: 24, justifyContent: 'center', flexWrap: 'wrap' }} data-testid="flashcard-rating-buttons">
          {(Object.entries(ratingConfig) as [keyof typeof ratingConfig, typeof ratingConfig.again][]).map(([key, cfg]) => (
            <button
              key={key}
              onClick={() => handleRating(key)}
              style={{
                background: cfg.bg,
                color: cfg.color,
                border: `1px solid ${cfg.color}33`,
                borderRadius: 6,
                padding: '10px 20px',
                cursor: 'pointer',
                fontSize: 14,
                fontWeight: 600,
                transition: 'transform 100ms',
              }}
              data-testid={`flashcard-rate-${key}`}
            >
              {cfg.label}
            </button>
          ))}
        </div>
      )}

      {!flipped && (
        <div style={{ display: 'flex', justifyContent: 'center', marginTop: 24 }}>
          <button
            onClick={() => setFlipped(true)}
            style={{ background: 'var(--brand)', color: '#fff', border: 'none', borderRadius: 6, padding: '10px 32px', cursor: 'pointer', fontSize: 14, fontWeight: 600 }}
            data-testid="flashcard-reveal"
          >
            Reveal Answer
          </button>
        </div>
      )}
    </div>
  )
}
