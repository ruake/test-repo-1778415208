import { describe, it, expect, beforeEach } from 'vitest'
import { usePracticeStore } from './practice.store'

describe('practice.store', () => {
  beforeEach(() => {
    usePracticeStore.getState().endSession()
  })

  describe('startSession', () => {
    it('should initialize state with mode and queue', () => {
      usePracticeStore.getState().startSession('quick', ['q1', 'q2', 'q3'])
      const state = usePracticeStore.getState()
      expect(state.mode).toBe('quick')
      expect(state.queue).toEqual(['q1', 'q2', 'q3'])
      expect(state.currentIndex).toBe(0)
      expect(state.revealed).toBe(false)
      expect(state.responses).toEqual({})
    })

    it('should set examDurationSecs for exam mode', () => {
      usePracticeStore.getState().startSession('exam', ['q1'], 1800)
      expect(usePracticeStore.getState().examDurationSecs).toBe(1800)
    })

    it('should reset state when starting new session', () => {
      usePracticeStore.getState().startSession('quick', ['q1'])
      usePracticeStore.getState().revealAnswer()
      usePracticeStore.getState().rateQuestion('q1', 'good')
      usePracticeStore.getState().startSession('focused', ['q2', 'q3'])
      const state = usePracticeStore.getState()
      expect(state.mode).toBe('focused')
      expect(state.queue).toEqual(['q2', 'q3'])
      expect(state.responses).toEqual({})
    })
  })

  describe('revealAnswer', () => {
    it('should set revealed to true', () => {
      usePracticeStore.getState().startSession('quick', ['q1'])
      usePracticeStore.getState().revealAnswer()
      expect(usePracticeStore.getState().revealed).toBe(true)
    })

    it('should not affect other state properties', () => {
      usePracticeStore.getState().startSession('quick', ['q1', 'q2'])
      const beforeState = { ...usePracticeStore.getState() }
      usePracticeStore.getState().revealAnswer()
      const afterState = usePracticeStore.getState()
      expect(afterState.mode).toBe(beforeState.mode)
      expect(afterState.queue).toEqual(beforeState.queue)
      expect(afterState.currentIndex).toBe(beforeState.currentIndex)
    })
  })

  describe('rateQuestion', () => {
    it('should record response for question', () => {
      usePracticeStore.getState().startSession('quick', ['q1', 'q2'])
      usePracticeStore.getState().rateQuestion('q1', 'good')
      expect(usePracticeStore.getState().responses['q1']).toBe('good')
    })

    it('should allow rating multiple questions', () => {
      usePracticeStore.getState().startSession('quick', ['q1', 'q2'])
      usePracticeStore.getState().rateQuestion('q1', 'good')
      usePracticeStore.getState().rateQuestion('q2', 'easy')
      const state = usePracticeStore.getState()
      expect(state.responses['q1']).toBe('good')
      expect(state.responses['q2']).toBe('easy')
    })

    it('should overwrite previous rating for same question', () => {
      usePracticeStore.getState().startSession('quick', ['q1'])
      usePracticeStore.getState().rateQuestion('q1', 'hard')
      usePracticeStore.getState().rateQuestion('q1', 'easy')
      expect(usePracticeStore.getState().responses['q1']).toBe('easy')
    })
  })

  describe('nextQuestion', () => {
    it('should increment currentIndex', () => {
      usePracticeStore.getState().startSession('quick', ['q1', 'q2', 'q3'])
      usePracticeStore.getState().nextQuestion()
      expect(usePracticeStore.getState().currentIndex).toBe(1)
    })

    it('should reset revealed to false', () => {
      usePracticeStore.getState().startSession('quick', ['q1', 'q2'])
      usePracticeStore.getState().revealAnswer()
      usePracticeStore.getState().nextQuestion()
      expect(usePracticeStore.getState().revealed).toBe(false)
    })

    it('should not affect responses when moving to next question', () => {
      usePracticeStore.getState().startSession('quick', ['q1', 'q2'])
      usePracticeStore.getState().rateQuestion('q1', 'good')
      usePracticeStore.getState().nextQuestion()
      expect(usePracticeStore.getState().responses['q1']).toBe('good')
    })
  })

  describe('endSession', () => {
    it('should reset all state', () => {
      usePracticeStore.getState().startSession('quick', ['q1', 'q2'])
      usePracticeStore.getState().revealAnswer()
      usePracticeStore.getState().rateQuestion('q1', 'good')
      usePracticeStore.getState().endSession()
      const state = usePracticeStore.getState()
      expect(state.mode).toBeNull()
      expect(state.queue).toEqual([])
      expect(state.currentIndex).toBe(0)
      expect(state.revealed).toBe(false)
      expect(state.responses).toEqual({})
    })
  })
})
