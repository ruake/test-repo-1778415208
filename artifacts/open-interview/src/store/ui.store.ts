import { create } from 'zustand';

export interface UIState {
  sidebarCollapsed: boolean
  searchOpen: boolean
  activeToasts: Array<{id: string; amount: number; reason: string}>
  toggleSidebar: () => void
  openSearch: () => void
  closeSearch: () => void
  addXPToast: (amount: number, reason: string) => void
  dismissToast: (id: string) => void
}

export const useUIStore = create<UIState>((set) => ({
  sidebarCollapsed: false,
  searchOpen: false,
  activeToasts: [],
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
  }))
}));