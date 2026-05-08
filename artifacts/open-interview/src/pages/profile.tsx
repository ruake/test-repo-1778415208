import { useRef, useState, useEffect } from "react";
import { useProgressStore } from "../store/progress.store";
import { useUIStore } from "../store/ui.store";
import { Button } from "@/components/ui/button";
import { Award, Zap, TrendingUp, Target, BookOpen, Star, Sun, Moon, CheckCircle, XCircle, Download, Upload, RotateCcw, Smartphone, Layers, Hash, type LucideIcon } from "lucide-react";
import { haptics } from "../lib/haptics";
import { BADGE_DEFS } from "../lib/badges";
import { useInterestedChannels } from "../hooks/use-channel-filter";

const XP_PER_LEVEL = 200;

const BADGE_ICONS: Record<string, LucideIcon> = {
  Star, TrendingUp, BookOpen, Zap, Target,
};

const GOAL_OPTIONS = [5, 10, 15, 20, 25, 30];

interface ChannelMeta {
  id: string;
  name: string;
  description: string;
  icon?: string;
  color?: string;
}

export function ProfilePage() {
  const { xp, level, streak, dailyCount, dailyGoal, badges, certifications, setDailyGoal, resetProgress } = useProgressStore();
  const { theme, setTheme, hapticsEnabled, toggleHaptics } = useUIStore();
  const { interestedChannels, toggleChannel, isEnabled, selectAll } = useInterestedChannels();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [importMsg, setImportMsg] = useState<string | null>(null);
  const [allChannels, setAllChannels] = useState<ChannelMeta[]>([]);

  useEffect(() => {
    const base = (import.meta.env.BASE_URL || '').replace(/\/$/, '');
    fetch(`${base}/data/meta/channels.json`)
      .then(r => r.json())
      .then(data => setAllChannels(Array.isArray(data) ? data : []))
      .catch(() => {});
  }, []);

  const xpInLevel = xp % XP_PER_LEVEL;
  const progressPct = (xpInLevel / XP_PER_LEVEL) * 100;

  const earnedBadgeIds = new Set(badges.map(b => (typeof b === 'string' ? b : b.id)));

  const handleExport = () => {
    try {
      const keys = ['open-interview-progress', 'open-interview-ui'];
      const data: Record<string, unknown> = { exportedAt: new Date().toISOString() };
      for (const key of keys) {
        const raw = localStorage.getItem(key);
        if (raw) data[key] = JSON.parse(raw);
      }
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `open-interview-backup-${new Date().toISOString().split('T')[0]}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch { setImportMsg('Export failed'); }
  };

  const handleImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      try {
        const data = JSON.parse(ev.target?.result as string);
        const keys = ['open-interview-progress', 'open-interview-ui'];
        for (const key of keys) {
          if (data[key]) localStorage.setItem(key, JSON.stringify(data[key]));
        }
        setImportMsg('Imported successfully. Reloading...');
        setTimeout(() => window.location.reload(), 1500);
      } catch { setImportMsg('Invalid file'); }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleReset = () => {
    if (window.confirm('Reset all progress? This cannot be undone.')) {
      resetProgress();
    }
  };

  const handleToggleHaptics = () => {
    toggleHaptics();
    if (hapticsEnabled) haptics.disable(); else haptics.enable();
  };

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

          {/* Haptics */}
          <div className="flex items-center justify-between">
            <div>
              <div className="text-sm font-medium text-[var(--color-text-primary)]">Haptics</div>
              <div className="text-xs text-[var(--color-text-tertiary)] mt-0.5">Vibration feedback during practice</div>
            </div>
            <Button
              variant="outline"
              size="sm"
              className="border-[var(--color-border-strong)] text-[var(--color-text-secondary)] hover:text-[var(--color-brand-hover)] gap-2"
              onClick={handleToggleHaptics}
              style={{ touchAction: 'manipulation' }}
              aria-label="Toggle haptics"
            >
              <Smartphone className="w-4 h-4" aria-hidden="true" />
              {hapticsEnabled ? 'Enabled' : 'Disabled'}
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
                  className="font-mono text-xs px-3 min-h-[44px] rounded-md border transition-colors"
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

          {/* My Channels */}
          <div className="border-t border-[var(--color-border-default)] pt-6">
            <div className="flex items-center justify-between mb-4">
              <div>
                <div className="text-sm font-medium text-[var(--color-text-primary)] flex items-center gap-2">
                  <Layers className="w-4 h-4 text-[var(--color-brand)]" aria-hidden="true" />
                  My Channels
                </div>
                <div className="text-xs text-[var(--color-text-tertiary)] mt-0.5">Select topics you want to study</div>
              </div>
              {interestedChannels && interestedChannels.length > 0 && (
                <button
                  onClick={selectAll}
                  className="text-xs text-[var(--color-brand)] hover:text-[var(--color-brand-hover)] font-medium transition-colors"
                >
                  Enable All
                </button>
              )}
            </div>
            {allChannels.length === 0 ? (
              <div className="text-xs text-[var(--color-text-tertiary)] py-2">Loading channels...</div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 max-h-48 overflow-y-auto pr-1">
                {allChannels.map(ch => (
                  <button
                    key={ch.id}
                    onClick={() => toggleChannel(ch.id)}
                    className={`flex items-center gap-2 px-3 min-h-[44px] rounded-lg border text-xs text-left transition-colors ${
                      isEnabled(ch.id)
                        ? 'bg-[var(--color-brand-subtle)] border-[var(--color-brand)] text-[var(--color-brand)]'
                        : 'bg-[var(--color-bg-subtle)] border-[var(--color-border-default)] text-[var(--color-text-secondary)] hover:border-[var(--color-text-tertiary)]'
                    }`}
                  >
                    <Hash className="w-3 h-3 shrink-0" aria-hidden="true" />
                    <span className="truncate">{ch.name}</span>
                  </button>
                ))}
              </div>
            )}
            {interestedChannels && interestedChannels.length > 0 && (
              <p className="text-xs text-[var(--color-text-tertiary)] mt-2">
                {interestedChannels.length} of {allChannels.length} channels selected
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Data Management */}
      <div className="bg-[var(--color-bg-elevated)] border border-[var(--color-border-default)] rounded-xl p-6 mb-8">
        <h2 className="text-sm font-semibold text-[var(--color-text-primary)] mb-6 uppercase tracking-wider">Data</h2>
        <div className="flex flex-wrap gap-3">
          <Button variant="outline" size="sm" className="gap-2" onClick={handleExport}>
            <Download className="w-4 h-4" aria-hidden="true" />
            Export Data
          </Button>
          <Button variant="outline" size="sm" className="gap-2" onClick={() => fileInputRef.current?.click()}>
            <Upload className="w-4 h-4" aria-hidden="true" />
            Import Data
          </Button>
          <input ref={fileInputRef} type="file" accept=".json" onChange={handleImport} className="hidden" aria-hidden="true" />
          <Button variant="outline" size="sm" className="gap-2 text-[var(--color-error-text)] border-[var(--color-error-text)] hover:bg-[var(--color-error-bg)]" onClick={handleReset}>
            <RotateCcw className="w-4 h-4" aria-hidden="true" />
            Reset All
          </Button>
        </div>
        {importMsg && <p className="text-sm text-[var(--color-text-secondary)] mt-3">{importMsg}</p>}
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
          {BADGE_DEFS.map(({ id, label, icon: iconName, description }) => {
            const Icon = BADGE_ICONS[iconName];
            const earned = earnedBadgeIds.has(id);
            if (!Icon) return null;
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
