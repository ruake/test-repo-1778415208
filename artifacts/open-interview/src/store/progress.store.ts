import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { calculateNextReview, ReviewCard } from '../lib/sm2';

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
  recordAnswer: (questionId: string, rating: 'again'|'hard'|'good'|'easy') => void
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

      addXP: (amount) => set((state) => {
        const nextXp = state.xp + amount;
        return { xp: nextXp, level: Math.floor(nextXp / 200) + 1 };
      }),

      recordAnswer: (questionId, rating) => set((state) => {
        const nextCard = {
          ...calculateNextReview(state.srsCards[questionId], rating),
          questionId,
        };

        const today = new Date().toISOString().split('T')[0];
        let newStreak = state.streak;

        const yesterday = new Date();
        yesterday.setDate(yesterday.getDate() - 1);
        const yesterdayStr = yesterday.toISOString().split('T')[0];

        if (state.lastPracticeDate !== today) {
          if (state.lastPracticeDate === yesterdayStr) {
            newStreak += 1;
          } else if (state.lastPracticeDate !== today) {
            newStreak = 1;
          }
        }

        const newDailyCountDate = state.dailyCountDate;
        const newDailyCount = newDailyCountDate === today
          ? state.dailyCount + 1
          : 1;

        return {
          srsCards: { ...state.srsCards, [questionId]: nextCard },
          lastPracticeDate: today,
          streak: newStreak,
          dailyCount: newDailyCount,
          dailyCountDate: today,
        };
      }),

      toggleBookmark: (questionId) => set((state) => {
        const bookmarks = state.bookmarks.includes(questionId)
          ? state.bookmarks.filter(id => id !== questionId)
          : [...state.bookmarks, questionId];
        return { bookmarks };
      }),

      setDailyGoal: (n) => set({ dailyGoal: n }),
    }),
    {
      name: 'open-interview-progress'
    }
  )
);
