import { useParams, useLocation } from "wouter";
import { useGetLearningPath } from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { ArrowLeft, Clock, Map, PlayCircle, CheckCircle2, Circle } from "lucide-react";
import { usePracticeStore } from "../store/practice.store";

export function LearningPathPage() {
  const { id } = useParams();
  const [, setLocation] = useLocation();
  const { startSession } = usePracticeStore();

  const { data: path, isLoading } = useGetLearningPath(id || "");

  if (isLoading) {
    return (
      <div className="p-6 md:p-10 max-w-4xl mx-auto w-full">
        <Skeleton className="h-6 w-24 mb-6 bg-[var(--color-bg-elevated)]" />
        <Skeleton className="h-40 w-full mb-10 rounded-xl bg-[var(--color-bg-elevated)]" />
      </div>
    );
  }

  if (!path) return <div>Path not found</div>;

  const handleStartMilestone = (questionIds: string[]) => {
    startSession('focused', questionIds);
    setLocation('/practice');
  };

  return (
    <div className="p-6 md:p-10 max-w-4xl mx-auto w-full">
      <Button 
        variant="ghost" 
        className="mb-6 -ml-4 text-[var(--color-text-secondary)] hover:text-white"
        onClick={() => setLocation('/learn')}
      >
        <ArrowLeft className="h-4 w-4 mr-2" /> Back to Learn
      </Button>

      <div className="mb-12 border-b border-[var(--color-border-default)] pb-10">
        <div className="flex items-center gap-3 mb-4">
          <div className="bg-[var(--color-brand-subtle)] p-2 rounded-md">
            <Map className="h-6 w-6 text-[var(--color-brand)]" />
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
            <Clock className="h-4 w-4" />
            ~{path.estimatedHours} hours
          </div>
          <div className="uppercase tracking-wider">
            Level: {path.difficulty}
          </div>
        </div>
      </div>

      <div className="relative">
        <div className="absolute left-[23px] top-4 bottom-4 w-px bg-[var(--color-border-strong)]"></div>
        
        <div className="space-y-8">
          {path.milestones?.map((milestone, index) => (
            <div key={index} className="relative flex gap-6 group">
              <div className="relative z-10 flex flex-col items-center mt-1">
                <div className="w-12 h-12 rounded-full bg-[var(--color-bg-elevated)] border-2 border-[var(--color-border-strong)] flex items-center justify-center text-[var(--color-text-tertiary)] group-hover:border-[var(--color-brand)] group-hover:text-[var(--color-brand)] transition-colors">
                  {index + 1}
                </div>
              </div>
              
              <div className="flex-1 bg-[var(--color-bg-elevated)] border border-[var(--color-border-default)] rounded-xl p-6 hover:border-[var(--color-border-strong)] transition-colors">
                <div className="flex justify-between items-start mb-4">
                  <h3 className="text-xl font-semibold text-[var(--color-text-primary)]">{milestone.title}</h3>
                  <span className="text-xs font-mono text-[var(--color-text-tertiary)] bg-[var(--color-bg-subtle)] px-2 py-1 rounded">
                    {milestone.questionIds.length} Qs
                  </span>
                </div>
                
                <Button 
                  onClick={() => handleStartMilestone(milestone.questionIds)}
                  variant="outline"
                  className="w-full justify-center bg-[var(--color-bg-subtle)] border border-[var(--color-border-default)] hover:border-[var(--color-brand)] hover:text-[var(--color-brand)] transition-colors"
                >
                  <PlayCircle className="h-4 w-4 mr-2" /> Start Milestone
                </Button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}