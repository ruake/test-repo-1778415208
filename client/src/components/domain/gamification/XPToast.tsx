import { useEffect } from 'react'
import { useUIStore } from '../../../store/ui.store'

export function XPToast() {
  const { activeToasts, dismissToast } = useUIStore()

  return (
    <div
      data-testid="xp-toast-container"
      aria-live="polite"
      style={{ position: 'fixed', bottom: 24, right: 24, zIndex: 100, display: 'flex', flexDirection: 'column', gap: 8 }}
    >
      {activeToasts.map(t => <ToastItem key={t.id} id={t.id} amount={t.amount} reason={t.reason} onDismiss={dismissToast} />)}
    </div>
  )
}

function ToastItem({ id, amount, reason, onDismiss }: { id: string; amount: number; reason: string; onDismiss: (id: string) => void }) {
  useEffect(() => {
    const timer = setTimeout(() => onDismiss(id), 2500)
    return () => clearTimeout(timer)
  }, [id, onDismiss])

  return (
    <div
      data-testid="xp-toast"
      role="status"
      style={{
        background: 'var(--bg-overlay)',
        border: '1px solid rgba(124,58,237,0.30)',
        borderRadius: 8, padding: '12px 16px',
        color: 'var(--text-primary)', fontSize: 14,
      }}
    >
      <span style={{ color: 'var(--brand)', fontWeight: 600 }}>+{amount} XP</span>
      {reason && <span style={{ color: 'var(--text-secondary)', marginLeft: 8 }}>{reason}</span>}
    </div>
  )
}
