import { useState, useRef } from 'react'

interface Props {
  onTranscript?: (text: string) => void
}

export function VoiceRecorder({ onTranscript }: Props) {
  const [recording, setRecording] = useState(false)
  const [transcript, setTranscript] = useState('')
  const mediaRef = useRef<MediaRecorder | null>(null)

  const start = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      const mr = new MediaRecorder(stream)
      mediaRef.current = mr
      mr.start()
      setRecording(true)

      const win = window as unknown as Record<string, unknown>
      const SR = (win['SpeechRecognition'] ?? win['webkitSpeechRecognition']) as (new () => { continuous: boolean; onresult: ((e: { results: ArrayLike<{ 0: { transcript: string } }> }) => void) | null; start: () => void; stop: () => void }) | undefined
      if (SR) {
        const rec = new SR()
        rec.continuous = true
        rec.onresult = (e) => {
          const text = Array.from(e.results).map(r => r[0]?.transcript ?? '').join(' ')
          setTranscript(text)
          onTranscript?.(text)
        }
        rec.start()
        mr.addEventListener('stop', () => rec.stop())
      }
    } catch { setRecording(false) }
  }

  const stop = () => {
    mediaRef.current?.stop()
    mediaRef.current?.stream.getTracks().forEach(t => t.stop())
    setRecording(false)
  }

  return (
    <div style={{ marginTop: 16 }}>
      <button
        onClick={recording ? stop : start}
        aria-label={recording ? 'Stop recording' : 'Start recording'}
        style={{
          background: recording ? 'rgba(244,63,94,0.12)' : 'var(--brand-subtle)',
          color: recording ? '#FB7185' : 'var(--brand)',
          border: `1px solid ${recording ? 'rgba(244,63,94,0.30)' : 'rgba(124,58,237,0.30)'}`,
          borderRadius: 6, padding: '8px 16px', cursor: 'pointer', touchAction: 'manipulation',
        }}
      >
        {recording ? '⏹ Stop' : '🎙 Record Answer'}
      </button>
      {transcript && (
        <p style={{ color: 'var(--text-secondary)', fontSize: 13, marginTop: 12, fontStyle: 'italic' }}>
          &ldquo;{transcript}&rdquo;
        </p>
      )}
    </div>
  )
}
