import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import { calculateNextReview, ReviewCard } from '../lib/sm2';
import { useUIStore } from './ui.store';
import { Rating } from './practice.store';

export interface Badge {
  id: string
  label: string
  icon: string
  unlockedAt: string
}

export interface CertificationResult {
  passed: boolean;
  score: number;
  date: string;
  attempts: number;
}

interface BadgeDef {
  id: string
  label: string
  icon: string
  description: string
  criteria: (state: ProgressState) => boolean
}

const BADGE_DEFS: BadgeDef[] = [
  { id: 'first-answer',  label: 'First Answer',   icon: 'Star',      description: 'Answer your first question',     criteria: (s) => s.totalAnswered >= 1 },
  { id: 'streak-7',      label: 'Week Streak',    icon: 'TrendingUp', description: '7-day practice streak',         criteria: (s) => s.streak >= 7 },
  { id: '100-questions', label: 'Century',         icon: 'BookOpen',  description: 'Answer 100 questions',          criteria: (s) => s.totalAnswered >= 100 },
  { id: 'xp-1000',       label: 'XP Milestone',   icon: 'Zap',       description: 'Earn 1000 XP',                  criteria: (s) => s.xp >= 1000 },
  { id: 'daily-goal',    label: 'Daily Champion', icon: 'Target',    description: 'Hit daily goal',                 criteria: (s) => s.dailyCount >= s.dailyGoal },
];

function checkAndAwardBadges(state: ProgressState): Badge[] {
  const earnedIds = new Set(state.badges.map(b => b.id));
  const newlyAwarded: Badge[] = [];

  for (const def of BADGE_DEFS) {
    if (!earnedIds.has(def.id) && def.criteria(state)) {
      const badge: Badge = { id: def.id, label: def.label, icon: def.icon, unlockedAt: new Date().toISOString() };
      newlyAwarded.push(badge);
    }
  }

  return newlyAwarded;
}

export interface ProgressState {
  xp: number
  level: number
  streak: number
  lastPracticeDate: string | null
  dailyGoal: number
  dailyCount: number
  dailyCountDate: string | null
  totalAnswered: number
  badges: Badge[]
  bookmarks: string[]
  srsCards: Record<string, ReviewCard>
  certifications: Record<string, CertificationResult>
  addXP: (amount: number) => void
  recordAnswer: (questionId: string, rating: Rating) => void
  toggleBookmark: (questionId: string) => void
  setDailyGoal: (n: number) => void
  saveCertResult: (certId: string, passed: boolean, score: number) => void
  resetProgress: () => void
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
      totalAnswered: 0,
      badges: [],
      bookmarks: [],
      srsCards: {},
      certifications: {},

      addXP: (amount) => set((state) => {
        const nextXp = state.xp + amount;
        const interim = { ...state, xp: nextXp, level: Math.floor(nextXp / 200) + 1 };
        const newBadges = checkAndAwardBadges(interim);
        if (newBadges.length > 0) {
          const { addXPToast } = useUIStore.getState();
          for (const badge of newBadges) {
            addXPToast(0, `Badge unlocked: ${badge.label}`);
          }
          return { xp: nextXp, level: interim.level, badges: [...state.badges, ...newBadges] };
        }
        return { xp: nextXp, level: interim.level };
      }),

      recordAnswer: (questionId, rating) => set((state) => {
        const nextCard = {
          ...calculateNextReview(state.srsCards[questionId], rating),
          questionId,
        };

        const today = new Date().toISOString().split('T')[0] ?? '';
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

        const isNewDay = state.dailyCountDate !== today;

        const afterUpdate: ProgressState = {
          ...state,
          srsCards: { ...state.srsCards, [questionId]: nextCard },
          lastPracticeDate: today,
          streak: newStreak,
          dailyCount: isNewDay ? 1 : state.dailyCount + 1,
          dailyCountDate: today,
          totalAnswered: state.totalAnswered + 1,
          badges: state.badges,
          certifications: state.certifications,
        };

        const newBadges = checkAndAwardBadges(afterUpdate);
        if (newBadges.length > 0) {
          const { addXPToast } = useUIStore.getState();
          for (const badge of newBadges) {
            addXPToast(0, `Badge unlocked: ${badge.label}`);
          }
          afterUpdate.badges = [...state.badges, ...newBadges];
        }

        return afterUpdate;
      }),

      toggleBookmark: (questionId) => set((state) => {
        const bookmarks = state.bookmarks.includes(questionId)
          ? state.bookmarks.filter(id => id !== questionId)
          : [...state.bookmarks, questionId];
        return { bookmarks };
      }),

      setDailyGoal: (n) => set({ dailyGoal: n }),

      saveCertResult: (certId, passed, score) => set((state) => {
        const existing = state.certifications[certId];
        const prev = existing ?? { attempts: 0, score: 0, passed: false };
        return {
          certifications: {
            ...state.certifications,
            [certId]: {
              passed: passed || prev.passed,
              score: Math.max(score, prev.score),
              date: new Date().toISOString(),
              attempts: prev.attempts + 1,
            },
          },
        };
      }),

      resetProgress: () => set({
        xp: 0,
        level: 1,
        streak: 0,
        lastPracticeDate: null,
        dailyGoal: 10,
        dailyCount: 0,
        dailyCountDate: null,
        totalAnswered: 0,
        badges: [],
        bookmarks: [],
        srsCards: {},
        certifications: {},
      }),
    }),
    {
      name: 'open-interview-progress',
      version: 1,
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({
        xp: state.xp,
        level: state.level,
        streak: state.streak,
        lastPracticeDate: state.lastPracticeDate,
        dailyGoal: state.dailyGoal,
        dailyCount: state.dailyCount,
        dailyCountDate: state.dailyCountDate,
        totalAnswered: state.totalAnswered,
        badges: state.badges,
        bookmarks: state.bookmarks,
        srsCards: state.srsCards,
        certifications: state.certifications,
      }),
      migrate: (persistedState: unknown, _version) => {
        const state = persistedState as Record<string, unknown>;
        if (_version === 0) {
          return {
            ...state,
            badges: state.badges || [],
            srsCards: state.srsCards || {},
            bookmarks: state.bookmarks || [],
            certifications: state.certifications || {},
            totalAnswered: (state.totalAnswered as number) || 0,
          };
        }
        return state as unknown as ProgressState;
      },
    }
  )
);
