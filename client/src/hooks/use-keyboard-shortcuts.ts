import { useEffect, useRef } from 'react'
import { useLocation } from 'wouter'

export function useKeyboardShortcuts(handlers: {
  onReveal?: () => void
  onRate?: (r: 'again' | 'hard' | 'good' | 'easy') => void
  onBookmark?: () => void
  onNext?: () => void
  onSearch?: () => void
  onClose?: () => void
}) {
  const [, setLocation] = useLocation()
  const seq = useRef<string[]>([])
  const seqTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  // Store latest handlers in a ref so the effect never becomes stale
  const handlersRef = useRef(handlers)

  useEffect(() => {
    handlersRef.current = handlers
  }, [handlers])

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement).tagName
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return

      seq.current.push(e.key.toLowerCase())
      clearTimeout(seqTimer.current)
      seqTimer.current = setTimeout(() => { seq.current = [] }, 1000)

      const s = seq.current.join('')
      if (s === 'gh') { setLocation('/'); seq.current = []; return }
      if (s === 'gp') { setLocation('/practice'); seq.current = []; return }
      if (s === 'gl') { setLocation('/learn'); seq.current = []; return }
      if (s === 'gc') { setLocation('/learn/certs'); seq.current = []; return }

      const h = handlersRef.current
      if (e.key === ' ' && h.onReveal) { e.preventDefault(); h.onReveal() }
      if (e.key === '1' && h.onRate) h.onRate('again')
      if (e.key === '2' && h.onRate) h.onRate('hard')
      if (e.key === '3' && h.onRate) h.onRate('good')
      if (e.key === '4' && h.onRate) h.onRate('easy')
      if (e.key.toLowerCase() === 'b' && h.onBookmark) h.onBookmark()
      if (e.key.toLowerCase() === 'n' && h.onNext) h.onNext()
      if ((e.metaKey || e.ctrlKey) && e.key === 'k' && h.onSearch) { e.preventDefault(); h.onSearch() }
      if (e.key === 'Escape' && h.onClose) h.onClose()
    }

    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [setLocation])
}
