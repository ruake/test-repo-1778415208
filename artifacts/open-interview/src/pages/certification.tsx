import { useState, useEffect } from "react";
import { useParams, useLocation } from "wouter";
import { useProgressStore } from "@/store/progress.store";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { ArrowLeft, CheckCircle, XCircle, HelpCircle, Award, History } from "lucide-react";
import { fetchCertifications, fetchCertificationQuestions, type Certification, type CertificationQuestion } from "@/lib/certification-data";

export function CertificationPage() {
  const params = useParams<{ id: string }>();
  const [, setLocation] = useLocation();
  const certId = params.id ?? "";

  const [certs, setCerts] = useState<Certification[]>([]);
  const [questions, setQuestions] = useState<CertificationQuestion[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [current, setCurrent] = useState(0);
  const [selected, setSelected] = useState<number | null>(null);
  const [revealed, setRevealed] = useState(false);
  const [score, setScore] = useState(0);
  const [done, setDone] = useState(false);
  const [showHistory, setShowHistory] = useState(false);

  const saveCertResult = useProgressStore((s: { saveCertResult: (certId: string, passed: boolean, score: number) => void }) => s.saveCertResult);
  const certResult = useProgressStore((s: { certifications: Record<string, { passed: boolean; score: number; attempts: number; date: string }> }) => s.certifications[certId]);

  const cert = certs.find(c => c.id === certId);
  const qs = questions;
  const q = qs[current];

  const resetQuiz = () => {
    setCurrent(0);
    setSelected(null);
    setRevealed(false);
    setScore(0);
    setDone(false);
    setShowHistory(false);
  };

  const handleSelect = (i: number) => {
    if (revealed) return;
    setSelected(i);
    setRevealed(true);
    if (i === q?.correctIndex) setScore(s => s + 1);
  };

  const handleNext = () => {
    if (current + 1 >= qs.length) {
      const pct = Math.round((score / qs.length) * 100);
      const passed = pct >= 70;
      saveCertResult(certId, passed, pct);
      setDone(true);
    } else {
      setCurrent(c => c + 1);
      setSelected(null);
      setRevealed(false);
    }
  };

  useEffect(() => {
    if (!certId) {
      setLoading(false);
      setCerts([]);
      setQuestions([]);
      resetQuiz();
      return;
    }

    let cancelled = false;
    resetQuiz();

    async function loadData() {
      setLoading(true);
      setError(null);
      try {
        const [certData, questionData] = await Promise.all([
          fetchCertifications(),
          fetchCertificationQuestions(certId),
        ]);
        if (cancelled) return;
        setCerts(certData);
        setQuestions(questionData);
      } catch (e) {
        if (cancelled) return;
        setError(e instanceof Error ? e.message : "Failed to load data");
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    loadData();

    return () => { cancelled = true; };
  }, [certId]);

  if (loading) {
    return (
      <div className="p-6 md:p-10 max-w-3xl mx-auto w-full">
        <Skeleton className="h-4 w-24 mb-8 bg-[var(--color-bg-elevated)]" />
        <Skeleton className="h-64 w-full rounded-2xl bg-[var(--color-bg-elevated)]" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-6 md:p-10 max-w-3xl mx-auto w-full text-center">
        <p className="text-[var(--color-error-text)] mb-4">{error}</p>
        <Button variant="ghost" onClick={() => setLocation("/learn")}>Back to Learn</Button>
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

  if (qs.length === 0) {
    return (
      <div className="p-6 md:p-10 max-w-3xl mx-auto w-full text-center">
        <p className="text-[var(--color-text-secondary)] mb-4">No questions available for this certification.</p>
        <Button variant="ghost" onClick={() => setLocation("/learn")}>Back to Learn</Button>
      </div>
    );
  }

  if (done || !q) {
    const pct = qs.length > 0 ? Math.round((score / qs.length) * 100) : 0;
    const passed = pct >= 70;
    return (
      <div className="p-6 md:p-10 max-w-3xl mx-auto w-full flex flex-col items-center justify-center min-h-[60vh] text-center">
        <div className="w-24 h-24 rounded-full flex items-center justify-center mb-6"
          style={{ background: passed ? "var(--color-success-bg)" : "var(--color-error-bg)" }}>
          {passed ? <CheckCircle className="w-12 h-12 text-[var(--color-success-text)]" aria-hidden="true" /> : <XCircle className="w-12 h-12 text-[var(--color-error-text)]" aria-hidden="true" />}
        </div>
        <h1 className="text-3xl font-bold text-[var(--color-text-primary)] mb-2">
          {passed ? "Passed" : "Keep Studying"}
        </h1>
        <p className="text-[var(--color-text-secondary)] mb-2">{cert.name}</p>
        <p className="text-5xl font-mono font-bold mb-4" style={{ color: passed ? "var(--color-success-text)" : "var(--color-error-text)" }}>
          {pct}%
        </p>
        <p className="text-[var(--color-text-tertiary)] mb-8">{score} / {qs.length} correct</p>
        {certResult && certResult.attempts > 1 && (
          <p className="text-xs text-[var(--color-text-tertiary)] mb-4">
            Attempt {certResult.attempts} · Best score: {certResult.score}%
          </p>
        )}
        <div className="flex gap-3">
          <Button onClick={resetQuiz}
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
      <Button variant="ghost" onClick={() => setLocation("/learn")} className="mb-6 text-[var(--color-text-tertiary)] gap-2 -ml-2" aria-label="Back to certifications">
        <ArrowLeft className="w-4 h-4" aria-hidden="true" /> {cert.name}
      </Button>

      {certResult && !showHistory && (
        <div className="bg-[var(--color-bg-elevated)] border border-[var(--color-border-default)] rounded-xl p-4 mb-6 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Award className="w-5 h-5 text-[var(--color-brand)]" aria-hidden="true" />
            <div>
              <p className="text-sm font-medium text-[var(--color-text-primary)]">Previous Result</p>
              <p className="text-xs text-[var(--color-text-tertiary)]">
                {certResult.passed ? "Passed" : "Failed"} · {certResult.score}% · Attempt #{certResult.attempts} · {new Date(certResult.date).toLocaleDateString()}
              </p>
            </div>
          </div>
          <Button variant="ghost" size="sm" onClick={() => setShowHistory(true)} className="text-[var(--color-brand)]">
            <History className="w-4 h-4 mr-1" aria-hidden="true" /> History
          </Button>
        </div>
      )}

      <h1 className="sr-only">{cert.name} Quiz</h1>

      <div className="flex items-center justify-between mb-6">
        <div className="h-1.5 flex-1 bg-[var(--color-bg-subtle)] rounded-full overflow-hidden mr-4">
          <div className="h-full bg-[var(--color-brand)] rounded-full transition-[width] duration-300"
            style={{ width: `${((current + 1) / qs.length) * 100}%` }} />
        </div>
        <span className="text-sm font-mono text-[var(--color-text-tertiary)] shrink-0">{current + 1} / {qs.length}</span>
      </div>

      <div className="bg-[var(--color-bg-elevated)] border border-[var(--color-border-default)] rounded-2xl p-6 md:p-8 mb-6">
        <div className="flex items-start gap-3 mb-6">
          <HelpCircle className="w-5 h-5 text-[var(--color-brand)] mt-0.5 shrink-0" aria-hidden="true" />
          <p className="text-base font-medium text-[var(--color-text-primary)] leading-relaxed">{q.question}</p>
        </div>
        <div className="space-y-3">
          {(q.options || []).map((opt, i) => {
            let cls = "border border-[var(--color-border-default)] bg-[var(--color-bg-subtle)] text-[var(--color-text-secondary)]";
            if (revealed) {
              if (i === q.correctIndex) cls = "border border-[var(--color-success-text)] bg-[var(--color-success-bg)] text-[var(--color-success-text)]";
              else if (i === selected) cls = "border border-[var(--color-error-text)] bg-[var(--color-error-bg)] text-[var(--color-error-text)]";
            } else {
              cls += " hover:border-[var(--color-brand)] hover:bg-[var(--color-brand-subtle)] hover:text-[var(--color-text-primary)] cursor-pointer transition-[border-color,background-color,color]";
            }
            return (
              <button key={i} type="button" onClick={() => handleSelect(i)}
                className={`rounded-xl p-4 flex items-start gap-3 transition-[border-color,background-color,color] ${cls} text-left w-full appearance-none`}>
                <span className="font-mono text-xs mt-0.5 shrink-0 w-5 h-5 rounded border border-current flex items-center justify-center">
                  {String.fromCharCode(65 + i)}
                </span>
                <span className="text-sm leading-relaxed">{opt}</span>
              </button>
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
          { current + 1 >= qs.length ? "See Results" : "Next Question"}
        </Button>
      )}
    </div>
  );
}