import { useRef, useCallback, useEffect, useState } from 'react';

interface PullToRefreshOptions {
  onRefresh: () => Promise<void> | void;
  threshold?: number;
  disabled?: boolean;
}

export function usePullToRefresh({ onRefresh, threshold = 80, disabled = false }: PullToRefreshOptions) {
  const startY = useRef(0);
  const currentY = useRef(0);
  const pulling = useRef(false);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [pullDistance, setPullDistance] = useState(0);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const onTouchStart = useCallback((e: React.TouchEvent) => {
    if (disabled || isRefreshing) return;
    const touch = e.touches[0];
    if (!touch) return;
    const container = containerRef.current;
    if (container && container.scrollTop > 0) return;
    startY.current = touch.clientY;
    pulling.current = true;
  }, [disabled, isRefreshing]);

  const onTouchMove = useCallback((e: React.TouchEvent) => {
    if (!pulling.current || disabled || isRefreshing) return;
    const touch = e.touches[0];
    if (!touch) return;
    const container = containerRef.current;
    if (container && container.scrollTop > 0) {
      pulling.current = false;
      setPullDistance(0);
      return;
    }
    const dy = touch.clientY - startY.current;
    if (dy > 0) {
      e.preventDefault();
      currentY.current = dy;
      setPullDistance(Math.min(dy, threshold * 1.5));
    }
  }, [disabled, isRefreshing, threshold]);

  const onTouchEnd = useCallback(async () => {
    if (!pulling.current) return;
    pulling.current = false;
    const dy = currentY.current;
    currentY.current = 0;
    setPullDistance(0);

    if (dy >= threshold && !disabled && !isRefreshing) {
      setIsRefreshing(true);
      try {
        await onRefresh();
      } finally {
        setIsRefreshing(false);
      }
    }
  }, [threshold, disabled, isRefreshing, onRefresh]);

  useEffect(() => {
    return () => {
      pulling.current = false;
      setPullDistance(0);
    };
  }, []);

  const pullProgress = Math.min(pullDistance / threshold, 1);
  const shouldTrigger = pullDistance >= threshold;

  return {
    containerRef,
    onTouchStart,
    onTouchMove,
    onTouchEnd,
    pullDistance,
    pullProgress,
    isRefreshing,
    shouldTrigger,
  };
}
