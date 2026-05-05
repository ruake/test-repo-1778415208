import { useState } from "react";
import { useListFlashcards } from "@workspace/api-client-react";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ChevronLeft, ChevronRight, RotateCcw } from "lucide-react";

export function FlashcardsPage() {
  const [channel, setChannel] = useState<string>("all");
  const [flipped, setFlipped] = useState(false);
  const [index, setIndex] = useState(0);

  const { data: flashcards, isLoading } = useListFlashcards(
    channel !== "all" ? { channel, limit: 100 } : { limit: 100 }
  );

  const cards = flashcards ?? [];
  const current = cards[index];

  const handleNext = () => {
    setFlipped(false);
    setTimeout(() => setIndex(i => Math.min(i + 1, cards.length - 1)), 150);
  };

  const handlePrev = () => {
    setFlipped(false);
    setTimeout(() => setIndex(i => Math.max(i - 1, 0)), 150);
  };

  const handleReset = () => {
    setFlipped(false);
    setIndex(0);
  };

  if (isLoading) {
    return (
      <div className="p-6 md:p-10 max-w-3xl mx-auto w-full">
        <Skeleton className="h-8 w-48 mb-8 bg-[var(--color-bg-elevated)]" />
        <Skeleton className="h-72 w-full rounded-2xl bg-[var(--color-bg-elevated)]" />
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
          <Select value={channel} onValueChange={v => { setChannel(v); setIndex(0); setFlipped(false); }}>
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
          <Button variant="ghost" size="icon" onClick={handleReset} className="text-[var(--color-text-tertiary)] hover:text-[var(--color-text-primary)]">
            <RotateCcw className="w-4 h-4" />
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
          <div
            className="relative w-full cursor-pointer select-none"
            style={{ perspective: "1200px" }}
            onClick={() => setFlipped(f => !f)}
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
          </div>

          <div className="flex items-center justify-between mt-8">
            <Button variant="ghost" onClick={handlePrev} disabled={index === 0} className="text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] gap-2 disabled:opacity-30">
              <ChevronLeft className="w-4 h-4" /> Previous
            </Button>
            <div className="flex gap-1.5">
              {cards.slice(0, Math.min(cards.length, 10)).map((_, i) => (
                <button
                  key={i}
                  onClick={() => { setIndex(i); setFlipped(false); }}
                  className={`w-2 h-2 rounded-full transition-colors ${i === index ? "bg-[var(--color-brand)]" : "bg-[var(--color-border-strong)]"}`}
                />
              ))}
              {cards.length > 10 && <span className="text-xs text-[var(--color-text-tertiary)] ml-1">+{cards.length - 10}</span>}
            </div>
            <Button variant="ghost" onClick={handleNext} disabled={index >= cards.length - 1} className="text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] gap-2 disabled:opacity-30">
              Next <ChevronRight className="w-4 h-4" />
            </Button>
          </div>
        </>
      )}
    </div>
  );
}
