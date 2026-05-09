import { beforeEach, describe, expect, it } from 'vitest'
import { usePracticeStore, type PracticeState } from './practice.store'

describe('practice store', () => {
  beforeEach(() => {
    // reset store by calling endSession
    usePracticeStore.getState().endSession()
  })

  it('startSession sets queue and resets index', () => {
    const ids = ['a', 'b', 'c']
    usePracticeStore.getState().startSession('quick', ids)
    const s = usePracticeStore.getState()
    expect(s.mode).toBe('quick')
    expect(s.queue).toEqual(ids)
    expect(s.currentIndex).toBe(0)
    expect(s.revealed).toBe(false)
  })

  it('nextQuestion does not advance past end of queue', () => {
    const ids = ['x']
    usePracticeStore.getState().startSession('quick', ids)
    const s1 = usePracticeStore.getState()
    expect(s1.currentIndex).toBe(0)
    usePracticeStore.getState().nextQuestion()
    const s2 = usePracticeStore.getState()
    expect(s2.currentIndex).toBe(0)
  })

  it('rateQuestion records responses and endSession resets', () => {
    const ids = ['one', 'two']
    usePracticeStore.getState().startSession('quick', ids)
    usePracticeStore.getState().rateQuestion('one', 'good')
    const s = usePracticeStore.getState()
    expect(s.responses['one']).toBe('good')
    usePracticeStore.getState().endSession()
    const e = usePracticeStore.getState()
    expect(e.mode).toBe(null)
    expect(e.queue).toEqual([])
    expect(e.currentIndex).toBe(0)
  })
})
