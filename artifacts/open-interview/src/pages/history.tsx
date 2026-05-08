import { useState, useEffect } from "react";
import { useProgressStore } from "../store/progress.store";
import { Skeleton } from "@/components/ui/skeleton";
import { Link } from "wouter";
import { ClockIcon, Trash2 } from "lucide-react";
import { DIFFICULTY_COLORS } from "../lib/constants";
import { clearHistory, getAnswerHistory } from "../lib/indexeddb";
import { ValidatedQuestion, validateQuestions } from "../lib/data-validator";
import { useFetchJson } from "../hooks/use-fetch-json";

interface HistoryItem {
  id: string;
  question: string;
  channel: string;
  difficulty: "easy" | "medium" | "hard" | "expert";
  lastReview: string;
  dueDate: string;
  interval: number;
  answerCount: number;
}

export function HistoryPage() {
  const { srsCards, resetProgress } = useProgressStore();
  const fetchBase = (import.meta.env.BASE_URL || '').replace(/\/$/, '');
  const { data: allQuestions, isLoading: loadingQuestions, error: fetchError, retry } = useFetchJson<ValidatedQuestion>({
    url: `${fetchBase}/data/questions/all.json`,
    validate: validateQuestions,
  });
  const [answerCounts, setAnswerCounts] = useState<Record<string, number>>({});
  const [isClearing, setIsClearing] = useState(false);

  useEffect(() => {
    getAnswerHistory().then(entries => {
      const counts: Record<string, number> = {};
      for (const e of entries) {
        counts[e.questionId] = (counts[e.questionId] || 0) + 1;
      }
      setAnswerCounts(counts);
    });
  }, []);

  const answeredIds = Object.keys(srsCards);

  const history: HistoryItem[] = answeredIds
    .map(id => {
      const card = srsCards[id];
      if (!card) return null;
      const q = allQuestions?.find(q => q.id === id);
      if (!q) return null;
      return {
        id,
        question: q.question,
        channel: q.channel,
        difficulty: q.difficulty,
        lastReview: card.lastReview,
        dueDate: card.dueDate,
        interval: card.interval,
        answerCount: answerCounts[id] || 0,
      };
    })
    .filter((item): item is HistoryItem => item !== null)
    .sort((a, b) => b.lastReview.localeCompare(a.lastReview));

  const handleClearHistory = async () => {
    if (!window.confirm("Clear all answer history? This cannot be undone.")) return;
    setIsClearing(true);
    try {
      await clearHistory();
      resetProgress();
      setAnswerCounts({});
    } finally {
      setIsClearing(false);
    }
  };

  if (loadingQuestions) {
    return (
      <div className="p-6 md:p-10 max-w-4xl mx-auto w-full">
        <Skeleton className="h-8 w-32 mb-8 bg-[var(--color-bg-elevated)]" />
        <div className="space-y-3">
          {[1, 2, 3].map(i => <Skeleton key={i} className="h-16 w-full rounded-xl bg-[var(--color-bg-elevated)]" />)}
        </div>
      </div>
    );
  }

  if (fetchError) {
    return (
      <div className="p-6 md:p-10 max-w-4xl mx-auto w-full">
        <div className="text-center py-12">
          <p className="text-red-400 mb-4">Failed to load questions: {fetchError}</p>
          <button onClick={retry} className="text-sm text-[var(--color-text-secondary)] hover:text-white underline">Retry</button>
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
            disabled={isClearing}
            className="flex items-center gap-1.5 text-xs text-[var(--color-text-tertiary)] hover:text-red-400 transition-colors px-3 min-h-[44px] rounded-md hover:bg-[var(--color-bg-subtle)] disabled:opacity-50"
            aria-label="Clear all history"
          >
            <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
            {isClearing ? 'Clearing...' : 'Clear History'}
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
          {history.map(item => (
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
                  {item.answerCount > 0 && (
                    <span className="text-xs text-[var(--color-text-tertiary)] tabular-nums">{item.answerCount}x</span>
                  )}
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
