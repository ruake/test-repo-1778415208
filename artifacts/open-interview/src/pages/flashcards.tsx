import { useSearch, useLocation } from "wouter";
import { useState, useEffect, useMemo, useCallback, useRef } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ChevronLeft, ChevronRight, RotateCcw, AlertCircle, Check, X, Filter } from "lucide-react";
import { motion } from "framer-motion";
import { useProgressStore } from "../store/progress.store";
import { filterByInterestedChannels } from "../hooks/use-channel-filter";

interface Flashcard {
  id: string;
  front: string;
  back: string;
  channel?: string;
  tags?: string[];
}

const BOX_INTERVALS_DAYS: Record<number, number> = { 1: 1, 2: 2, 3: 4, 4: 9, 5: 14 }; // box → days interval
const BOX_LABELS: Record<number, string> = { 1: "Box 1 (Daily)", 2: "Box 2 (Every 2 days)", 3: "Box 3 (Every 4 days)", 4: "Box 4 (Every 9 days)", 5: "Box 5 (Every 14 days)" };
const BOX_COLORS: Record<number, string> = { 1: "#ef4444", 2: "#f97316", 3: "#eab308", 4: "#22c55e", 5: "#3b82f6" };
const STORAGE_KEY = "flashcard-leitner-state";

interface CardState {
  box: number;
  lastReviewed: string | null;
}

interface LeitnerState {
  cardStates: Record<string, CardState>;
}

function loadLeitnerState(): LeitnerState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object' && typeof parsed.cardStates === 'object') {
        return parsed;
      }
    }
  } catch { /* ignore */ }
  return { cardStates: {} };
}

function saveLeitnerState(state: LeitnerState) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function isDue(cardState: CardState): boolean {
  if (!cardState.lastReviewed) return true;
  const last = new Date(cardState.lastReviewed);
  last.setHours(0, 0, 0, 0);
  const now = new Date();
  now.setHours(0, 0, 0, 0);
  const daysSince = (now.getTime() - last.getTime()) / (1000 * 60 * 60 * 24);
  const interval = BOX_INTERVALS_DAYS[cardState.box] ?? 1;
  return daysSince >= interval;
}

