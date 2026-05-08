import { useEffect, useState } from "react";
import { Link } from "wouter";
import { Map, Award, Clock, ArrowRight } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

interface Milestone {
  title: string;
  questionIds: string[];
}

interface LearningPath {
  id: string;
  title: string;
  description: string;
  difficulty: string;
  estimatedHours: number;
  milestones: Milestone[];
}

interface Certification {
  id: string;
  name: string;
  provider: string;
  description: string;
  questionCount: number;
  difficulty: string;
  tags: string[];
}

export function LearnPage() {
  const [paths, setPaths] = useState<LearningPath[]>([]);
  const [certs, setCerts] = useState<Certification[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    const fetchWithRetry = async (url: string, retries = 2): Promise<unknown> => {
      for (let i = 0; i <= retries; i++) {
        try {
          const r = await fetch(url);
          if (!r.ok) throw new Error(`HTTP ${r.status}`);
          return await r.json();
        } catch (err) {
          if (i === retries) throw err;
          await new Promise(res => setTimeout(res, 500 * (i + 1)));
        }
      }
      throw new Error('All retries failed');
    };

    const base = (import.meta.env.BASE_URL || '').replace(/\/$/, '');
    Promise.all([
      fetchWithRetry(`${base}/data/learning-paths.json`),
      fetchWithRetry(`${base}/data/certifications.json`)
    ])
      .then(([pathsData, certsData]) => {
        if (!cancelled) {
          setPaths(pathsData as LearningPath[]);
          setCerts(certsData as Certification[]);
        }
      })
      .catch(err => {
        if (!cancelled) setError(err.message);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => { cancelled = true; };
  }, []);

  if (loading) {
    return (
      <div className="p-6 md:p-10 max-w-6xl mx-auto w-full">
        <Skeleton className="h-10 w-48 mb-8 bg-[var(--color-bg-elevated)]" />
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-12">
          {[1, 2].map(i => <Skeleton key={i} className="h-48 rounded-xl bg-[var(--color-bg-elevated)]" />)}
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-6 md:p-10 max-w-6xl mx-auto w-full">
        <div className="bg-[var(--color-bg-elevated)] border border-[var(--color-border-default)] rounded-lg p-4 text-[var(--color-text-secondary)]">
          Failed to load data: {error}
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 md:p-10 max-w-6xl mx-auto w-full">
      <div className="mb-12">
        <h1 className="text-3xl font-bold text-[var(--color-text-primary)] mb-2 tracking-tight">Learning Paths</h1>
        <p className="text-[var(--color-text-secondary)] mb-8">Structured curriculums designed to take you from beginner to expert.</p>
        
        {paths.length === 0 ? (
          <div className="text-[var(--color-text-secondary)]">No learning paths available.</div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {paths.map(path => (
              <Link key={path.id} href={`/learn/paths/${path.id}`}>
                <Card className="group bg-[var(--color-bg-elevated)] border-[var(--color-border-default)] hover:border-[var(--color-brand)] transition-colors cursor-pointer h-full">
                  <CardContent className="p-6 flex flex-col h-full">
                    <div className="flex justify-between items-start mb-4">
                      <div className="bg-[var(--color-bg-subtle)] p-3 rounded-lg group-hover:bg-[var(--color-brand-subtle)] transition-colors">
                        <Map className="h-6 w-6 text-[var(--color-text-primary)] group-hover:text-[var(--color-brand)] transition-colors" aria-hidden="true" />
                      </div>
                      <Badge variant="outline" className="border-[var(--color-border-strong)] text-[var(--color-text-secondary)] uppercase tracking-wider text-[10px]">
                        {path.difficulty}
                      </Badge>
                    </div>
                    
                    <h2 className="text-xl font-bold text-[var(--color-text-primary)] mb-2 group-hover:text-[var(--color-brand)] transition-colors">{path.title}</h2>
                    <p className="text-[var(--color-text-secondary)] mb-6 flex-1 line-clamp-2">{path.description}</p>
                    
                    <div className="flex items-center justify-between border-t border-[var(--color-border-default)] pt-4">
                      <div className="flex items-center gap-4 text-sm font-mono text-[var(--color-text-tertiary)]">
                        <div className="flex items-center gap-1.5">
                          <Clock className="h-4 w-4" aria-hidden="true" />
                          {path.estimatedHours}h
                        </div>
                        <div>{path.milestones.length} milestones</div>
                      </div>
                      <ArrowRight className="h-5 w-5 text-[var(--color-text-tertiary)] group-hover:text-[var(--color-brand)] transition-transform group-hover:translate-x-1" aria-hidden="true" />
                    </div>
                  </CardContent>
                </Card>
              </Link>
            ))}
          </div>
        )}
      </div>

      <div>
        <h2 className="text-2xl font-bold text-[var(--color-text-primary)] mb-2 tracking-tight">Certifications</h2>
        <p className="text-[var(--color-text-secondary)] mb-8">Exam simulators for industry standard certifications.</p>
        
        {certs.length === 0 ? (
          <div className="text-[var(--color-text-secondary)]">No certifications available.</div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {certs.map(cert => (
              <Link key={cert.id} href={`/learn/certs/${cert.id}`}>
                <Card className="group bg-[var(--color-bg-elevated)] border-[var(--color-border-default)] hover:border-[var(--color-info-bg)] transition-colors cursor-pointer h-full">
                  <CardContent className="p-6 flex flex-col h-full">
                    <div className="flex items-center gap-3 mb-4">
                      <div className="bg-[var(--color-bg-subtle)] p-2 rounded-md">
                        <Award className="h-5 w-5 text-[var(--color-info-text)]" aria-hidden="true" />
                      </div>
                      <div className="text-sm font-mono font-medium text-[var(--color-text-tertiary)] uppercase tracking-wider">{cert.provider}</div>
                    </div>
                    
                    <h2 className="text-lg font-semibold text-[var(--color-text-primary)] mb-2">{cert.name}</h2>
                    <p className="text-sm text-[var(--color-text-secondary)] mb-6 flex-1 line-clamp-2">{cert.description}</p>
                    
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-mono text-[var(--color-text-tertiary)] bg-[var(--color-bg-subtle)] px-2 py-1 rounded border border-[var(--color-border-default)]">
                        {cert.questionCount} Qs
                      </span>
                      <span className="text-[10px] text-[var(--color-text-secondary)] uppercase tracking-wider">
                        {cert.difficulty}
                      </span>
                    </div>
                  </CardContent>
                </Card>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}