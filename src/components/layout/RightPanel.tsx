import { X } from 'lucide-react'
import { useUIStore } from '@stores/ui.store'

interface RightPanelProps {
  taskId: number
}

/**
 * Right detail panel — shows full task details when a task is selected.
 * Placeholder content until the full TaskDetail component is built.
 */
export function RightPanel({ taskId }: RightPanelProps) {
  const setSelectedTask = useUIStore((state) => state.setSelectedTask)

  return (
    <aside
      className="
        flex flex-col shrink-0 overflow-y-auto
        bg-[var(--color-bg-surface)]
        border-l border-[var(--color-border)]
      "
      style={{ width: 'var(--detail-panel-width)' }}
    >
      {/* Panel header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-[var(--color-border)]">
        <span className="text-[13px] font-medium text-[var(--color-text-secondary)]">
          Task Detail
        </span>
        <button
          aria-label="Close detail panel"
          onClick={() => setSelectedTask(null)}
          className="text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] transition-colors"
        >
          <X size={16} />
        </button>
      </div>

      {/* Placeholder — TaskDetail component will go here in Phase 1 */}
      <div className="p-4 text-[var(--color-text-secondary)] text-[13px]">
        Task #{taskId} details coming soon.
      </div>
    </aside>
  )
}
