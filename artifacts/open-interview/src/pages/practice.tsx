import { useState, useEffect, useMemo } from "react";
import { useLocation, useParams, useSearch } from "wouter";
import { usePracticeStore, type PracticeMode, type Rating } from "../store/practice.store";
import { QuestionCard } from "../components/domain/QuestionCard";
import { SessionTimer } from "../components/domain/SessionTimer";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Play, Focus, Timer, Mic, Flame } from "lucide-react";
import { DIFFICULTY_STYLES } from "../lib/constants";
import { trackEvent } from "@/lib/analytics";

interface Question {
  id: string;
  question: string;
  answer: string;
  tldr?: string;
  eli5?: string;
  channel: string;
  difficulty: "easy" | "medium" | "hard" | "expert";
  tags: string[];
  companies?: string[];
  diagram?: string | null;
  voiceKeywords?: string[];
  voiceSuitable?: boolean;
  relatedIds?: string[];
}

const CONFETTI_COLORS = ['#7C3AED','#06B6D4','#34D399','#FBBF24','#FB7185','#A78BFA'];

const SESSION_STORAGE_KEY = 'open-interview-practice-session';
const SESSION_EXPIRY_MS = 24 * 60 * 60 * 1000;

interface SavedSession {
  mode: PracticeMode;
  queue: string[];
  currentIndex: number;
  responses: Record<string, Rating>;
  examDurationSecs: number;
  examStartTime: number | null;
  savedAt: number;
}

function Confetti() {
  const particles = useMemo(() => Array.from({ length: 40 }, (_, i) => ({
    id: i,
    x: Math.random() * 100,
    delay: Math.random() * 1.5,
    dur: 1.5 + Math.random() * 1.5,
    color: CONFETTI_COLORS[Math.floor(Math.random() * CONFETTI_COLORS.length)],
    size: 6 + Math.random() * 8,
    rot: Math.random() * 360,
    circle: Math.random() > 0.5,
  })), []);

  return (
    <div className="fixed inset-0 pointer-events-none overflow-hidden z-50" aria-hidden="true">
      {particles.map(p => (
        <div
          key={p.id}
          style={{
            position: 'absolute',
            left: `${p.x}%`,
            top: '-20px',
            width: p.size,
            height: p.size,
            background: p.color,
            borderRadius: p.circle ? '50%' : '2px',
            transform: `rotate(${p.rot}deg)`,
            animation: `confettiFall ${p.dur}s ${p.delay}s ease-in forwards`,
            opacity: 0,
            willChange: 'transform',
          }}
        />
      ))}
      <style>{`
        @keyframes confettiFall {
          0% { transform: translateY(0) rotate(0deg); opacity: 1; }
          100% { transform: translateY(100vh) rotate(720deg); opacity: 0; }
        }
      `}</style>
    </div>
  );
}

function ScoreRing({ correct, total }: { correct: number; total: number }) {
  const size = 160;
  const strokeWidth = 12;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const progress = total > 0 ? correct / total : 0;
  const [animated, setAnimated] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => setAnimated(true), 100);
    return () => clearTimeout(t);
  }, []);

  const offset = circumference - (animated ? progress : 0) * circumference;
  const pct = Math.round(progress * 100);
  const color = pct >= 80 ? 'var(--color-success-text)' : pct >= 50 ? 'var(--color-brand)' : 'var(--color-warning-text)';

  return (
    <div className="relative flex items-center justify-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90" role="img" aria-label={`Score: ${pct}%, ${correct} out of ${total} correct`}>
        <circle cx={size/2} cy={size/2} r={radius} fill="none" stroke="var(--color-bg-subtle)" strokeWidth={strokeWidth} />
        <circle
          cx={size/2} cy={size/2} r={radius} fill="none"
          stroke={color} strokeWidth={strokeWidth} strokeLinecap="round"
          strokeDasharray={circumference} strokeDashoffset={offset}
          style={{ transition: 'stroke-dashoffset 600ms cubic-bezier(0.0, 0.0, 0.2, 1)' }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-4xl font-bold font-mono" style={{ color }}>{pct}%</span>
        <span className="text-sm text-[var(--color-text-secondary)] font-mono">{correct}/{total}</span>
      </div>
    </div>
  );
}

