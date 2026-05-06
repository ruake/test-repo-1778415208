import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { useUIStore } from './ui.store'

describe('ui.store', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    useUIStore.setState({
      theme: 'dark',
      sidebarCollapsed: false,
      searchOpen: false,
      activeToasts: [],
    })
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  describe('addXPToast', () => {
    it('should add toast to activeToasts', () => {
      useUIStore.getState().addXPToast(100, 'Test reason')
      const toasts = useUIStore.getState().activeToasts
      expect(toasts.length).toBe(1)
      expect(toasts[0]).toBeDefined()
      expect(toasts[0]!.amount).toBe(100)
      expect(toasts[0]!.reason).toBe('Test reason')
    })

    it('should add multiple toasts', () => {
      useUIStore.getState().addXPToast(50, 'Reason 1')
      useUIStore.getState().addXPToast(100, 'Reason 2')
      expect(useUIStore.getState().activeToasts.length).toBe(2)
    })

    it('should auto-dismiss toast after 2500ms', () => {
      useUIStore.getState().addXPToast(100, 'Test')
      expect(useUIStore.getState().activeToasts.length).toBe(1)
      vi.advanceTimersByTime(2500)
      expect(useUIStore.getState().activeToasts.length).toBe(0)
    })

    it('should assign unique ids to toasts', () => {
      useUIStore.getState().addXPToast(100, 'Test 1')
      useUIStore.getState().addXPToast(200, 'Test 2')
      const toasts = useUIStore.getState().activeToasts
      expect(toasts[0]).toBeDefined()
      expect(toasts[1]).toBeDefined()
      expect(toasts[0]!.id).not.toBe(toasts[1]!.id)
    })
  })

  describe('dismissToast', () => {
    it('should remove specific toast by id', () => {
      useUIStore.getState().addXPToast(100, 'Test 1')
      useUIStore.getState().addXPToast(200, 'Test 2')
      const toastId = useUIStore.getState().activeToasts[0]!.id
      useUIStore.getState().dismissToast(toastId)
      expect(useUIStore.getState().activeToasts.length).toBe(1)
      expect(useUIStore.getState().activeToasts[0]!.reason).toBe('Test 2')
    })

    it('should do nothing if toast id not found', () => {
      useUIStore.getState().addXPToast(100, 'Test')
      useUIStore.getState().dismissToast('non-existent-id')
      expect(useUIStore.getState().activeToasts.length).toBe(1)
    })
  })

  describe('toggleSidebar', () => {
    it('should toggle sidebar from false to true', () => {
      useUIStore.setState({ sidebarCollapsed: false })
      useUIStore.getState().toggleSidebar()
      expect(useUIStore.getState().sidebarCollapsed).toBe(true)
    })

    it('should toggle sidebar from true to false', () => {
      useUIStore.setState({ sidebarCollapsed: true })
      useUIStore.getState().toggleSidebar()
      expect(useUIStore.getState().sidebarCollapsed).toBe(false)
    })
  })

  describe('setTheme', () => {
    const originalDocument = globalThis.document
    const mockClassList = {
      remove: vi.fn(),
      add: vi.fn(),
    }

    beforeEach(() => {
      Object.defineProperty(globalThis, 'document', {
        value: { documentElement: { classList: mockClassList } },
        writable: true,
        configurable: true,
      })
    })

    afterEach(() => {
      Object.defineProperty(globalThis, 'document', {
        value: originalDocument,
        writable: true,
        configurable: true,
      })
      mockClassList.remove.mockClear()
      mockClassList.add.mockClear()
    })

    it('should update theme to light', () => {
      useUIStore.getState().setTheme('light')
      expect(useUIStore.getState().theme).toBe('light')
      expect(mockClassList.remove).toHaveBeenCalledWith('dark', 'light')
      expect(mockClassList.add).toHaveBeenCalledWith('light')
    })

    it('should update theme to dark', () => {
      useUIStore.setState({ theme: 'light' })
      useUIStore.getState().setTheme('dark')
      expect(useUIStore.getState().theme).toBe('dark')
      expect(mockClassList.remove).toHaveBeenCalledWith('dark', 'light')
      expect(mockClassList.add).toHaveBeenCalledWith('dark')
    })
  })

  describe('searchOpen', () => {
    it('should open search', () => {
      useUIStore.getState().openSearch()
      expect(useUIStore.getState().searchOpen).toBe(true)
    })

    it('should close search', () => {
      useUIStore.setState({ searchOpen: true })
      useUIStore.getState().closeSearch()
      expect(useUIStore.getState().searchOpen).toBe(false)
    })
  })
})
