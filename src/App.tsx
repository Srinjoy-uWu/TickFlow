import { useEffect } from 'react'
import { useUIStore } from '@stores/ui.store'
import { TitleBar } from '@components/layout/TitleBar'
import { Sidebar } from '@components/layout/Sidebar'
import { MainPanel } from '@components/layout/MainPanel'
import { RightPanel } from '@components/layout/RightPanel'

/**
 * Root application component.
 *
 * Layout: custom title bar + three-column body (sidebar | main | detail panel).
 * The right detail panel is conditionally rendered based on whether a task is selected.
 */
export default function App() {
  const theme = useUIStore((state) => state.theme)
  const selectedTaskId = useUIStore((state) => state.selectedTaskId)

  // Apply the theme class to the HTML element so CSS tokens update everywhere
  useEffect(() => {
    const root = document.documentElement
    if (theme === 'dark') {
      root.classList.add('dark')
    } else {
      root.classList.remove('dark')
    }
  }, [theme])

  // Listen for the global shortcut event from the main process
  useEffect(() => {
    const handleOpenQuickAdd = () => {
      useUIStore.getState().setQuickAddOpen(true)
    }

    window.api.on('open-quick-add', handleOpenQuickAdd)

    return () => {
      window.api.off('open-quick-add', handleOpenQuickAdd)
    }
  }, [])

  return (
    <div className="flex flex-col h-full bg-[var(--color-bg-app)]">
      <TitleBar />

      <div className="flex flex-1 overflow-hidden">
        <Sidebar />
        <MainPanel />
        {selectedTaskId !== null && <RightPanel taskId={selectedTaskId} />}
      </div>
    </div>
  )
}