function ResumeSessionDialog({
  session,
  onResume,
  onDiscard,
}: {
  session: SavedSession;
  onResume: () => void;
  onDiscard: () => void;
}) {
  const progress = session.queue.length > 0
    ? Math.round((session.currentIndex / session.queue.length) * 100)
    : 0;
  const answered = Object.keys(session.responses).length;
  const timeLeft = session.examStartTime && session.examDurationSecs > 0
    ? Math.max(0, Math.floor(session.examDurationSecs - (Date.now() - session.examStartTime) / 1000))
    : null;

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50" role="dialog" aria-modal="true" aria-label="Resume session">
      <div className="bg-[var(--color-bg-elevated)] border border-[var(--color-border-default)] rounded-2xl p-8 max-w-md w-full mx-4 shadow-2xl">
        <h2 className="text-2xl font-bold text-[var(--color-text-primary)] mb-2">Resume Session?</h2>
        <p className="text-[var(--color-text-secondary)] mb-6">
          You have an unfinished {session.mode} practice session.
        </p>
        <div className="bg-[var(--color-bg-subtle)] rounded-lg p-4 mb-6 space-y-2">
          <div className="flex justify-between text-sm">
            <span className="text-[var(--color-text-secondary)]">Progress</span>
            <span className="font-mono text-[var(--color-text-primary)]">{session.currentIndex} / {session.queue.length} questions</span>
          </div>
          <div className="w-full bg-[var(--color-bg-elevated)] rounded-full h-2">
            <div className="bg-[var(--color-brand)] h-2 rounded-full transition-all" style={{ width: `${progress}%` }} />
          </div>
          <div className="flex justify-between text-sm">
            <span className="text-[var(--color-text-secondary)]">Answered</span>
            <span className="font-mono text-[var(--color-text-primary)]">{answered}</span>
          </div>
          {timeLeft !== null && (
            <div className="flex justify-between text-sm">
              <span className="text-[var(--color-text-secondary)]">Time Left</span>
              <span className="font-mono text-[var(--color-text-primary)]">{Math.floor(timeLeft / 60)}:{(timeLeft % 60).toString().padStart(2, '0')}</span>
            </div>
          )}
        </div>
        <div className="flex gap-3">
          <Button onClick={onDiscard} variant="outline" className="flex-1 border-[var(--color-border-strong)] text-[var(--color-text-secondary)] hover:bg-[var(--color-bg-subtle)] px-4 py-3">
            Start Fresh
          </Button>
          <Button onClick={onResume} className="flex-1 bg-[var(--color-brand)] hover:bg-[var(--color-brand-hover)] text-white px-4 py-3">
            Resume
          </Button>
        </div>
      </div>
    </div>
  );
}

function useQuestionFetcher(url: string) {
  const [data, setData] = useState<Question[] | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);
  const [retryCount, setRetryCount] = useState(0);

  useEffect(() => {
    let cancelled = false;
    const fetchData = async () => {
      setIsLoading(true);
      setError(null);
      const maxRetries = 3;
      const baseDelayMs = 1000;

      for (let attempt = 0; attempt < maxRetries; attempt++) {
        if (cancelled) return;
        try {
          const res = await fetch(url);
          if (res.ok) {
            const json = await res.json();
            if (!cancelled) {
              setData(Array.isArray(json) ? json : []);
              setIsLoading(false);
            }
            return;
          }
          // Handle 404 for due.json gracefully (no SRS data yet)
          if (res.status === 404 && url.includes('due.json')) {
            if (!cancelled) {
              setData([]);
              setIsLoading(false);
            }
            return;
          }
          if (res.status === 404) throw new Error(`Not found: ${url}`);
          // Retry on server errors
          if (attempt < maxRetries - 1) {
            await new Promise(resolve => setTimeout(resolve, baseDelayMs * (attempt + 1)));
          }
        } catch (err) {
          if (attempt === maxRetries - 1) {
            if (!cancelled) {
              setError(err instanceof Error ? err : new Error(String(err)));
              setIsLoading(false);
            }
            return;
          }
          await new Promise(resolve => setTimeout(resolve, baseDelayMs * (attempt + 1)));
        }
      }
    };

    fetchData();
    return () => { cancelled = true; };
  }, [url, retryCount]);

  const retry = () => setRetryCount(prev => prev + 1);
  return { data, isLoading, error, retry };
}

