import { useState, useEffect } from "react";
import { useLocation, useParams, useSearch } from "wouter";
import { useGetDueQuestions, useListQuestions, useGetQuestion } from "@workspace/api-client-react";
import { getGetDueQuestionsQueryKey, getListQuestionsQueryKey, getGetQuestionQueryKey } from "@workspace/api-client-react";
import { usePracticeStore } from "../store/practice.store";
import { useProgressStore } from "../store/progress.store";
import { QuestionCard } from "../components/domain/QuestionCard";
import { SessionTimer } from "../components/domain/SessionTimer";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { CheckCircle2, Play, Focus, Timer, Mic } from "lucide-react";

const CONFETTI_COLORS = ['#7C3AED','#06B6D4','#34D399','#FBBF24','#FB7185','#A78BFA'];

function Confetti() {
  const particles = Array.from({ length: 40 }, (_, i) => ({
    id: i,
    x: Math.random() * 100,
    delay: Math.random() * 1.5,
    dur: 1.5 + Math.random() * 1.5,
    color: CONFETTI_COLORS[Math.floor(Math.random() * CONFETTI_COLORS.length)],
    size: 6 + Math.random() * 8,
    rot: Math.random() * 360,
  }));

  return (
    <div className="fixed inset-0 pointer-events-none overflow-hidden z-50">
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
            borderRadius: Math.random() > 0.5 ? '50%' : '2px',
            transform: `rotate(${p.rot}deg)`,
            animation: `confettiFall ${p.dur}s ${p.delay}s ease-in forwards`,
            opacity: 0,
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
      <svg width={size} height={size} className="-rotate-90">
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

  // Parse ?mode= from URL search params
  const urlMode = new URLSearchParams(search).get('mode') as 'quick' | 'exam' | 'voice' | 'focused' | null;

  const { mode, queue, currentIndex, examDurationSecs, startSession, endSession, nextQuestion } = usePracticeStore();
  const { responses } = usePracticeStore();
  const { srsCards } = useProgressStore();

  const { data: dueQuestions, isLoading: loadingDue } = useGetDueQuestions(
    { limit: 20 },
    { query: { enabled: !mode && !deepLinkId, queryKey: getGetDueQuestionsQueryKey({ limit: 20 }) } }
  );
  const { data: allQuestions, isLoading: loadingAll } = useListQuestions(
    { limit: 20 },
    { query: { enabled: !mode && !deepLinkId, queryKey: getListQuestionsQueryKey({ limit: 20 }) } }
  );
  const { data: deepLinkQ, isLoading: loadingDeepLink } = useGetQuestion(
    deepLinkId || "",
    { query: { enabled: !!deepLinkId, queryKey: getGetQuestionQueryKey(deepLinkId || "") } }
  );

  const currentQId = mode ? queue[currentIndex] : null;
  const { data: currentQuestionData, isLoading: loadingQ } = useGetQuestion(
    currentQId || "",
    { query: { enabled: !!currentQId, queryKey: getGetQuestionQueryKey(currentQId || "") } }
  );

  // Handle deep-link to specific question
  useEffect(() => {
    if (deepLinkId && deepLinkQ && !mode) {
      startSession('focused', [deepLinkQ.id]);
    }
  }, [deepLinkId, deepLinkQ, mode, startSession]);

  // Handle ?mode= URL param — auto-start session when data is ready
  useEffect(() => {
    if (!urlMode || mode || urlModeStarted || loadingAll || loadingDue) return;
    const ids = allQuestions?.items.map(q => q.id) ?? [];
    if (ids.length === 0) return;

    setUrlModeStarted(true);
    if (urlMode === 'quick') {
      const quickIds = dueQuestions && dueQuestions.length > 0
        ? dueQuestions.map(q => q.id)
        : ids;
      startSession('quick', quickIds);
    } else if (urlMode === 'exam') {
      startSession('exam', ids.slice(0, 10), 15 * 60);
    } else if (urlMode === 'voice') {
      const voiceIds = ids.slice(0, 10);
      startSession('voice', voiceIds);
    }
  }, [urlMode, mode, urlModeStarted, loadingAll, loadingDue, allQuestions, dueQuestions, startSession]);

  const handleStartQuick = () => {
    const ids = dueQuestions && dueQuestions.length > 0
      ? dueQuestions.map(q => q.id)
      : allQuestions?.items.map(q => q.id) ?? [];
    if (ids.length > 0) startSession('quick', ids);
  };

  const handleStartExam = () => {
    const ids = allQuestions?.items.map(q => q.id) ?? [];
    if (ids.length > 0) startSession('exam', ids.slice(0, 10), 15 * 60);
  };

  const handleStartVoice = () => {
    const ids = allQuestions?.items.filter(q => (q as any).voiceSuitable !== false).map(q => q.id) ?? [];
    if (ids.length > 0) startSession('voice', ids.slice(0, 10));
  };

  const handleEnd = () => {
    endSession();
    setUrlModeStarted(false);
    if (deepLinkId) setLocation('/practice');
  };

  const handleExamExpire = () => {
    endSession();
  };

  const isComplete = mode && currentIndex >= queue.length;

  useEffect(() => {
    if (!isComplete) return;
    setShowConfetti(true);
    const t = setTimeout(() => setShowConfetti(false), 4000);
    return () => clearTimeout(t);
  }, [isComplete]);

  const correctCount = Object.values(responses).filter(r => r === 'good' || r === 'easy').length;

  if (loadingDue || loadingAll || loadingDeepLink) {
    return (
      <div className="flex h-full items-center justify-center">
        <Skeleton className="w-[800px] h-[500px] rounded-xl bg-[var(--color-bg-elevated)]" />
      </div>
    );
  }

  // Mode selector — shown when no active session and no URL mode pending
  if (!mode && !urlMode) {
    return (
      <div data-testid="mode-selector" className="p-6 md:p-10 max-w-4xl mx-auto w-full h-full flex flex-col justify-center">
        <h1 className="text-3xl font-bold text-[var(--color-text-primary)] mb-2 text-center">Practice</h1>
        <p className="text-[var(--color-text-secondary)] text-center mb-8">Choose your practice mode</p>

        <div className="grid md:grid-cols-2 gap-6">
          <div
            data-testid="mode-quick"
            className="bg-[var(--color-bg-elevated)] border border-[var(--color-border-default)] rounded-xl p-8 hover:border-[var(--color-brand)] transition-colors cursor-pointer group"
            onClick={handleStartQuick}
          >
            <div className="bg-[var(--color-brand-subtle)] w-12 h-12 rounded-lg flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
              <Play className="w-6 h-6 text-[var(--color-brand)]" />
            </div>
            <h3 className="text-xl font-semibold text-[var(--color-text-primary)] mb-2">Quick Review</h3>
            <p className="text-[var(--color-text-secondary)] mb-6 text-sm leading-relaxed">
              Review your due SRS cards. If none are due, practice random questions.
            </p>
            <Button className="w-full bg-[var(--color-bg-subtle)] text-[var(--color-text-primary)] hover:bg-[var(--color-brand)] hover:text-white transition-colors">
              Start Session ({dueQuestions?.length || 0} due)
            </Button>
          </div>

          <div
            data-testid="mode-focused"
            className="bg-[var(--color-bg-elevated)] border border-[var(--color-border-default)] rounded-xl p-8 hover:border-[var(--color-info-text)] transition-colors cursor-pointer group"
            onClick={() => setLocation('/channels')}
          >
            <div className="bg-[var(--color-info-bg)] w-12 h-12 rounded-lg flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
              <Focus className="w-6 h-6 text-[var(--color-info-text)]" />
            </div>
            <h3 className="text-xl font-semibold text-[var(--color-text-primary)] mb-2">Focused Practice</h3>
            <p className="text-[var(--color-text-secondary)] mb-6 text-sm leading-relaxed">
              Select specific channels, topics, or difficulty levels to focus your study.
            </p>
            <Button
              className="w-full bg-[var(--color-bg-subtle)] text-[var(--color-text-primary)] hover:bg-[var(--color-info-text)] hover:text-white transition-colors"
              onClick={(e) => { e.stopPropagation(); setLocation('/channels'); }}
            >
              Browse Channels
            </Button>
          </div>

          <div
            data-testid="mode-exam"
            className="bg-[var(--color-bg-elevated)] border border-[var(--color-border-default)] rounded-xl p-8 hover:border-[var(--color-warning-text)] transition-colors cursor-pointer group"
            onClick={handleStartExam}
          >
            <div className="bg-[var(--color-warning-bg)] w-12 h-12 rounded-lg flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
              <Timer className="w-6 h-6 text-[var(--color-warning-text)]" />
            </div>
            <h3 className="text-xl font-semibold text-[var(--color-text-primary)] mb-2">Exam Mode</h3>
            <p className="text-[var(--color-text-secondary)] mb-6 text-sm leading-relaxed">
              Timed 10-question mock exam. No peeking — rate each answer under time pressure.
            </p>
            <Button className="w-full bg-[var(--color-bg-subtle)] text-[var(--color-text-primary)] hover:bg-[var(--color-warning-text)] hover:text-white transition-colors">
              Start 15-min Exam
            </Button>
          </div>

          <div
            data-testid="mode-voice"
            className="bg-[var(--color-bg-elevated)] border border-[var(--color-border-default)] rounded-xl p-8 hover:border-[var(--color-success-text)] transition-colors cursor-pointer group"
            onClick={handleStartVoice}
          >
            <div className="bg-[var(--color-success-bg)] w-12 h-12 rounded-lg flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
              <Mic className="w-6 h-6 text-[var(--color-success-text)]" />
            </div>
            <h3 className="text-xl font-semibold text-[var(--color-text-primary)] mb-2">Voice Practice</h3>
            <p className="text-[var(--color-text-secondary)] mb-6 text-sm leading-relaxed">
              Speak your answers aloud — voice-suitable questions only. Great for interview simulation.
            </p>
            <Button className="w-full bg-[var(--color-bg-subtle)] text-[var(--color-text-primary)] hover:bg-[var(--color-success-text)] hover:text-white transition-colors">
              Start Voice Session
            </Button>
          </div>
        </div>
      </div>
    );
  }

  // URL mode pending — loading while data fetches
  if (!mode && urlMode) {
    return (
      <div className="flex h-full items-center justify-center">
        <Skeleton className="w-[800px] h-[500px] rounded-xl bg-[var(--color-bg-elevated)]" />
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

  if (loadingQ || !currentQuestionData) {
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
          onNext={nextQuestion}
          isVoiceMode={mode === 'voice'}
        />
      </div>
    </div>
  );
}
