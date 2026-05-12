import { useProgressStore } from "@/store/progress.store";
import { ProgressBackup } from "@/components/domain/settings/ProgressBackup";

const GOAL_OPTIONS = [5, 10, 15, 20, 25, 30];

export function SettingsPage() {
  const { dailyGoal, setDailyGoal } = useProgressStore();

  return (
    <div className="p-6 md:p-10 max-w-2xl mx-auto w-full">
      <h1 className="text-2xl font-bold text-[var(--color-text-primary)] mb-8">Settings</h1>

      <div className="bg-[var(--color-bg-elevated)] border border-[var(--color-border-default)] rounded-xl p-6 mb-6">
        <h2 className="text-sm font-semibold text-[var(--color-text-primary)] mb-6 uppercase tracking-wider">Daily Goal</h2>
        <div className="flex items-center justify-between">
          <div>
            <div className="text-sm font-medium text-[var(--color-text-primary)]">Questions per day</div>
            <div className="text-xs text-[var(--color-text-tertiary)] mt-0.5">How many questions to answer each day</div>
          </div>
          <div className="flex gap-2 flex-wrap justify-end">
            {GOAL_OPTIONS.map((n) => (
              <button
                key={n}
                onClick={() => setDailyGoal(n)}
                className="font-mono text-xs px-3 min-h-[44px] rounded-md border transition-colors"
                style={{
                  background: dailyGoal === n ? "var(--color-brand-subtle)" : "var(--color-bg-subtle)",
                  borderColor: dailyGoal === n ? "var(--color-brand)" : "var(--color-border-default)",
                  color: dailyGoal === n ? "var(--color-brand)" : "var(--color-text-secondary)",
                  touchAction: "manipulation",
                }}
              >
                {n}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="bg-[var(--color-bg-elevated)] border border-[var(--color-border-default)] rounded-xl p-6">
        <h2 className="text-sm font-semibold text-[var(--color-text-primary)] mb-4 uppercase tracking-wider">Progress Backup</h2>
        <p className="text-xs text-[var(--color-text-tertiary)] mb-4">Export your progress to a file or restore from a previous backup.</p>
        <ProgressBackup />
      </div>
    </div>
  );
}
