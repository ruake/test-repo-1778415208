import { useState } from "react";
import { useParams, useLocation } from "wouter";
import { useListCertifications, useGetCertificationQuestions } from "@workspace/api-client-react";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { ArrowLeft, CheckCircle, XCircle, HelpCircle } from "lucide-react";

export function CertificationPage() {
  const params = useParams<{ id: string }>();
  const [, setLocation] = useLocation();
  const certId = params.id ?? "";

  const { data: certs, isLoading: certsLoading } = useListCertifications();
  const { data: questions, isLoading: qLoading } = useGetCertificationQuestions(certId, { limit: 50 });

  const [current, setCurrent] = useState(0);
  const [selected, setSelected] = useState<number | null>(null);
  const [revealed, setRevealed] = useState(false);
  const [score, setScore] = useState(0);
  const [done, setDone] = useState(false);

  const cert = certs?.find(c => c.id === certId);
  const qs = questions ?? [];
  const q = qs[current];

  const handleSelect = (i: number) => {
    if (revealed) return;
    setSelected(i);
    setRevealed(true);
    if (i === q?.correctIndex) setScore(s => s + 1);
  };

  const handleNext = () => {
    if (current + 1 >= qs.length) {
      setDone(true);
    } else {
      setCurrent(c => c + 1);
      setSelected(null);
      setRevealed(false);
    }
  };

  if (certsLoading || qLoading) {
    return (
      <div className="p-6 md:p-10 max-w-3xl mx-auto w-full">
        <Skeleton className="h-4 w-24 mb-8 bg-[var(--color-bg-elevated)]" />
        <Skeleton className="h-64 w-full rounded-2xl bg-[var(--color-bg-elevated)]" />
      </div>
    );
  }

  if (!cert) {
    return (
      <div className="p-6 md:p-10 max-w-3xl mx-auto w-full text-center">
        <p className="text-[var(--color-error-text)] mb-4">Certification not found</p>
        <Button variant="ghost" onClick={() => setLocation("/learn")}>Back to Learn</Button>
      </div>
    );
  }

  if (done || qs.length === 0 || !q) {
    const pct = qs.length > 0 ? Math.round((score / qs.length) * 100) : 0;
    return (
      <div className="p-6 md:p-10 max-w-3xl mx-auto w-full flex flex-col items-center justify-center min-h-[60vh] text-center">
        <div className="w-24 h-24 rounded-full flex items-center justify-center mb-6"
          style={{ background: pct >= 70 ? "var(--color-success-bg)" : "var(--color-error-bg)" }}>
          {pct >= 70 ? <CheckCircle className="w-12 h-12 text-[var(--color-success-text)]" /> : <XCircle className="w-12 h-12 text-[var(--color-error-text)]" />}
        </div>
        <h2 className="text-3xl font-bold text-[var(--color-text-primary)] mb-2">
          {pct >= 70 ? "Passed" : "Keep Studying"}
        </h2>
        <p className="text-[var(--color-text-secondary)] mb-2">{cert.name}</p>
        <p className="text-5xl font-mono font-bold mb-4" style={{ color: pct >= 70 ? "var(--color-success-text)" : "var(--color-error-text)" }}>
          {pct}%
        </p>
        <p className="text-[var(--color-text-tertiary)] mb-8">{score} / {qs.length} correct</p>
        <div className="flex gap-3">
          <Button onClick={() => { setCurrent(0); setSelected(null); setRevealed(false); setScore(0); setDone(false); }}
            className="bg-[var(--color-brand)] hover:bg-[var(--color-brand-hover)] text-white px-6">
            Retry
          </Button>
          <Button variant="ghost" onClick={() => setLocation("/learn")} className="text-[var(--color-text-secondary)]">
            Back to Learn
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 md:p-10 max-w-3xl mx-auto w-full">
      <Button variant="ghost" onClick={() => setLocation("/learn")} className="mb-6 text-[var(--color-text-tertiary)] gap-2 -ml-2">
        <ArrowLeft className="w-4 h-4" /> {cert.name}
      </Button>

      <div className="flex items-center justify-between mb-6">
        <div className="h-1.5 flex-1 bg-[var(--color-bg-subtle)] rounded-full overflow-hidden mr-4">
          <div className="h-full bg-[var(--color-brand)] rounded-full transition-all duration-300"
            style={{ width: `${((current + 1) / qs.length) * 100}%` }} />
        </div>
        <span className="text-sm font-mono text-[var(--color-text-tertiary)] shrink-0">{current + 1} / {qs.length}</span>
      </div>

      <div className="bg-[var(--color-bg-elevated)] border border-[var(--color-border-default)] rounded-2xl p-6 md:p-8 mb-6">
        <div className="flex items-start gap-3 mb-6">
          <HelpCircle className="w-5 h-5 text-[var(--color-brand)] mt-0.5 shrink-0" />
          <p className="text-base font-medium text-[var(--color-text-primary)] leading-relaxed">{q.question}</p>
        </div>
        <div className="space-y-3">
          {q.options?.map((opt, i) => {
            let cls = "border border-[var(--color-border-default)] bg-[var(--color-bg-subtle)] text-[var(--color-text-secondary)]";
            if (revealed) {
              if (i === q.correctIndex) cls = "border border-[var(--color-success-text)] bg-[var(--color-success-bg)] text-[var(--color-success-text)]";
              else if (i === selected) cls = "border border-[var(--color-error-text)] bg-[var(--color-error-bg)] text-[var(--color-error-text)]";
            } else if (!revealed) {
              cls = "border border-[var(--color-border-default)] bg-[var(--color-bg-subtle)] text-[var(--color-text-secondary)] hover:border-[var(--color-brand)] hover:bg-[var(--color-brand-subtle)] hover:text-[var(--color-text-primary)] cursor-pointer transition-all";
            }
            return (
              <div key={i} onClick={() => handleSelect(i)}
                className={`rounded-xl p-4 flex items-start gap-3 transition-all ${cls}`}>
                <span className="font-mono text-xs mt-0.5 shrink-0 w-5 h-5 rounded border border-current flex items-center justify-center">
                  {String.fromCharCode(65 + i)}
                </span>
                <span className="text-sm leading-relaxed">{opt}</span>
              </div>
            );
          })}
        </div>
      </div>

      {revealed && (
        <div className="bg-[var(--color-bg-elevated)] border border-[var(--color-border-default)] rounded-xl p-5 mb-6 animate-in fade-in slide-in-from-bottom-2 duration-300">
          <p className="text-xs uppercase tracking-wider text-[var(--color-text-tertiary)] mb-2">Explanation</p>
          <p className="text-sm text-[var(--color-text-secondary)] leading-relaxed">{q.explanation}</p>
          {q.domain && <p className="text-xs text-[var(--color-text-tertiary)] mt-2">Domain: {q.domain}</p>}
        </div>
      )}

      {revealed && (
        <Button onClick={handleNext} className="w-full bg-[var(--color-brand)] hover:bg-[var(--color-brand-hover)] text-white py-6">
          {current + 1 >= qs.length ? "See Results" : "Next Question"}
        </Button>
      )}
    </div>
  );
}
