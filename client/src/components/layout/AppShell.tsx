import { Link, useLocation } from 'wouter'
import { useEffect, useRef } from 'react'
import { useUIStore } from '../../store/ui.store'
import { XPToast } from '../domain/gamification/XPToast'

const NAV_ITEMS = [
  { href: '/',          label: 'Home',     icon: '🏠', key: 'home' },
  { href: '/practice',  label: 'Practice', icon: '⚡', key: 'practice' },
  { href: '/learn',     label: 'Learn',    icon: '📚', key: 'learn' },
  { href: '/channels',  label: 'Channels', icon: '📡', key: 'channels' },
  { href: '/profile',   label: 'Profile',  icon: '👤', key: 'profile' },
]

interface Props { children: React.ReactNode }

export function AppShell({ children }: Props) {
  const [location, setLocation] = useLocation()
  const { sidebarCollapsed, toggleSidebar } = useUIStore()
  const sidebarW = sidebarCollapsed ? 56 : 240

  // Global navigation keyboard shortcuts (g+h, g+p, g+l)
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
      if (s === 'gh') { setLocation('/'); seq.current = [] }
      else if (s === 'gp') { setLocation('/practice'); seq.current = [] }
      else if (s === 'gl') { setLocation('/learn'); seq.current = [] }
      else if (s === 'gc') { setLocation('/channels'); seq.current = [] }
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [setLocation])

  return (
    <div style={{ display: 'flex', minHeight: '100vh', background: 'var(--bg-base)' }}>
      {/* Desktop sidebar */}
      <nav
        aria-label="Main navigation"
        style={{
          width: sidebarW, flexShrink: 0,
          background: 'var(--bg-elevated)', borderRight: '1px solid var(--border)',
          display: 'flex', flexDirection: 'column', padding: '16px 0',
          transition: 'width 200ms var(--ease-standard)',
          position: 'fixed', top: 0, left: 0, bottom: 0, zIndex: 40,
        }}
        className="hidden-mobile"
      >
        <button
          onClick={toggleSidebar}
          aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          style={{
            background: 'none', border: 'none', color: 'var(--text-secondary)',
            cursor: 'pointer', padding: '8px 16px', textAlign: 'left', marginBottom: 8,
            touchAction: 'manipulation',
          }}
        >
          {sidebarCollapsed ? '→' : '←'}
        </button>

        {NAV_ITEMS.map(item => {
          const active = location === item.href || (item.href !== '/' && location.startsWith(item.href))
          return (
            <Link
              key={item.key}
              href={item.href}
              data-nav={item.key}
              data-testid={`sidebar-nav-${item.key}`}
              aria-current={active ? 'page' : undefined}
              style={{
                display: 'flex', alignItems: 'center', gap: 12,
                padding: '10px 16px', textDecoration: 'none',
                color: active ? 'var(--brand)' : 'var(--text-secondary)',
                background: active ? 'var(--brand-subtle)' : 'transparent',
                borderLeft: active ? '2px solid var(--brand)' : '2px solid transparent',
                fontSize: 14, fontWeight: active ? 600 : 400,
                transition: 'background 150ms',
              }}
            >
              <span aria-hidden style={{ fontSize: 18 }}>{item.icon}</span>
              {!sidebarCollapsed && <span>{item.label}</span>}
            </Link>
          )
        })}
      </nav>

      {/* Main content */}
      <main
        id="main-content"
        style={{
          flex: 1,
          marginLeft: sidebarW,
          padding: '24px',
          maxWidth: 1200,
          paddingBottom: 'calc(80px + env(safe-area-inset-bottom))',
        }}
        className="main-content"
      >
        <a href="#main-content" style={{ position: 'absolute', left: -9999, top: 'auto' }}>Skip to content</a>
        {children}
      </main>

      {/* Mobile bottom tab bar */}
      <nav
        aria-label="Mobile navigation"
        style={{
          position: 'fixed', bottom: 0, left: 0, right: 0,
          height: 56, background: 'var(--bg-elevated)',
          borderTop: '1px solid var(--border)',
          display: 'flex', alignItems: 'center', justifyContent: 'space-around',
          paddingBottom: 'env(safe-area-inset-bottom)',
          zIndex: 50,
        }}
        className="mobile-nav"
      >
        {NAV_ITEMS.map(item => {
          const active = location === item.href || (item.href !== '/' && location.startsWith(item.href))
          return (
            <Link
              key={item.key}
              href={item.href}
              data-nav={item.key}
              data-testid={`mobile-nav-${item.key}`}
              aria-current={active ? 'page' : undefined}
              style={{
                display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 2,
                textDecoration: 'none', padding: '4px 8px', minWidth: 44, minHeight: 44,
                justifyContent: 'center',
                color: active ? '#A78BFA' : 'var(--text-tertiary)',
                touchAction: 'manipulation',
              }}
            >
              <span aria-hidden style={{ fontSize: 20 }}>{item.icon}</span>
              <span style={{ fontSize: 10, fontWeight: 500 }}>{item.label}</span>
            </Link>
          )
        })}
      </nav>

      <XPToast />
    </div>
  )
}
