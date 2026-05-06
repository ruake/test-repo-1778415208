import { useRef, useCallback } from 'react'

interface SwipeHandlers {
  onSwipeLeft?: () => void
  onSwipeRight?: () => void
  onSwipeUp?: () => void
}

const THRESHOLD = 80

export function useSwipe(handlers: SwipeHandlers) {
  const start = useRef<{ x: number; y: number } | null>(null)

  const onTouchStart = useCallback((e: React.TouchEvent) => {
    const t = e.touches[0]
    if (!t) return
    start.current = { x: t.clientX, y: t.clientY }
  }, [])

  const onTouchEnd = useCallback((e: React.TouchEvent) => {
    if (!start.current) return
    const t = e.changedTouches[0]
    if (!t) return
    const dx = t.clientX - start.current.x
    const dy = t.clientY - start.current.y
    start.current = null

    if (Math.abs(dx) > Math.abs(dy)) {
      if (dx > THRESHOLD && handlers.onSwipeRight) handlers.onSwipeRight()
      else if (dx < -THRESHOLD && handlers.onSwipeLeft) handlers.onSwipeLeft()
    } else {
      if (dy < -THRESHOLD && handlers.onSwipeUp) handlers.onSwipeUp()
    }
  }, [handlers])

  return { onTouchStart, onTouchEnd }
}
