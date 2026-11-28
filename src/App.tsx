import { useEffect } from 'react'
import { Toaster } from 'sonner'
import { useUIStore } from '@stores/ui.store'
import { TitleBar } from '@components/layout/TitleBar'
import { Sidebar } from '@components/layout/Sidebar'
import { MainPanel } from '@components/layout/MainPanel'
import { RightPanel } from '@components/layout/RightPanel'
import { QuickAddModal } from '@components/tasks/QuickAddModal'
import { SmartFilterModal } from '@components/tasks/SmartFilterModal'

/**
 * Root application component.
 */
export default function App() {
  const theme = useUIStore((state) => state.theme)
  const selectedTaskId = useUIStore((state) => state.selectedTaskId)

  useEffect(() => {
    const root = document.documentElement
    if (theme === 'dark') {
      root.classList.add('dark')
    } else {
      root.classList.remove('dark')
    }
  }, [theme])

  useEffect(() => {
    const handleOpenQuickAdd = () => {
      useUIStore.getState().setQuickAddOpen(true)
    }

    window.api.on('open-quick-add', handleOpenQuickAdd)

    return () => {
      window.api.off('open-quick-add', handleOpenQuickAdd)
    }
  }, [])

  // Close the right detail panel with Escape when not focused inside a form field
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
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
        <Sidebar />
        <MainPanel />
        {selectedTaskId !== null && <RightPanel taskId={selectedTaskId} />}
      </div>

      <QuickAddModal />
      <SmartFilterModal />
      <Toaster position="bottom-right" richColors />
    </div>
  )
}
