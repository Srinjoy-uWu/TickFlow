import { create } from 'zustand'
import type { ActiveToolView, SmartListId, Theme, ViewType } from '@/types'
import type { TaskSortBy } from '@lib/taskUtils'

const THEME_STORAGE_KEY = 'tickflow:theme'
const SIDEBAR_WIDTH_KEY = 'tickflow:sidebar-width'
const DEFAULT_SIDEBAR_WIDTH = 240
const MIN_SIDEBAR_WIDTH = 180
const MAX_SIDEBAR_WIDTH = 320

function loadStoredTheme(): Theme {
  try {
    const saved = localStorage.getItem(THEME_STORAGE_KEY)
    if (saved === 'light' || saved === 'dark') return saved
  } catch {
    // Ignore storage access errors
  }
  return 'light'
}

function loadStoredSidebarWidth(): number {
  try {
    const raw = Number(localStorage.getItem(SIDEBAR_WIDTH_KEY))
    if (Number.isFinite(raw) && raw >= MIN_SIDEBAR_WIDTH && raw <= MAX_SIDEBAR_WIDTH) {
      return raw
    }
  } catch {
    // Ignore storage access errors
  }
  return DEFAULT_SIDEBAR_WIDTH
}

interface UIState {
  activeSmartListId: SmartListId | null
  activeListId: number | null
  activeTag: string | null
  activeCustomFilterId: number | null
  activeToolView: ActiveToolView
  searchQuery: string
  sortBy: TaskSortBy
  viewType: ViewType
  selectedTaskId: number | null
  isQuickAddOpen: boolean
  isFilterModalOpen: boolean
  sidebarWidth: number
  theme: Theme

  setActiveSmartList: (id: SmartListId) => void
  setActiveList: (id: number, viewType?: ViewType) => void
  setActiveTag: (tag: string) => void
  setActiveCustomFilter: (id: number) => void
  setActiveToolView: (view: ActiveToolView) => void
  setSearchQuery: (query: string) => void
  setSortBy: (sortBy: TaskSortBy) => void
  setViewType: (viewType: ViewType) => void
  setSelectedTask: (id: number | null) => void
  setQuickAddOpen: (open: boolean) => void
  setFilterModalOpen: (open: boolean) => void
  setSidebarWidth: (width: number) => void
  setTheme: (theme: Theme) => void
  toggleTheme: () => void
}

export const useUIStore = create<UIState>((set) => ({
  activeSmartListId: 'today',
  activeListId: null,
  activeTag: null,
  activeCustomFilterId: null,
  activeToolView: null,
  searchQuery: '',
  sortBy: 'default',
  viewType: 'list',
  selectedTaskId: null,
  isQuickAddOpen: false,
  isFilterModalOpen: false,
  sidebarWidth: loadStoredSidebarWidth(),
  theme: loadStoredTheme(),

  setActiveSmartList: (id) =>
    set({
      activeSmartListId: id,
      activeListId: null,
      activeTag: null,
      activeCustomFilterId: null,
      activeToolView: null,
      searchQuery: '',
      selectedTaskId: null,
    }),

  setActiveList: (id, viewType = 'list') =>
    set({
      activeListId: id,
      activeSmartListId: null,
      activeTag: null,
      activeCustomFilterId: null,
      activeToolView: null,
      viewType,
      searchQuery: '',
      selectedTaskId: null,
    }),

  setActiveTag: (tag) =>
    set({
      activeTag: tag,
      activeSmartListId: null,
      activeListId: null,
      activeCustomFilterId: null,
      activeToolView: null,
      searchQuery: '',
      selectedTaskId: null,
    }),

  setActiveCustomFilter: (id) =>
    set({
      activeCustomFilterId: id,
      activeSmartListId: null,
      activeListId: null,
      activeTag: null,
      activeToolView: null,
      searchQuery: '',
      selectedTaskId: null,
    }),

  setActiveToolView: (view) =>
    set({
      activeToolView: view,
      activeSmartListId: null,
      activeListId: null,
      activeTag: null,
      activeCustomFilterId: null,
      searchQuery: '',
      selectedTaskId: null,
    }),

  setSearchQuery: (query) =>
    set({ searchQuery: query }),

  setSortBy: (sortBy) =>
    set({ sortBy }),

  setViewType: (viewType) =>
    set({ viewType }),

  setSelectedTask: (id) =>
    set({ selectedTaskId: id }),

  setQuickAddOpen: (open) =>
    set({ isQuickAddOpen: open }),

  setFilterModalOpen: (open) =>
    set({ isFilterModalOpen: open }),

  setSidebarWidth: (width) => {
    const clamped = Math.max(MIN_SIDEBAR_WIDTH, Math.min(MAX_SIDEBAR_WIDTH, width))
    try {
      localStorage.setItem(SIDEBAR_WIDTH_KEY, String(clamped))
    } catch {
      // Ignore storage errors
    }
    set({ sidebarWidth: clamped })
  },

  setTheme: (theme) => {
    try {
      localStorage.setItem(THEME_STORAGE_KEY, theme)
    } catch {
      // Ignore storage errors
    }
    set({ theme })
  },

  toggleTheme: () =>
    set((state) => {
      const next: Theme = state.theme === 'dark' ? 'light' : 'dark'
      try {
        localStorage.setItem(THEME_STORAGE_KEY, next)
      } catch {
        // Ignore storage errors
      }
      return { theme: next }
    }),
}))
