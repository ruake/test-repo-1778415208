import { useParams, useLocation } from "wouter";
import { useEffect, useState, useCallback, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { ArrowLeft, Clock, Map, PlayCircle, CheckCircle2, RotateCcw } from "lucide-react";
import { usePracticeStore } from "../store/practice.store";
import { useProgressStore } from "../store/progress.store";

interface Milestone {
  title: string;
  questionIds: string[];
}

interface LearningPath {
  id: string;
  title: string;
  description: string;
  estimatedHours: number;
  difficulty: string;
  milestones: Milestone[];
}

async function fetchWithRetry(url: string, retries = 3, signal?: AbortSignal): Promise<Response> {
  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      const res = await fetch(url, { signal });
      if (res.ok) return res;

      if (res.status >= 400 && res.status < 500 && res.status !== 429) {
        throw new Error(`Request failed: ${res.status}`);
      }

      if (attempt === retries) {
        throw new Error(`Request failed: ${res.status}`);
      }
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') throw err;
      if (attempt === retries) throw err;
    }

    await new Promise(r => setTimeout(r, 500 * Math.pow(2, attempt)));
  }
  throw new Error('Failed after retries');
}

export function LearningPathPage() {
  const { id } = useParams();
  const [, setLocation] = useLocation();
  const { startSession } = usePracticeStore();
  const srsCards = useProgressStore((s) => s.srsCards);

  const [path, setPath] = useState<LearningPath | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const abortRef = useRef<AbortController | null>(null);

  const fetchPath = useCallback(async () => {
    if (!id) {
      setIsLoading(false);
      setError('No learning path ID provided');
      return;
    }

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setIsLoading(true);
    setError(null);
    try {
      const base = (import.meta.env.BASE_URL || '').replace(/\/$/, '');
      const url = `${base}/data/learning-paths.json`;
      const res = await fetchWithRetry(url, 3, controller.signal);
      const data: LearningPath[] = await res.json();
      if (controller.signal.aborted) return;
      const found = data.find(p => p.id === id);
      if (!found) {
        setError('Learning path not found');
        setPath(null);
      } else {
        setPath(found);
      }
    } catch (e) {
      if (e instanceof DOMException && e.name === 'AbortError') return;
      setError(e instanceof Error ? e.message : 'An error occurred');
    } finally {
      if (!controller.signal.aborted) {
        setIsLoading(false);
      }
    }
  }, [id]);

  useEffect(() => {
    fetchPath();
    return () => {
      abortRef.current?.abort();
    };
  }, [fetchPath]);

  if (isLoading) {
    return (
      <div className="p-6 md:p-10 max-w-4xl mx-auto w-full">
        <Skeleton className="h-6 w-24 mb-6 bg-[var(--color-bg-elevated)]" />
        <Skeleton className="h-40 w-full mb-10 rounded-xl bg-[var(--color-bg-elevated)]" />
      </div>
    );
  }

  if (error || !path) {
    return (
      <div className="p-6 md:p-10 max-w-4xl mx-auto w-full">
        <Button
          variant="ghost"
          className="mb-6 -ml-4 text-[var(--color-text-secondary)] hover:text-white"
          onClick={() => setLocation('/learn')}
          aria-label="Back to learning paths"
        >
          <ArrowLeft className="h-4 w-4 mr-2" aria-hidden="true" /> Back to Learn
        </Button>
        <div className="bg-[var(--color-bg-elevated)] border border-[var(--color-border-default)] rounded-lg p-6 text-[var(--color-text-secondary)]">
          <p className="mb-4">{error || 'Learning path not found'}</p>
          {error && (
            <Button onClick={fetchPath} variant="outline" size="sm">
              <RotateCcw className="h-4 w-4 mr-2" /> Retry
            </Button>
          )}
        </div>
      </div>
    );
  }

  const handleStartMilestone = (questionIds: string[]) => {
    startSession('focused', questionIds);
    setLocation('/practice');
  };

  const getMilestoneProgress = (questionIds: string[] = []) => {
    const total = questionIds.length;
    const completed = total > 0 ? questionIds.filter(id => srsCards[id]?.dueDate).length : 0;
    return { completed, total };
  };

  return (
    <div className="p-6 md:p-10 max-w-4xl mx-auto w-full">
      <Button
        variant="ghost"
        className="mb-6 -ml-4 text-[var(--color-text-secondary)] hover:text-white"
        onClick={() => setLocation('/learn')}
        aria-label="Back to learning paths"
      >
        <ArrowLeft className="h-4 w-4 mr-2" aria-hidden="true" /> Back to Learn
      </Button>

      <div className="mb-12 border-b border-[var(--color-border-default)] pb-10">
        <div className="flex items-center gap-3 mb-4">
          <div className="bg-[var(--color-brand-subtle)] p-2 rounded-md">
            <Map className="h-6 w-6 text-[var(--color-brand)]" aria-hidden="true" />
          </div>
          <span className="text-xs font-mono font-medium text-[var(--color-text-tertiary)] uppercase tracking-wider border border-[var(--color-border-default)] px-2 py-1 rounded">
            Learning Path
          </span>
        </div>

        <h1 className="text-4xl font-bold text-[var(--color-text-primary)] mb-4 tracking-tight">{path.title}</h1>
        <p className="text-xl text-[var(--color-text-secondary)] mb-6 max-w-3xl leading-relaxed">
          {path.description}
        </p>

        <div className="flex items-center gap-6 text-sm text-[var(--color-text-tertiary)] font-mono">
          <div className="flex items-center gap-2">
            <Clock className="h-4 w-4" aria-hidden="true" />
            ~{path.estimatedHours} hours
          </div>
          <div className="uppercase tracking-wider">
            Level: {path.difficulty}
          </div>
        </div>
      </div>

      <div className="relative">
        {path.milestones.length > 0 && (
          <div className="absolute left-[23px] top-4 bottom-4 w-px bg-[var(--color-border-strong)]"></div>
        )}

        {path.milestones.length === 0 ? (
          <div className="text-center py-16 text-[var(--color-text-tertiary)]">
            <Map className="h-12 w-12 mx-auto mb-4 opacity-40" aria-hidden="true" />
            <p className="text-lg">No milestones defined for this path yet.</p>
          </div>
        ) : (
          <div className="space-y-8">
            {path.milestones.map((milestone, index) => {
              const progress = getMilestoneProgress(milestone.questionIds);
              const isComplete = progress.total > 0 && progress.completed === progress.total;

              return (
                <div key={index} className="relative flex gap-6 group">
                  <div className="relative z-10 flex flex-col items-center mt-1">
                    <div className={`w-12 h-12 rounded-full bg-[var(--color-bg-elevated)] border-2 flex items-center justify-center text-[var(--color-text-tertiary)] group-hover:border-[var(--color-brand)] group-hover:text-[var(--color-brand)] transition-colors ${isComplete ? 'border-green-500 text-green-500' : 'border-[var(--color-border-strong)]'}`}>
                      {isComplete ? <CheckCircle2 className="h-6 w-6" /> : index + 1}
                    </div>
                  </div>

                  <div className="flex-1 bg-[var(--color-bg-elevated)] border border-[var(--color-border-default)] rounded-xl p-6 hover:border-[var(--color-border-strong)] transition-colors">
                    <div className="flex justify-between items-start mb-4">
                      <h2 className="text-xl font-semibold text-[var(--color-text-primary)]">{milestone.title}</h2>
                      <span className="text-xs font-mono text-[var(--color-text-tertiary)] bg-[var(--color-bg-subtle)] px-2 py-1 rounded">
                        {progress.completed}/{progress.total} Qs
                      </span>
                    </div>

                    {progress.total > 0 && (
                      <div className="w-full bg-[var(--color-bg-subtle)] rounded-full h-2 mb-4">
                        <div
                          className="bg-[var(--color-brand)] h-2 rounded-full transition-all"
                          style={{ width: `${(progress.completed / progress.total) * 100}%` }}
                        />
                      </div>
                    )}

                    <Button
                      onClick={() => handleStartMilestone(milestone.questionIds || [])}
                      variant="outline"
                      className="w-full justify-center bg-[var(--color-bg-subtle)] border border-[var(--color-border-default)] hover:border-[var(--color-brand)] hover:text-[var(--color-brand)] transition-colors"
                    >
                      <PlayCircle className="h-4 w-4 mr-2" aria-hidden="true" />
                      {isComplete ? 'Review Milestone' : 'Start Milestone'}
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}