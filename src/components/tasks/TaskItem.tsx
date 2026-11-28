import { useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Flag, Calendar as CalendarIcon } from 'lucide-react'
import { format, isToday, isTomorrow, isPast } from 'date-fns'
import { useUIStore } from '@stores/ui.store'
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
 * A single task row.
 *
 * Layout:
 *   [drag-handle] [checkbox] [title + meta] [tags] [priority] [due date]
 *
 * On hover, quick-action buttons appear between the title and the badges.
 */
export function TaskItem({ task }: TaskItemProps) {
  const [isHovered, setIsHovered] = useState(false)
  const queryClient = useQueryClient()
  const setSelectedTask = useUIStore((state) => state.setSelectedTask)
  const selectedTaskId = useUIStore((state) => state.selectedTaskId)

  const isSelected = selectedTaskId === task.id

  const toggleComplete = useMutation({
    mutationFn: () => window.api.tasks.toggleComplete(task.id),
    onSuccess: () => {
      // Invalidate all task queries so the UI stays consistent
      queryClient.invalidateQueries({ queryKey: ['tasks'] })
    },
  })

  const handleCheckboxClick = (e: React.MouseEvent) => {
    e.stopPropagation()
    toggleComplete.mutate()
  }

  return (
    <div
      role="button"
      tabIndex={0}
      aria-selected={isSelected}
      onClick={() => setSelectedTask(task.id)}
      onKeyDown={(e) => e.key === 'Enter' && setSelectedTask(task.id)}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      className={`
        group flex items-center gap-2.5 px-3
        min-h-[var(--task-row-min-height)] rounded-lg cursor-pointer
        transition-colors duration-150
        ${isSelected ? 'bg-[var(--color-primary-light)]' : 'hover:bg-[var(--color-bg-hover)]'}
      `}
    >
      {/* Drag handle — visible on hover */}
      <span
        className={`text-[var(--color-border)] shrink-0 transition-opacity duration-150 ${isHovered ? 'opacity-100' : 'opacity-0'}`}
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
            block text-[14px] truncate
            ${task.completed ? 'line-through text-[var(--color-text-secondary)]' : 'text-[var(--color-text-primary)]'}
          `}
        >
          {task.title}
        </span>

        {/* Subtask progress bar */}
        {/* Rendered in a later phase when subtask data is loaded */}
      </div>

      {/* Tags */}
      {task.tags.length > 0 && (
        <div className="flex gap-1 shrink-0">
          {task.tags.slice(0, 2).map((tag) => (
            <TagBadge key={tag} label={tag} />
          ))}
        </div>
      )}

      {/* Priority flag */}
      {task.priority !== 'none' && (
        <Flag
          size={13}
          className={`shrink-0 ${PRIORITY_COLOURS[task.priority]}`}
          fill="currentColor"
        />
      )}

      {/* Due date */}
      {task.dueDate && (
        <DueDateBadge dueDate={task.dueDate} completed={task.completed} />
      )}
    </div>
  )
}

// ─────────────────────────────────────────────────────────────────────────────
// Checkbox
// ─────────────────────────────────────────────────────────────────────────────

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
        shrink-0 w-[18px] h-[18px] rounded-[4px] border-2 flex items-center justify-center
        transition-all duration-200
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

// ─────────────────────────────────────────────────────────────────────────────
// Tag badge
// ─────────────────────────────────────────────────────────────────────────────

function TagBadge({ label }: { label: string }) {
  return (
    <span className="inline-flex items-center px-1.5 py-0.5 rounded-full text-[11px] font-medium bg-[var(--color-primary-light)] text-[var(--color-primary)]">
      #{label}
    </span>
  )
}

// ─────────────────────────────────────────────────────────────────────────────
// Due date badge
// ─────────────────────────────────────────────────────────────────────────────

interface DueDateBadgeProps {
  dueDate: string
  completed: boolean
}

function DueDateBadge({ dueDate, completed }: DueDateBadgeProps) {
  const date = new Date(dueDate)

  const label = isToday(date)
    ? 'Today'
    : isTomorrow(date)
    ? 'Tomorrow'
    : format(date, 'MMM d')

  const isOverdue = !completed && isPast(date) && !isToday(date)

  const colourClass = completed
    ? 'text-[var(--color-text-secondary)]'
    : isOverdue
    ? 'text-[var(--color-overdue)]'
    : isToday(date)
    ? 'text-[var(--color-due-today)]'
    : 'text-[var(--color-text-secondary)]'

  return (
    <span className={`flex items-center gap-1 text-[12px] font-medium shrink-0 ${colourClass}`}>
      <CalendarIcon size={11} />
      {label}
    </span>
  )
}
