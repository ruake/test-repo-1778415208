import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { fetchers } from '../../../lib/query-client'

type Mode = 'quick' | 'focused' | 'exam' | 'voice'

const MODES: Array<{ id: Mode; label: string; desc: string; icon: string }> = [
  { id: 'quick',   label: 'Quick',   desc: 'Random questions, no timer', icon: '⚡' },
  { id: 'focused', label: 'Focused', desc: 'One channel, deep dive',     icon: '🎯' },
  { id: 'exam',    label: 'Exam',    desc: 'Timed, no hints',            icon: '⏱️' },
  { id: 'voice',   label: 'Voice',   desc: 'Speak your answers',         icon: '🎙️' },
]

interface Props {
  onSelect: (mode: Mode, channel?: string) => void
}

export function ModeSelector({ onSelect }: Props) {
  const [selectedMode, setSelectedMode] = useState<Mode | null>(null)
  const [_selectedChannel, setSelectedChannel] = useState<string | null>(null)

  const { data: channels } = useQuery({
    queryKey: ['channels'],
    queryFn: () => fetchers.channels(),
  })

  const { data: dueCards } = useQuery({
    queryKey: ['due-cards'],
    queryFn: async () => {
      const res = await fetch('/api/srs/due')
      if (!res.ok) return []
      return res.json()
    },
    retry: false,
  })

  const recommendedChannel = (dueCards as unknown as Array<{ channel: string }> | undefined)?.length
    ? (dueCards as unknown as Array<{ channel: string }>)[0]?.channel
    : undefined

  const handleModeClick = (mode: Mode) => {
    if (mode === 'focused') {
      setSelectedMode(mode)
    } else {
      onSelect(mode)
    }
  }

  const handleChannelSelect = (chId: string) => {
    setSelectedChannel(chId)
    if (selectedMode) {
      onSelect(selectedMode, chId)
    }
  }

  if (selectedMode === 'focused') {
    return (
      <div data-testid="focused-channel-selector">
        <h2 style={{ color: 'var(--text-primary)', fontSize: 20, fontWeight: 600, marginBottom: 8 }}>Select Channel</h2>
        {recommendedChannel && (
          <p style={{ color: 'var(--text-secondary)', fontSize: 14, marginBottom: 16 }}>
            Recommended: <strong style={{ color: 'var(--text-primary)' }}>{recommendedChannel}</strong> ({((dueCards as unknown as Array<{ channel: string }>) || []).filter(d => d.channel === recommendedChannel).length} due cards)
          </p>
        )}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: 16 }}>
          {(channels as Array<{ id: string; name: string; questionCount?: number }> | undefined)?.map((ch) => (
            <button
              key={ch.id}
              onClick={() => handleChannelSelect(ch.id)}
              style={{
                background: ch.id === recommendedChannel ? 'var(--brand-light)' : 'var(--bg-elevated)',
                border: ch.id === recommendedChannel ? '2px solid var(--brand)' : '1px solid var(--border)',
                borderRadius: 12,
                padding: 20,
                textAlign: 'left',
                cursor: 'pointer',
                transition: 'border-color 0.2s, background 0.2s',
              }}
              data-testid={`channel-select-${ch.id}`}
            >
              <div style={{ color: 'var(--text-primary)', fontWeight: 600, marginBottom: 4 }}>{ch.name}</div>
              <div style={{ color: 'var(--text-secondary)', fontSize: 13 }}>{ch.questionCount ?? 0} questions</div>
            </button>
          ))}
        </div>
      </div>
    )
  }

  return (
    <div>
      <h2 style={{ color: 'var(--text-primary)', fontSize: 20, fontWeight: 600, marginBottom: 24 }} data-testid="mode-selector-title">Choose Practice Mode</h2>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: 16 }}>
        {MODES.map(m => (
          <button
            key={m.id}
            onClick={() => handleModeClick(m.id)}
            style={{
              background: 'var(--bg-elevated)',
              border: '1px solid var(--border)',
              borderRadius: 12,
              padding: 20,
              textAlign: 'left',
              cursor: 'pointer',
              touchAction: 'manipulation',
              transition: 'border-color 0.2s, transform 0.1s',
            }}
            data-testid={`mode-${m.id}`}
          >
            <div style={{ fontSize: 28, marginBottom: 8 }}>{m.icon}</div>
            <div style={{ color: 'var(--text-primary)', fontWeight: 600, marginBottom: 4 }}>{m.label}</div>
            <div style={{ color: 'var(--text-secondary)', fontSize: 13 }}>{m.desc}</div>
          </button>
        ))}
      </div>
    </div>
  )
}
