import { useEffect, useRef } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { Toaster } from 'sonner'
import { useUIStore } from '@stores/ui.store'
import { getAccentPreset } from '@lib/exportUtils'
import { TitleBar } from '@components/layout/TitleBar'
import { IconRail } from '@components/layout/IconRail'
import { Sidebar } from '@components/layout/Sidebar'
import { MainPanel } from '@components/layout/MainPanel'
import { RightPanel } from '@components/layout/RightPanel'
import { QuickAddModal } from '@components/tasks/QuickAddModal'
import { SmartFilterModal } from '@components/tasks/SmartFilterModal'

/**
 * Root application component — TickTick-faithful 4-column desktop layout:
 *   IconRail (48px) | Sidebar (240px) | MainPanel (flex) | RightPanel (380px)
 */
export default function App() {
  const queryClient = useQueryClient()
  const theme = useUIStore((state) => state.theme)
  const accentColor = useUIStore((state) => state.accentColor)
  const selectedTaskId = useUIStore((state) => state.selectedTaskId)
  const searchInputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    const root = document.documentElement
    if (theme === 'dark') {
      root.classList.add('dark')
    } else {
      root.classList.remove('dark')
    }
  }, [theme])

  useEffect(() => {
    const preset = getAccentPreset(accentColor)
    const root = document.documentElement
    root.style.setProperty('--color-primary', preset.hex)
    root.style.setProperty('--color-primary-hover', preset.hoverHex)
    root.style.setProperty('--color-primary-light', preset.lightRgba)
    root.style.setProperty('--color-due-today', preset.hex)
  }, [accentColor])

  useEffect(() => {
    window.api.settings
      .getPreferences()
      .then((prefs) => {
        const store = useUIStore.getState()
        if (prefs.accentColor) store.setAccentColor(prefs.accentColor)
        if (prefs.defaultSmartList) store.setDefaultSmartList(prefs.defaultSmartList)
        if (prefs.defaultView) store.setDefaultView(prefs.defaultView)
        store.setNotificationsEnabled(prefs.notificationsEnabled)
        store.setSoundEnabled(prefs.soundEnabled)
        store.setMinimizeToTray(prefs.minimizeToTray)
        store.setLaunchOnStartup(prefs.launchOnStartup)
      })
      .catch(() => {
        // Ignore if preferences are not yet initialized
      })
  }, [])

  useEffect(() => {
    const handleOpenQuickAdd = () => {
      useUIStore.getState().setQuickAddOpen(true)
    }
    const handleTasksUpdated = () => {
      queryClient.invalidateQueries({ queryKey: ['tasks'] })
      queryClient.invalidateQueries({ queryKey: ['lists'] })
    }

    window.api.on('open-quick-add', handleOpenQuickAdd)
    window.api.on('tasks-updated', handleTasksUpdated)

    return () => {
      window.api.off('open-quick-add', handleOpenQuickAdd)
      window.api.off('tasks-updated', handleTasksUpdated)
    }
  }, [queryClient])

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const mod = e.ctrlKey || e.metaKey

      if (mod && e.key === '/') {
        e.preventDefault()
        searchInputRef.current?.focus()
        return
      }

      if (mod && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        searchInputRef.current?.focus()
        return
      }

      if (mod && e.shiftKey && e.key.toLowerCase() === 'p') {
        e.preventDefault()
        useUIStore.getState().setActiveToolView('pomodoro')
        return
      }

      if (mod && e.key === ',') {
        e.preventDefault()
        useUIStore.getState().setActiveToolView('settings')
        return
      }

      if (mod && !e.shiftKey && !e.altKey) {
        const smartMap: Record<string, 'inbox' | 'today' | 'tomorrow' | 'next7days'> = {
          '1': 'inbox',
          '2': 'today',
          '3': 'tomorrow',
          '4': 'next7days',
        }
        const target = smartMap[e.key]
        if (target) {
          e.preventDefault()
          useUIStore.getState().setActiveSmartList(target)
          return
        }
      }

      if (e.key !== 'Escape') return
      const tag = (e.target as HTMLElement | null)?.tagName
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return
      const state = useUIStore.getState()
      if (state.selectedTaskId !== null && !state.isQuickAddOpen) {
        state.setSelectedTask(null)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])

  return (
    <div className="flex flex-col h-full bg-[var(--color-bg-app)]">
      <TitleBar />

      <div className="flex flex-1 overflow-hidden">
        <IconRail onFocusSearch={() => searchInputRef.current?.focus()} />
        <Sidebar searchInputRef={searchInputRef} />
        <MainPanel />
        <RightPanel taskId={selectedTaskId} />
      </div>

      <QuickAddModal />
      <SmartFilterModal />
      <Toaster position="bottom-right" richColors />
    </div>
  )
}
