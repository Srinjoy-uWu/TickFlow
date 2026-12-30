import { useState, useEffect, KeyboardEvent } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { format } from 'date-fns'
import { ExternalLink, Pin, PinOff, Plus, X, Check, Eye, Flag, Trash2 } from 'lucide-react'
import { parseTaskInput } from '@lib/taskParser'
import { formatDueDateInfo } from '@lib/taskUtils'
import { getNextOpacity } from '@lib/widgetUtils'
import type { Priority, Task } from '@/types'

type WidgetView = 'today' | 'inbox' | 'next7days'

const TAB_LABELS: { id: WidgetView; label: string }[] = [
  { id: 'today', label: 'Today' },
  { id: 'inbox', label: 'Inbox' },
  { id: 'next7days', label: 'Next 7' },
]

const PRIORITY_DOT: Record<Priority, string> = {
  none: 'border-[var(--color-border)]',
  low: 'border-[var(--color-priority-low)]',
  medium: 'border-[var(--color-priority-medium)]',
  high: 'border-[var(--color-priority-high)]',
}

const PRIORITY_FLAG: Record<Priority, string> = {
  none: '',
  low: 'text-[var(--color-priority-low)]',
  medium: 'text-[var(--color-priority-medium)]',
  high: 'text-[var(--color-priority-high)]',
}

/**
 * Floating Desktop Tasks Widget — glanceable Today/Inbox/Next-7 list with
 * Pin-on-Top, Opacity cycle, NLP quick-add, and real-time sync.
 */
export function TasksDesktopWidget() {
  const queryClient = useQueryClient()
  const [view, setView] = useState<WidgetView>('today')
  const [pinned, setPinned] = useState(true)
  const [opacity, setOpacity] = useState(() => {
    try {
      const saved = Number(localStorage.getItem('tickflow:widget-opacity'))
      return Number.isFinite(saved) && saved >= 0.4 && saved <= 1 ? saved : 1
    } catch {
      return 1
    }
  })
  const [quickTitle, setQuickTitle] = useState('')

  const { data: tasks = [] } = useQuery<Task[]>({
    queryKey: ['widget-tasks', view],
    queryFn: () => window.api.tasks.getBySmartList(view),
  })

  // Apply saved native window opacity on mount
  useEffect(() => {
    void window.api.widgets.setOpacity(opacity)
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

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

  const deleteTask = useMutation({
    mutationFn: (taskId: number) => window.api.tasks.delete(taskId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['widget-tasks'] })
      window.api.widgets.notifyTasksChanged()
    },
  })

  const createTask = useMutation({
    mutationFn: (rawInput: string) => {
      const parsed = parseTaskInput(rawInput)
      const fallbackDue =
        !parsed.dueDate && view === 'today' ? format(new Date(), 'yyyy-MM-dd') : undefined

      return window.api.tasks.create({
        title: parsed.title,
        priority: parsed.priority,
        dueDate: parsed.dueDate ?? fallbackDue,
        dueTime: parsed.dueTime ?? undefined,
        tags: parsed.tags,
      })
    },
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

  const handleCycleOpacity = async () => {
    const next = await window.api.widgets.setOpacity(getNextOpacity(opacity))
    try {
      localStorage.setItem('tickflow:widget-opacity', String(next))
    } catch {
      // Ignore storage errors
    }
    setOpacity(next)
  }

  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && quickTitle.trim()) {
      e.preventDefault()
      createTask.mutate(quickTitle.trim())
    }
  }

  return (
    <div
      className="aurora-glass flex flex-col h-full select-none overflow-hidden transition-opacity duration-200 !rounded-none"
      style={{ opacity }}
    >
      {/* Draggable header */}
      <div
        data-tauri-drag-region
        className="drag-region flex items-center justify-between px-3 py-2 bg-[var(--color-bg-sidebar)] border-b border-[var(--color-border)]"
      >
        <div className="no-drag flex items-center gap-0.5 rounded-md bg-[var(--color-bg-app)] p-0.5 border border-[var(--color-border)]">
          {TAB_LABELS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setView(tab.id)}
              className={`px-2 py-0.5 rounded text-[11px] font-medium transition-colors ${
                view === tab.id
                  ? 'bg-[var(--color-bg-surface)] text-[var(--color-primary)]'
                  : 'text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="no-drag flex items-center gap-1" onMouseDown={(e) => e.stopPropagation()}>
          <button
            type="button"
            title={`Opacity: ${Math.round(opacity * 100)}% (click to cycle)`}
            aria-label="Cycle widget opacity"
            onClick={handleCycleOpacity}
            className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded text-[10px] font-medium text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] hover:bg-[var(--color-bg-hover)]"
          >
            <Eye size={10} />
            <span>{Math.round(opacity * 100)}%</span>
          </button>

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

      {/* Inline NLP quick-add */}
      <div className="px-2.5 pt-2 pb-1.5 border-b border-[var(--color-border)]">
        <div className="flex items-center gap-2 px-2.5 h-8 rounded-xl bg-[var(--color-bg-input)]">
          <Plus size={13} className="text-[var(--color-text-secondary)] shrink-0" />
          <input
            type="text"
            value={quickTitle}
            onChange={(e) => setQuickTitle(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={`Add to ${TAB_LABELS.find((t) => t.id === view)?.label}…`}
            className="flex-1 bg-transparent border-none outline-none text-[12.5px] text-[var(--color-text-primary)] placeholder:text-[var(--color-text-secondary)]"
          />
        </div>
      </div>

      {/* Task rows */}
      <div className="flex-1 overflow-y-auto overflow-x-hidden fluid-scroll px-2 py-1.5 space-y-0.5">
        {tasks.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-center py-8 text-[12px] text-[var(--color-text-secondary)]">
            All clear
          </div>
        ) : (
          tasks.map((task) => {
            const dueInfo = task.dueDate
              ? formatDueDateInfo(task.dueDate, task.completed)
              : null

            return (
              <div
                key={task.id}
                className="group flex items-center gap-2 px-2 py-1.5 rounded-md hover:bg-[var(--color-bg-hover)] transition-colors"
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

                {task.priority !== 'none' && (
                  <Flag
                    size={10}
                    className={`shrink-0 ${PRIORITY_FLAG[task.priority]}`}
                    fill="currentColor"
                  />
                )}

                {dueInfo && (
                  <span
                    className={`text-[10.5px] shrink-0 ${
                      dueInfo.status === 'overdue'
                        ? 'text-[var(--color-overdue)] font-medium'
                        : 'text-[var(--color-text-secondary)]'
                    }`}
                  >
                    {dueInfo.label}
                    {task.dueTime ? ` ${task.dueTime}` : ''}
                  </span>
                )}

                <button
                  type="button"
                  aria-label="Delete task"
                  onClick={() => deleteTask.mutate(task.id)}
                  className="opacity-0 group-hover:opacity-100 p-0.5 rounded text-[var(--color-text-secondary)] hover:text-[var(--color-overdue)] transition-opacity"
                >
                  <Trash2 size={11} />
                </button>
              </div>
            )
          })
        )}
      </div>
    </div>
  )
}
