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

const PRIORITY_BG: Record<Priority, string> = {
  none:   '',
  low:    'text-[var(--color-priority-low)]',
  medium: 'text-[var(--color-priority-medium)]',
  high:   'text-[var(--color-priority-high)]',
}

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

  const handleCheckboxClick = (e: React.MouseEvent) => { e.stopPropagation(); toggleComplete.mutate() }
  const handleScheduleToday = (e: React.MouseEvent) => { e.stopPropagation(); updateTask.mutate({ dueDate: format(new Date(), 'yyyy-MM-dd') }) }
  const handleCyclePriority  = (e: React.MouseEvent) => { e.stopPropagation(); updateTask.mutate({ priority: getNextPriority(task.priority) }) }
  const handleDelete         = (e: React.MouseEvent) => { e.stopPropagation(); deleteTask.mutate() }

  return (
    <div
      role="button"
      tabIndex={0}
      aria-selected={isSelected}
      onClick={() => setSelectedTask(task.id)}
      onKeyDown={(e) => e.key === 'Enter' && setSelectedTask(task.id)}
      className={`
        task-row group flex items-center gap-2 px-3
        min-h-[46px] rounded-lg cursor-pointer
        transition-all duration-[180ms] ease-[cubic-bezier(0.22,1,0.36,1)]
        ${isSelected
          ? 'bg-[var(--color-primary-light)] border border-[var(--color-primary)]/30'
          : 'border border-transparent hover:bg-[var(--color-bg-hover)]'
        }
      `}
    >
      {/* Drag handle */}
      <span
        className="text-[var(--color-border)] shrink-0 opacity-0 group-hover:opacity-60 transition-opacity duration-150 cursor-grab select-none text-[16px] leading-none"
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

      {/* Title + meta row */}
      <div className="flex-1 min-w-0 py-0.5">
        <span
          className={`
            block text-[13.5px] leading-snug truncate transition-colors duration-200
            ${task.completed
              ? 'line-through text-[var(--color-text-secondary)]'
              : 'text-[var(--color-text-primary)]'
            }
          `}
        >
          {task.title}
        </span>

        {/* Sub-meta: tags + date in one tight row below title */}
        {(task.tags.length > 0 || task.dueDate) && (
          <div className="flex items-center gap-1.5 mt-0.5 flex-wrap">
            {task.tags.slice(0, 2).map((tag) => (
              <TagBadge key={tag} label={tag} />
            ))}
            {task.dueDate && (
              <DueDateBadge
                dueDate={task.dueDate}
                dueTime={task.dueTime}
                completed={task.completed}
              />
            )}
          </div>
        )}
      </div>

      {/* Indicators (always visible on right) */}
      <div className="flex items-center gap-1 shrink-0">
        {task.recurrenceRule && (
          <Repeat size={12} className="text-[var(--color-text-secondary)] opacity-60" aria-label="Recurring" />
        )}
        {task.priority !== 'none' && (
          <Flag
            size={12}
            className={`shrink-0 ${PRIORITY_BG[task.priority]}`}
            fill="currentColor"
          />
        )}
      </div>

      {/* Hover quick-actions — slide in from right */}
      {!task.completed && (
        <div className="flex items-center gap-0.5 shrink-0 opacity-0 group-hover:opacity-100 transition-opacity duration-150">
          <QuickActionBtn
            aria-label="Schedule for today"
            title="Schedule for Today"
            onClick={handleScheduleToday}
            hoverColor="hover:text-[var(--color-primary)]"
          >
            <Sun size={13} />
          </QuickActionBtn>
          <QuickActionBtn
            aria-label="Cycle priority"
            title="Cycle Priority"
            onClick={handleCyclePriority}
            hoverColor="hover:text-[var(--color-priority-high)]"
          >
            <Flag size={13} />
          </QuickActionBtn>
          <QuickActionBtn
            aria-label="Delete task"
            title="Delete Task"
            onClick={handleDelete}
            hoverColor="hover:text-[var(--color-overdue)]"
          >
            <Trash2 size={13} />
          </QuickActionBtn>
        </div>
      )}
    </div>
  )
}

// ── Sub-components ────────────────────────────────────────────────────────────

interface QuickActionBtnProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  hoverColor: string
  children: React.ReactNode
}

function QuickActionBtn({ hoverColor, children, ...rest }: QuickActionBtnProps) {
  return (
    <button
      type="button"
      {...rest}
      className={`icon-touch p-1.5 rounded-md text-[var(--color-text-secondary)] ${hoverColor} hover:bg-[var(--color-bg-surface)]`}
    >
      {children}
    </button>
  )
}

interface CheckboxProps {
  checked: boolean
  priority: Priority
  onClick: (e: React.MouseEvent) => void
}

const CHECKBOX_BORDER: Record<Priority, string> = {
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
        shrink-0 w-[18px] h-[18px] rounded-[5px] border-[1.8px] flex items-center justify-center
        transition-all duration-200 ease-[cubic-bezier(0.22,1,0.36,1)]
        active:scale-90 hover:scale-110
        ${checked
          ? 'bg-[var(--color-success)] border-[var(--color-success)]'
          : `${CHECKBOX_BORDER[priority]} hover:border-[var(--color-success)]`
        }
      `}
    >
      {checked && (
        <svg width="10" height="8" viewBox="0 0 10 8" fill="none">
          <path d="M1 4L3.5 6.5L9 1" stroke="white" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      )}
    </button>
  )
}

function TagBadge({ label }: { label: string }) {
  return (
    <span className="inline-flex items-center px-1.5 py-px rounded-full text-[10.5px] font-medium bg-[var(--color-primary-light)] text-[var(--color-primary)]">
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
    status === 'completed' ? 'text-[var(--color-text-secondary)]'
    : status === 'overdue'  ? 'text-[var(--color-overdue)]'
    : status === 'today'    ? 'text-[var(--color-due-today)]'
    : 'text-[var(--color-text-secondary)]'

  return (
    <span className={`flex items-center gap-0.5 text-[11px] font-medium shrink-0 ${colourClass}`}>
      <CalendarIcon size={10} />
      {label}
      {dueTime ? ` · ${dueTime}` : ''}
    </span>
  )
}
