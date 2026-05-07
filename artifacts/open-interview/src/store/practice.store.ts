import { create } from 'zustand';
import { trackEvent } from '../lib/analytics';

export type PracticeMode = 'quick' | 'focused' | 'exam' | 'voice'
export type Rating = 'again' | 'hard' | 'good' | 'easy'

const EXAM_SESSION_KEY = 'open-interview-exam-session';
const EXAM_MAX_DURATION_MS = 24 * 60 * 60 * 1000;

interface StoredExamSession {
  mode: PracticeMode;
  queue: string[];
  currentIndex: number;
  responses: Record<string, Rating>;
  examDurationSecs: number;
  startTime: number;
}

function restoreExamSession(): StoredExamSession | null {
  try {
    const raw = sessionStorage.getItem(EXAM_SESSION_KEY);
    if (!raw) return null;
    const stored: StoredExamSession = JSON.parse(raw);
    if (Date.now() - stored.startTime > EXAM_MAX_DURATION_MS) {
      sessionStorage.removeItem(EXAM_SESSION_KEY);
      return null;
    }
    if (stored.examDurationSecs > 0) {
      const elapsed = (Date.now() - stored.startTime) / 1000;
      if (elapsed >= stored.examDurationSecs) {
        sessionStorage.removeItem(EXAM_SESSION_KEY);
        return null;
      }
    }
    return stored;
  } catch {
    return null;
  }
}

function saveExamSession(state: {
  mode: PracticeMode | null;
  queue: string[];
  currentIndex: number;
  responses: Record<string, Rating>;
  examDurationSecs: number;
  examStartTime: number | null;
}) {
  if (state.mode !== 'exam' || !state.examStartTime) {
    sessionStorage.removeItem(EXAM_SESSION_KEY);
    return;
  }
  const stored: StoredExamSession = {
    mode: state.mode,
    queue: state.queue,
    currentIndex: state.currentIndex,
    responses: state.responses,
    examDurationSecs: state.examDurationSecs,
    startTime: state.examStartTime,
  };
  sessionStorage.setItem(EXAM_SESSION_KEY, JSON.stringify(stored));
}

export interface PracticeState {
  mode: PracticeMode | null
  queue: string[]
  currentIndex: number
  revealed: boolean
  responses: Record<string, Rating>
  examDurationSecs: number
  examStartTime: number | null
  startSession: (mode: PracticeMode, ids: string[], examDurationSecs?: number) => void
  revealAnswer: () => void
  rateQuestion: (id: string, rating: Rating) => void
  nextQuestion: () => void
  endSession: () => void
  restoreSession: () => boolean
}

export const usePracticeStore = create<PracticeState>((set, get) => ({
  mode: null,
  queue: [],
  currentIndex: 0,
  revealed: false,
  responses: {},
  examDurationSecs: 0,
  examStartTime: null,
  startSession: (mode, ids, examDurationSecs = 0) => {
    trackEvent('practice_start', { mode, question_count: ids.length });
    const examStartTime = mode === 'exam' ? Date.now() : null;
    set({
      mode, queue: ids, currentIndex: 0, revealed: false, responses: {}, examDurationSecs, examStartTime
    });
    saveExamSession({ mode, queue: ids, currentIndex: 0, responses: {}, examDurationSecs, examStartTime });
  },
  revealAnswer: () => set({ revealed: true }),
  rateQuestion: (id, rating) => {
    set((state) => ({
      responses: { ...state.responses, [id]: rating }
    }));
    saveExamSession(get());
  },
  nextQuestion: () => {
    set((state) => ({ currentIndex: state.currentIndex + 1, revealed: false }));
    saveExamSession(get());
  },
  endSession: () => {
    set({ mode: null, queue: [], currentIndex: 0, revealed: false, responses: {}, examDurationSecs: 0, examStartTime: null });
    sessionStorage.removeItem(EXAM_SESSION_KEY);
  },
  restoreSession: () => {
    const stored = restoreExamSession();
    if (!stored) return false;
    set({
      mode: stored.mode,
      queue: stored.queue,
      currentIndex: stored.currentIndex,
      revealed: false,
      responses: stored.responses,
      examDurationSecs: stored.examDurationSecs,
      examStartTime: stored.startTime,
    });
    return true;
  },
}));
