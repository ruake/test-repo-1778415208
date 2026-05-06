import { useState, useEffect, useRef, useCallback } from 'react'
import { useUIStore } from '@/store/ui.store'
import { useSearch, type SearchResult } from '@/hooks/use-search'
import { useLocation } from 'wouter'

export function SearchModal() {
  const { searchOpen, closeSearch } = useUIStore()
  const { search, results, loading } = useSearch()
  const [, setLocation] = useLocation()

  const [query, setQuery] = useState('')
  const [selectedIndex, setSelectedIndex] = useState(0)

  const inputRef = useRef<HTMLInputElement>(null)
  const modalRef = useRef<HTMLDivElement>(null)
  const resultsRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (searchOpen) {
      setTimeout(() => inputRef.current?.focus(), 50)
    }
  }, [searchOpen])

  useEffect(() => {
    const timer = setTimeout(() => {
      if (query.trim()) {
        setSelectedIndex(0)
        search(query)
      }
    }, 300)
    return () => clearTimeout(timer)
  }, [query, search])

  const handleClose = useCallback(() => {
    closeSearch()
    setQuery('')
    setSelectedIndex(0)
  }, [closeSearch])

  const handleSelect = useCallback((result: SearchResult) => {
    handleClose()
    setLocation(result.url)
  }, [handleClose, setLocation])

  const handleKeyDown = useCallback((e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      e.preventDefault()
      handleClose()
    } else if (e.key === 'ArrowDown') {
      e.preventDefault()
      setSelectedIndex(prev => Math.min(prev + 1, results.length - 1))
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setSelectedIndex(prev => Math.max(prev - 1, 0))
    } else if (e.key === 'Enter' && results[selectedIndex]) {
      e.preventDefault()
      handleSelect(results[selectedIndex])
    }
  }, [results, selectedIndex, handleClose, handleSelect])

  useEffect(() => {
    if (resultsRef.current && results.length > 0) {
      const selectedEl = resultsRef.current.children[selectedIndex] as HTMLElement
      if (selectedEl) selectedEl.scrollIntoView({ block: 'nearest' })
    }
  }, [selectedIndex, results])

  const handleBackdropClick = useCallback((e: React.MouseEvent) => {
    if (e.target === e.currentTarget) handleClose()
  }, [handleClose])

  if (!searchOpen) return null

  return (
    <div
      ref={modalRef}
      onClick={handleBackdropClick}
      style={{
        position: 'fixed',
        inset: 0,
        background: 'rgba(0, 0, 0, 0.6)',
        backdropFilter: 'blur(4px)',
        zIndex: 100,
        display: 'flex',
        flexDirection: 'column',
        padding: 'env(safe-area-inset-top) 16px 16px',
        overflow: 'auto',
      }}
    >
      <div
        role="dialog"
        aria-label="Search"
        aria-modal="true"
        style={{
          background: 'var(--bg-elevated)',
          border: '1px solid var(--border-strong)',
          borderRadius: 12,
          width: '100%',
          maxWidth: 640,
          maxHeight: 'calc(100vh - 32px)',
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
          boxShadow: '0 20px 60px rgba(0, 0, 0, 0.5)',
          margin: 'auto',
        }}
        onKeyDown={handleKeyDown}
      >
        <div style={{
          display: 'flex',
          alignItems: 'center',
          padding: '12px 16px',
          borderBottom: '1px solid var(--border)',
          gap: 12,
        }}>
          <svg
            width="20" height="20" viewBox="0 0 24 24" fill="none"
            stroke="var(--text-tertiary)" strokeWidth="2"
            strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"
          >
            <circle cx="11" cy="11" r="8" />
            <line x1="21" y1="21" x2="16.65" y2="16.65" />
          </svg>
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={e => setQuery(e.target.value)}
            placeholder="Search channels, content..."
            style={{
              flex: 1,
              background: 'transparent',
              border: 'none',
              outline: 'none',
              color: 'var(--text-primary)',
              fontSize: 16,
              padding: '8px 0',
            }}
            autoComplete="off" spellCheck={false}
          />
          {loading && (
            <div style={{
              width: 20, height: 20,
              border: '2px solid var(--brand)',
              borderTopColor: 'transparent',
              borderRadius: '50%',
              animation: 'spin 0.8s linear infinite',
            }} />
          )}
          <kbd style={{
            display: 'none',
            padding: '2px 8px',
            background: 'var(--bg-subtle)',
            border: '1px solid var(--border)',
            borderRadius: 4,
            color: 'var(--text-tertiary)',
            fontSize: 12,
          }} className="hidden-mobile">ESC</kbd>
        </div>

        <div
          ref={resultsRef}
          className="scroll-container"
          style={{ overflowY: 'auto', maxHeight: '60vh', padding: '8px' }}
        >
          {results.length > 0 ? (
            results.map((result: SearchResult, index: number) => (
              <button
                key={result.url}
                onClick={() => handleSelect(result)}
                onMouseEnter={() => setSelectedIndex(index)}
                style={{
                  display: 'block',
                  width: '100%',
                  textAlign: 'left',
                  padding: '12px',
                  background: index === selectedIndex ? 'var(--brand-subtle)' : 'transparent',
                  border: index === selectedIndex ? '1px solid var(--brand)' : '1px solid transparent',
                  borderRadius: 8,
                  cursor: 'pointer',
                  transition: 'background 150ms',
                }}
              >
                <div style={{ fontSize: 14, fontWeight: 500, color: 'var(--text-primary)', marginBottom: 4 }}>
                  {result.title}
                </div>
                {result.excerpt && (
                  <div style={{
                    fontSize: 12, color: 'var(--text-secondary)',
                    display: '-webkit-box', WebkitLineClamp: 2,
                    WebkitBoxOrient: 'vertical', overflow: 'hidden',
                  }}>
                    {result.excerpt}
                  </div>
                )}
                <div style={{ fontSize: 11, color: 'var(--text-tertiary)', marginTop: 4 }}>
                  {result.url}
                </div>
              </button>
            ))
          ) : query.trim() && !loading ? (
            <div style={{ padding: '32px 16px', textAlign: 'center', color: 'var(--text-tertiary)', fontSize: 14 }}>
              No results found for &ldquo;{query}&rdquo;
            </div>
          ) : !query.trim() ? (
            <div style={{ padding: '32px 16px', textAlign: 'center', color: 'var(--text-tertiary)', fontSize: 14 }}>
              Start typing to search...
            </div>
          ) : null}
        </div>

        <div style={{
          display: 'none',
          alignItems: 'center', justifyContent: 'space-between',
          padding: '8px 16px',
          borderTop: '1px solid var(--border)',
          fontSize: 12, color: 'var(--text-tertiary)',
        }} className="hidden-mobile">
          <span>
            <kbd style={{ padding: '1px 6px', background: 'var(--bg-subtle)', border: '1px solid var(--border)', borderRadius: 4, fontSize: 11, marginRight: 4 }}>↑↓</kbd>
            Navigate
          </span>
          <span>
            <kbd style={{ padding: '1px 6px', background: 'var(--bg-subtle)', border: '1px solid var(--border)', borderRadius: 4, fontSize: 11, marginRight: 4 }}>Enter</kbd>
            Select
          </span>
          <span>
            <kbd style={{ padding: '1px 6px', background: 'var(--bg-subtle)', border: '1px solid var(--border)', borderRadius: 4, fontSize: 11, marginRight: 4 }}>Esc</kbd>
            Close
          </span>
        </div>
      </div>
    </div>
  )
}
