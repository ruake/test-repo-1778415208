import { useProgressStore } from "../store/progress.store";
import { useUIStore } from "../store/ui.store";
import { Button } from "@/components/ui/button";
import { Award, Zap, TrendingUp, Target, BookOpen, Star, Sun, Moon, CheckCircle, XCircle } from "lucide-react";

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
  const { xp, level, streak, dailyCount, dailyGoal, badges, certifications, setDailyGoal } = useProgressStore();
  const { theme, setTheme } = useUIStore();

  const xpInLevel = xp % XP_PER_LEVEL;
  const progressPct = (xpInLevel / XP_PER_LEVEL) * 100;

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
            <Icon className="w-5 h-5 mb-3" style={{ color }} aria-hidden="true" />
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
        <div className="h-2 bg-[var(--color-bg-subtle)] rounded-full overflow-hidden" role="progressbar" aria-valuenow={xpInLevel} aria-valuemin={0} aria-valuemax={XP_PER_LEVEL} aria-label={`Level ${level} progress`}>
          <div
            className="h-full rounded-full transition-[width] duration-700"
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
              className="border-[var(--color-border-strong)] text-[var(--color-text-secondary)] hover:text-[var(--color-brand-hover)] gap-2"
              onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
              style={{ touchAction: 'manipulation' }}
              aria-label="Toggle theme"
            >
              {theme === 'dark' ? <Sun className="w-4 h-4" aria-hidden="true" /> : <Moon className="w-4 h-4" aria-hidden="true" />}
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

      {/* Certifications */}
      <div className="bg-[var(--color-bg-elevated)] border border-[var(--color-border-default)] rounded-xl p-6 mb-8">
        <h2 className="text-sm font-semibold text-[var(--color-text-primary)] mb-6 uppercase tracking-wider">Certifications</h2>
        {Object.keys(certifications).length === 0 ? (
          <p className="text-sm text-[var(--color-text-tertiary)] text-center py-4">No certifications earned yet</p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
            {Object.entries(certifications).map(([certId, result]) => (
              <div
                key={certId}
                className={`flex flex-col items-center text-center p-4 rounded-xl border transition-colors ${
                  result.passed
                    ? "border-[var(--color-success-text)] bg-[var(--color-success-bg)]"
                    : "border-[var(--color-border-default)] bg-[var(--color-bg-subtle)]"
                }`}
              >
                <div className={`w-10 h-10 rounded-full flex items-center justify-center mb-3 ${result.passed ? "bg-[var(--color-success-text)]" : "bg-[var(--color-bg-base)]"}`}>
                  {result.passed ? <CheckCircle className="w-5 h-5 text-white" aria-hidden="true" /> : <XCircle className="w-5 h-5 text-[var(--color-text-tertiary)]" aria-hidden="true" />}
                </div>
                <span className="text-xs font-semibold text-[var(--color-text-primary)]">{certId}</span>
                <span className="text-xs font-mono font-bold mt-1" style={{ color: result.passed ? "var(--color-success-text)" : "var(--color-error-text)" }}>
                  {result.score}%
                </span>
                <span className="text-xs text-[var(--color-text-tertiary)] mt-1">
                  Attempt #{result.attempts} · {new Date(result.date).toLocaleDateString()}
                </span>
              </div>
            ))}
          </div>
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
                  <Icon className="w-5 h-5 text-white" aria-hidden="true" />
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
