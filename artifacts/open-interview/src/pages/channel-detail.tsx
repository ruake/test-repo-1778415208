import { useState, useEffect, useMemo } from "react";
import { useParams, useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { Hash, Play, ArrowLeft, Filter } from "lucide-react";
import { usePracticeStore } from "../store/practice.store";
import { useProgressStore } from "../store/progress.store";
import { DIFFICULTY_COLORS } from "../lib/constants";

interface Channel {
  id: string;
  name: string;
  description: string;
  questionCount: number;
  tags?: string[];
}

interface Question {
  id: string;
  question: string;
  answer: string;
  channel: string;
  difficulty: "easy" | "medium" | "hard" | "expert";
  tags: string[];
}

export function ChannelDetailPage() {
  const { id } = useParams();
  const [, setLocation] = useLocation();
  const { startSession } = usePracticeStore();
  const fetchBase = (import.meta.env.BASE_URL || '').replace(/\/$/, '');
  
  const [difficultyFilter, setDifficultyFilter] = useState<"easy" | "medium" | "hard" | "expert" | null>(null);
  const [channel, setChannel] = useState<Channel | null>(null);
  const [allQuestions, setAllQuestions] = useState<Question[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  useEffect(() => {
    if (!id) return;

    let cancelled = false;
    setIsLoading(true);
    setError(null);

    Promise.all([
       fetch(`${fetchBase}/data/meta/channels.json`).then((r) => {
         if (!r.ok) throw new Error('Failed to fetch channels');
         return r.json();
       }),
       fetch(`${fetchBase}/data/questions/all.json`).then((r) => {
         if (!r.ok) throw new Error('Failed to fetch questions');
         return r.json();
       }),
    ])
      .then(([channelsData, questionsData]) => {
        if (cancelled) return;
        const channelList = Array.isArray(channelsData) ? channelsData : [];
        const foundChannel = channelList.find((c: Channel) => c.id === id) || null;
        setChannel(foundChannel);

        const filtered = Array.isArray(questionsData)
          ? questionsData.filter((q: Question) => q.channel === id)
          : [];
        setAllQuestions(filtered);
        setIsLoading(false);
      })
      .catch((err) => {
        if (!cancelled) setError(err);
        if (!cancelled) setIsLoading(false);
      });
    return () => { cancelled = true; };
  }, [id, fetchBase]);

  const questions = difficultyFilter
    ? allQuestions.filter(q => q.difficulty === difficultyFilter)
    : allQuestions;

  const srsCards = useProgressStore((s) => s.srsCards);

  const channelQuestionIds = useMemo(() => new Set(allQuestions.map(q => q.id)), [allQuestions]);
  const channelCards = useMemo(
    () => Object.values(srsCards).filter(c => channelQuestionIds.has(c.questionId)),
    [srsCards, channelQuestionIds]
  );

  const answeredCount = channelCards.length;
  const progressPct = allQuestions.length > 0 ? Math.round((answeredCount / allQuestions.length) * 100) : 0;

  const today = new Date().toISOString().slice(0, 10);
  const dueCount = channelCards.filter(c => c.dueDate <= today).length;

  const masteredIds = useMemo(
    () => new Set(channelCards.filter(c => c.repetitions >= 3 || c.interval >= 21).map(c => c.questionId)),
    [channelCards]
  );

  const handleStartPractice = () => {
    if (questions.length > 0) {
      startSession('focused', questions.map(q => q.id));
      setLocation('/practice');
    }
  };

  if (isLoading) {
    return (
      <div className="p-6 md:p-10 max-w-5xl mx-auto w-full">
        <Skeleton className="h-8 w-24 mb-6 bg-[var(--color-bg-elevated)]" />
        <Skeleton className="h-32 w-full mb-8 rounded-xl bg-[var(--color-bg-elevated)]" />
        <div className="space-y-4">
          {[1,2,3].map(i => <Skeleton key={i} className="h-20 w-full rounded-lg bg-[var(--color-bg-elevated)]" />)}
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-6 md:p-10 max-w-5xl mx-auto w-full">
        <Button
          variant="ghost"
          className="mb-6 -ml-4 text-[var(--color-text-secondary)] hover:text-white"
          onClick={() => setLocation('/channels')}
          aria-label="Back to channels"
        >
        <ArrowLeft className="h-4 w-4 mr-2" aria-hidden="true" /> Back to Channels
        </Button>
        <div className="text-center py-12">
          <p className="text-[var(--color-text-secondary)] mb-4">Unable to load channel data.</p>
          <p className="text-sm text-[var(--color-text-tertiary)]">The API server may be unavailable.</p>
        </div>
      </div>
    );
  }

  if (!channel) return <div>Channel not found</div>;

  return (
    <div className="p-6 md:p-10 max-w-5xl mx-auto w-full">
      <Button
        variant="ghost"
        className="mb-6 -ml-4 text-[var(--color-text-secondary)] hover:text-white"
        onClick={() => setLocation('/channels')}
        aria-label="Back to channels"
      >
        <ArrowLeft className="h-4 w-4 mr-2" /> Back to Channels
      </Button>

      <div className="bg-[var(--color-bg-elevated)] border border-[var(--color-border-default)] rounded-xl p-8 mb-8 relative overflow-hidden">
        <div className="absolute top-0 right-0 p-8 opacity-10 pointer-events-none">
          <Hash className="h-32 w-32 text-[var(--color-brand)]" aria-hidden="true" />
        </div>
        
        <div className="relative z-10">
          <div className="flex items-center gap-3 mb-4">
            <div className="bg-[var(--color-brand-subtle)] p-2 rounded-md">
              <Hash className="h-6 w-6 text-[var(--color-brand)]" aria-hidden="true" />
            </div>
            <h1 className="text-3xl font-bold text-[var(--color-text-primary)] tracking-tight">{channel.name}</h1>
          </div>
          
          <p className="text-[var(--color-text-secondary)] max-w-2xl mb-8 text-lg">
            {channel.description}
          </p>
          
           <div className="flex flex-wrap items-center gap-4">
             <Button
               onClick={handleStartPractice}
               disabled={questions.length === 0}
               className="bg-[var(--color-brand)] hover:bg-[var(--color-brand-hover)] text-white font-medium"
             >
               <Play className="h-4 w-4 mr-2 fill-current" aria-hidden="true" />
               Practice Channel
             </Button>

             <div className="flex items-center gap-2 text-sm text-[var(--color-text-tertiary)] font-mono bg-[var(--color-bg-subtle)] px-3 py-1.5 rounded-md">
               {allQuestions.length} Total Questions
             </div>

             {dueCount > 0 && (
               <div className="flex items-center gap-2 text-sm text-amber-400 font-mono bg-amber-500/10 px-3 py-1.5 rounded-md">
                 {dueCount} Due for Review
               </div>
             )}
           </div>

           <div className="mt-6 space-y-1">
             <div className="flex items-center justify-between text-xs text-[var(--color-text-tertiary)]">
               <span>Progress</span>
               <span>{answeredCount}/{allQuestions.length} answered ({progressPct}%)</span>
             </div>
             <Progress value={progressPct} className="h-2" />
           </div>
        </div>
      </div>

      <div className="flex items-center justify-between mb-6">
        <h2 className="text-xl font-semibold text-[var(--color-text-primary)]">Questions Map</h2>
        
        <div className="flex items-center gap-2">
          <Filter className="h-4 w-4 text-[var(--color-text-tertiary)]" aria-hidden="true" />
          <div className="flex gap-2">
            {['all', 'easy', 'medium', 'hard', 'expert'].map(diff => (
              <button
                key={diff}
                onClick={() => setDifficultyFilter((diff === 'all' ? null : diff) as typeof difficultyFilter)}
                className={`text-xs uppercase tracking-wider font-semibold px-3 min-h-[44px] rounded-full transition-colors ${
                  (difficultyFilter === diff || (diff === 'all' && !difficultyFilter))
                    ? 'bg-[var(--color-bg-subtle)] text-[var(--color-text-primary)] border border-[var(--color-border-strong)]'
                    : 'text-[var(--color-text-tertiary)] hover:text-[var(--color-text-secondary)] border border-transparent'
                }`}
              >
                {diff}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="space-y-3">
        {questions.length === 0 ? (
          <div className="text-center py-12 text-[var(--color-text-tertiary)] border border-dashed border-[var(--color-border-default)] rounded-xl">
            No questions found for this filter.
          </div>
        ) : (
          questions.map((q, i) => (
            <button
              key={q.id}
              type="button"
              onClick={() => setLocation(`/practice/${q.id}`)}
              className="flex items-center gap-4 bg-[var(--color-bg-elevated)] border border-[var(--color-border-default)] hover:border-[var(--color-border-strong)] p-4 rounded-lg cursor-pointer transition-colors group text-left w-full appearance-none"
            >
              <div className="text-sm font-mono text-[var(--color-text-tertiary)] w-8 text-right shrink-0">
                {(i + 1).toString().padStart(2, '0')}
              </div>
              <div className="flex-1 font-medium text-[var(--color-text-secondary)] group-hover:text-[var(--color-text-primary)] transition-colors truncate">
                {q.question}
              </div>
               {masteredIds.has(q.id) && (
                 <Badge variant="outline" className="text-emerald-400 border-emerald-500/40 uppercase text-[10px] tracking-wider rounded-sm">
                   Mastered
                 </Badge>
               )}
               <Badge variant="outline" className={`${DIFFICULTY_COLORS[q.difficulty]} uppercase text-[10px] tracking-wider rounded-sm`}>
                {q.difficulty}
              </Badge>
            </button>
          ))
        )}
      </div>
    </div>
  );
}