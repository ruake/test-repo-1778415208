import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import { z } from 'zod';
import { calculateNextReview, buildSRSQueue, ReviewCard, Rating } from '../lib/sm2';
import { useUIStore } from './ui.store';
import { BADGE_DEFS as BADGE_META, Badge as BaseBadge } from '../lib/badges';

const ReviewCardSchema = z.object({
  questionId: z.string(),
  interval: z.number(),
  repetitions: z.number(),
  easeFactor: z.number(),
  dueDate: z.string(),
  lastReview: z.string(),
});

const BadgeSchema = z.object({
  id: z.string(),
  label: z.string(),
  icon: z.string(),
  unlockedAt: z.string(),
});

const CertificationResultSchema = z.object({
  passed: z.boolean(),
  score: z.number(),
  date: z.string(),
  attempts: z.number(),
});

export const ProgressExportSchema = z.object({
  version: z.literal(1),
  exportedAt: z.string(),
  data: z.object({
    xp: z.number(),
    level: z.number(),
    streak: z.number(),
    lastPracticeDate: z.string().nullable(),
    dailyGoal: z.number(),
    dailyCount: z.number(),
    dailyCountDate: z.string().nullable(),
    totalAnswered: z.number(),
    badges: z.array(BadgeSchema),
    bookmarks: z.array(z.string()),
    srsCards: z.record(ReviewCardSchema),
    certifications: z.record(CertificationResultSchema),
    interestedChannels: z.array(z.string()).nullable(),
    difficultyFilter: z.array(z.string()),
  }),
});

export interface Badge extends BaseBadge {}

export interface CertificationResult {
  passed: boolean;
  score: number;
  date: string;
  attempts: number;
}

export interface SRSBucketStats {
  '1d': number
  '2-7d': number
  '8-30d': number
  '>30d': number
}

export interface SRSStats {
  totalCards: number
  dueCards: number
  masteredCards: number
  buckets: SRSBucketStats
}

interface BadgeDef extends Omit<typeof BADGE_META[number], 'description'> {
  description: string
  criteria: (state: ProgressState) => boolean
}

const BADGE_DEFS: BadgeDef[] = BADGE_META.map(def => ({
  ...def,
  criteria: ({
    'first-answer':  (s: ProgressState) => s.totalAnswered >= 1,
    'streak-7':      (s: ProgressState) => s.streak >= 7,
    '100-questions': (s: ProgressState) => s.totalAnswered >= 100,
    'xp-1000':       (s: ProgressState) => s.xp >= 1000,
    'daily-goal':    (s: ProgressState) => s.dailyCount >= s.dailyGoal,
  } as Record<string, (s: ProgressState) => boolean>)[def.id],
})) as BadgeDef[];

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
  interestedChannels: null as string[] | null,
  difficultyFilter: [] as string[],
};

export type ProgressData = typeof DEFAULT_PROGRESS_STATE;

export interface ProgressState extends ProgressData {
  addXP: (amount: number) => void
  recordAnswer: (questionId: string, rating: Rating) => void
  toggleBookmark: (questionId: string) => void
  setDailyGoal: (n: number) => void
  setInterestedChannels: (channels: string[] | null) => void
  setDifficultyFilter: (difficulties: string[]) => void
  saveCertResult: (certId: string, passed: boolean, score: number) => void
  resetProgress: () => void
  exportProgress: () => string
  importProgress: (json: string) => boolean
  getSRSQueue: (allIds?: string[]) => ReviewCard[]
  getDueCount: () => number
  getSRSStats: () => SRSStats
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

      setInterestedChannels: (channels) => set({ interestedChannels: channels }),

      setDifficultyFilter: (difficulties) => set({ difficultyFilter: difficulties }),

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

      getSRSQueue: (allIds?: string[]): ReviewCard[] => {
        const state = get();
        const today = new Date().toISOString().slice(0, 10);
        const cards = state.srsCards as Record<string, ReviewCard>;
        if (allIds) {
          const ids = buildSRSQueue(allIds, cards);
          return ids.map(id => cards[id] ?? {
            questionId: id,
            interval: 0,
            repetitions: 0,
            easeFactor: 2.5,
            dueDate: today,
            lastReview: today,
          });
        }
        return Object.values(cards)
          .filter((c: ReviewCard) => c.dueDate <= today)
          .sort((a: ReviewCard, b: ReviewCard) => a.dueDate.localeCompare(b.dueDate) || a.questionId.localeCompare(b.questionId));
      },

