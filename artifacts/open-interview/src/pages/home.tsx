import { useGetDashboardStats } from "@workspace/api-client-react";
import { Link } from "wouter";
import { useProgressStore } from "../store/progress.store";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Play, TrendingUp, Award, Zap } from "lucide-react";

export function HomePage() {
  const { data: stats, isLoading } = useGetDashboardStats();
  const { xp, level, streak, dailyCount, dailyGoal } = useProgressStore();

  return (
    <div className="p-6 md:p-10 max-w-6xl mx-auto w-full">
      <div className="flex flex-col md:flex-row md:items-end justify-between mb-10 gap-6">
        <div>
          <h1 className="text-3xl font-bold text-[var(--color-text-primary)] mb-2 tracking-tight">Welcome back</h1>
          <p className="text-[var(--color-text-secondary)]">Ready to sharpen your skills?</p>
        </div>
        
        <div className="flex gap-4">
          <div className="flex items-center gap-3 bg-[var(--color-bg-elevated)] border border-[var(--color-border-default)] rounded-lg px-4 py-2">
            <div className="bg-[var(--color-brand-subtle)] p-2 rounded-md">
              <Zap className="w-4 h-4 text-[var(--color-brand)]" />
            </div>
            <div>
              <div className="text-xs text-[var(--color-text-tertiary)] font-medium uppercase tracking-wider">Daily Goal</div>
              <div className="font-mono text-sm font-bold text-[var(--color-text-primary)]">{dailyCount}/{dailyGoal}</div>
            </div>
          </div>
          
          <div className="flex items-center gap-3 bg-[var(--color-bg-elevated)] border border-[var(--color-border-default)] rounded-lg px-4 py-2">
            <div className="bg-[rgba(245,158,11,0.1)] p-2 rounded-md">
              <TrendingUp className="w-4 h-4 text-[var(--color-warning-text)]" />
            </div>
            <div>
              <div className="text-xs text-[var(--color-text-tertiary)] font-medium uppercase tracking-wider">Streak</div>
              <div className="font-mono text-sm font-bold text-[var(--color-text-primary)]">{streak} Days</div>
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-10">
        <Card className="col-span-1 md:col-span-2 bg-gradient-to-br from-[var(--color-bg-elevated)] to-[var(--color-bg-subtle)] border-[var(--color-border-strong)] relative overflow-hidden group">
          <div className="absolute inset-0 bg-[var(--color-brand-subtle)] opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none"></div>
          <CardContent className="p-8 flex flex-col h-full justify-center items-start">
            <h2 className="text-2xl font-bold text-[var(--color-text-primary)] mb-3">Due for Review</h2>
            <div className="text-[var(--color-text-secondary)] mb-6 max-w-md">
              {isLoading ? <Skeleton className="h-4 w-48" /> : `You have ${stats?.dueReviewCount || 0} questions ready for spaced repetition.`}
            </div>
            <Link href="/practice" className="inline-flex items-center justify-center gap-2 bg-[var(--color-brand)] hover:bg-[var(--color-brand-hover)] text-white font-medium py-3 px-6 rounded-md shadow-lg shadow-[var(--color-brand-subtle)] transition-all active:scale-95">
              <Play className="w-4 h-4 fill-current" />
              Start Practice Session
            </Link>
          </CardContent>
        </Card>

        <Card className="bg-[var(--color-bg-elevated)] border-[var(--color-border-default)]">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium uppercase tracking-widest text-[var(--color-text-tertiary)] flex items-center gap-2">
              <Award className="w-4 h-4" />
              Current Rank
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-5xl font-bold font-mono text-[var(--color-text-primary)] mb-1">
              Lvl {level}
            </div>
            <div className="text-sm text-[var(--color-text-secondary)] font-mono">
              {xp.toLocaleString()} XP Total
            </div>
            
            <div className="mt-6 w-full bg-[var(--color-bg-base)] rounded-full h-2 overflow-hidden border border-[var(--color-border-default)]">
              <div 
                className="bg-[var(--color-brand)] h-full transition-all duration-1000 ease-out"
                style={{ width: `${(xp % 100)}%` }}
              ></div>
            </div>
            <div className="mt-2 text-xs text-right text-[var(--color-text-tertiary)] font-mono">
              {100 - (xp % 100)} XP to Next Level
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="mb-6 flex justify-between items-center">
        <h3 className="text-lg font-semibold text-[var(--color-text-primary)]">Library Overview</h3>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[1,2,3,4].map(i => <Skeleton key={i} className="h-24 rounded-lg bg-[var(--color-bg-elevated)]" />)}
        </div>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="bg-[var(--color-bg-elevated)] border border-[var(--color-border-default)] rounded-lg p-5">
            <div className="text-[var(--color-text-tertiary)] text-xs uppercase tracking-wider font-medium mb-1">Total Questions</div>
            <div className="text-2xl font-mono font-bold text-[var(--color-text-primary)]">{stats?.totalQuestions || 0}</div>
          </div>
          <div className="bg-[var(--color-bg-elevated)] border border-[var(--color-border-default)] rounded-lg p-5">
            <div className="text-[var(--color-text-tertiary)] text-xs uppercase tracking-wider font-medium mb-1">Channels</div>
            <div className="text-2xl font-mono font-bold text-[var(--color-text-primary)]">{stats?.totalChannels || 0}</div>
          </div>
          <div className="bg-[var(--color-bg-elevated)] border border-[var(--color-border-default)] rounded-lg p-5">
            <div className="text-[var(--color-text-tertiary)] text-xs uppercase tracking-wider font-medium mb-1">Flashcards</div>
            <div className="text-2xl font-mono font-bold text-[var(--color-text-primary)]">{stats?.totalFlashcards || 0}</div>
          </div>
          <div className="bg-[var(--color-bg-elevated)] border border-[var(--color-border-default)] rounded-lg p-5">
            <div className="text-[var(--color-text-tertiary)] text-xs uppercase tracking-wider font-medium mb-1">Blog Posts</div>
            <div className="text-2xl font-mono font-bold text-[var(--color-text-primary)]">{stats?.totalBlogPosts || 0}</div>
          </div>
        </div>
      )}
    </div>
  );
}