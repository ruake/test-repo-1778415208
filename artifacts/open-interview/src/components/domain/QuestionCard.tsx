import { useEffect, useState, useRef, useCallback, useMemo } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Bookmark, BookmarkCheck, HelpCircle, Mic } from "lucide-react";
import { usePracticeStore } from "../../store/practice.store";
import { useProgressStore } from "../../store/progress.store";
import { useUIStore } from "../../store/ui.store";
import { haptics } from "../../lib/haptics";
import { useSwipe } from "../../hooks/use-swipe";
import { recordAnswerHistory } from "../../lib/indexeddb";
import { DIFFICULTY_COLORS } from "../../lib/constants";
import { VoiceRecorder } from "./VoiceRecorder";
import { calculateNextReview } from '../../lib/sm2';

interface QuestionCardProps {
  id: string;
  question: string;
  answer: string;
  difficulty: "easy" | "medium" | "hard" | "expert";
  channel: string;
  tags?: string[];
  onNext?: () => void;
  isVoiceMode?: boolean;
  revealed?: boolean;
  onReveal?: () => void;
}

export function QuestionCard({ id, question, answer, difficulty, channel, tags, onNext, isVoiceMode, revealed, onReveal }: QuestionCardProps) {
  const { rateQuestion, responses } = usePracticeStore();
  const { bookmarks, toggleBookmark, recordAnswer, addXP } = useProgressStore();
  const { addXPToast } = useUIStore();

  const cardRef = useRef<HTMLDivElement>(null);
  const swipeDeltaRef = useRef(0);
  const [voiceActive, setVoiceActive] = useState(false);
  const [showShortcuts, setShowShortcuts] = useState(false);
  const [visualState, setVisualState] = useState<{ overlayOpacity: number; cardRotation: number; overlayColor: string; showEasy: boolean; showAgain: boolean }>({
    overlayOpacity: 0,
    cardRotation: 0,
    overlayColor: '',
    showEasy: false,
    showAgain: false,
  });

  const rating = responses[id];
  const srsCardsMap = useProgressStore(s => s.srsCards);
  const currentCard = srsCardsMap[id];

  const nextIntervals = useMemo(() => {
    const ratings = ['again', 'hard', 'good', 'easy'] as const;
    return ratings.map(r => ({
      rating: r,
      nextCard: calculateNextReview(currentCard, r),
    }));
  }, [currentCard]);

  const nextIntervalAfterRating = useMemo(() => {
    if (!rating) return null;
    return nextIntervals.find(n => n.rating === rating)?.nextCard ?? null;
  }, [rating, nextIntervals]);

  const isBookmarked = bookmarks.includes(id);

  const advanceTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const handleRate = useCallback((r: "again" | "hard" | "good" | "easy") => {
    rateQuestion(id, r);
    recordAnswer(id, r);
    haptics[r]();

    const xpMap = { again: 2, hard: 5, good: 8, easy: 10 } as const;
    const xp = xpMap[r];
    addXP(xp);
    addXPToast(xp, `Rated ${r}`);
    recordAnswerHistory({ questionId: id, rating: r, channel, answeredAt: new Date().toISOString() });

    try {
      const cacheKey = 'open-interview-question-cache';
      const cached = localStorage.getItem(cacheKey);
      const cache = cached ? JSON.parse(cached) : {};
      cache[id] = { id, question: question.slice(0, 200), channel, difficulty };
      localStorage.setItem(cacheKey, JSON.stringify(cache));
    } catch { /* localStorage unavailable */ }

    if (onNext) {
      if (advanceTimeoutRef.current) clearTimeout(advanceTimeoutRef.current);
      advanceTimeoutRef.current = setTimeout(onNext, 1500);
    }
  }, [id, rateQuestion, recordAnswer, addXP, addXPToast, channel, onNext, difficulty, question]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;

      if (e.code === "Space") {
        e.preventDefault();
        if (!revealed) onReveal?.();
      } else if (e.key === "b" || e.key === "B") {
        e.preventDefault();
        haptics.light();
        toggleBookmark(id);
      } else if (e.key === "n" || e.key === "N") {
        e.preventDefault();
        if (revealed && rating && onNext) {
          if (advanceTimeoutRef.current) clearTimeout(advanceTimeoutRef.current);
          onNext();
        }
      } else if (e.key === "Escape") {
        if (showShortcuts) { setShowShortcuts(false); e.preventDefault(); }
      } else if (e.key === "?" || (e.shiftKey && e.key === "/")) {
        e.preventDefault();
        setShowShortcuts(s => !s);
      } else if (revealed && !rating) {
        if (e.key === "1") { e.preventDefault(); handleRate("again"); }
        if (e.key === "2") { e.preventDefault(); handleRate("hard"); }
        if (e.key === "3") { e.preventDefault(); handleRate("good"); }
        if (e.key === "4") { e.preventDefault(); handleRate("easy"); }
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [id, revealed, rating, onNext, toggleBookmark, handleRate, showShortcuts, onReveal]);

  const updateVisuals = useCallback((dx: number) => {
    swipeDeltaRef.current = dx;
    const overlayOpacity = Math.min(1, Math.abs(dx) / 120);
    const cardRotation = dx * 0.04;
    const overlayColor = dx > 0 ? `rgba(16,185,129,${overlayOpacity * 0.3})` : `rgba(244,63,94,${overlayOpacity * 0.3})`;
    if (cardRef.current) {
      cardRef.current.style.transform = dx ? `rotate(${cardRotation}deg)` : '';
      cardRef.current.style.background = dx ? `linear-gradient(${overlayColor}, ${overlayColor}), var(--color-bg-elevated)` : '';
    }
    setVisualState({
      overlayOpacity,
      cardRotation,
      overlayColor,
      showEasy: dx > 60,
      showAgain: dx < -60,
    });
  }, []);

  const resetVisuals = useCallback(() => {
    swipeDeltaRef.current = 0;
    if (cardRef.current) {
      cardRef.current.style.transform = '';
      cardRef.current.style.transition = 'transform 300ms var(--ease-standard)';
      cardRef.current.style.background = '';
      setTimeout(() => {
        if (cardRef.current) cardRef.current.style.transition = '';
      }, 300);
    }
    setVisualState({
      overlayOpacity: 0,
      cardRotation: 0,
      overlayColor: '',
      showEasy: false,
      showAgain: false,
    });
  }, []);

  const swipeHandlers = useSwipe({
    onSwipeRight: () => { if (revealed && !rating) { haptics.easy(); handleRate("easy"); } },
    onSwipeLeft:  () => { if (revealed && !rating) { haptics.again(); handleRate("again"); } },
    onSwipeUp:    () => { haptics.light(); toggleBookmark(id); },
    onMove: updateVisuals,
    onEnd: resetVisuals,
  });

  return (
    <>
      <div
        ref={cardRef}
        data-testid="question-card"
        data-question-id={id}
        className="w-full max-w-5xl mx-auto rounded-xl border border-[var(--color-border-default)] bg-[var(--color-bg-elevated)] overflow-hidden shadow-lg transition-shadow duration-300 flex flex-col md:flex-row min-h-[60vh]"
        {...swipeHandlers}
      >
      {/* Question Panel */}
      <div className="flex-1 p-6 md:p-8 flex flex-col border-b md:border-b-0 md:border-r border-[var(--color-border-default)] relative">
        <div className="flex justify-between items-start mb-6">
          <div className="flex items-center gap-2">
              <Button
                variant="ghost"
                size="icon"
                className="text-[var(--color-text-secondary)] hover:text-white min-w-[44px] min-h-[44px]"
                onClick={() => { haptics.light(); toggleBookmark(id); }}
                style={{ touchAction: 'manipulation' }}
                aria-label={isBookmarked ? "Remove bookmark" : "Add bookmark"}
              >
              {isBookmarked
                ? <BookmarkCheck className="text-[var(--color-brand)] fill-[var(--color-brand)]" aria-hidden="true" />
                : <Bookmark aria-hidden="true" />}
            </Button>
            {isVoiceMode && (
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setVoiceActive(!voiceActive)}
                className={voiceActive ? "text-[var(--color-success-text)] min-w-[44px] min-h-[44px]" : "text-[var(--color-text-secondary)] hover:text-white min-w-[44px] min-h-[44px]"}
                style={{ touchAction: 'manipulation' }}
                aria-label={voiceActive ? "Voice recording active" : "Enable voice recording"}
              >
                <Mic className="w-4 h-4" aria-hidden="true" />
              </Button>
            )}
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setShowShortcuts((s) => !s)}
              className="text-[var(--color-text-secondary)] hover:text-white min-w-[44px] min-h-[44px]"
              style={{ touchAction: 'manipulation' }}
              aria-label="Show keyboard shortcuts"
            >
              <HelpCircle className="w-4 h-4" aria-hidden="true" />
            </Button>
           </div>

          <div className="flex flex-col items-end gap-2">
            <Badge data-testid="difficulty-badge" className={`${DIFFICULTY_COLORS[difficulty]} border-none rounded-md px-2 py-1 text-xs font-semibold uppercase tracking-wider`}>
              {difficulty}
            </Badge>
            <span data-testid="channel-tag" className="text-xs text-[var(--color-text-tertiary)] font-mono px-2 py-1 bg-[var(--color-bg-subtle)] rounded-md">
              {channel}
            </span>
          </div>
        </div>

        <div className="flex-1 flex flex-col justify-center">
          <h2 data-testid="question-text" className="text-xl md:text-2xl font-medium text-[var(--color-text-primary)] leading-relaxed mb-6">
            {question}
          </h2>
          {tags && tags.length > 0 && (
            <div className="flex flex-wrap gap-2 mt-auto">
              {tags.map(t => (
                <span key={t} className="text-xs text-[var(--color-text-tertiary)] px-2 py-1 bg-[var(--color-bg-base)] rounded-md border border-[var(--color-border-default)]">
                  #{t}
                </span>
              ))}
            </div>
          )}
          {isVoiceMode && voiceActive && (
            <div className="mt-6">
              <VoiceRecorder isActive={voiceActive} onRecordingComplete={() => {}} />
            </div>
          )}
        </div>

        {visualState.showEasy && (
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
            <span className="text-4xl font-bold text-[var(--color-success-text)] opacity-80">Easy →</span>
          </div>
        )}
        {visualState.showAgain && (
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
            <span className="text-4xl font-bold text-[var(--color-error-text)] opacity-80">← Again</span>
          </div>
        )}
      </div>

      {/* Answer Panel */}
      <div className="flex-1 bg-[var(--color-bg-base)] flex flex-col">
          {!revealed ? (
          <div className="flex-1 flex items-center justify-center p-4 md:p-8">
              <Button
                data-testid="reveal-answer-btn"
                onClick={onReveal}
                className="bg-[var(--color-brand)] hover:bg-[var(--color-brand-hover)] text-white font-medium py-6 px-8 rounded-lg text-lg tracking-wide shadow-[0_0_20px_var(--color-brand-subtle)] transition-transform active:scale-95"
                style={{ touchAction: 'manipulation' }}
              >
                Reveal Answer{' '}
                <span className="ml-2 text-white/60 font-mono text-sm border border-white/20 rounded px-2 py-0.5 bg-black/10">Space</span>
              </Button>
          </div>
        ) : (
          <div data-testid="answer-panel" className="flex-1 flex flex-col p-6 md:p-8 animate-in fade-in slide-in-from-bottom-4 duration-300">
            <div className="flex-1 prose prose-invert max-w-none mb-8 text-[var(--color-text-secondary)]">
              <p className="leading-relaxed text-base">{answer}</p>
            </div>

            <div className="mt-auto border-t border-[var(--color-border-default)] pt-6">
              <p className="text-xs text-[var(--color-text-tertiary)] text-center mb-4 font-medium uppercase tracking-widest">
                How well did you know this?
              </p>
              <div data-testid="recall-buttons" className="grid grid-cols-2 md:grid-cols-4 gap-3">
                {([
                  { r: 'again', label: 'Again', color: 'var(--color-recall-again)', bg: 'rgba(244,63,94,0.12)', border: 'rgba(244,63,94,0.30)', activeBg: 'rgba(244,63,94,0.1)', kbd: '1' },
                  { r: 'hard',  label: 'Hard',  color: 'var(--color-recall-hard)',  bg: 'rgba(245,158,11,0.12)', border: 'rgba(245,158,11,0.30)', activeBg: 'rgba(245,158,11,0.1)', kbd: '2' },
                  { r: 'good',  label: 'Good',  color: 'var(--color-recall-good)',  bg: 'rgba(6,182,212,0.12)',  border: 'rgba(6,182,212,0.30)',  activeBg: 'rgba(6,182,212,0.1)',  kbd: '3' },
                  { r: 'easy',  label: 'Easy',  color: 'var(--color-recall-easy)',  bg: 'rgba(16,185,129,0.12)', border: 'rgba(16,185,129,0.30)', activeBg: 'rgba(16,185,129,0.1)', kbd: '4' },
                ] as const).map(({ r, label, color, bg, border, activeBg, kbd }) => {
                  const nextCard = nextIntervals.find(n => n.rating === r)?.nextCard;
                  const nextDays = nextCard?.interval ?? 0;
                  return (
                    <Tooltip key={r}>
                      <TooltipTrigger asChild>
                        <Button
                          data-testid={`recall-${r}`}
                          data-recall={r}
                          variant="outline"
                          className="recall-btn min-h-[48px] py-3 flex flex-col gap-1 transition-[background-color,border-color,transform] active:scale-95 motion-reduce:transition-none"
                          style={{
                            background: rating === r ? activeBg : bg,
                            borderColor: rating === r ? color : border,
                            touchAction: 'manipulation',
                          }}
                          onClick={() => handleRate(r)}
                          aria-label={`Rate ${label}`}
                        >
                          <span className="font-semibold" style={{ color }}>{label}</span>
                          <span className="text-[10px] text-[var(--color-text-tertiary)] font-mono border border-[var(--color-border-default)] px-1.5 rounded">
                            {kbd}
                          </span>
                        </Button>
                      </TooltipTrigger>
                      {!rating && nextDays > 0 && (
                        <TooltipContent side="bottom">
                          <p>Next: {nextDays <= 1 ? 'tomorrow' : `in ${nextDays} days`}</p>
                        </TooltipContent>
                      )}
                    </Tooltip>
                  );
                })}
              </div>
              {rating && nextIntervalAfterRating && (
                <div className="text-center mt-3 animate-in fade-in slide-in-from-bottom-1 duration-200">
                  <span className="inline-flex items-center gap-1.5 text-xs font-medium px-2.5 py-1 rounded-full"
                    style={{
                      color: 'var(--color-success-text)',
                      background: 'rgba(16,185,129,0.1)',
                      border: '1px solid rgba(16,185,129,0.3)',
                    }}
                  >
                    Next review: {nextIntervalAfterRating.interval <= 1 ? 'tomorrow' : `in ${nextIntervalAfterRating.interval} days`}
                  </span>
                </div>
              )}
              {rating && onNext && (
                <p className="text-center text-[10px] text-[var(--color-text-tertiary)] mt-2 font-mono">
                  Next question in a moment&hellip; or press{' '}
                  <kbd className="px-1 py-0.5 rounded border border-[var(--color-border-default)] bg-[var(--color-bg-subtle)]">N</kbd>
                </p>
              )}
            </div>
          </div>
        )}
      </div>
     </div>

     <Dialog open={showShortcuts} onOpenChange={setShowShortcuts}>
       <DialogContent>
         <DialogHeader>
           <DialogTitle>Keyboard Shortcuts</DialogTitle>
           <DialogDescription>
             Use these keyboard shortcuts while practicing.
           </DialogDescription>
         </DialogHeader>
         <div className="grid gap-2 text-sm">
           <div className="flex justify-between"><span>Reveal answer</span><kbd className="font-mono text-xs bg-[var(--color-bg-subtle)] px-1.5 py-0.5 rounded border border-[var(--color-border-default)]">Space</kbd></div>
           <div className="flex justify-between"><span>Toggle bookmark</span><kbd className="font-mono text-xs bg-[var(--color-bg-subtle)] px-1.5 py-0.5 rounded border border-[var(--color-border-default)]">B</kbd></div>
           <div className="flex justify-between"><span>Next question</span><kbd className="font-mono text-xs bg-[var(--color-bg-subtle)] px-1.5 py-0.5 rounded border border-[var(--color-border-default)]">N</kbd></div>
           <div className="flex justify-between"><span>Rate: Again</span><kbd className="font-mono text-xs bg-[var(--color-bg-subtle)] px-1.5 py-0.5 rounded border border-[var(--color-border-default)]">1</kbd></div>
           <div className="flex justify-between"><span>Rate: Hard</span><kbd className="font-mono text-xs bg-[var(--color-bg-subtle)] px-1.5 py-0.5 rounded border border-[var(--color-border-default)]">2</kbd></div>
           <div className="flex justify-between"><span>Rate: Good</span><kbd className="font-mono text-xs bg-[var(--color-bg-subtle)] px-1.5 py-0.5 rounded border border-[var(--color-border-default)]">3</kbd></div>
           <div className="flex justify-between"><span>Rate: Easy</span><kbd className="font-mono text-xs bg-[var(--color-bg-subtle)] px-1.5 py-0.5 rounded border border-[var(--color-border-default)]">4</kbd></div>
           <div className="flex justify-between"><span>Toggle shortcuts</span><kbd className="font-mono text-xs bg-[var(--color-bg-subtle)] px-1.5 py-0.5 rounded border border-[var(--color-border-default)]">?</kbd></div>
           <div className="flex justify-between"><span>Close dialog</span><kbd className="font-mono text-xs bg-[var(--color-bg-subtle)] px-1.5 py-0.5 rounded border border-[var(--color-border-default)]">Esc</kbd></div>
         </div>
       </DialogContent>
      </Dialog>
    </>
   );
}
