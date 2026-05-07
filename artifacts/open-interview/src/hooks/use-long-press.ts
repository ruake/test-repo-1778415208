import { useRef, useCallback, useEffect } from 'react';

interface LongPressOptions {
  onLongPress: (e: React.TouchEvent | React.MouseEvent) => void;
  duration?: number;
  disabled?: boolean;
}

export function useLongPress({ onLongPress, duration = 500, disabled = false }: LongPressOptions) {
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isPressed = useRef(false);
  const hasTriggered = useRef(false);

  const clearTimer = useCallback(() => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const onPointerDown = useCallback((e: React.PointerEvent) => {
    if (disabled) return;
    isPressed.current = true;
    hasTriggered.current = false;
    clearTimer();
    timerRef.current = setTimeout(() => {
      if (isPressed.current && !hasTriggered.current) {
        hasTriggered.current = true;
        onLongPress(e as unknown as React.TouchEvent | React.MouseEvent);
      }
    }, duration);
  }, [onLongPress, duration, disabled, clearTimer]);

  const onPointerUp = useCallback(() => {
    isPressed.current = false;
    clearTimer();
  }, [clearTimer]);

  const onPointerLeave = useCallback(() => {
    isPressed.current = false;
    clearTimer();
  }, [clearTimer]);

  useEffect(() => {
    return () => clearTimer();
  }, [clearTimer]);

  return {
    onPointerDown,
    onPointerUp,
    onPointerLeave,
  };
}