export function PracticePage() {
  const [, setLocation] = useLocation();
  const params = useParams();
  const search = useSearch();
  const deepLinkId = params?.id;
  const [showConfetti, setShowConfetti] = useState(false);
  const [urlModeStarted, setUrlModeStarted] = useState(false);
  const [savedSession, setSavedSession] = useState<SavedSession | null>(null);
  const [showResumeDialog, setShowResumeDialog] = useState(false);

  const urlMode = new URLSearchParams(search).get('mode') as 'quick' | 'exam' | 'voice' | 'focused' | null;

  const { mode, queue, currentIndex, examDurationSecs, startSession, endSession, nextQuestion, responses, revealed, revealAnswer } = usePracticeStore();

  const { data: dueQuestions, isLoading: loadingDue, error: dueError, retry: retryDue } = useQuestionFetcher(`${import.meta.env.BASE_URL || ''}/data/questions/due.json`);
  const { data: allQuestions, isLoading: loadingAll, error: allError, retry: retryAll } = useQuestionFetcher(`${import.meta.env.BASE_URL || ''}/data/questions/all.json`);

  const rawDue = dueQuestions ?? [];
  const rawAll = allQuestions ?? [];

  // Derive questions from already-loaded allQuestions
   const deepLinkQ = deepLinkId && rawAll.length > 0 ? rawAll.find(q => q.id === deepLinkId) ?? null : null;
   const currentQuestionData = mode && rawAll.length > 0 && queue[currentIndex] ? rawAll.find(q => q.id === queue[currentIndex]) ?? null : null;

  const [selectedDifficulties, setSelectedDifficulties] = useState<string[]>(() => {
    try {
      const stored = localStorage.getItem('openinterview:difficultyFilter');
      return stored ? JSON.parse(stored) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    localStorage.setItem('openinterview:difficultyFilter', JSON.stringify(selectedDifficulties));
  }, [selectedDifficulties]);

  const toggleDifficulty = (difficulty: string) => {
    setSelectedDifficulties(prev =>
      prev.includes(difficulty) ? prev.filter(d => d !== difficulty) : [...prev, difficulty]
    );
  };

  const clearDifficultyFilter = () => setSelectedDifficulties([]);

  const filteredDue = useMemo(() => {
    if (selectedDifficulties.length === 0) return rawDue;
    return rawDue.filter(q => selectedDifficulties.includes(q.difficulty));
  }, [rawDue, selectedDifficulties]);

  const filteredAll = useMemo(() => {
    if (selectedDifficulties.length === 0) return rawAll;
    return rawAll.filter(q => selectedDifficulties.includes(q.difficulty));
  }, [rawAll, selectedDifficulties]);

  useEffect(() => {
    try {
      const raw = sessionStorage.getItem(SESSION_STORAGE_KEY);
      if (!raw) return;
      const parsed: SavedSession = JSON.parse(raw);
      if (Date.now() - parsed.savedAt > SESSION_EXPIRY_MS) {
        sessionStorage.removeItem(SESSION_STORAGE_KEY);
        return;
      }
      setSavedSession(parsed);
      setShowResumeDialog(true);
    } catch {
      sessionStorage.removeItem(SESSION_STORAGE_KEY);
    }
  }, []);

  useEffect(() => {
    if (!mode || !queue.length) return;
    const handleBeforeUnload = () => {
      const session: SavedSession = {
        mode,
        queue,
        currentIndex,
        responses,
        examDurationSecs,
        examStartTime: savedSession?.examStartTime ?? (mode === 'exam' ? Date.now() : null),
        savedAt: Date.now(),
      };
      sessionStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(session));
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [mode, queue, currentIndex, responses, examDurationSecs, savedSession?.examStartTime]);

  const isLoading = loadingDue || loadingAll;
  const hasError = dueError || allError;

  useEffect(() => {
    if (deepLinkId && deepLinkQ && !mode) {
      startSession('focused', [deepLinkQ.id]);
    }
  }, [deepLinkId, deepLinkQ, mode, startSession]);

  useEffect(() => {
    if (!urlMode || mode || urlModeStarted || loadingAll || loadingDue) return;
    const ids = filteredAll.length > 0 ? filteredAll.map(q => q.id) : rawAll.map(q => q.id);
    if (ids.length === 0) return;

    setUrlModeStarted(true);
    if (urlMode === 'quick') {
      const quickIds = filteredDue.length > 0 ? filteredDue.map(q => q.id) : ids;
      startSession('quick', quickIds);
    } else if (urlMode === 'exam') {
      startSession('exam', ids.slice(0, 10), 15 * 60);
    } else if (urlMode === 'voice') {
      const voiceIds = ids.slice(0, 10);
      startSession('voice', voiceIds);
    }
  }, [urlMode, mode, urlModeStarted, loadingAll, loadingDue, filteredAll, filteredDue, rawAll, startSession]);

  const handleStartQuick = () => {
    const ids = filteredDue.length > 0 ? filteredDue.map(q => q.id) : filteredAll.map(q => q.id);
    if (ids.length > 0) {
      trackEvent('practice_start', { mode: 'quick', question_count: ids.length });
      startSession('quick', ids);
    }
  };

  const handleStartExam = () => {
    const ids = filteredAll.map(q => q.id);
    if (ids.length > 0) {
      trackEvent('practice_start', { mode: 'exam', question_count: 10 });
      startSession('exam', ids.slice(0, 10), 15 * 60);
    }
  };

  const handleStartVoice = () => {
    const ids = filteredAll.filter(q => q.voiceSuitable !== false).map(q => q.id);
    if (ids.length > 0) {
      trackEvent('practice_start', { mode: 'voice', question_count: Math.min(ids.length, 10) });
      startSession('voice', ids.slice(0, 10));
    }
  };

  const handleEnd = () => {
    sessionStorage.removeItem(SESSION_STORAGE_KEY);
    endSession();
    setUrlModeStarted(false);
    if (deepLinkId) setLocation('/practice');
  };

  const handleResumeSession = () => {
    if (!savedSession) return;
    usePracticeStore.setState({
      mode: savedSession.mode,
      queue: savedSession.queue,
      currentIndex: savedSession.currentIndex,
      revealed: false,
      responses: savedSession.responses,
      examDurationSecs: savedSession.examDurationSecs,
    });
    sessionStorage.removeItem(SESSION_STORAGE_KEY);
    setShowResumeDialog(false);
    setSavedSession(null);
  };

  const handleDiscardSession = () => {
    sessionStorage.removeItem(SESSION_STORAGE_KEY);
    setShowResumeDialog(false);
    setSavedSession(null);
  };

  const handleExamExpire = () => {
    endSession();
  };

  const isComplete = mode && currentIndex >= queue.length;

  useEffect(() => {
    if (!isComplete) return;
    setShowConfetti(true);
    const t = setTimeout(() => setShowConfetti(false), 4000);
    trackEvent('practice_complete', { mode, question_count: queue.length });
    trackEvent('xp_earned', { amount: correctCount * 8, mode });
    if (streak > 0) {
      trackEvent('streak_maintained', { streak_count: streak, mode });
    }
    return () => clearTimeout(t);
  }, [isComplete]);

  const correctCount = Object.values(responses).filter(r => r === 'good' || r === 'easy').length;

  const streak = useMemo(() => {
    let count = 0;
    for (let i = currentIndex - 1; i >= 0; i--) {
      const qId = queue[i];
      if (!qId) break;
      const response = responses[qId];
      if (response === 'good' || response === 'easy') {
        count++;
      } else {
        break;
      }
    }
    return count;
  }, [currentIndex, responses, queue]);

  if (isLoading) {
    return (
      <div className="flex h-full items-center justify-center">
        <Skeleton className="w-full max-w-5xl h-[500px] rounded-xl bg-[var(--color-bg-elevated)]" />
      </div>
    );
  }

  if (hasError) {
    return (
      <div className="flex h-full items-center justify-center">
        <div className="text-center p-8">
          <p className="text-[var(--color-warning-text)] mb-4">Unable to load questions. Please check your connection and try again.</p>
          <div className="flex gap-3 justify-center">
            {dueError && <Button onClick={retryDue} variant="outline">Retry Due Questions</Button>}
            {allError && <Button onClick={retryAll}>Retry All Questions</Button>}
            <Button onClick={() => window.location.reload()} variant="outline">Reload Page</Button>
          </div>
        </div>
      </div>
    );
  }

  if (!mode && !urlMode) {
    const dueCount = filteredDue.length;
    const hasQuestions = rawAll.length > 0;

    if (!hasQuestions) {
      return (
        <div className="flex h-full items-center justify-center">
          <div className="text-center p-8">
            <p className="text-[var(--color-text-secondary)] mb-2">No questions available</p>
            <p className="text-[var(--color-text-tertiary)] text-sm">Please add questions to get started</p>
          </div>
        </div>
      );
    }

    return (
      <div data-testid="mode-selector" className="p-6 md:p-10 max-w-4xl mx-auto w-full h-full flex flex-col justify-center">
        <h1 className="text-3xl font-bold text-[var(--color-text-primary)] mb-2 text-center">Practice</h1>
        <p className="text-[var(--color-text-secondary)] text-center mb-8">Choose your practice mode</p>

        <div className="flex flex-wrap items-center justify-center gap-2 mb-8">
          {(['easy', 'medium', 'hard', 'expert'] as const).map(diff => {
            const isActive = selectedDifficulties.includes(diff);
            const colors = DIFFICULTY_STYLES[diff]!;
            const count = rawAll.filter(q => q.difficulty === diff).length;
            return (
              <button
                key={diff}
                type="button"
                onClick={() => toggleDifficulty(diff)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm font-medium transition-all border ${
                  isActive ? 'scale-105 shadow-sm' : 'opacity-60 hover:opacity-100'
                }`}
                style={{
                  background: isActive ? colors.bg : 'var(--color-bg-subtle)',
                  borderColor: isActive ? colors.border : 'var(--color-border-default)',
                  color: isActive ? colors.text : 'var(--color-text-secondary)',
                }}
              >
                <span className="capitalize">{diff}</span>
                <span className="text-xs font-mono opacity-70">{count}</span>
                {isActive && (
                  <svg className="w-3 h-3 ml-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                  </svg>
                )}
              </button>
            );
          })}
          {selectedDifficulties.length > 0 && (
            <button
              type="button"
              onClick={clearDifficultyFilter}
              className="text-xs text-[var(--color-text-tertiary)] hover:text-[var(--color-text-secondary)] px-2 py-1.5 transition-colors"
            >
              Clear
            </button>
          )}
        </div>

        <div className="grid md:grid-cols-2 gap-6">
            <button
              data-testid="mode-quick"
              type="button"
              className="bg-[var(--color-bg-elevated)] border border-[var(--color-border-default)] rounded-xl p-4 md:p-8 hover:border-[var(--color-brand)] transition-colors cursor-pointer group text-left w-full appearance-none"
              onClick={handleStartQuick}
            >
              <div className="bg-[var(--color-brand-subtle)] w-12 h-12 rounded-lg flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
                <Play className="w-6 h-6 text-[var(--color-brand)]" aria-hidden="true" />
              </div>
              <h2 className="text-xl font-semibold text-[var(--color-text-primary)] mb-2">Quick Review</h2>
              <p className="text-[var(--color-text-secondary)] mb-6 text-sm leading-relaxed">
                Review your due SRS cards. If none are due, practice random questions.
              </p>
              <span className="block w-full text-center py-2 rounded-md bg-[var(--color-bg-subtle)] text-[var(--color-text-primary)] group-hover:bg-[var(--color-brand)] group-hover:text-white transition-colors text-sm font-medium">
                Start Session ({dueCount} due)
              </span>
            </button>

            <button
              data-testid="mode-focused"
              type="button"
              className="bg-[var(--color-bg-elevated)] border border-[var(--color-border-default)] rounded-xl p-4 md:p-8 hover:border-[var(--color-info-text)] transition-colors cursor-pointer group text-left w-full appearance-none"
              onClick={() => setLocation('/channels')}
            >
              <div className="bg-[var(--color-info-bg)] w-12 h-12 rounded-lg flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
                <Focus className="w-6 h-6 text-[var(--color-info-text)]" aria-hidden="true" />
              </div>
              <h2 className="text-xl font-semibold text-[var(--color-text-primary)] mb-2">Focused Practice</h2>
              <p className="text-[var(--color-text-secondary)] mb-6 text-sm leading-relaxed">
                Select specific channels, topics, or difficulty levels to focus your study.
              </p>
              <span className="block w-full text-center py-2 rounded-md bg-[var(--color-bg-subtle)] text-[var(--color-text-primary)] group-hover:bg-[var(--color-info-text)] group-hover:text-white transition-colors text-sm font-medium">
                Browse Channels
              </span>
            </button>

            <button
              data-testid="mode-exam"
              type="button"
              className="bg-[var(--color-bg-elevated)] border border-[var(--color-border-default)] rounded-xl p-4 md:p-8 hover:border-[var(--color-warning-text)] transition-colors cursor-pointer group text-left w-full appearance-none"
              onClick={handleStartExam}
            >
              <div className="bg-[var(--color-warning-bg)] w-12 h-12 rounded-lg flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
                <Timer className="w-6 h-6 text-[var(--color-warning-text)]" aria-hidden="true" />
              </div>
              <h2 className="text-xl font-semibold text-[var(--color-text-primary)] mb-2">Exam Mode</h2>
              <p className="text-[var(--color-text-secondary)] mb-6 text-sm leading-relaxed">
                Timed 10-question mock exam. No peeking — rate each answer under time pressure.
              </p>
              <span className="block w-full text-center py-2 rounded-md bg-[var(--color-bg-subtle)] text-[var(--color-text-primary)] group-hover:bg-[var(--color-warning-text)] group-hover:text-white transition-colors text-sm font-medium">
                Start 15-min Exam
              </span>
            </button>

            <button
              data-testid="mode-voice"
              type="button"
              className="bg-[var(--color-bg-elevated)] border border-[var(--color-border-default)] rounded-xl p-4 md:p-8 hover:border-[var(--color-success-text)] transition-colors cursor-pointer group text-left w-full appearance-none"
              onClick={handleStartVoice}
            >
              <div className="bg-[var(--color-success-bg)] w-12 h-12 rounded-lg flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
                <Mic className="w-6 h-6 text-[var(--color-success-text)]" aria-hidden="true" />
              </div>
              <h2 className="text-xl font-semibold text-[var(--color-text-primary)] mb-2">Voice Practice</h2>
              <p className="text-[var(--color-text-secondary)] mb-6 text-sm leading-relaxed">
                Speak your answers aloud — voice-suitable questions only. Great for interview simulation.
              </p>
              <span className="block w-full text-center py-2 rounded-md bg-[var(--color-bg-subtle)] text-[var(--color-text-primary)] group-hover:bg-[var(--color-success-text)] group-hover:text-white transition-colors text-sm font-medium">
                Start Voice Session
              </span>
            </button>
        </div>
      </div>
    );
  }

  if (!mode && urlMode) {
    return (
      <div className="flex h-full items-center justify-center">
        <Skeleton className="w-full max-w-5xl h-[500px] rounded-xl bg-[var(--color-bg-elevated)]" />
      </div>
    );
  }

  if (isComplete) {
    return (
      <>
        {showConfetti && <Confetti />}
        <div data-testid="practice-complete" className="flex flex-col h-full items-center justify-center p-6 text-center animate-in fade-in zoom-in duration-500">
          <ScoreRing correct={correctCount} total={queue.length} />
          <h2 className="text-3xl font-bold text-[var(--color-text-primary)] mt-6 mb-2 tracking-tight">Session Complete</h2>
          <div data-testid="xp-earned" className="text-lg text-[var(--color-brand)] font-semibold">+{correctCount * 8} XP Earned</div>
          <p className="text-[var(--color-text-secondary)] mb-2 max-w-md">
            You reviewed <span className="font-semibold text-[var(--color-text-primary)]">{queue.length}</span> questions.
          </p>
          <p className="text-[var(--color-text-secondary)] mb-8 max-w-md">
            Good/Easy: <span className="text-[var(--color-success-text)] font-semibold">{correctCount}</span> &nbsp;·&nbsp;
            Again/Hard: <span className="text-[var(--color-warning-text)] font-semibold">{queue.length - correctCount}</span>
          </p>
          <div className="flex gap-3">
            <Button
              onClick={() => { endSession(); startSession('quick', queue); }}
              variant="outline"
              className="border-[var(--color-border-strong)] text-[var(--color-text-primary)] hover:bg-[var(--color-bg-subtle)] px-6 py-3"
            >
              Practice Again
            </Button>
            <Button
              onClick={handleEnd}
              className="bg-[var(--color-brand)] hover:bg-[var(--color-brand-hover)] text-white px-8 py-3"
            >
              Return to Dashboard
            </Button>
          </div>
        </div>
      </>
    );
  }

  if (!currentQuestionData) {
    return (
      <div className="flex h-full items-center justify-center p-6">
        <Skeleton className="w-full max-w-5xl h-[60vh] rounded-xl bg-[var(--color-bg-elevated)]" />
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full p-4 md:p-8">
      <div className="w-full max-w-5xl mx-auto flex justify-between items-center mb-6">
        <div className="flex items-center gap-3">
          <span className="text-xs font-mono font-medium text-[var(--color-text-tertiary)] bg-[var(--color-bg-elevated)] px-2 py-1 rounded border border-[var(--color-border-default)] uppercase tracking-wider">
            {mode}
          </span>
          <span className="text-sm font-mono text-[var(--color-text-secondary)]">
            {currentIndex + 1} / {queue.length}
          </span>
          {streak > 0 && (
            <span className="inline-flex items-center gap-1 text-sm font-mono font-semibold text-orange-500 bg-orange-500/10 px-2 py-1 rounded border border-orange-500/30">
              <Flame className="w-4 h-4 animate-pulse" />
              {streak}
            </span>
          )}
          {mode === 'exam' && examDurationSecs > 0 && (
            <SessionTimer durationSecs={examDurationSecs} onExpire={handleExamExpire} />
          )}
        </div>
        <Button
          variant="ghost"
          size="sm"
          onClick={handleEnd}
          className="text-[var(--color-text-tertiary)] hover:text-white"
        >
          End Session <span className="ml-1 text-[10px] font-mono border border-[var(--color-border-default)] px-1 rounded opacity-60">Esc</span>
        </Button>
      </div>

      <div className="flex-1 flex items-center justify-center">
        <QuestionCard
          id={currentQuestionData.id}
          question={currentQuestionData.question}
          answer={currentQuestionData.answer}
          difficulty={currentQuestionData.difficulty}
          channel={currentQuestionData.channel}
          tags={currentQuestionData.tags}
          revealed={revealed}
          onReveal={revealAnswer}
          onNext={nextQuestion}
          isVoiceMode={mode === 'voice'}
        />
      </div>
    </div>
  );
}
