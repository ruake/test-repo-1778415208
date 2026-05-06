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

      if (e.key === ' ' && handlers.onReveal) { e.preventDefault(); handlers.onReveal() }
      if (e.key === '1' && handlers.onRate) handlers.onRate('again')
      if (e.key === '2' && handlers.onRate) handlers.onRate('hard')
      if (e.key === '3' && handlers.onRate) handlers.onRate('good')
      if (e.key === '4' && handlers.onRate) handlers.onRate('easy')
      if (e.key.toLowerCase() === 'b' && handlers.onBookmark) handlers.onBookmark()
      if (e.key.toLowerCase() === 'n' && handlers.onNext) handlers.onNext()
      if ((e.metaKey || e.ctrlKey) && e.key === 'k' && handlers.onSearch) { e.preventDefault(); handlers.onSearch() }
      if (e.key === 'Escape' && handlers.onClose) handlers.onClose()
    }

    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [handlers, setLocation])
}
