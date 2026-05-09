import { useEffect } from 'react'
import { QuestionCard, type Question } from '../question/QuestionCard'
import { SessionTimer } from './SessionTimer'
import { VoiceRecorder } from './VoiceRecorder'
import { usePracticeStore } from '../../../store/practice.store'
import { useProgressStore } from '../../../store/progress.store'
import { useUIStore } from '../../../store/ui.store'
import { useIDB } from '../../../hooks/use-idb'
import { useKeyboardShortcuts } from '../../../hooks/use-keyboard-shortcuts'

interface Props {
  questions: Question[]
  mode: 'quick' | 'focused' | 'exam' | 'voice'
  examDurationSecs?: number
  onComplete?: () => void
}

export function PracticeSession({ questions, mode, examDurationSecs, onComplete }: Props) {
  const { currentIndex, revealed, revealAnswer, rateQuestion, nextQuestion, endSession, startSession } = usePracticeStore()
  const { recordAnswer, addXP } = useProgressStore()
  const { addXPToast } = useUIStore()
  const { addAnswer } = useIDB()

  // startSession should only run when mode, examDurationSecs, or the question ids change.
  const questionIdsKey = questions.map(q => q.id).join(',')
  useEffect(() => {
    startSession(mode, questions.map(q => q.id), examDurationSecs)
    return () => endSession()
  }, [mode, examDurationSecs, startSession, endSession, questionIdsKey])

  const current = questions[currentIndex]

  const handleRate = (r: 'again' | 'hard' | 'good' | 'easy') => {
    if (!current) return
    const xp = { again: 2, hard: 5, good: 8, easy: 10 }[r]
    recordAnswer(current.id, r)
    addXP(xp)
    addXPToast(xp, r)
    addAnswer({ questionId: current.id, rating: r, channel: current.channel, answeredAt: new Date().toISOString() })
    rateQuestion(current.id, r)
    if (currentIndex >= questions.length - 1) {
      // End the session in store and call onComplete to notify parent
      endSession()
      onComplete?.()
    } else {
      nextQuestion()
    }
  }

  useEffect(() => {
    const unsub = usePracticeStore.subscribe((s, prev) => {
      if (s.currentIndex !== prev.currentIndex || s.mode !== prev.mode || s.revealed !== prev.revealed) {
        try {
          console.log('STORE:', JSON.stringify({ mode: s.mode, idx: s.currentIndex, revealed: s.revealed, queueLen: s.queue.length }))
        } catch { console.log('STORE: <unserializable>') }
      }
    })
    return unsub
  }, [])

  useKeyboardShortcuts({
    onReveal: revealAnswer,
    onRate: handleRate,
    onNext: () => { if (revealed) handleRate('good') },
  })

  if (!current) return (
    <div data-testid="practice-session" style={{ textAlign: 'center', padding: 48 }}>
      <p style={{ color: 'var(--text-primary)', fontSize: 18 }}>Session complete! 🎉</p>
    </div>
  )

  const progress = `${currentIndex + 1} / ${questions.length}`

  return (
    <div data-testid="practice-session">
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 16, alignItems: 'center' }}>
        <span style={{ color: 'var(--text-secondary)', fontSize: 13 }} data-testid="progress-indicator">
          Question {progress}
        </span>
        {mode === 'exam' && (
          <SessionTimer seconds={examDurationSecs ?? 600} onExpire={() => { endSession(); onComplete?.() }} />
        )}
      </div>
      <QuestionCard question={current} onRate={handleRate} />
      {mode === 'voice' && revealed && <VoiceRecorder />}
    </div>
  )
}
