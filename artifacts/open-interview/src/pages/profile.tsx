import { useState } from "react";
import { useGetDashboardStats, useGetChannelStats } from "@workspace/api-client-react";
import { useProgressStore } from "../store/progress.store";
import { useUIStore } from "../store/ui.store";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from "recharts";
import { Award, Zap, TrendingUp, Target, BookOpen, Star, Sun, Moon } from "lucide-react";

const XP_PER_LEVEL = 200;

const BADGE_DEFS = [
  { id: "first-answer",  label: "First Answer",    icon: Star,      description: "Answer your first question" },
  { id: "streak-7",      label: "Week Streak",      icon: TrendingUp, description: "7-day practice streak" },
  { id: "100-questions", label: "Century",          icon: BookOpen,  description: "Answer 100 questions" },
  { id: "xp-1000",       label: "XP Milestone",     icon: Zap,       description: "Earn 1000 XP" },
  { id: "daily-goal",    label: "Daily Champion",   icon: Target,    description: "Hit daily goal 5 times" },
];

const GOAL_OPTIONS = [5, 10, 15, 20, 25, 30];

export function ProfilePage() {
  const { xp, level, streak, dailyCount, dailyGoal, badges, setDailyGoal } = useProgressStore();
  const { theme, setTheme } = useUIStore();
  const { data: stats, isLoading: statsLoading } = useGetDashboardStats();
  const { data: channelStats, isLoading: channelLoading } = useGetChannelStats();

  const xpInLevel = xp % XP_PER_LEVEL;
  const progressPct = (xpInLevel / XP_PER_LEVEL) * 100;

  const chartData = (channelStats ?? []).slice(0, 8).map(c => ({
    name: c.channelName.replace(" Engineering", "").slice(0, 14),
    count: c.questionCount,
  }));

  const earnedBadgeIds = new Set(badges.map(b => (typeof b === 'string' ? b : b.id)));

  return (
    <div className="p-6 md:p-10 max-w-4xl mx-auto w-full">
      <h1 className="text-2xl font-bold text-[var(--color-text-primary)] mb-8">Profile</h1>

      {/* XP + Level */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
        {[
          { label: "Level",  value: level,                    icon: Award,       color: "var(--color-brand)" },
          { label: "Total XP", value: xp.toLocaleString(),   icon: Zap,         color: "var(--color-warning-text)" },
          { label: "Streak", value: `${streak}d`,             icon: TrendingUp,  color: "var(--color-success-text)" },
          { label: "Daily",  value: `${dailyCount}/${dailyGoal}`, icon: Target,  color: "var(--color-info-text)" },
        ].map(({ label, value, icon: Icon, color }) => (
          <div key={label} className="bg-[var(--color-bg-elevated)] border border-[var(--color-border-default)] rounded-xl p-5">
            <Icon className="w-5 h-5 mb-3" style={{ color }} />
            <div className="text-2xl font-bold font-mono text-[var(--color-text-primary)]">{value}</div>
            <div className="text-xs text-[var(--color-text-tertiary)] mt-0.5 uppercase tracking-wider">{label}</div>
          </div>
        ))}
      </div>

      {/* Level Progress */}
      <div className="bg-[var(--color-bg-elevated)] border border-[var(--color-border-default)] rounded-xl p-6 mb-8">
        <div className="flex justify-between mb-3">
          <span className="text-sm font-medium text-[var(--color-text-secondary)]">Level {level} Progress</span>
          <span className="text-sm font-mono text-[var(--color-text-tertiary)]">{xpInLevel} / {XP_PER_LEVEL} XP</span>
        </div>
        <div className="h-2 bg-[var(--color-bg-subtle)] rounded-full overflow-hidden">
          <div
            className="h-full rounded-full transition-all duration-700"
            style={{ width: `${progressPct}%`, background: "linear-gradient(90deg, var(--color-brand) 0%, var(--color-brand-accent) 100%)" }}
          />
        </div>
        <p className="text-xs text-[var(--color-text-tertiary)] mt-2">{XP_PER_LEVEL - xpInLevel} XP until level {level + 1}</p>
      </div>

      {/* Settings */}
      <div className="bg-[var(--color-bg-elevated)] border border-[var(--color-border-default)] rounded-xl p-6 mb-8">
        <h2 className="text-sm font-semibold text-[var(--color-text-primary)] mb-6 uppercase tracking-wider">Settings</h2>

        <div className="flex flex-col gap-6">
          {/* Theme Toggle */}
          <div className="flex items-center justify-between">
            <div>
              <div className="text-sm font-medium text-[var(--color-text-primary)]">Appearance</div>
              <div className="text-xs text-[var(--color-text-tertiary)] mt-0.5">Switch between dark and light mode</div>
            </div>
            <Button
              variant="outline"
              size="sm"
              className="border-[var(--color-border-strong)] text-[var(--color-text-secondary)] hover:text-white gap-2"
              onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
              style={{ touchAction: 'manipulation' }}
            >
              {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
              {theme === 'dark' ? 'Light Mode' : 'Dark Mode'}
            </Button>
          </div>

          {/* Daily Goal */}
          <div className="flex items-center justify-between">
            <div>
              <div className="text-sm font-medium text-[var(--color-text-primary)]">Daily Goal</div>
              <div className="text-xs text-[var(--color-text-tertiary)] mt-0.5">Questions to answer each day</div>
            </div>
            <div className="flex gap-2 flex-wrap justify-end">
              {GOAL_OPTIONS.map(n => (
                <button
                  key={n}
                  onClick={() => setDailyGoal(n)}
                  className="font-mono text-xs px-3 py-1.5 rounded-md border transition-colors"
                  style={{
                    background: dailyGoal === n ? 'var(--color-brand-subtle)' : 'var(--color-bg-subtle)',
                    borderColor: dailyGoal === n ? 'var(--color-brand)' : 'var(--color-border-default)',
                    color: dailyGoal === n ? 'var(--color-brand)' : 'var(--color-text-secondary)',
                    touchAction: 'manipulation',
                  }}
                >
                  {n}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Channel Breakdown Chart */}
      <div className="bg-[var(--color-bg-elevated)] border border-[var(--color-border-default)] rounded-xl p-6 mb-8">
        <h2 className="text-sm font-semibold text-[var(--color-text-primary)] mb-6 uppercase tracking-wider">Questions by Channel</h2>
        {channelLoading ? (
          <Skeleton className="h-48 w-full bg-[var(--color-bg-subtle)]" />
        ) : (
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={chartData} margin={{ top: 0, right: 0, left: -20, bottom: 0 }}>
              <XAxis dataKey="name" tick={{ fill: "var(--color-text-tertiary)", fontSize: 11 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fill: "var(--color-text-tertiary)", fontSize: 11 }} axisLine={false} tickLine={false} />
              <Tooltip
                contentStyle={{ background: "var(--color-bg-overlay)", border: "1px solid var(--color-border-strong)", borderRadius: 8, color: "var(--color-text-primary)" }}
                cursor={{ fill: "rgba(124,58,237,0.08)" }}
              />
              <Bar dataKey="count" radius={[4, 4, 0, 0]}>
                {chartData.map((_, i) => (
                  <Cell key={i} fill={i % 2 === 0 ? "var(--color-brand)" : "var(--color-brand-accent)"} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        )}
      </div>

      {/* Badges */}
      <div className="bg-[var(--color-bg-elevated)] border border-[var(--color-border-default)] rounded-xl p-6">
        <h2 className="text-sm font-semibold text-[var(--color-text-primary)] mb-6 uppercase tracking-wider">Badges</h2>
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-4">
          {BADGE_DEFS.map(({ id, label, icon: Icon, description }) => {
            const earned = earnedBadgeIds.has(id);
            return (
              <div
                key={id}
                className={`flex flex-col items-center text-center p-4 rounded-xl border transition-colors ${
                  earned
                    ? "border-[var(--color-brand)] bg-[var(--color-brand-subtle)]"
                    : "border-[var(--color-border-default)] bg-[var(--color-bg-subtle)] opacity-40"
                }`}
              >
                <div className={`w-10 h-10 rounded-full flex items-center justify-center mb-3 ${earned ? "bg-[var(--color-brand)]" : "bg-[var(--color-bg-base)]"}`}>
                  <Icon className="w-5 h-5 text-white" />
                </div>
                <span className="text-xs font-semibold text-[var(--color-text-primary)]">{label}</span>
                <span className="text-xs text-[var(--color-text-tertiary)] mt-1 leading-snug">{description}</span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
