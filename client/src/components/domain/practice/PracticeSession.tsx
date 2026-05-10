import { useEffect, useCallback, useRef } from 'react'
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
  const onCompleteRef = useRef(onComplete)
  const questionsRef = useRef(questions)

  useEffect(() => {
    onCompleteRef.current = onComplete
    questionsRef.current = questions
  }, [onComplete, questions])

  useEffect(() => {
    startSession(mode, questions.map(q => q.id), examDurationSecs)
    return () => endSession()
  }, [mode, examDurationSecs, startSession, endSession, questions])

  const current = questions[currentIndex]

  // Always derive latest state from store directly — avoids stale closure bugs
  const handleRate = useCallback((r: 'again' | 'hard' | 'good' | 'easy') => {
    const store = usePracticeStore.getState()
    const idx = store.currentIndex
    const qs = questionsRef.current
    const q = qs[idx]
    if (!q) return
    const xp = { again: 2, hard: 5, good: 8, easy: 10 }[r]
    recordAnswer(q.id, r)
    addXP(xp)
    addXPToast(xp, r)
    addAnswer({ questionId: q.id, rating: r, channel: q.channel, answeredAt: new Date().toISOString() })
    rateQuestion(q.id, r)
    if (idx >= qs.length - 1) {
      // Don't call endSession here — let the unmount cleanup handle it
      onCompleteRef.current?.()
    } else {
      nextQuestion()
    }
  }, [recordAnswer, addXP, addXPToast, addAnswer, rateQuestion, nextQuestion])

  const handleReveal = useCallback(() => {
    revealAnswer()
  }, [revealAnswer])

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
    onReveal: handleReveal,
    onRate: handleRate,
    onNext: useCallback(() => {
      const store = usePracticeStore.getState()
      if (store.revealed) handleRate('good')
    }, [handleRate]),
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
          <SessionTimer seconds={examDurationSecs ?? 600} onExpire={() => { endSession(); onCompleteRef.current?.() }} />
        )}
      </div>
      <QuestionCard question={current} onRate={handleRate} />
      {mode === 'voice' && revealed && <VoiceRecorder />}
    </div>
  )
}
