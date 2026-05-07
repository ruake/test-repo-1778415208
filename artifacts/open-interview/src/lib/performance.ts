import { useEffect, useRef } from "react";

const SLOW_THRESHOLD_MS = 500;

/**
 * Start a performance timer.
 * Returns the current high-resolution timestamp in milliseconds.
 */
export function startTiming(): number {
  return performance.now();
}

/**
 * End a performance timer and warn if the operation was slow (dev mode only).
 * @param label - Name of the operation being timed.
 * @param startTime - Start timestamp from `startTiming`.
 * @returns Duration in milliseconds.
 */
export function endTiming(label: string, startTime: number): number {
  const duration = performance.now() - startTime;
  if (import.meta.env.DEV && duration > SLOW_THRESHOLD_MS) {
    console.warn(`[Performance] Slow operation "${label}": ${duration.toFixed(2)}ms`);
  }
  return duration;
}

/**
 * Fetch JSON data with latency tracking.
 * @param url - URL to fetch.
 * @returns Parsed JSON response.
 * @throws Error if fetch fails or response is invalid.
 */
export async function timedFetchJson<T = unknown>(url: string): Promise<T> {
  const start = startTiming();
  try {
    const response = await fetch(url);
    if (!response.ok) {
      throw new Error(`Failed to fetch ${url}: ${response.status} ${response.statusText}`);
    }
    const data = await response.json();
    endTiming(`Fetch JSON ${url}`, start);
    return data as T;
  } catch (error) {
    endTiming(`Fetch JSON ${url} (failed)`, start);
    throw error;
  }
}

/**
 * Track page load time for client-side routes.
 * @param route - The route path or name.
 * @param startTime - Start timestamp from `startTiming`.
 * @returns Duration in milliseconds.
 */
export function trackPageLoad(route: string, startTime: number): number {
  return endTiming(`Page Load: ${route}`, startTime);
}

/**
 * Track component render time using a React effect.
 * Call this at the top of a component to measure mount/render duration.
 * @param componentName - Name of the component being tracked.
 */
export function useRenderTiming(componentName: string): void {
  const startTime = useRef(startTiming());

  useEffect(() => {
    endTiming(`Render: ${componentName}`, startTime.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
}

