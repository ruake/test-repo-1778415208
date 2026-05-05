import { create } from 'zustand';

export type PracticeMode = 'quick' | 'focused' | 'exam' | 'voice'

export interface PracticeState {
  mode: PracticeMode | null
  queue: string[]
  currentIndex: number
  revealed: boolean
  responses: Record<string, 'again'|'hard'|'good'|'easy'>
  examDurationSecs: number
  startSession: (mode: PracticeMode, ids: string[], examDurationSecs?: number) => void
  revealAnswer: () => void
  rateQuestion: (id: string, rating: 'again'|'hard'|'good'|'easy') => void
  nextQuestion: () => void
  endSession: () => void
}

export const usePracticeStore = create<PracticeState>((set) => ({
  mode: null,
  queue: [],
  currentIndex: 0,
  revealed: false,
  responses: {},
  examDurationSecs: 0,
  startSession: (mode, ids, examDurationSecs = 0) => set({
    mode, queue: ids, currentIndex: 0, revealed: false, responses: {}, examDurationSecs
  }),
  revealAnswer: () => set({ revealed: true }),
  rateQuestion: (id, rating) => set((state) => ({
    responses: { ...state.responses, [id]: rating }
  })),
  nextQuestion: () => set((state) => ({ currentIndex: state.currentIndex + 1, revealed: false })),
  endSession: () => set({ mode: null, queue: [], currentIndex: 0, revealed: false, responses: {} }),
}));
