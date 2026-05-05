import { useEffect, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Bookmark, BookmarkCheck } from "lucide-react";
import { usePracticeStore } from "../../store/practice.store";
import { useProgressStore } from "../../store/progress.store";
import { useUIStore } from "../../store/ui.store";

interface QuestionCardProps {
  id: string;
  question: string;
  answer: string;
  difficulty: "easy" | "medium" | "hard" | "expert";
  channel: string;
  tags?: string[];
  onNext?: () => void;
}

const difficultyColors = {
  easy: "bg-[var(--color-success-bg)] text-[var(--color-success-text)]",
  medium: "bg-[var(--color-info-bg)] text-[var(--color-info-text)]",
  hard: "bg-[var(--color-warning-bg)] text-[var(--color-warning-text)]",
  expert: "bg-[var(--color-error-bg)] text-[var(--color-error-text)]",
};

export function QuestionCard({ id, question, answer, difficulty, channel, tags, onNext }: QuestionCardProps) {
  const { revealed, revealAnswer, rateQuestion, responses } = usePracticeStore();
  const { bookmarks, toggleBookmark, recordAnswer, addXP } = useProgressStore();
  const { addXPToast } = useUIStore();
  
  const isBookmarked = bookmarks.includes(id);
  const rating = responses[id];

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      
      if (e.code === "Space") {
        e.preventDefault();
        if (!revealed) revealAnswer();
      } else if (e.key === "b" || e.key === "B") {
        e.preventDefault();
        toggleBookmark(id);
      } else if (e.key === "n" || e.key === "N") {
        e.preventDefault();
        if (revealed && rating && onNext) onNext();
      } else if (revealed && !rating) {
        if (e.key === "1") handleRate("again");
        if (e.key === "2") handleRate("hard");
        if (e.key === "3") handleRate("good");
        if (e.key === "4") handleRate("easy");
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [id, revealed, rating, onNext, revealAnswer, toggleBookmark]);

  const handleRate = (r: "again" | "hard" | "good" | "easy") => {
    rateQuestion(id, r);
    recordAnswer(id, r);
    
    let xp = 0;
    if (r === "again") xp = 2;
    if (r === "hard") xp = 5;
    if (r === "good") xp = 8;
    if (r === "easy") xp = 10;
    
    addXP(xp);
    addXPToast(xp, `Rated ${r}`);
    
    if (onNext) {
        setTimeout(onNext, 600);
    }
  };

  return (
    <div className="w-full max-w-5xl mx-auto rounded-xl border border-[var(--color-border-default)] bg-[var(--color-bg-elevated)] overflow-hidden shadow-lg transition-all duration-300 flex flex-col md:flex-row min-h-[60vh]">
      
      {/* Question Panel */}
      <div className="flex-1 p-6 md:p-8 flex flex-col border-b md:border-b-0 md:border-r border-[var(--color-border-default)] relative">
        <div className="flex justify-between items-start mb-6">
          <Button 
            variant="ghost" 
            size="icon" 
            className="text-[var(--color-text-secondary)] hover:text-white"
            onClick={() => toggleBookmark(id)}
          >
            {isBookmarked ? <BookmarkCheck className="text-[var(--color-brand)] fill-[var(--color-brand)]" /> : <Bookmark />}
          </Button>
          
          <div className="flex flex-col items-end gap-2">
             <Badge className={`${difficultyColors[difficulty]} border-none rounded-md px-2 py-1 text-xs font-semibold uppercase tracking-wider`}>
               {difficulty}
             </Badge>
             <span className="text-xs text-[var(--color-text-tertiary)] font-mono px-2 py-1 bg-[var(--color-bg-subtle)] rounded-md">
               {channel}
             </span>
          </div>
        </div>

        <div className="flex-1 flex flex-col justify-center">
            <h2 className="text-xl md:text-2xl font-medium text-[var(--color-text-primary)] leading-relaxed mb-6">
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
        </div>
      </div>

      {/* Answer Panel */}
      <div className="flex-1 bg-[var(--color-bg-base)] flex flex-col">
        {!revealed ? (
            <div className="flex-1 flex items-center justify-center p-8">
                <Button 
                    onClick={revealAnswer}
                    className="bg-[var(--color-brand)] hover:bg-[var(--color-brand-hover)] text-white font-medium py-6 px-8 rounded-lg text-lg tracking-wide shadow-[0_0_20px_var(--color-brand-subtle)] transition-transform active:scale-95"
                >
                    Reveal Answer <span className="ml-2 text-white/60 font-mono text-sm border border-white/20 rounded px-2 py-0.5 bg-black/10">Space</span>
                </Button>
            </div>
        ) : (
            <div className="flex-1 flex flex-col p-6 md:p-8 opacity-0 animate-in fade-in slide-in-from-bottom-4 duration-300 fill-mode-forwards">
                <div className="flex-1 prose prose-invert max-w-none mb-8 text-[var(--color-text-secondary)]">
                    <p className="leading-relaxed text-base">{answer}</p>
                </div>
                
                <div className="mt-auto border-t border-[var(--color-border-default)] pt-6">
                    <p className="text-xs text-[var(--color-text-tertiary)] text-center mb-4 font-medium uppercase tracking-widest">How well did you know this?</p>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                        <Button 
                            variant="outline" 
                            className={`h-auto py-3 flex flex-col gap-1 border-[var(--color-border-default)] hover:border-[var(--color-recall-again)] hover:bg-[rgba(244,63,94,0.05)] ${rating === 'again' ? 'border-[var(--color-recall-again)] bg-[rgba(244,63,94,0.1)]' : ''}`}
                            onClick={() => handleRate('again')}
                        >
                            <span className="text-[var(--color-recall-again)] font-semibold">Again</span>
                            <span className="text-[10px] text-[var(--color-text-tertiary)] font-mono border border-[var(--color-border-default)] px-1.5 rounded">1</span>
                        </Button>
                        <Button 
                            variant="outline" 
                            className={`h-auto py-3 flex flex-col gap-1 border-[var(--color-border-default)] hover:border-[var(--color-recall-hard)] hover:bg-[rgba(245,158,11,0.05)] ${rating === 'hard' ? 'border-[var(--color-recall-hard)] bg-[rgba(245,158,11,0.1)]' : ''}`}
                            onClick={() => handleRate('hard')}
                        >
                            <span className="text-[var(--color-recall-hard)] font-semibold">Hard</span>
                            <span className="text-[10px] text-[var(--color-text-tertiary)] font-mono border border-[var(--color-border-default)] px-1.5 rounded">2</span>
                        </Button>
                        <Button 
                            variant="outline" 
                            className={`h-auto py-3 flex flex-col gap-1 border-[var(--color-border-default)] hover:border-[var(--color-recall-good)] hover:bg-[rgba(6,182,212,0.05)] ${rating === 'good' ? 'border-[var(--color-recall-good)] bg-[rgba(6,182,212,0.1)]' : ''}`}
                            onClick={() => handleRate('good')}
                        >
                            <span className="text-[var(--color-recall-good)] font-semibold">Good</span>
                            <span className="text-[10px] text-[var(--color-text-tertiary)] font-mono border border-[var(--color-border-default)] px-1.5 rounded">3</span>
                        </Button>
                        <Button 
                            variant="outline" 
                            className={`h-auto py-3 flex flex-col gap-1 border-[var(--color-border-default)] hover:border-[var(--color-recall-easy)] hover:bg-[rgba(16,185,129,0.05)] ${rating === 'easy' ? 'border-[var(--color-recall-easy)] bg-[rgba(16,185,129,0.1)]' : ''}`}
                            onClick={() => handleRate('easy')}
                        >
                            <span className="text-[var(--color-recall-easy)] font-semibold">Easy</span>
                            <span className="text-[10px] text-[var(--color-text-tertiary)] font-mono border border-[var(--color-border-default)] px-1.5 rounded">4</span>
                        </Button>
                    </div>
                </div>
            </div>
        )}
      </div>

    </div>
  );
}