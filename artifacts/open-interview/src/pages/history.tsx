import { useProgressStore } from "../store/progress.store";
import { useListQuestions } from "@workspace/api-client-react";
import { Skeleton } from "@/components/ui/skeleton";
import { Link } from "wouter";
import { ClockIcon } from "lucide-react";

const ratingColors: Record<string, string> = {
  again: "text-[var(--color-recall-again)] bg-[var(--color-error-bg)]",
  hard: "text-[var(--color-recall-hard)] bg-[var(--color-warning-bg)]",
  good: "text-[var(--color-recall-good)] bg-[var(--color-info-bg)]",
  easy: "text-[var(--color-recall-easy)] bg-[var(--color-success-bg)]",
};

export function HistoryPage() {
  const { srsCards } = useProgressStore();
  const { data: questionsData, isLoading } = useListQuestions({ limit: 100 });

  const questions = questionsData?.items ?? [];
  const answeredIds = Object.keys(srsCards);
  const history = answeredIds
    .map(id => {
      const q = questions.find(q => q.id === id);
      const card = srsCards[id];
      return (q && card) ? { ...q, lastReview: card.lastReview, dueDate: card.dueDate, interval: card.interval } : null;
    })
    .filter(Boolean)
    .sort((a, b) => (b!.lastReview ?? "").localeCompare(a!.lastReview ?? ""));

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
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-[var(--color-text-primary)] mb-1">History</h1>
        <p className="text-sm text-[var(--color-text-secondary)]">{history.length} questions reviewed</p>
      </div>

      {history.length === 0 ? (
        <div className="flex flex-col items-center justify-center h-64 text-center border border-dashed border-[var(--color-border-default)] rounded-2xl">
          <ClockIcon className="w-10 h-10 text-[var(--color-text-tertiary)] mb-4" />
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
                  <span className={`text-xs font-medium px-2.5 py-1 rounded-full capitalize ${ratingColors[item.difficulty] ?? "text-[var(--color-text-tertiary)] bg-[var(--color-bg-subtle)]"}`}>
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
