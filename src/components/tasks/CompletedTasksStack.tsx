import { useState, useMemo } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { CheckCircle2, ChevronDown, ChevronUp, RotateCcw } from 'lucide-react'
import { useUIStore } from '@stores/ui.store'
import type { Task } from '@/types'

/**
 * Compact stacked window below the middle tasks list showing completed tasks
 * (most recently completed on top), expandable on click.
 */
export function CompletedTasksStack() {
  const [expanded, setExpanded] = useState(false)
  const queryClient = useQueryClient()
  const { activeListId, activeSmartListId, setSelectedTask } = useUIStore()

  const { data: completedTasks = [] } = useQuery<Task[]>({
    queryKey: ['tasks', 'smart', 'completed'],
    queryFn: () => window.api.tasks.getBySmartList('completed'),
  })

  const restoreComplete = useMutation({
    mutationFn: (taskId: number) => window.api.tasks.toggleComplete(taskId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tasks'] })
      queryClient.invalidateQueries({ queryKey: ['lists'] })
      window.api.widgets.notifyTasksChanged()
    },
  })

  const filtered = useMemo(() => {
    const base =
      activeListId !== null
        ? completedTasks.filter((t) => t.listId === activeListId)
        : completedTasks
    return [...base].sort(
      (a, b) =>
        new Date(b.completedAt ?? b.updatedAt).getTime() -
        new Date(a.completedAt ?? a.updatedAt).getTime()
    )
  }, [completedTasks, activeListId])

  if (activeSmartListId === 'completed' || filtered.length === 0) {
    return null
  }

  return (
    <div className="px-4 pb-3 pt-1.5 shrink-0 border-t border-[var(--color-border)]/60">
      <div className="flex items-center justify-between mb-1.5 px-1">
        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          className="flex items-center gap-1.5 text-[11.5px] font-semibold text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] transition-colors"
        >
          <CheckCircle2 size={13} className="text-[var(--color-success)]" />
          <span>Completed</span>
          <span className="px-1.5 py-px rounded-full text-[10.5px] bg-[var(--color-bg-input)] text-[var(--color-text-secondary)] tabular-nums">
            {filtered.length}
          </span>
          {expanded ? <ChevronDown size={12} /> : <ChevronUp size={12} />}
        </button>

        {filtered.length > 1 && (
          <button
            type="button"
            onClick={() => setExpanded((v) => !v)}
            className="text-[11px] text-[var(--color-text-secondary)] hover:text-[var(--color-primary)] transition-colors"
          >
            {expanded ? 'Stack' : 'View all'}
          </button>
        )}
      </div>

      <div
        className={`relative transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
          expanded
            ? 'max-h-40 overflow-y-auto fluid-scroll space-y-1 pr-0.5'
            : 'pb-2.5 cursor-pointer'
        }`}
        onClick={() => {
          if (!expanded && filtered.length > 1) setExpanded(true)
        }}
      >
        {(expanded ? filtered : filtered.slice(0, 3)).map((task, idx) => (
          <div
            key={task.id}
            onClick={(e) => {
              if (!expanded && filtered.length > 1 && idx === 0) return
              e.stopPropagation()
              setSelectedTask(task.id)
            }}
            style={
              expanded
                ? undefined
                : {
                    transform: `translateY(${idx * 4}px) scale(${1 - idx * 0.025})`,
                    zIndex: 20 - idx,
                    opacity: 1 - idx * 0.2,
                  }
            }
            className={`${
              expanded ? 'relative' : idx === 0 ? 'relative' : 'absolute inset-x-0 top-0 pointer-events-none'
            } flex items-center gap-2 px-3 py-2 rounded-xl border border-[var(--color-border)] bg-[var(--color-bg-popover)] shadow-sm transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]`}
          >
            <button
              type="button"
              title="Mark incomplete"
              aria-label={`Restore ${task.title}`}
              onClick={(e) => {
                e.stopPropagation()
                restoreComplete.mutate(task.id)
              }}
              className="shrink-0 w-4 h-4 rounded-[4px] bg-[var(--color-success)] text-white flex items-center justify-center hover:opacity-85"
            >
              <RotateCcw size={10} />
            </button>
            <span className="flex-1 min-w-0 truncate text-[12.5px] line-through text-[var(--color-text-secondary)]">
              {task.title}
            </span>
          </div>
        ))}
      </div>
    </div>
  )
}
