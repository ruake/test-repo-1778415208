import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useUIStore } from "../../store/ui.store";

export function XPToast() {
  const { activeToasts, dismissToast } = useUIStore();
  const [visibleToasts, setVisibleToasts] = useState<typeof activeToasts>([]);

  useEffect(() => {
    const newToasts = activeToasts.filter(
      (t) => !visibleToasts.find((v) => v.id === t.id)
    );
    if (newToasts.length > 0) {
      setVisibleToasts(activeToasts);
      newToasts.forEach((toast) => {
        setTimeout(() => dismissToast(toast.id), 2500);
      });
    }
  }, [activeToasts, dismissToast, visibleToasts]);

  if (visibleToasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      data-testid="xp-toast-container"
      className="fixed bottom-24 md:bottom-8 right-8 z-50 flex flex-col gap-2 pointer-events-none"
    >
      <AnimatePresence>
        {visibleToasts.map((toast) => (
          <motion.div
            key={toast.id}
            data-testid="xp-toast"
            role="status"
            initial={{ opacity: 0, y: 20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -10, scale: 0.95 }}
            transition={{ duration: 0.3, ease: [0.34, 1.56, 0.64, 1] }}
            className="flex items-center gap-3 bg-[var(--color-bg-elevated)] border border-[var(--color-border-strong)] rounded-lg shadow-xl p-3"
          >
            <div className="flex items-center justify-center bg-[var(--color-brand-subtle)] text-[var(--color-brand-accent)] font-bold font-mono rounded-md px-2 py-1 text-sm">
              +{toast.amount} XP
            </div>
            <span className="text-sm text-[var(--color-text-secondary)] font-medium">
              {toast.reason}
            </span>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}