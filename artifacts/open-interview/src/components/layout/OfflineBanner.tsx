import { useState, useEffect } from "react";

export function OfflineBanner() {
  const [offline, setOffline] = useState(!navigator.onLine);

  useEffect(() => {
    const goOffline = () => setOffline(true);
    const goOnline = () => setOffline(false);
    window.addEventListener("offline", goOffline);
    window.addEventListener("online", goOnline);
    return () => {
      window.removeEventListener("offline", goOffline);
      window.removeEventListener("online", goOnline);
    };
  }, []);

  if (!offline) return null;

  return (
    <div
      style={{
        position: "fixed",
        top: 0,
        left: 0,
        right: 0,
        zIndex: 9999,
        background: "#f59e0b",
        color: "#1a1a2e",
        textAlign: "center",
        padding: "8px 16px",
        fontSize: "13px",
        fontWeight: 600,
        fontFamily: "system-ui, -apple-system, sans-serif",
      }}
      role="alert"
    >
      You're offline — using cached data
    </div>
  );
}
