import { useRef, useCallback, useEffect } from 'react';

const THRESHOLD = 80;
const UP_THRESHOLD = 60;

interface SwipeHandlers {
  onSwipeRight?: () => void;
  onSwipeLeft?: () => void;
  onSwipeUp?: () => void;
  onMove?: (deltaX: number, deltaY: number) => void;
  onEnd?: () => void;
}

export function useSwipe(handlers: SwipeHandlers) {
  const startX = useRef(0);
  const startY = useRef(0);
  const active = useRef(false);
  const handlersRef = useRef(handlers);
  const rafRef = useRef<number | null>(null);
  const lastDx = useRef(0);
  const lastDy = useRef(0);

  useEffect(() => {
    handlersRef.current = handlers;
  }, [handlers]);

  useEffect(() => {
    return () => {
      if (rafRef.current != null) {
        cancelAnimationFrame(rafRef.current);
      }
    };
  }, []);

  const onTouchStart = useCallback((e: React.TouchEvent) => {
    const touch = e.touches[0];
    if (!touch) return;
    startX.current = touch.clientX;
    startY.current = touch.clientY;
    active.current = true;
  }, []);

  const onTouchMove = useCallback((e: React.TouchEvent) => {
    if (!active.current) return;
    e.preventDefault();
    const touch = e.touches[0];
    if (!touch) return;
    lastDx.current = touch.clientX - startX.current;
    lastDy.current = touch.clientY - startY.current;

    if (rafRef.current != null) return;
    rafRef.current = requestAnimationFrame(() => {
      rafRef.current = null;
      handlersRef.current.onMove?.(lastDx.current, lastDy.current);
    });
  }, []);

  const onTouchEnd = useCallback((e: React.TouchEvent) => {
    if (!active.current) return;
    active.current = false;
    const touch = e.changedTouches[0];
    if (!touch) return;
    const dx = touch.clientX - startX.current;
    const dy = touch.clientY - startY.current;

    if (rafRef.current != null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }

    const h = handlersRef.current;
    h.onEnd?.();

    if (Math.abs(dx) > Math.abs(dy)) {
      if (dx > THRESHOLD) h.onSwipeRight?.();
      else if (dx < -THRESHOLD) h.onSwipeLeft?.();
    } else if (dy < -UP_THRESHOLD) {
      h.onSwipeUp?.();
    }
  }, []);

  return { onTouchStart, onTouchMove, onTouchEnd };
}
