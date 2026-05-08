import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';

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
  hapticsEnabled: boolean
  setTheme: (t: 'dark' | 'light') => void
  toggleTheme: () => void
  toggleSidebar: () => void
  openSearch: () => void
  closeSearch: () => void
  addXPToast: (amount: number, reason: string) => void
  dismissToast: (id: string) => void
  toggleHaptics: () => void
}

function applyTheme(theme: 'dark' | 'light') {
  const root = document.documentElement;
  root.classList.remove('dark', 'light');
  root.classList.add(theme);
}

// Apply theme immediately from localStorage before React renders
try {
  const persisted = localStorage.getItem('open-interview-ui');
  if (persisted) {
    const parsed = JSON.parse(persisted) as { state?: { theme?: 'dark' | 'light' } };
    if (parsed.state?.theme) {
      applyTheme(parsed.state.theme);
    } else {
      applyTheme('dark');
    }
  } else {
    applyTheme('dark');
  }
} catch {
  applyTheme('dark');
}

export const useUIStore = create<UIState>()(
  persist(
    (set) => ({
      theme: 'dark',
      sidebarCollapsed: false,
      searchOpen: false,
      activeToasts: [],
      hapticsEnabled: true,

      setTheme: (t) => {
        applyTheme(t);
        set({ theme: t });
      },

      toggleTheme: () => set((state) => {
        const newTheme = state.theme === 'dark' ? 'light' : 'dark';
        applyTheme(newTheme);
        return { theme: newTheme };
      }),

      toggleSidebar: () => set((state) => ({ sidebarCollapsed: !state.sidebarCollapsed })),
      openSearch: () => set({ searchOpen: true }),
      closeSearch: () => set({ searchOpen: false }),

      addXPToast: (amount, reason) => {
        const id = Math.random().toString(36).substring(2, 9);
        set((state) => ({
          activeToasts: [...state.activeToasts, { id, amount, reason }]
        }));
        setTimeout(() => {
          set((state) => ({
            activeToasts: state.activeToasts.filter(t => t.id !== id)
          }));
        }, 2500);
      },

      dismissToast: (id) => set((state) => ({
        activeToasts: state.activeToasts.filter(t => t.id !== id)
      })),

      toggleHaptics: () => set((state) => ({ hapticsEnabled: !state.hapticsEnabled })),
    }),
    {
      name: 'open-interview-ui',
      version: 1,
      storage: createJSONStorage(() => localStorage),
      partialize: (state: UIState) => ({
        theme: state.theme,
        sidebarCollapsed: state.sidebarCollapsed,
        hapticsEnabled: state.hapticsEnabled,
      }),
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      migrate: (_persistedState: unknown, _version) => {
        // Handle future schema migrations here
        return _persistedState as UIState;
      },
      onRehydrateStorage: () => (state) => {
        if (state) {
          applyTheme(state.theme);
        } else {
          applyTheme('dark');
        }
      },
    }
  )
);
