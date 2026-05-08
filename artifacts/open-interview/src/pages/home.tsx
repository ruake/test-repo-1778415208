import { useState, useEffect } from "react";
import { Link } from "wouter";
import { useProgressStore } from "../store/progress.store";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { DailyGoalRing } from "../components/domain/DailyGoalRing";
import { StreakBadge } from "../components/domain/StreakBadge";
import { Filter, Play, Award } from "lucide-react";
import { useInterestedChannels } from "../hooks/use-channel-filter";

interface DashboardStats {
  dueReviewCount: number;
  totalQuestions: number;
  totalChannels: number;
  totalFlashcards: number;
  totalBlogPosts: number;
}

export function HomePage() {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { xp, level, streak, dailyCount, dailyGoal, totalAnswered } = useProgressStore();
  const { interestedChannels } = useInterestedChannels();

  useEffect(() => {
    let cancelled = false;
    const fetchStats = async () => {
      try {
        setIsLoading(true);
        const base = (import.meta.env.BASE_URL || '').replace(/\/$/, '');

        const [questionsRes, channelsRes, flashcardsRes, blogRes] = await Promise.all([
          fetch(`${base}/data/questions/all.json`),
          fetch(`${base}/data/meta/channels.json`),
          fetch(`${base}/data/flashcards/all.json`),
          fetch(`${base}/data/blog-posts.json`),
        ]);

        if (cancelled) return;
        const questions = questionsRes.ok ? await questionsRes.json() : [];
        const channels = channelsRes.ok ? await channelsRes.json() : [];
        const flashcards = flashcardsRes.ok ? await flashcardsRes.json() : [];
        const blogPosts = blogRes.ok ? await blogRes.json() : [];

        if (cancelled) return;

        const interested = useProgressStore.getState().interestedChannels;

        const filteredQuestions = interested && interested.length > 0
          ? (Array.isArray(questions) ? questions.filter((q: { channel: string }) => interested.includes(q.channel)) : [])
          : (Array.isArray(questions) ? questions : []);

        const filteredChannels = interested && interested.length > 0
          ? (Array.isArray(channels) ? channels.filter((c: { id: string }) => interested.includes(c.id)) : [])
          : (Array.isArray(channels) ? channels : []);

        const filteredBlog = interested && interested.length > 0
          ? (Array.isArray(blogPosts) ? blogPosts.filter((p: { channel?: string }) => p.channel ? interested.includes(p.channel) : true) : [])
          : (Array.isArray(blogPosts) ? blogPosts : []);

        const dueCards = useProgressStore.getState().getSRSQueue();

        setStats({
          dueReviewCount: dueCards.length,
          totalQuestions: filteredQuestions.length,
          totalChannels: filteredChannels.length,
          totalFlashcards: Array.isArray(flashcards) ? flashcards.length : 0,
          totalBlogPosts: filteredBlog.length,
        });
      } catch {
        if (!cancelled) setError("Failed to load dashboard stats");
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    };
    fetchStats();
    return () => { cancelled = true; };
  }, []);

  const xpIntoLevel = xp % 200;
  const xpToNext = 200 - xpIntoLevel;

  return (
    <div data-testid="home-page" className="p-6 md:p-10 max-w-6xl mx-auto w-full">
      <div className="flex flex-col md:flex-row md:items-center justify-between mb-10 gap-6">
        <div>
          <h1 data-testid="home-heading" className="text-3xl font-bold text-[var(--color-text-primary)] mb-2 tracking-tight">
            {totalAnswered > 0 ? 'Welcome back' : 'Welcome to Open Interview'}
          </h1>
          <p className="text-[var(--color-text-secondary)]">
            {totalAnswered > 0 ? 'Ready to sharpen your skills?' : 'Start practicing to unlock your potential'}
          </p>
        </div>

        <div className="flex gap-4 items-center">
          <div className="flex flex-col items-center gap-1">
            <DailyGoalRing current={dailyCount} goal={dailyGoal} size={80} />
            <span className="text-xs text-[var(--color-text-tertiary)] font-medium uppercase tracking-wider">Daily Goal</span>
          </div>
          <div className="flex flex-col items-center gap-2">
            <StreakBadge streak={streak} size="lg" />
            <span className="text-xs text-[var(--color-text-tertiary)] font-medium uppercase tracking-wider text-center">Current Streak</span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-10">
        <Card className="col-span-1 md:col-span-2 bg-gradient-to-br from-[var(--color-bg-elevated)] to-[var(--color-bg-subtle)] border-[var(--color-border-strong)] relative overflow-hidden group">
          <div className="absolute inset-0 bg-[var(--color-brand-subtle)] opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none"></div>
          <CardContent className="p-8 flex flex-col h-full justify-center items-start">
            <h2 className="text-2xl font-bold text-[var(--color-text-primary)] mb-3">Due for Review</h2>
            <div className="text-[var(--color-text-secondary)] mb-6 max-w-md">
              {isLoading
                ? <Skeleton className="h-4 w-48" />
                : error
                  ? <span className="text-red-500">{error}</span>
                  : stats?.dueReviewCount === 0
                    ? "No questions due for review. Great job!"
                    : `You have ${stats?.dueReviewCount} questions ready for spaced repetition.`}
            </div>
            <Link href="/practice" className="inline-flex items-center justify-center gap-2 bg-[var(--color-brand)] hover:bg-[var(--color-brand-hover)] text-white font-medium py-3 px-6 rounded-md shadow-lg shadow-[var(--color-brand-subtle)] transition-colors active:scale-95">
              <Play className="w-4 h-4 fill-current" aria-hidden="true" />
              Start Practice Session
            </Link>
          </CardContent>
        </Card>

        <Card className="bg-[var(--color-bg-elevated)] border-[var(--color-border-default)]">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium uppercase tracking-widest text-[var(--color-text-tertiary)] flex items-center gap-2">
              <Award className="w-4 h-4" aria-hidden="true" />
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
                className="bg-[var(--color-brand)] h-full transition-[width] duration-1000 ease-out"
                style={{ width: `${(xpIntoLevel / 200) * 100}%` }}
              ></div>
            </div>
            <div className="mt-2 text-xs text-right text-[var(--color-text-tertiary)] font-mono">
              {xpToNext} XP to Level {level + 1}
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="mb-6 flex justify-between items-center">
        <h2 className="text-lg font-semibold text-[var(--color-text-primary)]">Library Overview</h2>
        {interestedChannels && interestedChannels.length > 0 && (
          <Link href="/profile" className="flex items-center gap-1.5 text-xs text-[var(--color-brand)] hover:text-[var(--color-brand-hover)] transition-colors">
            <Filter className="w-3 h-3" aria-hidden="true" />
            {interestedChannels.length} channels
          </Link>
        )}
      </div>

      {isLoading ? (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[1,2,3,4].map(i => <Skeleton key={i} className="h-24 rounded-lg bg-[var(--color-bg-elevated)]" />)}
        </div>
      ) : error ? (
        <div className="text-center py-8 text-red-500">Failed to load library overview</div>
      ) : !stats ? (
        <div className="text-center py-8 text-[var(--color-text-tertiary)]">No data available</div>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <Link href="/practice" className="block bg-[var(--color-bg-elevated)] border border-[var(--color-border-default)] rounded-lg p-5 hover:border-[var(--color-brand)] transition-colors">
            <div className="text-[var(--color-text-tertiary)] text-xs uppercase tracking-wider font-medium mb-1">Total Questions</div>
            <div className="text-2xl font-mono font-bold text-[var(--color-text-primary)]">{stats.totalQuestions}</div>
          </Link>
          <Link href="/channels" className="block bg-[var(--color-bg-elevated)] border border-[var(--color-border-default)] rounded-lg p-5 hover:border-[var(--color-brand)] transition-colors">
            <div className="text-[var(--color-text-tertiary)] text-xs uppercase tracking-wider font-medium mb-1">Channels</div>
            <div className="text-2xl font-mono font-bold text-[var(--color-text-primary)]">{stats.totalChannels}</div>
          </Link>
          <Link href="/flashcards" className="block bg-[var(--color-bg-elevated)] border border-[var(--color-border-default)] rounded-lg p-5 hover:border-[var(--color-brand)] transition-colors">
            <div className="text-[var(--color-text-tertiary)] text-xs uppercase tracking-wider font-medium mb-1">Flashcards</div>
            <div className="text-2xl font-mono font-bold text-[var(--color-text-primary)]">{stats.totalFlashcards}</div>
          </Link>
          <Link href="/blog" className="block bg-[var(--color-bg-elevated)] border border-[var(--color-border-default)] rounded-lg p-5 hover:border-[var(--color-brand)] transition-colors">
            <div className="text-[var(--color-text-tertiary)] text-xs uppercase tracking-wider font-medium mb-1">Blog Posts</div>
            <div className="text-2xl font-mono font-bold text-[var(--color-text-primary)]">{stats.totalBlogPosts}</div>
          </Link>
        </div>
      )}
    </div>
  );
}
