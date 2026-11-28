import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Flag, Calendar as CalendarIcon, Repeat, Sun, Trash2 } from 'lucide-react'
import { format } from 'date-fns'
import { toast } from 'sonner'
import { useUIStore } from '@stores/ui.store'
import { formatDueDateInfo, getNextPriority } from '@lib/taskUtils'
import type { Task, Priority } from '@/types'

interface TaskItemProps {
  task: Task
}

const PRIORITY_COLOURS: Record<Priority, string> = {
  none:   'text-[var(--color-text-secondary)]',
  low:    'text-[var(--color-priority-low)]',
  medium: 'text-[var(--color-priority-medium)]',
  high:   'text-[var(--color-priority-high)]',
}

/**
 * A single task row with TickTick-style hover quick-actions and completion feedback.
 */
export function TaskItem({ task }: TaskItemProps) {
  const queryClient = useQueryClient()
  const setSelectedTask = useUIStore((state) => state.setSelectedTask)
  const selectedTaskId = useUIStore((state) => state.selectedTaskId)

  const isSelected = selectedTaskId === task.id

  const invalidateTasks = () => {
    queryClient.invalidateQueries({ queryKey: ['tasks'] })
    queryClient.invalidateQueries({ queryKey: ['task', task.id] })
    queryClient.invalidateQueries({ queryKey: ['lists'] })
  }

  const toggleComplete = useMutation({
    mutationFn: () => window.api.tasks.toggleComplete(task.id),
    onSuccess: invalidateTasks,
  })

  const updateTask = useMutation({
    mutationFn: (patch: { dueDate?: string; priority?: Priority }) =>
      window.api.tasks.update({ id: task.id, ...patch }),
    onSuccess: invalidateTasks,
  })

  const deleteTask = useMutation({
    mutationFn: () => window.api.tasks.delete(task.id),
    onSuccess: () => {
      if (isSelected) setSelectedTask(null)
      invalidateTasks()
      toast.success('Task deleted')
    },
  })

  const handleCheckboxClick = (e: React.MouseEvent) => {
    e.stopPropagation()
    toggleComplete.mutate()
  }

  const handleScheduleToday = (e: React.MouseEvent) => {
    e.stopPropagation()
    updateTask.mutate({ dueDate: format(new Date(), 'yyyy-MM-dd') })
  }

  const handleCyclePriority = (e: React.MouseEvent) => {
    e.stopPropagation()
    updateTask.mutate({ priority: getNextPriority(task.priority) })
  }

  const handleDelete = (e: React.MouseEvent) => {
    e.stopPropagation()
    deleteTask.mutate()
  }

  return (
    <div
      role="button"
      tabIndex={0}
      aria-selected={isSelected}
      onClick={() => setSelectedTask(task.id)}
      onKeyDown={(e) => e.key === 'Enter' && setSelectedTask(task.id)}
      className={`
        group flex items-center gap-2.5 px-3 my-0.5
        min-h-[var(--task-row-min-height)] rounded-xl cursor-pointer
        border border-transparent
        transition-all duration-150
        ${
          isSelected
            ? 'bg-[var(--color-primary-light)] border-[var(--color-primary)]/30 shadow-sm'
            : 'hover:bg-[var(--color-bg-hover)] hover:border-[var(--color-border)] hover:shadow-sm'
        }
      `}
    >
      {/* Drag handle — visible on hover */}
      <span
        className="text-[var(--color-border)] shrink-0 opacity-0 group-hover:opacity-100 transition-opacity duration-150"
        aria-hidden
      >
        ⠿
      </span>

      {/* Checkbox */}
      <Checkbox
        checked={task.completed}
        priority={task.priority}
        onClick={handleCheckboxClick}
      />

      {/* Title */}
      <div className="flex-1 min-w-0">
        <span
          className={`
            block text-[14px] truncate transition-colors duration-200
            ${task.completed ? 'line-through text-[var(--color-text-secondary)]' : 'text-[var(--color-text-primary)]'}
          `}
        >
          {task.title}
        </span>
      </div>

      {/* Hover quick-actions */}
      {!task.completed && (
        <div className="flex items-center gap-1 shrink-0 opacity-0 group-hover:opacity-100 transition-opacity duration-150">
          <button
            type="button"
            aria-label="Schedule for today"
            title="Schedule for Today"
            onClick={handleScheduleToday}
            className="icon-touch p-1.5 rounded-md text-[var(--color-text-secondary)] hover:text-[var(--color-primary)] hover:bg-[var(--color-bg-surface)]"
          >
            <Sun size={13} />
          </button>
          <button
            type="button"
            aria-label="Cycle priority"
            title="Cycle Priority"
            onClick={handleCyclePriority}
            className="icon-touch p-1.5 rounded-md text-[var(--color-text-secondary)] hover:text-[var(--color-priority-high)] hover:bg-[var(--color-bg-surface)]"
          >
            <Flag size={13} />
          </button>
          <button
            type="button"
            aria-label="Delete task"
            title="Delete Task"
            onClick={handleDelete}
            className="icon-touch p-1.5 rounded-md text-[var(--color-text-secondary)] hover:text-[var(--color-overdue)] hover:bg-[var(--color-bg-surface)]"
          >
            <Trash2 size={13} />
          </button>
        </div>
      )}

      {/* Tags */}
      {task.tags.length > 0 && (
        <div className="flex gap-1 shrink-0">
          {task.tags.slice(0, 2).map((tag) => (
            <TagBadge key={tag} label={tag} />
          ))}
        </div>
      )}

      {/* Repeat indicator */}
      {task.recurrenceRule && (
        <Repeat
          size={12}
          className="shrink-0 text-[var(--color-text-secondary)]"
          aria-label="Recurring task"
        />
      )}

      {/* Priority flag */}
      {task.priority !== 'none' && (
        <Flag
          size={13}
          className={`shrink-0 ${PRIORITY_COLOURS[task.priority]}`}
          fill="currentColor"
        />
      )}

      {/* Due date & time */}
      {task.dueDate && (
        <DueDateBadge
          dueDate={task.dueDate}
          dueTime={task.dueTime}
          completed={task.completed}
        />
      )}
    </div>
  )
}

