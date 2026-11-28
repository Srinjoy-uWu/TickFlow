import { create } from 'zustand'
import type { SmartListId, Theme } from '@/types'

/**
 * UI state store — tracks which view/task is active, theme, modal visibility.
 * This is intentionally separate from data stores (tasks, habits, etc.) so
 * UI changes don't trigger unnecessary data re-renders.
 */
interface UIState {
  // ── Active navigation ──────────────────────────────────────────────────────
  activeSmartListId: SmartListId | null
  activeListId: number | null

  // ── Task detail panel ──────────────────────────────────────────────────────
  selectedTaskId: number | null

  // ── Quick-add overlay ──────────────────────────────────────────────────────
  isQuickAddOpen: boolean

  // ── Theme ──────────────────────────────────────────────────────────────────
  theme: Theme

  // ── Actions ───────────────────────────────────────────────────────────────
  setActiveSmartList: (id: SmartListId) => void
  setActiveList: (id: number) => void
  setSelectedTask: (id: number | null) => void
  setQuickAddOpen: (open: boolean) => void
  setTheme: (theme: Theme) => void
}

export const useUIStore = create<UIState>((set) => ({
  activeSmartListId: 'today',
  activeListId: null,
  selectedTaskId: null,
  isQuickAddOpen: false,
  theme: 'light',

  setActiveSmartList: (id) =>
    set({ activeSmartListId: id, activeListId: null, selectedTaskId: null }),

  setActiveList: (id) =>
    set({ activeListId: id, activeSmartListId: null, selectedTaskId: null }),

  setSelectedTask: (id) =>
    set({ selectedTaskId: id }),

  setQuickAddOpen: (open) =>
    set({ isQuickAddOpen: open }),

  setTheme: (theme) =>
    set({ theme }),
}))
