import { useSearch, useLocation } from "wouter";
import { useState, useEffect } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ChevronLeft, ChevronRight, RotateCcw } from "lucide-react";

interface Flashcard {
  front: string;
  back: string;
  channel?: string;
  tags?: string[];
}

export function FlashcardsPage() {
  const search = useSearch();
  const [, setLocation] = useLocation();
  const params = new URLSearchParams(search);

  const channel = params.get("channel") || "all";
  const rawIndex = params.get("index") ? parseInt(params.get("index")!, 10) : 0;
  const index = isNaN(rawIndex) ? 0 : Math.max(0, rawIndex);
  const flipped = params.get("flipped") === "true";

  const [flashcards, setFlashcards] = useState<Flashcard[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch('/data/flashcards/all.json')
      .then(res => {
        if (!res.ok) throw new Error('Failed to load flashcards');
        return res.json();
      })
      .then(data => {
        setFlashcards(data);
        setIsLoading(false);
      })
      .catch(err => {
        setError(err.message);
        setIsLoading(false);
      });
  }, []);

  const allCards = flashcards;
  const cards = channel === "all" 
    ? allCards 
    : allCards.filter(c => c.channel === channel);
  const clampedIndex = cards.length > 0 ? Math.min(index, cards.length - 1) : 0;
  const current = cards[clampedIndex];

  const updateSearch = (updates: Record<string, string | null>) => {
    const params = new URLSearchParams(search);
    Object.entries(updates).forEach(([key, value]) => {
      if (value === null) params.delete(key);
      else params.set(key, value);
    });
    setLocation(`/flashcards?${params.toString()}`);
  };

  const handleChannelChange = (newChannel: string) => {
    updateSearch({ channel: newChannel, index: "0", flipped: null });
  };

  const handleNext = () => {
    updateSearch({ flipped: null });
    setTimeout(() => {
      const newIndex = Math.min(clampedIndex + 1, cards.length - 1);
      updateSearch({ index: newIndex.toString() });
    }, 150);
  };

  const handlePrev = () => {
    updateSearch({ flipped: null });
    setTimeout(() => {
      const newIndex = Math.max(clampedIndex - 1, 0);
      updateSearch({ index: newIndex.toString() });
    }, 150);
  };

  const handleReset = () => {
    updateSearch({ flipped: null, index: "0" });
  };

  if (isLoading) {
    return (
      <div className="p-6 md:p-10 max-w-3xl mx-auto w-full">
        <Skeleton className="h-8 w-48 mb-8 bg-[var(--color-bg-elevated)]" />
        <Skeleton className="h-72 w-full rounded-2xl bg-[var(--color-bg-elevated)]" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-6 md:p-10 max-w-3xl mx-auto w-full">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
          <div>
            <h1 className="text-2xl font-bold text-[var(--color-text-primary)] mb-1">Flashcards</h1>
            <p className="text-sm text-[var(--color-text-secondary)]">Error loading flashcards</p>
          </div>
          <div className="flex gap-3 items-center">
            <Select value={channel} onValueChange={handleChannelChange}>
              <SelectTrigger className="w-44 bg-[var(--color-bg-elevated)] border-[var(--color-border-default)] text-[var(--color-text-secondary)]">
                <SelectValue placeholder="Filter by channel" />
              </SelectTrigger>
              <SelectContent className="bg-[var(--color-bg-overlay)] border-[var(--color-border-strong)]">
                <SelectItem value="all">All channels</SelectItem>
                <SelectItem value="system-design">System Design</SelectItem>
                <SelectItem value="frontend">Frontend</SelectItem>
                <SelectItem value="backend">Backend</SelectItem>
                <SelectItem value="database">Databases</SelectItem>
                <SelectItem value="kubernetes">Kubernetes</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
        <div className="flex flex-col items-center justify-center h-64 text-center border border-dashed border-[var(--color-border-default)] rounded-2xl">
          <p className="text-[var(--color-text-secondary)] mb-2">Failed to load flashcards</p>
          <p className="text-sm text-[var(--color-text-tertiary)]">{error}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 md:p-10 max-w-3xl mx-auto w-full">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
        <div>
          <h1 className="text-2xl font-bold text-[var(--color-text-primary)] mb-1">Flashcards</h1>
          <p className="text-sm text-[var(--color-text-secondary)]">{cards.length} cards {index + 1 <= cards.length ? `— card ${index + 1}` : ""}</p>
        </div>
        <div className="flex gap-3 items-center">
          <Select value={channel} onValueChange={handleChannelChange}>
            <SelectTrigger className="w-44 bg-[var(--color-bg-elevated)] border-[var(--color-border-default)] text-[var(--color-text-secondary)]">
              <SelectValue placeholder="Filter by channel" />
            </SelectTrigger>
            <SelectContent className="bg-[var(--color-bg-overlay)] border-[var(--color-border-strong)]">
              <SelectItem value="all">All channels</SelectItem>
              <SelectItem value="system-design">System Design</SelectItem>
              <SelectItem value="frontend">Frontend</SelectItem>
              <SelectItem value="backend">Backend</SelectItem>
              <SelectItem value="database">Databases</SelectItem>
              <SelectItem value="kubernetes">Kubernetes</SelectItem>
            </SelectContent>
          </Select>
          <Button variant="ghost" size="icon" onClick={handleReset} className="text-[var(--color-text-tertiary)] hover:text-[var(--color-text-primary)]" aria-label="Reset flashcards">
            <RotateCcw className="w-4 h-4" aria-hidden="true" />
          </Button>
        </div>
      </div>

      {!current ? (
        <div className="flex flex-col items-center justify-center h-64 text-center border border-dashed border-[var(--color-border-default)] rounded-2xl">
          <p className="text-[var(--color-text-secondary)] mb-2">No flashcards found</p>
          <p className="text-sm text-[var(--color-text-tertiary)]">Try a different channel filter</p>
        </div>
      ) : (
        <>
           <button
             type="button"
             className="relative w-full cursor-pointer select-none appearance-none bg-transparent border-none p-0 text-inherit"
             style={{ perspective: "1200px" }}
              onClick={() => updateSearch({ flipped: flipped ? null : "true" })}
             aria-label="Flip flashcard"
           >
            <div
              className="relative w-full min-h-[280px] transition-transform duration-500"
              style={{ transformStyle: "preserve-3d", transform: flipped ? "rotateY(180deg)" : "rotateY(0deg)" }}
            >
              {/* Front */}
              <div
                className="absolute inset-0 rounded-2xl border border-[var(--color-border-strong)] bg-[var(--color-bg-elevated)] p-8 md:p-12 flex flex-col items-center justify-center text-center backface-hidden"
                style={{ backfaceVisibility: "hidden" }}
              >
                <div className="text-xs font-mono uppercase tracking-widest text-[var(--color-text-tertiary)] mb-6">Question — click to flip</div>
                <p className="text-xl font-medium text-[var(--color-text-primary)] leading-relaxed">{current.front}</p>
                <div className="mt-6 flex gap-2">
                  {current.tags?.map(t => (
                    <span key={t} className="text-xs px-2 py-0.5 rounded-full bg-[var(--color-bg-subtle)] text-[var(--color-text-tertiary)]">{t}</span>
                  ))}
                </div>
              </div>
              {/* Back */}
              <div
                className="absolute inset-0 rounded-2xl border border-[var(--color-brand)] bg-[var(--color-bg-overlay)] p-8 md:p-12 flex flex-col items-center justify-center text-center"
                style={{ backfaceVisibility: "hidden", transform: "rotateY(180deg)" }}
              >
                <div className="text-xs font-mono uppercase tracking-widest text-[var(--color-brand)] mb-6">Answer</div>
                <p className="text-base text-[var(--color-text-primary)] leading-relaxed max-w-xl">{current.back}</p>
              </div>
             </div>
           </button>

           <div className="flex items-center justify-between mt-8">
            <Button variant="ghost" onClick={handlePrev} disabled={index === 0} className="text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] gap-2 disabled:opacity-30">
              <ChevronLeft className="w-4 h-4" aria-hidden="true" /> Previous
            </Button>
            <div className="flex gap-1.5">
              {cards.slice(0, Math.min(cards.length, 10)).map((_, i) => (
                <button
                  key={i}
                  onClick={() => updateSearch({ index: i.toString(), flipped: null })}
                  className={`w-2 h-2 rounded-full transition-colors ${i === index ? "bg-[var(--color-brand)]" : "bg-[var(--color-border-strong)]"}`}
                  aria-label={`Go to card ${i + 1}`}
                />
              ))}
              {cards.length > 10 && <span className="text-xs text-[var(--color-text-tertiary)] ml-1">+{cards.length - 10}</span>}
            </div>
            <Button variant="ghost" onClick={handleNext} disabled={index >= cards.length - 1} className="text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] gap-2 disabled:opacity-30">
              Next <ChevronRight className="w-4 h-4" aria-hidden="true" />
            </Button>
          </div>
        </>
      )}
    </div>
  );
}
