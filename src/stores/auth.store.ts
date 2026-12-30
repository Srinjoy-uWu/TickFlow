import { create } from 'zustand'
import type { User } from '@supabase/supabase-js'
import { getCurrentCloudUser, getLastSyncTime } from '@lib/cloudSync'

interface AuthState {
  user: User | null
  lastSyncedAt: string | null
  isSyncing: boolean
  setUser: (user: User | null) => void
  setLastSyncedAt: (iso: string | null) => void
  setSyncing: (syncing: boolean) => void
  refreshUser: () => Promise<void>
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  lastSyncedAt: getLastSyncTime(),
  isSyncing: false,
  setUser: (user) => set({ user }),
  setLastSyncedAt: (lastSyncedAt) => set({ lastSyncedAt }),
  setSyncing: (isSyncing) => set({ isSyncing }),
  refreshUser: async () => {
    const user = await getCurrentCloudUser()
    set({ user })
  },
}))
