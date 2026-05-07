import { useState, useEffect } from "react";
import { useProgressStore } from "../store/progress.store";
import { Skeleton } from "@/components/ui/skeleton";
import { Link } from "wouter";
import { ClockIcon, Trash2 } from "lucide-react";
import { DIFFICULTY_COLORS } from "../lib/constants";
import { clearHistory } from "../lib/indexeddb";
import { ReviewCard } from "../lib/sm2";

interface QuestionMeta {
  id: string;
  question: string;
  channel: string;
  difficulty: string;
}

const QUESTION_CACHE_KEY = 'open-interview-question-cache';

function getQuestionCache(): Record<string, QuestionMeta> {
  try {
    const cached = localStorage.getItem(QUESTION_CACHE_KEY);
    return cached ? JSON.parse(cached) : {};
  } catch {
    return {};
  }
}

function setQuestionCache(questions: QuestionMeta[]): void {
  const cache = getQuestionCache();
  for (const q of questions) {
    cache[q.id] = q;
  }
  localStorage.setItem(QUESTION_CACHE_KEY, JSON.stringify(cache));
}

export function HistoryPage() {
  const { srsCards, resetProgress } = useProgressStore();
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const timer = setTimeout(() => setIsLoading(false), 300);
    return () => clearTimeout(timer);
  }, []);

  const handleClearHistory = async () => {
    if (!window.confirm("Clear all answer history? This cannot be undone.")) return;
    await clearHistory();
    resetProgress();
    localStorage.removeItem(QUESTION_CACHE_KEY);
  };

  const answeredIds = Object.keys(srsCards);
  const questionCache = getQuestionCache();
  const history: (QuestionMeta & ReviewCard)[] = answeredIds
    .map(id => {
      const meta = questionCache[id];
      const card = srsCards[id];
      if (!meta || !card) return null;
      return { ...meta, lastReview: card.lastReview, dueDate: card.dueDate, interval: card.interval } as QuestionMeta & ReviewCard;
    })
    .filter((item): item is QuestionMeta & ReviewCard => item !== null)
    .sort((a, b) => b.lastReview.localeCompare(a.lastReview));

  useEffect(() => {
    if (history.length > 0) {
      setQuestionCache(history.map(h => ({
        id: h.id,
        question: h.question,
        channel: h.channel,
        difficulty: h.difficulty,
      })));
    }
  }, []);

  if (isLoading) {
    return (
      <div className="p-6 md:p-10 max-w-4xl mx-auto w-full">
        <Skeleton className="h-8 w-32 mb-8 bg-[var(--color-bg-elevated)]" />
        <div className="space-y-3">
          {[1, 2, 3].map(i => <Skeleton key={i} className="h-16 w-full rounded-xl bg-[var(--color-bg-elevated)]" />)}
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 md:p-10 max-w-4xl mx-auto w-full">
      <div className="mb-8 flex items-end justify-between">
        <div>
          <h1 className="text-2xl font-bold text-[var(--color-text-primary)] mb-1">History</h1>
          <p className="text-sm text-[var(--color-text-secondary)]">{history.length} questions reviewed</p>
        </div>
        {history.length > 0 && (
          <button
            onClick={handleClearHistory}
            className="flex items-center gap-1.5 text-xs text-[var(--color-text-tertiary)] hover:text-red-400 transition-colors px-3 py-1.5 rounded-md hover:bg-[var(--color-bg-subtle)]"
            aria-label="Clear all history"
          >
            <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
            Clear History
          </button>
        )}
      </div>

      {history.length === 0 ? (
        <div className="flex flex-col items-center justify-center h-64 text-center border border-dashed border-[var(--color-border-default)] rounded-2xl">
          <ClockIcon className="w-10 h-10 text-[var(--color-text-tertiary)] mb-4" aria-hidden="true" />
          <p className="text-[var(--color-text-secondary)]">No history yet</p>
          <p className="text-sm text-[var(--color-text-tertiary)] mt-1">Start practicing to build your history</p>
        </div>
      ) : (
        <div className="space-y-2">
          {history.map(item => item && (
            <Link href={`/practice/${item.id}`} key={item.id}>
              <div className="group flex items-start sm:items-center gap-4 bg-[var(--color-bg-elevated)] border border-[var(--color-border-default)] rounded-xl p-4 hover:border-[var(--color-border-strong)] transition-colors cursor-pointer">
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-[var(--color-text-primary)] truncate group-hover:text-white transition-colors">
                    {item.question}
                  </p>
                  <div className="flex items-center gap-3 mt-1">
                    <span className="text-xs text-[var(--color-text-tertiary)] capitalize">{item.channel}</span>
                    <span className="text-xs text-[var(--color-text-tertiary)]">Reviewed: {item.lastReview}</span>
                    <span className="text-xs text-[var(--color-text-tertiary)]">Due: {item.dueDate}</span>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span className={`text-xs font-medium px-2.5 py-1 rounded-full capitalize ${DIFFICULTY_COLORS[item.difficulty] ?? "text-[var(--color-text-tertiary)] bg-[var(--color-bg-subtle)]"}`}>
                    {item.difficulty}
                  </span>
                  <span className="text-xs text-[var(--color-text-tertiary)] font-mono">{item.interval}d</span>
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
