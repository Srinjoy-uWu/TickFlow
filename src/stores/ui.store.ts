import { create } from 'zustand'
import type { SmartListId, Theme } from '@/types'

/**
 * UI state store — tracks active navigation, search, task detail selection, and theme.
 */
interface UIState {
  activeSmartListId: SmartListId | null
  activeListId: number | null
  searchQuery: string
  selectedTaskId: number | null
  isQuickAddOpen: boolean
  theme: Theme

  setActiveSmartList: (id: SmartListId) => void
  setActiveList: (id: number) => void
  setSearchQuery: (query: string) => void
  setSelectedTask: (id: number | null) => void
  setQuickAddOpen: (open: boolean) => void
  setTheme: (theme: Theme) => void
  toggleTheme: () => void
}

export const useUIStore = create<UIState>((set) => ({
  activeSmartListId: 'today',
  activeListId: null,
  searchQuery: '',
  selectedTaskId: null,
  isQuickAddOpen: false,
  theme: 'light',

  setActiveSmartList: (id) =>
    set({ activeSmartListId: id, activeListId: null, searchQuery: '', selectedTaskId: null }),

  setActiveList: (id) =>
    set({ activeListId: id, activeSmartListId: null, searchQuery: '', selectedTaskId: null }),

  setSearchQuery: (query) =>
    set({ searchQuery: query }),

  setSelectedTask: (id) =>
    set({ selectedTaskId: id }),

  setQuickAddOpen: (open) =>
    set({ isQuickAddOpen: open }),

  setTheme: (theme) =>
    set({ theme }),

  toggleTheme: () =>
    set((state) => ({ theme: state.theme === 'dark' ? 'light' : 'dark' })),
}))
