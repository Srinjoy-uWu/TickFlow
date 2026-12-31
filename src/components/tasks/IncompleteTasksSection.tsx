import { useMemo, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { AlertCircle, ChevronDown, ChevronUp } from 'lucide-react'
import { useUIStore } from '@stores/ui.store'
import { TaskItem } from './TaskItem'
import type { Task } from '@/types'

/**
 * Separate flat window above the Completed stack showing incomplete (overdue)
 * tasks across Inbox, Today, Tomorrow, and other task views — never stacked.
 */
export function IncompleteTasksSection() {
  const [collapsed, setCollapsed] = useState(false)
  const { activeListId, activeSmartListId } = useUIStore()

  const { data: incompleteTasks = [] } = useQuery<Task[]>({
    queryKey: ['tasks', 'smart', 'incomplete'],
    queryFn: () => window.api.tasks.getBySmartList('incomplete'),
  })

  const filtered = useMemo(() => {
    const base =
      activeListId !== null
        ? incompleteTasks.filter((t) => t.listId === activeListId)
        : incompleteTasks
    return base.filter((t) => !t.completed && !t.wontDo)
  }, [incompleteTasks, activeListId])

  if (activeSmartListId === 'completed' || filtered.length === 0) {
    return null
  }

  return (
    <div className="px-4 pb-2 pt-1.5 shrink-0 border-t border-[var(--color-border)]/60">
      <div className="flex items-center justify-between mb-1.5 px-1">
        <button
          type="button"
          onClick={() => setCollapsed((v) => !v)}
          className="flex items-center gap-1.5 text-[11.5px] font-semibold text-rose-500/90 hover:text-rose-400 transition-colors"
        >
          <AlertCircle size={13} className="text-rose-500" />
          <span>Incomplete</span>
          <span className="px-1.5 py-px rounded-full text-[10.5px] bg-rose-500/15 text-rose-500 tabular-nums">
            {filtered.length}
          </span>
          {collapsed ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
        </button>
      </div>

      {!collapsed && (
        <div className="max-h-40 overflow-y-auto fluid-scroll space-y-0.5 pr-0.5 rounded-xl border border-[var(--color-border)]/80 bg-[var(--color-bg-popover)]/60 p-1">
          {filtered.map((task) => (
            <TaskItem key={task.id} task={task} />
          ))}
        </div>
      )}
    </div>
  )
}