function getCardKey(card: Flashcard): string {
  return card.id;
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
  const [leitnerState, setLeitnerState] = useState<LeitnerState>(loadLeitnerState);
  const [activeBoxFilter, setActiveBoxFilter] = useState<number | null>(null);
  const [showBoxBar, setShowBoxBar] = useState(true);
  const cancelledRef = useRef(false);
  const fetchBase = (import.meta.env.BASE_URL || '').replace(/\/$/, '');

  const loadFlashcards = useCallback(async (retries = 3) => {
    if (cancelledRef.current) return;
    setIsLoading(true);
    setError(null);
    let lastError: Error | null = null;
    for (let attempt = 0; attempt < retries; attempt++) {
      if (cancelledRef.current) return;
      try {
        const res = await fetch(`${fetchBase}/data/flashcards/all.json`);
        if (cancelledRef.current) return;
        if (!res.ok) {
          throw new Error(`HTTP ${res.status}: Failed to load flashcards`);
        }
        const data = await res.json();
        if (cancelledRef.current) return;
        const validated: Flashcard[] = Array.isArray(data)
          ? data.map((item: Record<string, unknown>) => ({
              id: typeof item.id === "string" ? item.id : `fc_${String(item.front).slice(0, 20).replace(/\s+/g, '_')}`,
              front: String(item.front ?? ""),
              back: String(item.back ?? ""),
              channel: typeof item.channel === "string" ? item.channel : undefined,
              tags: Array.isArray(item.tags) ? item.tags.filter((t): t is string => typeof t === "string") : undefined,
            }))
          : [];
        if (cancelledRef.current) return;
        setFlashcards(validated);
        setIsLoading(false);
        return;
      } catch (err) {
        if (cancelledRef.current) return;
        lastError = err instanceof Error ? err : new Error('Failed to load flashcards');
        if (attempt < retries - 1) {
          await new Promise(resolve => setTimeout(resolve, 500 * Math.pow(2, attempt)));
        }
      }
    }
    if (cancelledRef.current) return;
    setError(lastError?.message || 'Failed to load flashcards after multiple retries');
    setIsLoading(false);
  }, [fetchBase]);

  useEffect(() => {
    cancelledRef.current = false;
    loadFlashcards();
    return () => { cancelledRef.current = true; };
  }, [loadFlashcards]);

  useEffect(() => {
    saveLeitnerState(leitnerState);
  }, [leitnerState]);

  const getCardState = useCallback((card: Flashcard): CardState => {
    const key = getCardKey(card);
    return leitnerState.cardStates[key] || { box: 1, lastReviewed: null };
  }, [leitnerState]);

  const interestedChannels = useProgressStore(s => s.interestedChannels);
  const allCards = useMemo(
    () => filterByInterestedChannels(flashcards, interestedChannels),
    [flashcards, interestedChannels]
  );
  const cards = useMemo(() =>
    channel === "all"
      ? allCards
      : allCards.filter(c => c.channel === channel),
    [allCards, channel]
  );

  const boxDistribution = useMemo(() => {
    const dist: Record<number, number> = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
    cards.forEach(card => {
      const cs = getCardState(card);
      dist[cs.box] = (dist[cs.box] || 0) + 1;
    });
    return dist;
  }, [cards, getCardState]);

  const dueCards = useMemo(() => {
    return cards.filter(card => {
      const cs = getCardState(card);
      return isDue(cs);
    });
  }, [cards, getCardState]);

  const filteredCards = useMemo(() => {
    if (activeBoxFilter !== null) {
      return cards.filter(card => {
        const cs = getCardState(card);
        return cs.box === activeBoxFilter;
      });
    }
    return cards;
  }, [cards, activeBoxFilter, getCardState]);

  const clampedIndex = filteredCards.length > 0 ? Math.min(index, filteredCards.length - 1) : 0;
  const current = filteredCards[clampedIndex];

  const updateSearch = (updates: Record<string, string | null>) => {
    const sp = new URLSearchParams(search);
    Object.entries(updates).forEach(([key, value]) => {
      if (value === null) sp.delete(key);
      else sp.set(key, value);
    });
    setLocation(`/flashcards?${sp.toString()}`);
  };

  const advanceCard = () => {
    const newIndex = Math.min(clampedIndex + 1, filteredCards.length - 1);
    updateSearch({ index: newIndex.toString(), flipped: null });
  };

  const handleCorrect = () => {
    if (!current) return;
    const key = getCardKey(current);
    setLeitnerState(prev => {
      const prevState = prev.cardStates[key] || { box: 1, lastReviewed: null };
      const newBox = Math.min(prevState.box + 1, 5);
      return {
        cardStates: {
          ...prev.cardStates,
          [key]: { box: newBox, lastReviewed: new Date().toISOString() }
        }
      };
    });
    updateSearch({ flipped: null });
    setTimeout(advanceCard, 150);
  };

  const handleIncorrect = () => {
    if (!current) return;
    const key = getCardKey(current);
    setLeitnerState(prev => ({
      cardStates: {
        ...prev.cardStates,
        [key]: { box: 1, lastReviewed: new Date().toISOString() }
      }
    }));
    updateSearch({ flipped: null });
    setTimeout(advanceCard, 150);
  };

  const handleChannelChange = (newChannel: string) => {
    updateSearch({ channel: newChannel, index: "0", flipped: null });
  };

  const handleNext = () => {
    updateSearch({ flipped: null });
    setTimeout(() => {
      const newIndex = Math.min(clampedIndex + 1, filteredCards.length - 1);
      updateSearch({ index: newIndex.toString(), flipped: null });
    }, 150);
  };

  const handlePrev = () => {
    updateSearch({ flipped: null });
    setTimeout(() => {
      const newIndex = Math.max(clampedIndex - 1, 0);
      updateSearch({ index: newIndex.toString(), flipped: null });
    }, 150);
  };

  const handleReset = () => {
    setLeitnerState({ cardStates: {} });
    setActiveBoxFilter(null);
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
          <AlertCircle className="w-10 h-10 text-[var(--color-text-tertiary)] mb-4" aria-hidden="true" />
          <p className="text-[var(--color-text-secondary)] mb-2">Failed to load flashcards</p>
          <p className="text-sm text-[var(--color-text-tertiary)] mb-6">{error}</p>
           <Button onClick={() => loadFlashcards()} variant="outline" className="border-[var(--color-border-default)] text-[var(--color-text-secondary)] hover:border-[var(--color-brand)] hover:text-[var(--color-brand)]">
             Retry
           </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 md:p-10 max-w-3xl mx-auto w-full">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-[var(--color-text-primary)] mb-1">Flashcards</h1>
          <p className="text-sm text-[var(--color-text-secondary)]">
            {filteredCards.length} cards {activeBoxFilter ? `(Box ${activeBoxFilter})` : ''} {dueCards.length > 0 && `— ${dueCards.length} due`} {index + 1 <= filteredCards.length ? `— card ${index + 1}` : ""}
          </p>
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

      {/* Box Distribution Bar */}
      <div className="mb-6 space-y-3">
        <div className="flex items-center justify-between">
          <button
            onClick={() => setShowBoxBar(!showBoxBar)}
            className="flex items-center gap-2 text-sm font-medium text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]"
          >
            <Filter className="w-4 h-4" />
            Leitner Boxes
          </button>
          <span className="text-xs text-[var(--color-text-tertiary)]">{dueCards.length} due today</span>
        </div>
        {showBoxBar && (
          <div className="space-y-2">
            <div className="flex gap-1 h-6 rounded-full overflow-hidden bg-[var(--color-bg-subtle)]">
              {Object.entries(boxDistribution).map(([box, count]) => {
                const total = cards.length || 1;
                const pct = (count / total) * 100;
                return pct > 0 ? (
                  <button
                    key={box}
                    onClick={() => setActiveBoxFilter(activeBoxFilter === Number(box) ? null : Number(box))}
                    className={`transition-all hover:opacity-80 ${activeBoxFilter === Number(box) ? 'ring-2 ring-[var(--color-brand)] ring-offset-1' : ''}`}
                    style={{ width: `${Math.max(pct, 2)}%`, backgroundColor: BOX_COLORS[Number(box)] }}
                    title={`${BOX_LABELS[Number(box)]}: ${count} cards`}
                    aria-label={`Filter by Box ${box}`}
                  />
                ) : null;
              })}
            </div>
            <div className="flex gap-2 flex-wrap">
              {Object.entries(boxDistribution).map(([box, count]) => {
                const boxNum = Number(box);
                const due = cards.filter(card => {
                  const s = getCardState(card);
                  return s.box === boxNum && isDue(s);
                }).length;
                return (
                  <button
                    key={box}
                    onClick={() => setActiveBoxFilter(activeBoxFilter === boxNum ? null : boxNum)}
                    className={`text-xs px-2 min-h-[44px] rounded-full border transition-colors ${
                      activeBoxFilter === boxNum
                        ? 'border-[var(--color-brand)] bg-[var(--color-brand)]/10 text-[var(--color-brand)]'
                        : 'border-[var(--color-border-default)] text-[var(--color-text-tertiary)] hover:border-[var(--color-text-secondary)]'
                    }`}
                  >
                    <span className="inline-block w-2 h-2 rounded-full mr-1" style={{ backgroundColor: BOX_COLORS[boxNum] }} />
                    Box {box}: {count} {due > 0 && <span className="text-[var(--color-brand)]">({due} due)</span>}
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {!current ? (
        <div className="flex flex-col items-center justify-center h-64 text-center border border-dashed border-[var(--color-border-default)] rounded-2xl">
          <p className="text-[var(--color-text-secondary)] mb-2">No flashcards found</p>
          <p className="text-sm text-[var(--color-text-tertiary)]">Try a different channel filter or box filter</p>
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
                className="absolute inset-0 rounded-2xl border border-[var(--color-border-strong)] bg-[var(--color-bg-elevated)] p-8 md:p-12 flex flex-col items-center justify-center text-center"
                style={{ backfaceVisibility: "hidden" }}
              >
                <div className="flex items-center justify-between w-full mb-4">
                  <div className="text-xs font-mono uppercase tracking-widest text-[var(--color-text-tertiary)]">Question — click to flip</div>
                  {(() => {
                    const cs = getCardState(current);
                    return (
                      <span className="text-xs px-2 py-0.5 rounded-full" style={{ backgroundColor: BOX_COLORS[cs.box] + '20', color: BOX_COLORS[cs.box], border: `1px solid ${BOX_COLORS[cs.box]}40` }}>
                        Box {cs.box}
                      </span>
                    );
                  })()}
                </div>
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

          {/* Correct / Incorrect Buttons */}
          {flipped && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="flex items-center justify-center gap-4 mt-6"
            >
              <Button
                onClick={handleIncorrect}
                variant="outline"
                className="border-red-500/50 text-red-500 hover:bg-red-500/10 gap-2 px-6"
              >
                <X className="w-4 h-4" /> Incorrect
              </Button>
              <Button
                onClick={handleCorrect}
                variant="outline"
                className="border-green-500/50 text-green-500 hover:bg-green-500/10 gap-2 px-6"
              >
                <Check className="w-4 h-4" /> Correct
              </Button>
            </motion.div>
          )}

          <div className="flex items-center justify-between mt-8">
            <Button variant="ghost" onClick={handlePrev} disabled={index === 0} className="text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] gap-2 disabled:opacity-30">
              <ChevronLeft className="w-4 h-4" aria-hidden="true" /> Previous
            </Button>
            <div className="flex gap-1.5">
              {filteredCards.slice(0, Math.min(filteredCards.length, 10)).map((card, i) => {
                const cs = getCardState(card);
                return (
                  <button
                    key={card.id}
                    onClick={() => updateSearch({ index: i.toString(), flipped: null })}
                    className={`w-2 h-2 rounded-full transition-colors ${i === index ? "ring-2 ring-[var(--color-brand)]" : ""}`}
                    style={{ backgroundColor: i === index ? BOX_COLORS[cs.box] : BOX_COLORS[cs.box] + '60' }}
                    aria-label={`Go to card ${i + 1} (Box ${cs.box})`}
                  />
                );
              })}
              {filteredCards.length > 10 && <span className="text-xs text-[var(--color-text-tertiary)] ml-1">+{filteredCards.length - 10}</span>}
            </div>
            <Button variant="ghost" onClick={handleNext} disabled={index >= filteredCards.length - 1} className="text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] gap-2 disabled:opacity-30">
              Next <ChevronRight className="w-4 h-4" aria-hidden="true" />
            </Button>
          </div>
        </>
      )}
    </div>
  );
}
