import { useRef, useCallback } from 'react';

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

  const onTouchStart = useCallback((e: React.TouchEvent) => {
    const touch = e.touches[0];
    if (!touch) return;
    startX.current = touch.clientX;
    startY.current = touch.clientY;
    active.current = true;
  }, []);

  const onTouchMove = useCallback((e: React.TouchEvent) => {
    if (!active.current) return;
    const touch = e.touches[0];
    if (!touch) return;
    const dx = touch.clientX - startX.current;
    const dy = touch.clientY - startY.current;
    handlers.onMove?.(dx, dy);
  }, [handlers]);

  const onTouchEnd = useCallback((e: React.TouchEvent) => {
    if (!active.current) return;
    active.current = false;
    const touch = e.changedTouches[0];
    if (!touch) return;
    const dx = touch.clientX - startX.current;
    const dy = touch.clientY - startY.current;

    handlers.onEnd?.();

    if (Math.abs(dx) > Math.abs(dy)) {
      if (dx > THRESHOLD) handlers.onSwipeRight?.();
      else if (dx < -THRESHOLD) handlers.onSwipeLeft?.();
    } else {
      if (dy < -UP_THRESHOLD) handlers.onSwipeUp?.();
    }
  }, [handlers]);

  return { onTouchStart, onTouchMove, onTouchEnd };
}
