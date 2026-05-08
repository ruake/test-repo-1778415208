import { useState, useEffect, useCallback, useRef } from "react";

interface FetchJsonOptions<T> {
  url: string;
  maxRetries?: number;
  baseDelayMs?: number;
  graceful404?: boolean;
  validate?: (data: unknown) => T[];
}

interface FetchJsonResult<T> {
  data: T[] | null;
  isLoading: boolean;
  error: string | null;
  retry: () => void;
}

export function useFetchJson<T>({
  url,
  maxRetries = 3,
  baseDelayMs = 1000,
  graceful404 = false,
  validate,
}: FetchJsonOptions<T>): FetchJsonResult<T> {
  const [data, setData] = useState<T[] | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [retryCount, setRetryCount] = useState(0);
  const cancelledRef = useRef(false);

  const fetchData = useCallback(async () => {
    cancelledRef.current = false;
    setIsLoading(true);
    setError(null);

    for (let attempt = 0; attempt < maxRetries; attempt++) {
      if (cancelledRef.current) return;

      try {
        const res = await fetch(url);
        if (cancelledRef.current) return;

        if (res.ok) {
          const json = await res.json();
          if (cancelledRef.current) return;
          setData(validate ? validate(json) : Array.isArray(json) ? json : []);
          setIsLoading(false);
          return;
        }

        if (res.status === 404 && graceful404) {
          setData([]);
          setIsLoading(false);
          return;
        }

        if (res.status === 404) {
          throw new Error(`Not found: ${url}`);
        }

        if (attempt < maxRetries - 1) {
          await new Promise(r => setTimeout(r, baseDelayMs * (attempt + 1)));
        }
      } catch (err) {
        if (cancelledRef.current) return;

        if (attempt === maxRetries - 1) {
          setError(err instanceof Error ? err.message : "Failed to load data");
          setIsLoading(false);
          return;
        }

        await new Promise(r => setTimeout(r, baseDelayMs * (attempt + 1)));
      }
    }
  }, [url, maxRetries, baseDelayMs, graceful404, validate]);

  useEffect(() => {
    fetchData();
    return () => { cancelledRef.current = true; };
  }, [fetchData, retryCount]);

  const retry = useCallback(() => {
    setRetryCount(prev => prev + 1);
  }, []);

  return { data, isLoading, error, retry };
}
