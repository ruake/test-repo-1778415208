import { WifiOff } from "lucide-react";
import { useOfflineStatus } from "../../hooks/use-offline-status";

export function OfflineBanner() {
  const { isOffline } = useOfflineStatus();
  if (!isOffline) return null;
  return (
    <div
      role="status"
      aria-live="polite"
      style={{
        position: "sticky",
        top: 0,
        zIndex: 50,
        display: "flex",
        alignItems: "center",
        gap: "0.5rem",
        padding: "0.5rem 1rem",
        backgroundColor: "var(--color-warning-bg)",
        color: "var(--color-warning-text)",
        fontSize: "0.875rem",
        fontWeight: 500,
      }}
    >
      <WifiOff size={16} aria-hidden="true" />
      You are offline. Some content may be unavailable.
    </div>
  );
}
