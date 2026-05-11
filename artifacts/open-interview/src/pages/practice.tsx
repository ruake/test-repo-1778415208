import { useState, useEffect, useMemo } from "react";
import { useLocation, useParams, useSearch } from "wouter";
import { usePracticeStore, type PracticeMode, type Rating } from "../store/practice.store";
import { QuestionCard } from "../components/domain/QuestionCard";
import { VoiceSession } from "../components/domain/VoiceSession";
import { SessionTimer } from "../components/domain/SessionTimer";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Play, Focus, Timer, Mic, Flame, Share2, X } from "lucide-react";
import { DIFFICULTY_STYLES } from "../lib/constants";
import { trackEvent } from "@/lib/analytics";
import { useFetchJson } from "../hooks/use-fetch-json";
import { useProgressStore } from "../store/progress.store";
import { filterByInterestedChannels } from "../hooks/use-channel-filter";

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

export function PracticePage() {
  const [, setLocation] = useLocation();
  const params = useParams();
  const search = useSearch();
  const deepLinkId = params?.id;
  const [showConfetti, setShowConfetti] = useState(false);
  const [urlModeStarted, setUrlModeStarted] = useState(false);
  const [showChannelPicker, setShowChannelPicker] = useState(false);
  const interestedChannels = useProgressStore(s => s.interestedChannels);

  const handleFocusedClick = () => {
    if (channels.length === 0) return;
    if (channels.length === 1) {
      const ch = channels[0]!;
      const ids = rawAll.filter(q => q.channel === ch.name).map(q => q.id);
      trackEvent('practice_start', { mode: 'focused', channel: ch.name, question_count: ids.length });
      startSession('focused', ids);
      return;
    }
    setShowChannelPicker(true);
  };

  const handleChannelSelect = (channel: string) => {
    setShowChannelPicker(false);
    const ids = rawAll.filter(q => q.channel === channel).map(q => q.id);
    trackEvent('practice_start', { mode: 'focused', channel, question_count: ids.length });
    startSession('focused', ids);
  };

  const fetchBase = (import.meta.env.BASE_URL || '').replace(/\/$/, '');

  const urlMode = new URLSearchParams(search).get('mode') as 'quick' | 'exam' | 'voice' | 'focused' | null;

  const [selectedMode, setSelectedMode] = useState<PracticeMode | null>(() => {
    if (urlMode && ['quick', 'focused', 'exam', 'voice'].includes(urlMode)) {
      return urlMode as PracticeMode;
    }
    return null;
  });

  const { mode, queue, currentIndex, examDurationSecs, startSession, endSession, nextQuestion, responses, revealed, revealAnswer } = usePracticeStore();

  const { data: dueQuestions, isLoading: loadingDue, error: dueError, retry: retryDue } = useFetchJson<Question>({ url: `${fetchBase}/data/questions/due.json`, graceful404: true });
  const { data: allQuestions, isLoading: loadingAll, error: allError, retry: retryAll } = useFetchJson<Question>({ url: `${fetchBase}/data/questions/all.json` });

  const rawDue_unfiltered = useMemo(() => dueQuestions ?? [], [dueQuestions]);
  const rawDue = useMemo(
    () => filterByInterestedChannels(rawDue_unfiltered, interestedChannels),
    [rawDue_unfiltered, interestedChannels]
  );
  const rawAll_unfiltered = useMemo(() => allQuestions ?? [], [allQuestions]);
  const rawAll = useMemo(
    () => filterByInterestedChannels(rawAll_unfiltered, interestedChannels),
    [rawAll_unfiltered, interestedChannels]
  );

  const channels = useMemo(() => {
    const raw = interestedChannels && interestedChannels.length > 0
      ? rawAll.filter(q => interestedChannels.includes(q.channel))
      : rawAll;
    const seen = new Set<string>();
    return raw.filter(q => {
      if (seen.has(q.channel)) return false;
      seen.add(q.channel);
      return true;
    }).map(q => ({ name: q.channel, count: rawAll_unfiltered.filter(x => x.channel === q.channel).length }));
  }, [rawAll, rawAll_unfiltered, interestedChannels]);

  // Derive questions from already-loaded allQuestions
   const deepLinkQ = deepLinkId && rawAll.length > 0 ? rawAll.find(q => q.id === deepLinkId) ?? null : null;
   const currentQuestionData = mode && rawAll.length > 0 && queue[currentIndex] ? rawAll.find(q => q.id === queue[currentIndex]) ?? null : null;

  const selectedDifficulties = useProgressStore(s => s.difficultyFilter);
  const setDifficultyFilter = useProgressStore(s => s.setDifficultyFilter);

  const toggleDifficulty = (difficulty: string) => {
    setDifficultyFilter(
      selectedDifficulties.includes(difficulty)
        ? selectedDifficulties.filter(d => d !== difficulty)
        : [...selectedDifficulties, difficulty]
    );
  };

  const clearDifficultyFilter = () => setDifficultyFilter([]);

  const filteredDue = useMemo(() => {
    if (selectedDifficulties.length === 0) return rawDue;
    return rawDue.filter(q => selectedDifficulties.includes(q.difficulty));
  }, [rawDue, selectedDifficulties]);

  const filteredAll = useMemo(() => {
    if (selectedDifficulties.length === 0) return rawAll;
    return rawAll.filter(q => selectedDifficulties.includes(q.difficulty));
  }, [rawAll, selectedDifficulties]);

  const srsCards = useProgressStore(s => s.srsCards);
  const srsDueCount = useMemo(() => {
    if (filteredAll.length === 0) return 0;
    const today = new Date().toISOString().slice(0, 10);
    const dueIds = new Set(
      Object.entries(srsCards)
        .filter(([_, c]) => c.dueDate <= today)
        .map(([id]) => id)
    );
    return filteredAll.filter(q => dueIds.has(q.id)).length;
  }, [srsCards, filteredAll]);

  const unseenCards = useMemo(() => {
    const seenIds = new Set(Object.keys(srsCards));
    return rawAll.filter(q => !seenIds.has(q.id));
  }, [srsCards, rawAll]);

  useEffect(() => {
    try {
      const raw = sessionStorage.getItem(SESSION_STORAGE_KEY);
      if (!raw) return;
      const parsed: SavedSession = JSON.parse(raw);
      if (Date.now() - parsed.savedAt > SESSION_EXPIRY_MS) {
        sessionStorage.removeItem(SESSION_STORAGE_KEY);
        return;
      }
    } catch { /* ignore parse error */
      sessionStorage.removeItem(SESSION_STORAGE_KEY);
    }
  }, []);

  useEffect(() => {
    if (!mode) return;
    const handleBeforeUnload = () => {
      const state = usePracticeStore.getState();
      const session: SavedSession = {
        mode: state.mode!,
        queue: state.queue,
        currentIndex: state.currentIndex,
        responses: state.responses,
        examDurationSecs: state.examDurationSecs,
        examStartTime: state.examStartTime,
        savedAt: Date.now(),
      };
      sessionStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(session));
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [mode]);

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
      const today = new Date().toISOString().slice(0, 10);
      const dueIds = new Set(
        Object.entries(srsCards)
          .filter(([_, c]) => c.dueDate <= today)
          .map(([id]) => id)
      );
      const quickIds = srsDueCount > 0
        ? filteredAll.filter(q => dueIds.has(q.id)).map(q => q.id)
        : ids;
      startSession('quick', quickIds);
    } else if (urlMode === 'exam') {
      startSession('exam', ids.slice(0, 10), 15 * 60);
    } else if (urlMode === 'voice') {
      const voiceIds = ids.slice(0, 10);
      startSession('voice', voiceIds);
    } else if (urlMode === 'focused') {
      startSession('focused', ids);
    }
  }, [urlMode, mode, urlModeStarted, loadingAll, loadingDue, filteredAll, filteredDue, rawAll, startSession, srsCards, srsDueCount]);

  const handleStartQuick = () => {
    setSelectedMode('quick');
    if (srsDueCount > 0) {
      const today = new Date().toISOString().slice(0, 10);
      const dueIds = new Set(
        Object.entries(srsCards)
          .filter(([_, c]) => c.dueDate <= today)
          .map(([id]) => id)
      );
      const ids = filteredAll.filter(q => dueIds.has(q.id)).map(q => q.id);
      if (ids.length > 0) {
        trackEvent('practice_start', { mode: 'quick', question_count: ids.length });
        startSession('quick', ids);
        return;
      }
    }
    const ids = filteredAll.map(q => q.id);
    if (ids.length > 0) {
      trackEvent('practice_start', { mode: 'quick', question_count: ids.length });
      startSession('quick', ids);
    }
  };

  const handleStartExam = () => {
    setSelectedMode('exam');
    const ids = filteredAll.map(q => q.id);
    if (ids.length > 0) {
      trackEvent('practice_start', { mode: 'exam', question_count: 10 });
      startSession('exam', ids.slice(0, 10), 15 * 60);
    }
  };

  const handleStartVoice = () => {
    setSelectedMode('voice');
    const ids = filteredAll.filter(q => q.voiceSuitable !== false).map(q => q.id);
    if (ids.length > 0) {
      trackEvent('practice_start', { mode: 'voice', question_count: Math.min(ids.length, 10) });
      startSession('voice', ids.slice(0, 10));
    }
  };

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

  const handleEnd = () => {
    sessionStorage.removeItem(SESSION_STORAGE_KEY);
    endSession();
    setUrlModeStarted(false);
    if (deepLinkId) setLocation('/practice');
  };

  const handleExamExpire = () => {
    endSession();
  };

  const handleShare = async () => {
    const text = `Open Interview Practice Results\nScore: ${correctCount}/${queue.length} (${queue.length > 0 ? Math.round((correctCount / queue.length) * 100) : 0}%)\nMode: ${mode}`;
    if (navigator.share) {
      try { await navigator.share({ title: 'Open Interview Practice', text }); } catch { /* ignore */ }
    } else {
      try { await navigator.clipboard.writeText(text); } catch { /* ignore */ }
    }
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
  }, [isComplete, correctCount, streak, mode, queue.length]);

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
                className={`inline-flex items-center gap-1.5 px-3 min-h-[44px] rounded-full text-sm font-medium transition-all border ${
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

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <button
              data-testid="mode-quick"
              type="button"
              className={`bg-[var(--color-bg-elevated)] border rounded-xl p-4 md:p-8 hover:border-[var(--color-brand)] transition-all cursor-pointer group text-left w-full appearance-none ${
                selectedMode === 'quick'
                  ? 'ring-2 ring-[var(--color-brand)] border-transparent scale-[1.02]'
                  : 'border-[var(--color-border-default)]'
              }`}
              onClick={handleStartQuick}
            >
              <div className={`w-12 h-12 rounded-lg flex items-center justify-center mb-6 group-hover:scale-110 transition-transform ${
                selectedMode === 'quick' ? 'bg-[var(--color-brand)]' : 'bg-[var(--color-brand-subtle)]'
              }`}>
                <Play className={`w-6 h-6 ${selectedMode === 'quick' ? 'text-white' : 'text-[var(--color-brand)]'}`} aria-hidden="true" />
              </div>
              <h2 className="text-xl font-semibold text-[var(--color-text-primary)] mb-2">Quick Review</h2>
              <p className="text-[var(--color-text-secondary)] mb-6 text-sm leading-relaxed">
                Review your due SRS cards. If none are due, practice random questions.
              </p>
              <span className={`block w-full text-center py-2 rounded-md transition-colors text-sm font-medium ${
                selectedMode === 'quick'
                  ? 'bg-[var(--color-brand)] text-white'
                  : 'bg-[var(--color-bg-subtle)] text-[var(--color-text-primary)] group-hover:bg-[var(--color-brand)] group-hover:text-white'
              }`}>
                Start Session ({srsDueCount} due)
              </span>
            </button>

            <button
              data-testid="mode-focused"
              type="button"
              className={`bg-[var(--color-bg-elevated)] border rounded-xl p-4 md:p-8 hover:border-[var(--color-info-text)] transition-all cursor-pointer group text-left w-full appearance-none ${
                selectedMode === 'focused'
                  ? 'ring-2 ring-[var(--color-info-text)] border-transparent scale-[1.02]'
                  : 'border-[var(--color-border-default)]'
              }`}
              onClick={handleFocusedClick}
            >
              <div className={`w-12 h-12 rounded-lg flex items-center justify-center mb-6 group-hover:scale-110 transition-transform ${
                selectedMode === 'focused' ? 'bg-[var(--color-info-text)]' : 'bg-[var(--color-info-bg)]'
              }`}>
                <Focus className={`w-6 h-6 ${selectedMode === 'focused' ? 'text-white' : 'text-[var(--color-info-text)]'}`} aria-hidden="true" />
              </div>
              <h2 className="text-xl font-semibold text-[var(--color-text-primary)] mb-2">Focused Practice</h2>
              <p className="text-[var(--color-text-secondary)] mb-6 text-sm leading-relaxed">
                Select specific channels, topics, or difficulty levels to focus your study.
              </p>
              <span className={`block w-full text-center py-2 rounded-md transition-colors text-sm font-medium ${
                selectedMode === 'focused'
                  ? 'bg-[var(--color-info-text)] text-white'
                  : 'bg-[var(--color-bg-subtle)] text-[var(--color-text-primary)] group-hover:bg-[var(--color-info-text)] group-hover:text-white'
              }`}>
                Browse Channels
              </span>
            </button>

            <button
              data-testid="mode-exam"
              type="button"
              className={`bg-[var(--color-bg-elevated)] border rounded-xl p-4 md:p-8 hover:border-[var(--color-warning-text)] transition-all cursor-pointer group text-left w-full appearance-none ${
                selectedMode === 'exam'
                  ? 'ring-2 ring-[var(--color-warning-text)] border-transparent scale-[1.02]'
                  : 'border-[var(--color-border-default)]'
              }`}
              onClick={handleStartExam}
            >
              <div className={`w-12 h-12 rounded-lg flex items-center justify-center mb-6 group-hover:scale-110 transition-transform ${
                selectedMode === 'exam' ? 'bg-[var(--color-warning-text)]' : 'bg-[var(--color-warning-bg)]'
              }`}>
                <Timer className={`w-6 h-6 ${selectedMode === 'exam' ? 'text-white' : 'text-[var(--color-warning-text)]'}`} aria-hidden="true" />
              </div>
              <h2 className="text-xl font-semibold text-[var(--color-text-primary)] mb-2">Exam Mode</h2>
              <p className="text-[var(--color-text-secondary)] mb-6 text-sm leading-relaxed">
                Timed 10-question mock exam. No peeking — rate each answer under time pressure.
              </p>
              <span className={`block w-full text-center py-2 rounded-md transition-colors text-sm font-medium ${
                selectedMode === 'exam'
                  ? 'bg-[var(--color-warning-text)] text-white'
                  : 'bg-[var(--color-bg-subtle)] text-[var(--color-text-primary)] group-hover:bg-[var(--color-warning-text)] group-hover:text-white'
              }`}>
                Start 15-min Exam
              </span>
            </button>

            <button
              data-testid="mode-voice"
              type="button"
              className={`bg-[var(--color-bg-elevated)] border rounded-xl p-4 md:p-8 hover:border-[var(--color-success-text)] transition-all cursor-pointer group text-left w-full appearance-none ${
                selectedMode === 'voice'
                  ? 'ring-2 ring-[var(--color-success-text)] border-transparent scale-[1.02]'
                  : 'border-[var(--color-border-default)]'
              }`}
              onClick={handleStartVoice}
            >
              <div className={`w-12 h-12 rounded-lg flex items-center justify-center mb-6 group-hover:scale-110 transition-transform ${
                selectedMode === 'voice' ? 'bg-[var(--color-success-text)]' : 'bg-[var(--color-success-bg)]'
              }`}>
                <Mic className={`w-6 h-6 ${selectedMode === 'voice' ? 'text-white' : 'text-[var(--color-success-text)]'}`} aria-hidden="true" />
              </div>
              <h2 className="text-xl font-semibold text-[var(--color-text-primary)] mb-2">Voice Practice</h2>
              <p className="text-[var(--color-text-secondary)] mb-6 text-sm leading-relaxed">
                Speak your answers aloud — voice-suitable questions only. Great for interview simulation.
              </p>
              <span className={`block w-full text-center py-2 rounded-md transition-colors text-sm font-medium ${
                selectedMode === 'voice'
                  ? 'bg-[var(--color-success-text)] text-white'
                  : 'bg-[var(--color-bg-subtle)] text-[var(--color-text-primary)] group-hover:bg-[var(--color-success-text)] group-hover:text-white'
              }`}>
                Start Voice Session
              </span>
            </button>
        </div>

        {showChannelPicker && (
          <div className="mt-8 animate-in fade-in slide-in-from-top-4 duration-200">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-[var(--color-text-primary)]">Select a Channel</h3>
              <button
                onClick={() => setShowChannelPicker(false)}
                className="p-1 rounded-md hover:bg-[var(--color-bg-subtle)] transition-colors text-[var(--color-text-secondary)]"
                aria-label="Close channel picker"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
              {channels.map(({ name, count }) => (
                <button
                  key={name}
                  onClick={() => handleChannelSelect(name)}
                  className="bg-[var(--color-bg-elevated)] border border-[var(--color-border-default)] rounded-xl p-4 hover:border-[var(--color-info-text)] hover:bg-[var(--color-bg-subtle)] transition-all cursor-pointer text-left"
                >
                  <div className="text-sm font-semibold text-[var(--color-text-primary)] capitalize">{name.replace(/-/g, ' ')}</div>
                  <div className="text-xs text-[var(--color-text-tertiary)] mt-1">{count} questions</div>
                </button>
              ))}
            </div>
          </div>
        )}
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
          <h1 className="text-3xl font-bold text-[var(--color-text-primary)] mt-6 mb-2 tracking-tight">Session Complete</h1>
          <div data-testid="xp-earned" className="text-lg text-[var(--color-brand)] font-semibold">+{correctCount * 8} XP Earned</div>
          <p className="text-[var(--color-text-secondary)] mb-2 max-w-md">
            You reviewed <span className="font-semibold text-[var(--color-text-primary)]">{queue.length}</span> questions.
          </p>
          <p className="text-[var(--color-text-secondary)] mb-8 max-w-md">
            Good/Easy: <span className="text-[var(--color-success-text)] font-semibold">{correctCount}</span> &nbsp;·&nbsp;
            Again/Hard: <span className="text-[var(--color-warning-text)] font-semibold">{queue.length - correctCount}</span>
          </p>
          <div className="flex flex-wrap gap-3 justify-center">
            <Button
              onClick={() => startSession('quick', queue)}
              variant="outline"
              className="border-[var(--color-border-strong)] text-[var(--color-text-primary)] hover:bg-[var(--color-bg-subtle)] px-6 py-3 min-h-[44px]"
            >
              Practice Again
            </Button>
            {unseenCards.length > 0 && (
              <Button
                onClick={() => startSession('quick', unseenCards.map(q => q.id))}
                variant="outline"
                className="border-[var(--color-brand)] text-[var(--color-brand)] hover:bg-[var(--color-brand-subtle)] px-6 py-3 min-h-[44px]"
              >
                <Play className="w-4 h-4 mr-2 fill-current" />
                New Cards ({unseenCards.length})
              </Button>
            )}
            <Button
              onClick={handleShare}
              variant="outline"
              className="border-[var(--color-border-strong)] text-[var(--color-text-primary)] hover:bg-[var(--color-bg-subtle)] px-6 py-3 min-h-[44px]"
            >
              <Share2 className="w-4 h-4 mr-2" />
              Share Results
            </Button>
            <Button
              onClick={handleEnd}
              className="bg-[var(--color-brand)] hover:bg-[var(--color-brand-hover)] text-white px-8 py-3 min-h-[44px]"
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
        {mode === 'voice' ? (
          <VoiceSession
            questions={queue.map(id => rawAll.find(q => q.id === id)).filter(Boolean) as typeof rawAll}
            onComplete={handleEnd}
          />
        ) : (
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
            isVoiceMode={false}
          />
        )}
      </div>
    </div>
  );
}
