import { useState, useEffect, KeyboardEvent } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { format } from 'date-fns'
import { ExternalLink, Pin, PinOff, Plus, X, Check } from 'lucide-react'
import type { Priority, Task } from '@/types'

type WidgetView = 'today' | 'inbox'

const PRIORITY_DOT: Record<Priority, string> = {
  none: 'border-[var(--color-border)]',
  low: 'border-[var(--color-priority-low)]',
  medium: 'border-[var(--color-priority-medium)]',
  high: 'border-[var(--color-priority-high)]',
}

/**
 * Floating Desktop Tasks Widget — glanceable Today/Inbox list with Pin-on-Top and inline quick-add.
 */
export function TasksDesktopWidget() {
  const queryClient = useQueryClient()
  const [view, setView] = useState<WidgetView>('today')
  const [pinned, setPinned] = useState(false)
  const [quickTitle, setQuickTitle] = useState('')

  const { data: tasks = [] } = useQuery<Task[]>({
    queryKey: ['widget-tasks', view],
    queryFn: () => window.api.tasks.getBySmartList(view),
  })

  // Stay in sync with main window mutations
  useEffect(() => {
    const onTasksUpdated = () => {
      queryClient.invalidateQueries({ queryKey: ['widget-tasks'] })
    }
    window.api.on('tasks-updated', onTasksUpdated)
    return () => window.api.off('tasks-updated', onTasksUpdated)
  }, [queryClient])

  const toggleComplete = useMutation({
    mutationFn: (taskId: number) => window.api.tasks.toggleComplete(taskId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['widget-tasks'] })
      window.api.widgets.notifyTasksChanged()
    },
  })

  const createTask = useMutation({
    mutationFn: (title: string) =>
      window.api.tasks.create({
        title,
        dueDate: view === 'today' ? format(new Date(), 'yyyy-MM-dd') : undefined,
      }),
    onSuccess: () => {
      setQuickTitle('')
      queryClient.invalidateQueries({ queryKey: ['widget-tasks'] })
      window.api.widgets.notifyTasksChanged()
    },
  })

  const handleTogglePin = async () => {
    const next = await window.api.widgets.setAlwaysOnTop(!pinned)
    setPinned(next)
  }

  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && quickTitle.trim()) {
      e.preventDefault()
      createTask.mutate(quickTitle.trim())
    }
  }

  return (
    <div className="flex flex-col h-full bg-[var(--color-bg-surface)] border border-[var(--color-border)] select-none overflow-hidden">
      {/* Draggable header */}
      <div className="drag-region flex items-center justify-between px-3 py-2 bg-[var(--color-bg-sidebar)] border-b border-[var(--color-border)]">
        <div className="no-drag flex items-center gap-1 rounded-md bg-[var(--color-bg-app)] p-0.5 border border-[var(--color-border)]">
          {(['today', 'inbox'] as WidgetView[]).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setView(tab)}
              className={`px-2 py-0.5 rounded text-[11px] font-medium capitalize transition-colors ${
                view === tab
                  ? 'bg-[var(--color-bg-surface)] text-[var(--color-primary)]'
                  : 'text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>

        <div className="no-drag flex items-center gap-1">
          <button
            type="button"
            title={pinned ? 'Unpin from top' : 'Pin always on top'}
            aria-label={pinned ? 'Unpin from top' : 'Pin always on top'}
            onClick={handleTogglePin}
            className={`p-1 rounded transition-colors ${
              pinned
                ? 'text-[var(--color-primary)] bg-[var(--color-primary-light)]'
                : 'text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] hover:bg-[var(--color-bg-hover)]'
            }`}
          >
            {pinned ? <Pin size={12} /> : <PinOff size={12} />}
          </button>

          <button
            type="button"
            title="Open TickFlow"
            aria-label="Open main window"
            onClick={() => window.api.widgets.focusMain()}
            className="p-1 rounded text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] hover:bg-[var(--color-bg-hover)]"
          >
            <ExternalLink size={12} />
          </button>

          <button
            type="button"
            title="Close widget"
            aria-label="Close widget"
            onClick={() => window.api.widgets.closeCurrent()}
            className="p-1 rounded text-[var(--color-text-secondary)] hover:text-[var(--color-overdue)] hover:bg-[var(--color-bg-hover)]"
          >
            <X size={12} />
          </button>
        </div>
      </div>

      {/* Inline quick-add */}
      <div className="px-2.5 pt-2 pb-1.5 border-b border-[var(--color-border)]">
        <div className="flex items-center gap-2 px-2.5 h-8 rounded-md bg-[var(--color-bg-input)]">
          <Plus size={13} className="text-[var(--color-text-secondary)] shrink-0" />
          <input
            type="text"
            value={quickTitle}
            onChange={(e) => setQuickTitle(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={`Add to ${view === 'today' ? 'Today' : 'Inbox'}…`}
            className="flex-1 bg-transparent border-none outline-none text-[12.5px] text-[var(--color-text-primary)] placeholder:text-[var(--color-text-secondary)]"
          />
        </div>
      </div>

      {/* Task rows */}
      <div className="flex-1 overflow-y-auto px-2 py-1.5 space-y-0.5">
        {tasks.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-center py-8 text-[12px] text-[var(--color-text-secondary)]">
            All clear for {view === 'today' ? 'today' : 'inbox'}
          </div>
        ) : (
          tasks.map((task) => (
            <div
              key={task.id}
              className="flex items-center gap-2 px-2 py-1.5 rounded-md hover:bg-[var(--color-bg-hover)] transition-colors"
            >
              <button
                type="button"
                aria-label="Toggle task complete"
                onClick={() => toggleComplete.mutate(task.id)}
                className={`shrink-0 w-4 h-4 rounded-[4px] border-[1.6px] flex items-center justify-center transition-colors ${
                  task.completed
                    ? 'bg-[var(--color-success)] border-[var(--color-success)] text-white'
                    : `${PRIORITY_DOT[task.priority]} hover:border-[var(--color-success)]`
                }`}
              >
                {task.completed && <Check size={10} strokeWidth={2.5} />}
              </button>

              <span className="flex-1 min-w-0 text-[12.5px] text-[var(--color-text-primary)] truncate">
                {task.title}
              </span>

              {task.dueTime && (
                <span className="text-[10.5px] text-[var(--color-text-secondary)] shrink-0">
                  {task.dueTime}
                </span>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  )
}
