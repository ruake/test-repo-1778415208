import { describe, it, expect, beforeEach } from 'vitest'
import { useProgressStore } from './progress.store'

describe('progress.store', () => {
  beforeEach(() => {
    useProgressStore.setState({
      xp: 0,
      level: 1,
      streak: 0,
      lastPracticeDate: null,
      dailyGoal: 10,
      dailyCount: 0,
      dailyCountDate: null,
      badges: [],
      bookmarks: [],
      srsCards: {},
    })
  })

  describe('addXP', () => {
    it('should increase xp by amount', () => {
      useProgressStore.getState().addXP(100)
      expect(useProgressStore.getState().xp).toBe(100)
    })

    it('should update level to floor(xp/200)+1', () => {
      useProgressStore.getState().addXP(200)
      expect(useProgressStore.getState().level).toBe(2)
    })

    it('should update level correctly for 399 xp', () => {
      useProgressStore.getState().addXP(399)
      expect(useProgressStore.getState().level).toBe(2)
    })

    it('should update level correctly for 400 xp', () => {
      useProgressStore.getState().addXP(400)
      expect(useProgressStore.getState().level).toBe(3)
    })

    it('should handle multiple addXP calls', () => {
      useProgressStore.getState().addXP(150)
      useProgressStore.getState().addXP(100)
      expect(useProgressStore.getState().xp).toBe(250)
      expect(useProgressStore.getState().level).toBe(2)
    })
  })

  describe('recordAnswer', () => {
    it('should create SRS card for new question', () => {
      useProgressStore.getState().recordAnswer('q1', 'good')
      const cards = useProgressStore.getState().srsCards
      expect(cards['q1']).toBeDefined()
      expect(cards['q1']?.questionId).toBe('q1')
    })

    it('should update existing SRS card', () => {
      useProgressStore.getState().recordAnswer('q1', 'good')
      const firstCard = useProgressStore.getState().srsCards['q1']
      useProgressStore.getState().recordAnswer('q1', 'easy')
      const secondCard = useProgressStore.getState().srsCards['q1']
      expect(secondCard!.repetitions).toBeGreaterThan(firstCard!.repetitions)
    })

    it('should increment streak on consecutive days', () => {
      const _today = new Date().toISOString().split('T')[0]
      const yesterday = new Date()
      yesterday.setDate(yesterday.getDate() - 1)
      const yesterdayStr = yesterday.toISOString().split('T')[0]

      useProgressStore.setState({ lastPracticeDate: yesterdayStr, streak: 3 })
      useProgressStore.getState().recordAnswer('q1', 'good')
      expect(useProgressStore.getState().streak).toBe(4)
    })

    it('should reset streak to 1 if gap > 1 day', () => {
      const _today = new Date().toISOString().split('T')[0]
      const threeDaysAgo = new Date()
      threeDaysAgo.setDate(threeDaysAgo.getDate() - 3)
      const threeDaysAgoStr = threeDaysAgo.toISOString().split('T')[0]

      useProgressStore.setState({ lastPracticeDate: threeDaysAgoStr, streak: 5 })
      useProgressStore.getState().recordAnswer('q1', 'good')
      expect(useProgressStore.getState().streak).toBe(1)
    })

    it('should not change streak if already practiced today', () => {
      const today = new Date().toISOString().split('T')[0]
      useProgressStore.setState({ lastPracticeDate: today, streak: 3 })
      useProgressStore.getState().recordAnswer('q1', 'good')
      expect(useProgressStore.getState().streak).toBe(3)
    })

    it('should reset dailyCount on new day', () => {
      const _today = new Date().toISOString().split('T')[0]
      const yesterday = new Date()
      yesterday.setDate(yesterday.getDate() - 1)
      const yesterdayStr = yesterday.toISOString().split('T')[0]

      useProgressStore.setState({ dailyCountDate: yesterdayStr, dailyCount: 5 })
      useProgressStore.getState().recordAnswer('q1', 'good')
      expect(useProgressStore.getState().dailyCount).toBe(1)
    })

    it('should increment dailyCount on same day', () => {
      const today = new Date().toISOString().split('T')[0]
      useProgressStore.setState({ dailyCountDate: today, dailyCount: 3 })
      useProgressStore.getState().recordAnswer('q1', 'good')
      expect(useProgressStore.getState().dailyCount).toBe(4)
    })
  })

  describe('toggleBookmark', () => {
    it('should add bookmark for new question', () => {
      useProgressStore.getState().toggleBookmark('q1')
      expect(useProgressStore.getState().bookmarks).toContain('q1')
    })

    it('should remove bookmark if already bookmarked', () => {
      useProgressStore.setState({ bookmarks: ['q1', 'q2'] })
      useProgressStore.getState().toggleBookmark('q1')
      expect(useProgressStore.getState().bookmarks).not.toContain('q1')
      expect(useProgressStore.getState().bookmarks).toContain('q2')
    })

    it('should handle toggling multiple bookmarks', () => {
      useProgressStore.getState().toggleBookmark('q1')
      useProgressStore.getState().toggleBookmark('q2')
      useProgressStore.getState().toggleBookmark('q1')
      expect(useProgressStore.getState().bookmarks).toEqual(['q2'])
    })
  })

  describe('setDailyGoal', () => {
    it('should update daily goal', () => {
      useProgressStore.getState().setDailyGoal(20)
      expect(useProgressStore.getState().dailyGoal).toBe(20)
    })
  })
})
