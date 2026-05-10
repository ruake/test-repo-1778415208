import { useState, useMemo } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useSearch } from 'wouter'
import { fetchers } from '../lib/query-client'
import { ModeSelector } from '../components/domain/practice/ModeSelector'
import { PracticeSession } from '../components/domain/practice/PracticeSession'
import type { Question } from '../components/domain/question/QuestionCard'

type Mode = 'quick' | 'focused' | 'exam' | 'voice'

export function PracticePage() {
  const search = useSearch()
  const params = new URLSearchParams(search)
  const urlChannel = params.get('channel')
  const urlMode = params.get('mode') as Mode | null
  const [mode, setMode] = useState<Mode | null>(urlMode)
  const [channel, setChannel] = useState<string | null>(urlChannel)
  const [done, setDone] = useState(false)

  const { data: channels } = useQuery({
    queryKey: ['channels'],
    queryFn: () => fetchers.channels(),
  })

  const { data: questions, isLoading, isFetching } = useQuery({
    queryKey: ['questions', channel ?? 'all'],
    queryFn: () => fetchers.questions(channel ?? 'all'),
    enabled: !!mode && (mode !== 'focused' || !!channel),
  })

  const qs = useMemo(() => (questions as Question[] | undefined) ?? [], [questions])
  const sessionQuestions = useMemo(() => mode === 'exam' ? qs : qs.slice(0, 10), [mode, qs])

  const handleModeSelect = (selectedMode: Mode, selectedChannel?: string) => {
    setMode(selectedMode)
    if (selectedChannel) setChannel(selectedChannel)
  }

  if (done) return (
    <div data-testid="practice-complete" style={{ textAlign: 'center', padding: 48 }}>
      <h2 style={{ color: 'var(--text-primary)', fontSize: 24, marginBottom: 16 }}>Session Complete!</h2>
      <button
        onClick={() => { setDone(false); setMode(null); setChannel(urlChannel) }}
        style={{ background: 'var(--brand)', color: '#fff', border: 'none', borderRadius: 6, padding: '10px 20px', cursor: 'pointer' }}
        data-testid="practice-again-btn"
      >
        Practice Again
      </button>
    </div>
  )

  if (!mode) return <ModeSelector onSelect={handleModeSelect} />

  if (mode === 'focused' && !channel) {
    return (
      <div data-testid="channel-selector">
        <h2 style={{ color: 'var(--text-primary)', fontSize: 20, fontWeight: 600, marginBottom: 8 }}>Select Channel</h2>
        <p style={{ color: 'var(--text-secondary)', fontSize: 14, marginBottom: 24 }}>Choose a topic to focus on</p>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: 16 }}>
          {(channels as Array<{ id: string; name: string; questionCount?: number }> | undefined)?.map((ch) => (
            <button
              key={ch.id}
              onClick={() => handleModeSelect('focused', ch.id)}
              style={{
                background: 'var(--bg-elevated)',
                border: '1px solid var(--border)',
                borderRadius: 12,
                padding: 20,
                textAlign: 'left',
                cursor: 'pointer',
                transition: 'border-color 0.2s',
              }}
              data-testid={`channel-${ch.id}`}
            >
              <div style={{ color: 'var(--text-primary)', fontWeight: 600, marginBottom: 4 }}>{ch.name}</div>
              <div style={{ color: 'var(--text-secondary)', fontSize: 13 }}>{ch.questionCount ?? 0} questions</div>
            </button>
          ))}
        </div>
      </div>
    )
  }

  if (isLoading || isFetching) return (
    <div data-testid="practice-loading">
      <LoadingSkeleton />
    </div>
  )

  if (!qs.length) return (
    <div data-testid="practice-empty" style={{ color: 'var(--text-secondary)', padding: 24, textAlign: 'center' }}>
      No questions found for this channel.
    </div>
  )

  const examDurationSecs = mode === 'exam' ? 600 : undefined

  return (
    <div data-testid="practice-session-container">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
        <h1 style={{ color: 'var(--text-primary)', fontSize: 20, fontWeight: 600, margin: 0 }}>
          {mode.charAt(0).toUpperCase() + mode.slice(1)} Practice
            <span style={{ color: 'var(--text-secondary)', fontSize: 14, fontWeight: 400, marginLeft: 12 }} data-testid="question-count">
              {sessionQuestions.length} question{sessionQuestions.length !== 1 ? 's' : ''}
            </span>
        </h1>
        <button
          onClick={() => { setMode(null); setChannel(urlChannel) }}
          style={{ background: 'none', border: '1px solid var(--border)', color: 'var(--text-secondary)', borderRadius: 6, padding: '6px 12px', cursor: 'pointer' }}
          data-testid="change-mode-btn"
        >
          Change Mode
        </button>
      </div>
      <PracticeSession
        questions={sessionQuestions}
        mode={mode}
        examDurationSecs={examDurationSecs}
        onComplete={() => setDone(true)}
      />
    </div>
  )
}

function LoadingSkeleton() {
  return (
    <div>
      {[1, 2, 3].map(i => (
        <div key={i} style={{ background: 'var(--bg-elevated)', borderRadius: 12, padding: 20, marginBottom: 16 }}>
          <div style={{ height: 20, background: 'var(--border)', borderRadius: 4, marginBottom: 12, width: '60%', animation: 'pulse 1.5s ease-in-out infinite' }} />
          <div style={{ height: 16, background: 'var(--border)', borderRadius: 4, width: '80%', animation: 'pulse 1.5s ease-in-out infinite' }} />
        </div>
      ))}
    </div>
  )
}
