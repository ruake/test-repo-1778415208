type EventParams = Record<string, string | number | boolean | undefined>;

declare global {
  interface Window {
    gtag?: (...args: unknown[]) => void;
  }
}

const GA_MEASUREMENT_ID = import.meta.env.VITE_GA_MEASUREMENT_ID as string | undefined;

function isGtagAvailable(): boolean {
  return typeof window !== 'undefined' && typeof window.gtag === 'function';
}

export function trackPageView(path: string): void {
  if (!isGtagAvailable()) return;
  window.gtag!('config', GA_MEASUREMENT_ID ?? '', {
    page_path: path,
  });
}

export function trackEvent(
  eventName: 'practice_start' | 'practice_complete' | 'xp_earned' | 'streak_maintained',
  params?: EventParams
): void {
  if (!isGtagAvailable()) return;
  window.gtag!('event', eventName, params);
}
