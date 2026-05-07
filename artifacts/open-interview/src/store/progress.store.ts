import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import { calculateNextReview, ReviewCard, Rating } from '../lib/sm2';
import { useUIStore } from './ui.store';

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

const DEFAULT_PROGRESS_STATE = {
  xp: 0,
  level: 1,
  streak: 0,
  lastPracticeDate: null as string | null,
  dailyGoal: 10,
  dailyCount: 0,
  dailyCountDate: null as string | null,
  totalAnswered: 0,
  badges: [] as Badge[],
  bookmarks: [] as string[],
  srsCards: {} as Record<string, ReviewCard>,
  certifications: {} as Record<string, CertificationResult>,
};

export type ProgressData = typeof DEFAULT_PROGRESS_STATE;

export interface ProgressState extends ProgressData {
  addXP: (amount: number) => void
  recordAnswer: (questionId: string, rating: Rating) => void
  toggleBookmark: (questionId: string) => void
  setDailyGoal: (n: number) => void
  saveCertResult: (certId: string, passed: boolean, score: number) => void
  resetProgress: () => void
  getSRSQueue: () => ReviewCard[]
}

export const useProgressStore = create<ProgressState>()(
  persist(
    (set, get) => ({
      ...DEFAULT_PROGRESS_STATE,

      addXP: (amount) => set((state) => {
        const nextXp = state.xp + amount;
        const nextLevel = Math.floor(nextXp / 200) + 1;
        const interimState = { ...state, xp: nextXp, level: nextLevel };
        const newBadges = checkAndAwardBadges(interimState);
        if (newBadges.length > 0) {
          const { addXPToast } = useUIStore.getState();
          for (const badge of newBadges) {
            addXPToast(0, `Badge unlocked: ${badge.label}`);
          }
          return { xp: nextXp, level: nextLevel, badges: [...state.badges, ...newBadges] };
        }
        return { xp: nextXp, level: nextLevel };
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

        if (state.lastPracticeDate === today) {
          // Same day, streak unchanged
        } else if (state.lastPracticeDate === yesterdayStr) {
          newStreak = state.streak + 1;
        } else {
          // New day, not consecutive: reset streak to 1
          newStreak = 1;
        }

        const isNewDay = state.dailyCountDate !== today;
        const nextDailyCount = isNewDay ? 1 : state.dailyCount + 1;
        const nextTotalAnswered = state.totalAnswered + 1;

        const nextBadges = [...state.badges];
        const interimState = {
          ...state,
          streak: newStreak,
          dailyCount: nextDailyCount,
          totalAnswered: nextTotalAnswered,
          badges: nextBadges,
        };
        const newBadges = checkAndAwardBadges(interimState);
        if (newBadges.length > 0) {
          const { addXPToast } = useUIStore.getState();
          for (const badge of newBadges) {
            addXPToast(0, `Badge unlocked: ${badge.label}`);
          }
          nextBadges.push(...newBadges);
        }

        return {
          srsCards: { ...state.srsCards, [questionId]: nextCard },
          lastPracticeDate: today,
          streak: newStreak,
          dailyCount: nextDailyCount,
          dailyCountDate: today,
          totalAnswered: nextTotalAnswered,
          badges: nextBadges,
        };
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

      getSRSQueue: (): ReviewCard[] => {
        const state = get();
        const today = new Date().toISOString().slice(0, 10);
        return Object.values(state.srsCards as Record<string, ReviewCard>)
          .filter((c: ReviewCard) => c.dueDate <= today)
          .sort((a: ReviewCard, b: ReviewCard) => a.dueDate.localeCompare(b.dueDate) || a.questionId.localeCompare(b.questionId));
      },

      resetProgress: () => set({ ...DEFAULT_PROGRESS_STATE }),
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
        const state = persistedState as Partial<ProgressData>;
        return {
          ...DEFAULT_PROGRESS_STATE,
          ...state,
          badges: Array.isArray(state?.badges) ? state.badges : DEFAULT_PROGRESS_STATE.badges,
          bookmarks: Array.isArray(state?.bookmarks) ? state.bookmarks : DEFAULT_PROGRESS_STATE.bookmarks,
          srsCards: state?.srsCards && typeof state.srsCards === 'object' ? state.srsCards : DEFAULT_PROGRESS_STATE.srsCards,
          certifications: state?.certifications && typeof state.certifications === 'object' ? state.certifications : DEFAULT_PROGRESS_STATE.certifications,
        } as unknown as ProgressState;
      },
    }
  )
);
