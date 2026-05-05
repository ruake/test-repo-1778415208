import { useState, useEffect } from "react";
import { useLocation, useParams } from "wouter";
import { useGetDueQuestions, useListQuestions, useGetQuestion } from "@workspace/api-client-react";
import { getGetDueQuestionsQueryKey, getListQuestionsQueryKey, getGetQuestionQueryKey } from "@workspace/api-client-react";
import { usePracticeStore } from "../store/practice.store";
import { QuestionCard } from "../components/domain/QuestionCard";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { CheckCircle2, Play, Focus } from "lucide-react";

export function PracticePage() {
  const [, setLocation] = useLocation();
  const params = useParams();
  const deepLinkId = params?.id;
  
  const { mode, queue, currentIndex, startSession, endSession, nextQuestion } = usePracticeStore();
  
  const { data: dueQuestions, isLoading: loadingDue } = useGetDueQuestions({ limit: 20 }, { query: { enabled: !mode && !deepLinkId, queryKey: getGetDueQuestionsQueryKey({ limit: 20 }) } });
  const { data: allQuestions, isLoading: loadingAll } = useListQuestions({ limit: 20 }, { query: { enabled: !mode && !deepLinkId, queryKey: getListQuestionsQueryKey({ limit: 20 }) } });
  const { data: deepLinkQ, isLoading: loadingDeepLink } = useGetQuestion(deepLinkId || "", { query: { enabled: !!deepLinkId, queryKey: getGetQuestionQueryKey(deepLinkId || "") } });

  const currentQId = mode ? queue[currentIndex] : null;
  const { data: currentQuestionData, isLoading: loadingQ } = useGetQuestion(currentQId || "", { query: { enabled: !!currentQId, queryKey: getGetQuestionQueryKey(currentQId || "") } });

  useEffect(() => {
    if (deepLinkId && deepLinkQ && !mode) {
      startSession('focused', [deepLinkQ.id]);
    }
  }, [deepLinkId, deepLinkQ, mode, startSession]);

  const handleStartQuick = () => {
    if (dueQuestions && dueQuestions.length > 0) {
      startSession('quick', dueQuestions.map(q => q.id));
    } else if (allQuestions && allQuestions.items.length > 0) {
      startSession('quick', allQuestions.items.map(q => q.id));
    }
  };

  const handleEnd = () => {
    endSession();
    if (deepLinkId) setLocation('/practice');
  };

  if (loadingDue || loadingAll || loadingDeepLink) {
    return (
      <div className="flex h-full items-center justify-center">
        <Skeleton className="w-[800px] h-[500px] rounded-xl bg-[var(--color-bg-elevated)]" />
      </div>
    );
  }

  if (!mode) {
    return (
      <div className="p-6 md:p-10 max-w-4xl mx-auto w-full h-full flex flex-col justify-center">
        <h1 className="text-3xl font-bold text-[var(--color-text-primary)] mb-8 text-center">Practice Setup</h1>
        
        <div className="grid md:grid-cols-2 gap-6">
          <div className="bg-[var(--color-bg-elevated)] border border-[var(--color-border-default)] rounded-xl p-8 hover:border-[var(--color-brand)] transition-colors cursor-pointer group" onClick={handleStartQuick}>
            <div className="bg-[var(--color-brand-subtle)] w-12 h-12 rounded-lg flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
              <Play className="w-6 h-6 text-[var(--color-brand)]" />
            </div>
            <h3 className="text-xl font-semibold text-[var(--color-text-primary)] mb-2">Quick Review</h3>
            <p className="text-[var(--color-text-secondary)] mb-6 h-12">
              Review your due SRS cards. If none are due, practice random questions.
            </p>
            <Button className="w-full bg-[var(--color-bg-subtle)] text-[var(--color-text-primary)] hover:bg-[var(--color-brand)] hover:text-white transition-colors">
              Start Session ({dueQuestions?.length || 0} due)
            </Button>
          </div>

          <div className="bg-[var(--color-bg-elevated)] border border-[var(--color-border-default)] rounded-xl p-8 hover:border-[var(--color-info-bg)] hover:border-[var(--color-info-text)] transition-colors cursor-pointer group" onClick={() => setLocation('/channels')}>
            <div className="bg-[var(--color-info-bg)] w-12 h-12 rounded-lg flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
              <Focus className="w-6 h-6 text-[var(--color-info-text)]" />
            </div>
            <h3 className="text-xl font-semibold text-[var(--color-text-primary)] mb-2">Focused Practice</h3>
            <p className="text-[var(--color-text-secondary)] mb-6 h-12">
              Select specific channels, topics, or difficulty levels to focus your study.
            </p>
            <Button className="w-full bg-[var(--color-bg-subtle)] text-[var(--color-text-primary)] hover:bg-[var(--color-info-text)] hover:text-white transition-colors" onClick={(e) => { e.stopPropagation(); setLocation('/channels'); }}>
              Browse Channels
            </Button>
          </div>
        </div>
      </div>
    );
  }

  if (currentIndex >= queue.length) {
    return (
      <div className="flex flex-col h-full items-center justify-center p-6 text-center animate-in fade-in zoom-in duration-500">
        <div className="w-24 h-24 bg-[var(--color-success-bg)] rounded-full flex items-center justify-center mb-6 shadow-[0_0_40px_var(--color-success-bg)]">
          <CheckCircle2 className="w-12 h-12 text-[var(--color-success-text)]" />
        </div>
        <h2 className="text-3xl font-bold text-[var(--color-text-primary)] mb-4 tracking-tight">Session Complete</h2>
        <p className="text-[var(--color-text-secondary)] mb-8 max-w-md">
          You've reviewed {queue.length} questions. Your spaced repetition intervals have been updated.
        </p>
        <Button onClick={handleEnd} className="bg-[var(--color-bg-elevated)] border border-[var(--color-border-strong)] text-[var(--color-text-primary)] hover:bg-[var(--color-bg-subtle)] px-8 py-6 rounded-lg text-lg">
          Return to Dashboard
        </Button>
      </div>
    );
  }

  if (loadingQ || !currentQuestionData) {
     return (
      <div className="flex h-full items-center justify-center p-6">
        <Skeleton className="w-full max-w-5xl h-[60vh] rounded-xl bg-[var(--color-bg-elevated)]" />
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full p-4 md:p-8">
      <div className="w-full max-w-5xl mx-auto flex justify-between items-center mb-6">
        <div className="flex items-center gap-2">
            <span className="text-xs font-mono font-medium text-[var(--color-text-tertiary)] bg-[var(--color-bg-elevated)] px-2 py-1 rounded border border-[var(--color-border-default)] uppercase tracking-wider">
                {mode}
            </span>
            <span className="text-sm font-mono text-[var(--color-text-secondary)]">
                {currentIndex + 1} / {queue.length}
            </span>
        </div>
        <Button variant="ghost" size="sm" onClick={handleEnd} className="text-[var(--color-text-tertiary)] hover:text-white">
          End Session
        </Button>
      </div>

      <div className="flex-1 flex items-center justify-center">
        <QuestionCard 
          id={currentQuestionData.id}
          question={currentQuestionData.question}
          answer={currentQuestionData.answer}
          difficulty={currentQuestionData.difficulty}
          channel={currentQuestionData.channel}
          tags={currentQuestionData.tags}
          onNext={nextQuestion}
        />
      </div>
    </div>
  );
}