interface CheckboxProps {
  checked: boolean
  priority: Priority
  onClick: (e: React.MouseEvent) => void
}

const CHECKBOX_BORDER_COLOURS: Record<Priority, string> = {
  none:   'border-[var(--color-border)]',
  low:    'border-[var(--color-priority-low)]',
  medium: 'border-[var(--color-priority-medium)]',
  high:   'border-[var(--color-priority-high)]',
}

function Checkbox({ checked, priority, onClick }: CheckboxProps) {
  return (
    <button
      aria-label={checked ? 'Mark incomplete' : 'Mark complete'}
      onClick={onClick}
      className={`
        shrink-0 w-[18px] h-[18px] rounded-[5px] border-2 flex items-center justify-center
        transition-all duration-200 active:scale-90 hover:scale-110
        hover:shadow-[0_0_8px_rgba(52,199,89,0.45)]
        ${checked
          ? 'bg-[var(--color-success)] border-[var(--color-success)]'
          : CHECKBOX_BORDER_COLOURS[priority]
        }
        hover:border-[var(--color-success)]
      `}
    >
      {checked && (
        <svg width="10" height="8" viewBox="0 0 10 8" fill="none">
          <path
            d="M1 4L3.5 6.5L9 1"
            stroke="white"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      )}
    </button>
  )
}

function TagBadge({ label }: { label: string }) {
  return (
    <span className="inline-flex items-center px-1.5 py-0.5 rounded-full text-[11px] font-medium bg-[var(--color-primary-light)] text-[var(--color-primary)]">
      #{label}
    </span>
  )
}

interface DueDateBadgeProps {
  dueDate: string
  dueTime: string | null
  completed: boolean
}

function DueDateBadge({ dueDate, dueTime, completed }: DueDateBadgeProps) {
  const { label, status } = formatDueDateInfo(dueDate, completed)

  const colourClass =
    status === 'completed'
      ? 'text-[var(--color-text-secondary)]'
      : status === 'overdue'
      ? 'text-[var(--color-overdue)]'
      : status === 'today'
      ? 'text-[var(--color-due-today)]'
      : 'text-[var(--color-text-secondary)]'

  return (
    <span className={`flex items-center gap-1 text-[12px] font-medium shrink-0 ${colourClass}`}>
      <CalendarIcon size={11} />
      {label}
      {dueTime ? ` · ${dueTime}` : ''}
    </span>
  )
}
