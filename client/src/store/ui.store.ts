import { create } from 'zustand'
import { persist } from 'zustand/middleware'

export interface XPToast {
  id: string
  amount: number
  reason: string
}

export interface UIState {
  theme: 'dark' | 'light'
  sidebarCollapsed: boolean
  searchOpen: boolean
  activeToasts: XPToast[]
  setTheme: (t: 'dark' | 'light') => void
  toggleSidebar: () => void
  openSearch: () => void
  closeSearch: () => void
  addXPToast: (amount: number, reason: string) => void
  dismissToast: (id: string) => void
}

function applyTheme(theme: 'dark' | 'light') {
  document.documentElement.classList.remove('dark', 'light')
  document.documentElement.classList.add(theme)
}

export const useUIStore = create<UIState>()(
  persist(
    (set) => ({
      theme: 'dark',
      sidebarCollapsed: false,
      searchOpen: false,
      activeToasts: [],

      setTheme: (t) => { applyTheme(t); set({ theme: t }) },
      toggleSidebar: () => set((s) => ({ sidebarCollapsed: !s.sidebarCollapsed })),
      openSearch: () => set({ searchOpen: true }),
      closeSearch: () => set({ searchOpen: false }),

      addXPToast: (amount, reason) => {
        const id = Math.random().toString(36).slice(2, 9)
        set((s) => ({ activeToasts: [...s.activeToasts, { id, amount, reason }] }))
        setTimeout(() => {
          set((s) => ({ activeToasts: s.activeToasts.filter(t => t.id !== id) }))
        }, 2500)
      },

      dismissToast: (id) => set((s) => ({
        activeToasts: s.activeToasts.filter(t => t.id !== id),
      })),
    }),
    {
      name: 'oi-ui-v2',
      partialize: (s: UIState) => ({ theme: s.theme, sidebarCollapsed: s.sidebarCollapsed }),
    }
  )
)
