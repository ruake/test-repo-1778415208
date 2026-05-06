import { useUIStore } from "../../store/ui.store";

export function XPToast() {
  const { activeToasts } = useUIStore();

  if (activeToasts.length === 0) return null;

  return (
    <div data-testid="xp-toast-container" className="fixed bottom-24 md:bottom-8 right-8 z-50 flex flex-col gap-2 pointer-events-none">
      {activeToasts.map((toast) => (
        <div
          key={toast.id}
          data-testid="xp-toast"
          className="flex items-center gap-3 bg-[var(--color-bg-elevated)] border border-[var(--color-border-strong)] rounded-lg shadow-xl p-3 animate-in fade-in slide-in-from-bottom-2 duration-300"
          style={{ transitionTimingFunction: 'cubic-bezier(0.34, 1.56, 0.64, 1)' }}
        >
          <div className="flex items-center justify-center bg-[var(--color-brand-subtle)] text-[var(--color-brand-accent)] font-bold font-mono rounded-md px-2 py-1 text-sm">
            +{toast.amount} XP
          </div>
          <span className="text-sm text-[var(--color-text-secondary)] font-medium">
            {toast.reason}
          </span>
        </div>
      ))}
    </div>
  );
}