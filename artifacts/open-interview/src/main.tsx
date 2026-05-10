import { createRoot } from "react-dom/client";
import App from "./App";
import "./index.css";
import { toast } from "./hooks/use-toast";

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

// Register service worker with update notification
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register(import.meta.env.BASE_URL + 'sw.js')
      .then(registration => {
        registration.addEventListener('updatefound', () => {
          const newWorker = registration.installing;
          if (!newWorker) return;

          newWorker.addEventListener('statechange', () => {
            if (newWorker.state === 'installed' && navigator.serviceWorker.controller) {
              showUpdatePrompt();
            }
          });
        });
      })
      .catch(error => {
        console.error('ServiceWorker registration failed:', error);
      });

  // Listen for controller change (after skipWaiting) and reload
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    window.location.reload();
  });
});
}

function showUpdatePrompt() {
  const existing = document.getElementById('sw-update-toast');
  if (existing) return;

  const toast = document.createElement('div');
  toast.id = 'sw-update-toast';
  toast.style.cssText = `
    position: fixed;
    bottom: 24px;
    left: 50%;
    transform: translateX(-50%);
    background: #1a1a2e;
    color: #e0e0e0;
    padding: 14px 24px;
    border-radius: 10px;
    box-shadow: 0 8px 32px rgba(0,0,0,0.4);
    font-family: system-ui, -apple-system, sans-serif;
    font-size: 14px;
    z-index: 999999;
    display: flex;
    align-items: center;
    gap: 12px;
    border: 1px solid rgba(255,255,255,0.1);
    animation: sw-toast-slide-up 0.3s ease-out;
  `;
  toast.innerHTML = `
    <span>A new version is available.</span>
    <button id="sw-update-reload" style="
      background: #6366f1;
      color: white;
      border: none;
      padding: 6px 16px;
      border-radius: 6px;
      cursor: pointer;
      font-size: 13px;
      font-weight: 500;
      white-space: nowrap;
    ">Update</button>
    <button id="sw-update-dismiss" style="
      background: transparent;
      color: #888;
      border: none;
      padding: 6px 8px;
      cursor: pointer;
      font-size: 16px;
      line-height: 1;
    ">&times;</button>
  `;

  const style = document.createElement('style');
  style.textContent = `
    @keyframes sw-toast-slide-up {
      from { opacity: 0; transform: translateX(-50%) translateY(20px); }
      to { opacity: 1; transform: translateX(-50%) translateY(0); }
    }
  `;
  document.head.appendChild(style);

  toast.querySelector('#sw-update-reload')!.addEventListener('click', () => {
    navigator.serviceWorker.controller?.postMessage({ type: 'SKIP_WAITING' });
  });

  toast.querySelector('#sw-update-dismiss')!.addEventListener('click', () => {
    toast.remove();
  });

  document.body.appendChild(toast);
}

// Offline status indicator
window.addEventListener('offline', () => {
  toast({
    title: "You're offline",
    description: "Using cached data",
    duration: 5000,
  });
});

window.addEventListener('online', () => {
  toast({
    title: "Back online",
    duration: 3000,
  });
});

createRoot(document.getElementById("root")!).render(<App />);
