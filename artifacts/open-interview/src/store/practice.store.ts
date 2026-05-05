import { create } from 'zustand';

export interface PracticeState {
  mode: 'quick' | 'focused' | 'exam' | null
  queue: string[]
  currentIndex: number
  revealed: boolean
  responses: Record<string, 'again'|'hard'|'good'|'easy'>
  startSession: (mode: 'quick'|'focused'|'exam', ids: string[]) => void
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
  startSession: (mode, ids) => set({ mode, queue: ids, currentIndex: 0, revealed: false, responses: {} }),
  revealAnswer: () => set({ revealed: true }),
  rateQuestion: (id, rating) => set((state) => ({
    responses: { ...state.responses, [id]: rating }
  })),
  nextQuestion: () => set((state) => ({ currentIndex: state.currentIndex + 1, revealed: false })),
  endSession: () => set({ mode: null, queue: [], currentIndex: 0, revealed: false, responses: {} }),
}));