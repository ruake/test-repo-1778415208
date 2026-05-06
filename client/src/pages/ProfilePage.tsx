import { useProgressStore } from '../store/progress.store'
import { useUIStore } from '../store/ui.store'
import { DailyGoalRing } from '../components/domain/gamification/DailyGoalRing'
import { StreakBadge } from '../components/domain/gamification/StreakBadge'

export function ProfilePage() {
  const { xp, level, streak, dailyGoal, dailyCount, badges, setDailyGoal } = useProgressStore()
  const { theme, setTheme } = useUIStore()

  return (
    <div>
      <h1 style={{ color: 'var(--text-primary)', fontSize: 24, fontWeight: 700, marginBottom: 24 }}>Profile</h1>

      <div style={{ display: 'flex', gap: 24, alignItems: 'center', marginBottom: 32, flexWrap: 'wrap' }}>
        <DailyGoalRing current={dailyCount} goal={dailyGoal} size={100} />
        <div>
          <div style={{ color: 'var(--text-primary)', fontSize: 20, fontWeight: 700 }}>Level {level}</div>
          <div style={{ color: 'var(--text-secondary)', fontSize: 14 }}>{xp} XP total</div>
          <div style={{ marginTop: 8 }}><StreakBadge streak={streak} /></div>
        </div>
      </div>

      <section style={{ marginBottom: 32 }}>
        <h2 style={{ color: 'var(--text-primary)', fontSize: 16, fontWeight: 600, marginBottom: 16 }}>Settings</h2>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <label style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <span style={{ color: 'var(--text-primary)', fontSize: 14, minWidth: 120 }}>Theme</span>
            <select
              value={theme}
              onChange={e => setTheme(e.target.value as 'dark' | 'light')}
              style={{ background: 'var(--bg-elevated)', border: '1px solid var(--border)', color: 'var(--text-primary)', borderRadius: 6, padding: '6px 10px' }}
            >
              <option value="dark">Dark</option>
              <option value="light">Light</option>
            </select>
          </label>
          <label style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <span style={{ color: 'var(--text-primary)', fontSize: 14, minWidth: 120 }}>Daily Goal</span>
            <input
              type="number" min={1} max={100} value={dailyGoal}
              onChange={e => setDailyGoal(parseInt(e.target.value, 10))}
              style={{ background: 'var(--bg-elevated)', border: '1px solid var(--border)', color: 'var(--text-primary)', borderRadius: 6, padding: '6px 10px', width: 80 }}
            />
            <span style={{ color: 'var(--text-secondary)', fontSize: 13 }}>questions/day</span>
          </label>
        </div>
      </section>

      {badges.length > 0 && (
        <section>
          <h2 style={{ color: 'var(--text-primary)', fontSize: 16, fontWeight: 600, marginBottom: 16 }}>Badges</h2>
          <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
            {badges.map(b => (
              <div key={b.id} style={{ background: 'var(--bg-elevated)', border: '1px solid var(--border)', borderRadius: 8, padding: '8px 12px', fontSize: 13, color: 'var(--text-primary)' }}>
                {b.icon} {b.label}
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  )
}
