import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { calculateNextReview, ReviewCard } from '../lib/sm2'

export interface Badge {
  id: string
  label: string
  icon: string
  unlockedAt: string
}

export interface ProgressState {
  xp: number
  level: number
  streak: number
  lastPracticeDate: string | null
  dailyGoal: number
  dailyCount: number
  dailyCountDate: string | null
  badges: Badge[]
  bookmarks: string[]
  srsCards: Record<string, ReviewCard>
  addXP: (amount: number) => void
  recordAnswer: (questionId: string, rating: 'again' | 'hard' | 'good' | 'easy') => void
  toggleBookmark: (questionId: string) => void
  setDailyGoal: (n: number) => void
}

export const useProgressStore = create<ProgressState>()(
  persist(
    (set) => ({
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

      addXP: (amount) => set((s) => {
        const xp = s.xp + amount
        return { xp, level: Math.floor(xp / 200) + 1 }
      }),

      recordAnswer: (questionId, rating) => set((s) => {
        const nextCard = { ...calculateNextReview(s.srsCards[questionId], rating), questionId }
        const today = new Date().toISOString().split('T')[0]
        const yesterday = new Date(); yesterday.setDate(yesterday.getDate() - 1)
        const yStr = yesterday.toISOString().split('T')[0]
        let streak = s.streak
        if (s.lastPracticeDate !== today) {
          streak = s.lastPracticeDate === yStr ? streak + 1 : 1
        }
        const dailyCount = s.dailyCountDate === today ? s.dailyCount + 1 : 1
        return {
          srsCards: { ...s.srsCards, [questionId]: nextCard },
          lastPracticeDate: today,
          streak,
          dailyCount,
          dailyCountDate: today,
        }
      }),

      toggleBookmark: (questionId) => set((s) => ({
        bookmarks: s.bookmarks.includes(questionId)
          ? s.bookmarks.filter(id => id !== questionId)
          : [...s.bookmarks, questionId],
      })),

      setDailyGoal: (n) => set({ dailyGoal: n }),
    }),
    { name: 'oi-progress-v2' }
  )
)
