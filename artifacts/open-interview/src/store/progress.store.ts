import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { calculateNextReview, ReviewCard } from '../lib/sm2';

export interface ProgressState {
  xp: number
  level: number
  streak: number
  lastPracticeDate: string | null
  dailyGoal: number
  dailyCount: number
  badges: string[]
  bookmarks: string[]
  srsCards: Record<string, ReviewCard>
  addXP: (amount: number) => void
  recordAnswer: (questionId: string, rating: 'again'|'hard'|'good'|'easy') => void
  toggleBookmark: (questionId: string) => void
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
      badges: [],
      bookmarks: [],
      srsCards: {},
      addXP: (amount) => set((state) => {
        const nextXp = state.xp + amount;
        return { xp: nextXp, level: Math.floor(nextXp / 100) + 1 };
      }),
      recordAnswer: (questionId, rating) => set((state) => {
        const nextCard = calculateNextReview(state.srsCards[questionId], rating);
        
        const today = new Date().toISOString().split('T')[0];
        let newStreak = state.streak;
        let newDailyCount = state.dailyCount;

        if (state.lastPracticeDate !== today) {
           const yesterday = new Date();
           yesterday.setDate(yesterday.getDate() - 1);
           if (state.lastPracticeDate === yesterday.toISOString().split('T')[0]) {
               newStreak += 1;
           } else {
               newStreak = 1;
           }
           newDailyCount = 1;
        } else {
           newDailyCount += 1;
        }

        return {
          srsCards: { ...state.srsCards, [questionId]: nextCard },
          lastPracticeDate: today,
          streak: newStreak,
          dailyCount: newDailyCount
        };
      }),
      toggleBookmark: (questionId) => set((state) => {
        const bookmarks = state.bookmarks.includes(questionId)
          ? state.bookmarks.filter(id => id !== questionId)
          : [...state.bookmarks, questionId];
        return { bookmarks };
      })
    }),
    {
      name: 'open-interview-progress'
    }
  )
);