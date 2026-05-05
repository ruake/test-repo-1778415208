import { createRoot } from "react-dom/client";
import App from "./App";
import "./index.css";

// Apply persisted theme before first render to prevent flash
try {
  const stored = localStorage.getItem('open-interview-ui');
  if (stored) {
    const parsed = JSON.parse(stored);
    const theme = parsed?.state?.theme ?? 'dark';
    document.documentElement.classList.remove('dark', 'light');
    document.documentElement.classList.add(theme);
  }
} catch {
  document.documentElement.classList.add('dark');
}

// Register service worker
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => {});
  });
}

createRoot(document.getElementById("root")!).render(<App />);
