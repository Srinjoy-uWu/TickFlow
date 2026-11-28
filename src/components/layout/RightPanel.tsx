import { X } from 'lucide-react'
import { useUIStore } from '@stores/ui.store'
import { TaskDetail } from '@components/tasks/TaskDetail'

interface RightPanelProps {
  taskId: number
}

/**
 * Right detail panel — hosts the full TaskDetail editor when a task is selected.
 */
export function RightPanel({ taskId }: RightPanelProps) {
  const setSelectedTask = useUIStore((state) => state.setSelectedTask)

  return (
    <aside
      className="
        animate-slide-in-right
        flex flex-col shrink-0 overflow-hidden
        bg-[var(--color-bg-surface)]
        border-l border-[var(--color-border)]
        shadow-[-4px_0_16px_rgba(0,0,0,0.04)]
      "
      style={{ width: 'var(--detail-panel-width)' }}
    >
      <div className="flex items-center justify-between px-4 py-3 border-b border-[var(--color-border)] shrink-0">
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

      <TaskDetail taskId={taskId} />
    </aside>
  )
}