      getDueCount: () => {
        const state = get();
        const today = new Date().toISOString().slice(0, 10);
        return Object.values(state.srsCards as Record<string, ReviewCard>)
          .filter((c: ReviewCard) => c.dueDate <= today).length;
      },

      getSRSStats: (): SRSStats => {
        const state = get();
        const cards = Object.values(state.srsCards as Record<string, ReviewCard>);
        const today = new Date().toISOString().slice(0, 10);
        const dueCards = cards.filter((c: ReviewCard) => c.dueDate <= today).length;
        const masteredCards = cards.filter((c: ReviewCard) => c.repetitions >= 3 || c.interval >= 21).length;
        return {
          totalCards: cards.length,
          dueCards,
          masteredCards,
          buckets: {
            '1d': cards.filter((c: ReviewCard) => c.interval <= 1).length,
            '2-7d': cards.filter((c: ReviewCard) => c.interval >= 2 && c.interval <= 7).length,
            '8-30d': cards.filter((c: ReviewCard) => c.interval >= 8 && c.interval <= 30).length,
            '>30d': cards.filter((c: ReviewCard) => c.interval > 30).length,
          },
        };
      },

      resetProgress: () => set({ ...DEFAULT_PROGRESS_STATE }),

      exportProgress: () => {
        const state = get();
        const payload = {
          version: 1 as const,
          exportedAt: new Date().toISOString(),
          data: {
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
            interestedChannels: state.interestedChannels,
            difficultyFilter: state.difficultyFilter,
          },
        };
        return JSON.stringify(payload, null, 2);
      },

      importProgress: (json: string) => {
        try {
          const parsed = JSON.parse(json);
          const result = ProgressExportSchema.safeParse(parsed);
          if (!result.success) return false;
          set(result.data.data as unknown as ProgressState);
          return true;
        } catch {
          return false;
        }
      },
    }),
    {
      name: 'open-interview-progress',
      version: 2,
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
        interestedChannels: state.interestedChannels,
        difficultyFilter: state.difficultyFilter,
      }),
      migrate: (persistedState: unknown, version) => {
        const state = persistedState as Record<string, unknown>;
        if (!version || version < 2) {
          return {
            ...DEFAULT_PROGRESS_STATE,
            ...state,
            interestedChannels: null,
            difficultyFilter: Array.isArray(state?.difficultyFilter) ? state.difficultyFilter as string[] : [],
            badges: Array.isArray(state?.badges) ? state.badges as Badge[] : DEFAULT_PROGRESS_STATE.badges,
            bookmarks: Array.isArray(state?.bookmarks) ? state.bookmarks as string[] : DEFAULT_PROGRESS_STATE.bookmarks,
            srsCards: state?.srsCards && typeof state.srsCards === 'object' ? state.srsCards as Record<string, ReviewCard> : DEFAULT_PROGRESS_STATE.srsCards,
            certifications: state?.certifications && typeof state.certifications === 'object' ? state.certifications as Record<string, CertificationResult> : DEFAULT_PROGRESS_STATE.certifications,
          } as unknown as ProgressState;
        }
        return {
          ...DEFAULT_PROGRESS_STATE,
          ...state,
          badges: Array.isArray(state?.badges) ? state.badges as Badge[] : DEFAULT_PROGRESS_STATE.badges,
          bookmarks: Array.isArray(state?.bookmarks) ? state.bookmarks as string[] : DEFAULT_PROGRESS_STATE.bookmarks,
          srsCards: state?.srsCards && typeof state.srsCards === 'object' ? state.srsCards as Record<string, ReviewCard> : DEFAULT_PROGRESS_STATE.srsCards,
          certifications: state?.certifications && typeof state.certifications === 'object' ? state.certifications as Record<string, CertificationResult> : DEFAULT_PROGRESS_STATE.certifications,
        } as unknown as ProgressState;
      },
    }
  )
);
