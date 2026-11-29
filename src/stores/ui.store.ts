import { create } from 'zustand'
import type { ActiveToolView, SmartListId, Theme, ViewType } from '@/types'
import type { TaskSortBy } from '@lib/taskUtils'

const THEME_STORAGE_KEY = 'tickflow:theme'
const ACCENT_STORAGE_KEY = 'tickflow:accent-color'
const DEFAULT_SMART_LIST_KEY = 'tickflow:default-smart-list'
const DEFAULT_VIEW_KEY = 'tickflow:default-view'
const NOTIFICATIONS_KEY = 'tickflow:notifications'
const SOUND_KEY = 'tickflow:sound'
const MINIMIZE_TO_TRAY_KEY = 'tickflow:minimize-to-tray'
const LAUNCH_ON_STARTUP_KEY = 'tickflow:launch-on-startup'
const SIDEBAR_WIDTH_KEY = 'tickflow:sidebar-width'
const DEFAULT_SIDEBAR_WIDTH = 240
const MIN_SIDEBAR_WIDTH = 180
const MAX_SIDEBAR_WIDTH = 320

function loadStoredString(key: string, fallback: string): string {
  try {
    return localStorage.getItem(key) ?? fallback
  } catch {
    return fallback
  }
}

function loadStoredBoolean(key: string, fallback: boolean): boolean {
  try {
    const val = localStorage.getItem(key)
    if (val === 'true') return true
    if (val === 'false') return false
  } catch {
    // Ignore storage access errors
  }
  return fallback
}

function saveStorage(key: string, value: string) {
  try {
    localStorage.setItem(key, value)
  } catch {
    // Ignore storage errors
  }
}

function loadStoredTheme(): Theme {
  try {
    const saved = localStorage.getItem(THEME_STORAGE_KEY)
    if (saved === 'light' || saved === 'dark') return saved
  } catch {
    // Ignore storage access errors
  }
  return 'dark'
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
  accentColor: string
  defaultSmartList: SmartListId
  defaultView: ViewType
  notificationsEnabled: boolean
  soundEnabled: boolean
  minimizeToTray: boolean
  launchOnStartup: boolean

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
  setAccentColor: (hex: string) => void
  setDefaultSmartList: (id: SmartListId) => void
  setDefaultView: (view: ViewType) => void
  setNotificationsEnabled: (enabled: boolean) => void
  setSoundEnabled: (enabled: boolean) => void
  setMinimizeToTray: (enabled: boolean) => void
  setLaunchOnStartup: (enabled: boolean) => void
}

const initialSmartList = loadStoredString(DEFAULT_SMART_LIST_KEY, 'today') as SmartListId
const initialView = loadStoredString(DEFAULT_VIEW_KEY, 'list') as ViewType

export const useUIStore = create<UIState>((set) => ({
  activeSmartListId: initialSmartList,
  activeListId: null,
  activeTag: null,
  activeCustomFilterId: null,
  activeToolView: null,
  searchQuery: '',
  sortBy: 'default',
  viewType: initialView,
  selectedTaskId: null,
  isQuickAddOpen: false,
  isFilterModalOpen: false,
  sidebarWidth: loadStoredSidebarWidth(),
  theme: loadStoredTheme(),
  accentColor: loadStoredString(ACCENT_STORAGE_KEY, '#4772FA'),
  defaultSmartList: initialSmartList,
  defaultView: initialView,
  notificationsEnabled: loadStoredBoolean(NOTIFICATIONS_KEY, true),
  soundEnabled: loadStoredBoolean(SOUND_KEY, true),
  minimizeToTray: loadStoredBoolean(MINIMIZE_TO_TRAY_KEY, true),
  launchOnStartup: loadStoredBoolean(LAUNCH_ON_STARTUP_KEY, false),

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
      saveStorage(THEME_STORAGE_KEY, next)
      return { theme: next }
    }),

  setAccentColor: (hex) => {
    saveStorage(ACCENT_STORAGE_KEY, hex)
    set({ accentColor: hex })
  },

  setDefaultSmartList: (id) => {
    saveStorage(DEFAULT_SMART_LIST_KEY, id)
    set({ defaultSmartList: id })
  },

  setDefaultView: (view) => {
    saveStorage(DEFAULT_VIEW_KEY, view)
    set({ defaultView: view })
  },

  setNotificationsEnabled: (enabled) => {
    saveStorage(NOTIFICATIONS_KEY, String(enabled))
    set({ notificationsEnabled: enabled })
  },

  setSoundEnabled: (enabled) => {
    saveStorage(SOUND_KEY, String(enabled))
    set({ soundEnabled: enabled })
  },

  setMinimizeToTray: (enabled) => {
    saveStorage(MINIMIZE_TO_TRAY_KEY, String(enabled))
    set({ minimizeToTray: enabled })
  },

  setLaunchOnStartup: (enabled) => {
    saveStorage(LAUNCH_ON_STARTUP_KEY, String(enabled))
    set({ launchOnStartup: enabled })
  },
}))
