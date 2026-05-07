import { useState, useEffect, useCallback } from "react";
import { useProgressStore } from "../store/progress.store";
import { Skeleton } from "@/components/ui/skeleton";
import { Link } from "wouter";
import { Bookmark, BookmarkCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DIFFICULTY_COLORS } from "../lib/constants";
import { ValidatedQuestion, validateQuestions } from "../lib/data-validator";

export interface Question extends ValidatedQuestion {}

function useQuestionFetcher(url: string) {
  const [data, setData] = useState<Question[] | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchData = useCallback(() => {
    setIsLoading(true);
    setError(null);
    fetch(url)
      .then((res) => {
        if (!res.ok) throw new Error(`Failed to fetch ${url}`);
        return res.json();
      })
      .then((json) => {
        setData(validateQuestions(json));
        setIsLoading(false);
      })
      .catch((err) => {
        setError(err instanceof Error ? err.message : 'Failed to load data');
        setIsLoading(false);
      });
  }, [url]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  return { data, isLoading, error, retry: fetchData };
}

export function BookmarksPage() {
  const { bookmarks, toggleBookmark } = useProgressStore();
  const { data: allQuestions, isLoading, error, retry } = useQuestionFetcher(`${import.meta.env.BASE_URL || ''}/data/questions/all.json`);

  const bookmarkedQuestions = allQuestions?.filter(q => bookmarks.includes(q.id)) ?? [];

  if (isLoading) {
    return (
      <div className="p-6 md:p-10 max-w-4xl mx-auto w-full">
        <Skeleton className="h-8 w-40 mb-8 bg-[var(--color-bg-elevated)]" />
        <div className="space-y-3">
          {[1, 2, 3].map(i => <Skeleton key={i} className="h-24 w-full rounded-xl bg-[var(--color-bg-elevated)]" />)}
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-6 md:p-10 max-w-4xl mx-auto w-full">
        <div className="text-center py-12">
          <p className="text-[var(--color-text-secondary)] mb-2">Unable to load bookmarks</p>
          <p className="text-sm text-[var(--color-text-tertiary)] mb-4">{error}</p>
          <Button onClick={retry} variant="outline">Retry</Button>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 md:p-10 max-w-4xl mx-auto w-full">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-[var(--color-text-primary)] mb-1">Bookmarks</h1>
        <p className="text-sm text-[var(--color-text-secondary)]">{bookmarkedQuestions.length} saved questions</p>
      </div>

      {bookmarkedQuestions.length === 0 ? (
        <div className="flex flex-col items-center justify-center h-64 text-center border border-dashed border-[var(--color-border-default)] rounded-2xl">
          <Bookmark className="w-10 h-10 text-[var(--color-text-tertiary)] mb-4" aria-hidden="true" />
          <p className="text-[var(--color-text-secondary)]">No bookmarks yet</p>
          <p className="text-sm text-[var(--color-text-tertiary)] mt-1">Press B during practice to save a question</p>
        </div>
      ) : (
        <div className="space-y-3">
          {bookmarkedQuestions.map(q => (
            <div key={q.id} className="group bg-[var(--color-bg-elevated)] border border-[var(--color-border-default)] rounded-xl p-5 hover:border-[var(--color-border-strong)] transition-[border-color,background-color]">
              <div className="flex items-start gap-4">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-3 mb-2 flex-wrap">
                    <span className={`text-xs font-medium px-2 py-0.5 rounded-full capitalize ${DIFFICULTY_COLORS[q.difficulty] ?? ""}`}>{q.difficulty}</span>
                    <span className="text-xs text-[var(--color-text-tertiary)] capitalize">{q.channel}</span>
                  </div>
                  <Link href={`/practice/${q.id}`}>
                    <p className="text-sm font-medium text-[var(--color-text-primary)] cursor-pointer hover:text-[var(--color-brand)] transition-colors leading-relaxed">
                      {q.question}
                    </p>
                  </Link>
                  {q.tldr && (
                    <p className="text-xs text-[var(--color-text-tertiary)] mt-2 leading-relaxed">{q.tldr}</p>
                  )}
                  <div className="flex gap-1.5 mt-3 flex-wrap">
                    {q.tags?.slice(0, 4).map(t => (
                      <span key={t} className="text-xs px-2 py-0.5 rounded-full bg-[var(--color-bg-subtle)] text-[var(--color-text-tertiary)]">{t}</span>
                    ))}
                  </div>
                </div>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => toggleBookmark(q.id)}
                  className="shrink-0 text-[var(--color-brand)] hover:text-[var(--color-error-text)] hover:bg-[var(--color-error-bg)] transition-colors"
                  title="Remove bookmark"
                  aria-label="Remove bookmark"
                >
                  <BookmarkCheck className="w-5 h-5" />
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}