import { useState, useEffect } from 'react'
import { createPortal } from 'react-dom'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Flag, Calendar as CalendarIcon, Repeat, Sun, Trash2, CheckCircle2, CalendarPlus } from 'lucide-react'
import { addDays, format } from 'date-fns'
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
  const contextMenuTaskId = useUIStore((state) => state.contextMenuTaskId)
  const setContextMenuTaskId = useUIStore((state) => state.setContextMenuTaskId)
  const isSelected = selectedTaskId === task.id
  const [contextMenu, setContextMenu] = useState<{ x: number; y: number } | null>(null)
  const isContextOpen = contextMenu !== null && contextMenuTaskId === task.id
  const [isExiting, setIsExiting] = useState(false)
  const [actionState, setActionState] = useState<'idle' | 'complete' | 'wontdo' | 'discard'>('idle')
  const hasFocus = selectedTaskId !== null

  useEffect(() => {
    if (!isContextOpen) return
    const close = () => {
      setContextMenu(null)
      setContextMenuTaskId(null)
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close()
    }
    window.addEventListener('click', close)
    window.addEventListener('scroll', close, true)
    window.addEventListener('keydown', onKeyDown)
    return () => {
      window.removeEventListener('click', close)
      window.removeEventListener('scroll', close, true)
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [isContextOpen, setContextMenuTaskId])

  const invalidateTasks = () => {
    queryClient.invalidateQueries({ queryKey: ['tasks'] })
    queryClient.invalidateQueries({ queryKey: ['task', task.id] })
    queryClient.invalidateQueries({ queryKey: ['lists'] })
    window.api.widgets.notifyTasksChanged()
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

  const restoreTask = useMutation({
    mutationFn: (snapshot: Task) =>
      window.api.tasks.create({
        title: snapshot.title,
        description: snapshot.description ?? undefined,
        listId: snapshot.listId ?? undefined,
        priority: snapshot.priority,
        dueDate: snapshot.dueDate ?? undefined,
        dueTime: snapshot.dueTime ?? undefined,
        recurrenceRule: snapshot.recurrenceRule ?? undefined,
        tags: snapshot.tags,
      }),
    onSuccess: () => {
      invalidateTasks()
      toast.success('Task restored')
    },
  })

  const deleteTask = useMutation({
    mutationFn: () => window.api.tasks.delete(task.id),
    onSuccess: () => {
      const snapshot = { ...task }
      if (isSelected) setSelectedTask(null)
      invalidateTasks()
      toast('Task deleted', {
        action: {
          label: 'Undo',
          onClick: () => restoreTask.mutate(snapshot),
        },
      })
    },
  })

  const handleCheckboxClick = (e: React.MouseEvent) => {
    e.stopPropagation()
    if (!task.completed) {
      setActionState('complete')
      setIsExiting(true)
      window.setTimeout(() => {
        toggleComplete.mutate()
      }, 280)
    } else {
      toggleComplete.mutate()
    }
  }
  const handleWontDo = (e: React.MouseEvent) => {
    e.stopPropagation()
    setActionState('wontdo')
    setIsExiting(true)
    window.setTimeout(() => {
      if (!task.completed) toggleComplete.mutate()
      else deleteTask.mutate()
    }, 280)
  }
  const handleScheduleToday = (e: React.MouseEvent) => { e.stopPropagation(); updateTask.mutate({ dueDate: format(new Date(), 'yyyy-MM-dd') }) }
  const handleCyclePriority  = (e: React.MouseEvent) => { e.stopPropagation(); updateTask.mutate({ priority: getNextPriority(task.priority) }) }
  const handleDelete         = (e: React.MouseEvent) => {
    e.stopPropagation()
    setActionState('discard')
    setIsExiting(true)
    window.setTimeout(() => {
      deleteTask.mutate()
    }, 260)
  }

  const handleContextMenu = (e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()
    setContextMenuTaskId(task.id)
    setContextMenu({
      x: Math.min(e.clientX, window.innerWidth - 190),
      y: Math.min(e.clientY, window.innerHeight - 240),
    })
  }

  return (
    <>
      <div
        role="button"
        tabIndex={0}
        data-task-context-trigger="true"
        aria-selected={isSelected}
        onClick={() => setSelectedTask(task.id)}
        onContextMenu={handleContextMenu}
        onKeyDown={(e) => e.key === 'Enter' && setSelectedTask(task.id)}
        className={`
          task-row group flex items-center gap-2 px-3 overflow-hidden
          transition-[transform,opacity,background-color,border-color,max-height] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]
          ${
            isExiting
              ? 'max-h-0 min-h-0 py-0 my-0 opacity-0 scale-[0.95] border-0 pointer-events-none'
              : 'min-h-[46px] max-h-24 rounded-xl cursor-pointer'
          }
          ${!isExiting && actionState === 'wontdo'
            ? 'bg-rose-500/15 border border-rose-500/40'
            : !isExiting && actionState === 'discard'
            ? 'bg-slate-400/15 border border-slate-400/30'
            : !isExiting && isSelected
            ? 'scale-[1.01] z-10 shadow-md bg-[var(--color-primary-light)] border border-[var(--color-primary)]/40 opacity-100'
            : !isExiting && hasFocus
            ? 'scale-[0.99] opacity-70 hover:opacity-100 hover:scale-100 border border-white/[0.08] bg-white/[0.04] hover:bg-white/[0.08]'
            : !isExiting
            ? 'border border-white/[0.08] bg-white/[0.04] hover:bg-white/[0.08] opacity-90 hover:opacity-100'
            : ''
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

        {/* 2 Checkboxes: Complete (green) + Won't Do (red) */}
        <div className="flex items-center gap-1.5 shrink-0">
          <Checkbox
            checked={task.completed || actionState === 'complete'}
            actionState={actionState}
            priority={task.priority}
            onClick={handleCheckboxClick}
          />
          {!task.completed && (
            <WontDoCheckbox
              active={actionState === 'wontdo'}
              onClick={handleWontDo}
            />
          )}
        </div>

        {/* Title + meta row */}
        <div className="flex-1 min-w-0 py-0.5">
          <span
            className={`
              block text-[13.5px] leading-snug truncate transition-colors duration-200
              ${(task.completed || actionState === 'complete' || actionState === 'wontdo')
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

        {/* Quick-actions — subtly visible, brighter on hover or when selected */}
        {!task.completed && (
          <div
            className={`flex items-center gap-0.5 shrink-0 transition-opacity duration-200 ${
              isSelected
                ? 'opacity-100'
                : 'opacity-45 group-hover:opacity-100'
            }`}
          >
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
              aria-label="Discard task"
              title="Discard Task"
              onClick={handleDelete}
              hoverColor="hover:text-slate-400"
            >
              <Trash2 size={13} />
            </QuickActionBtn>
          </div>
        )}
      </div>

      {/* Right-click context menu — portaled to document.body so fixed coords match cursor */}
      {isContextOpen &&
        contextMenu &&
        createPortal(
          <div
            style={{ top: contextMenu.y, left: contextMenu.x }}
            onClick={(e) => e.stopPropagation()}
            onContextMenu={(e) => e.preventDefault()}
            className="fixed z-[120] w-44 rounded-2xl border border-[var(--color-border)] bg-[var(--color-bg-popover)] shadow-2xl py-1.5 text-[12.5px] animate-fade-scale"
          >
            <ContextMenuItem
              icon={<CheckCircle2 size={13} />}
              label={task.completed ? 'Mark Incomplete' : 'Mark Complete'}
              onClick={() => {
                setContextMenu(null)
                setContextMenuTaskId(null)
                toggleComplete.mutate()
              }}
            />
            <ContextMenuItem
              icon={<Sun size={13} />}
              label="Schedule Today"
              onClick={() => {
                setContextMenu(null)
                setContextMenuTaskId(null)
                updateTask.mutate({ dueDate: format(new Date(), 'yyyy-MM-dd') })
              }}
            />
            <ContextMenuItem
              icon={<CalendarPlus size={13} />}
              label="Schedule Tomorrow"
              onClick={() => {
                setContextMenu(null)
                setContextMenuTaskId(null)
                updateTask.mutate({ dueDate: format(addDays(new Date(), 1), 'yyyy-MM-dd') })
              }}
            />
            <div className="my-1 border-t border-[var(--color-border)]" />
            <div className="px-3 py-1 flex items-center justify-between">
              <span className="text-[11px] text-[var(--color-text-secondary)]">Priority</span>
              <div className="flex items-center gap-1">
                {(['none', 'low', 'medium', 'high'] as Priority[]).map((p) => (
                  <button
                    key={p}
                    type="button"
                    title={p}
                    onClick={() => {
                      setContextMenu(null)
                      setContextMenuTaskId(null)
                      updateTask.mutate({ priority: p })
                    }}
                    className={`p-1 rounded hover:bg-[var(--color-bg-hover)] ${
                      task.priority === p ? 'bg-[var(--color-bg-hover)]' : ''
                    } ${p === 'none' ? 'text-[var(--color-text-secondary)]' : PRIORITY_BG[p]}`}
                  >
                    <Flag size={11} fill={p === 'none' ? 'none' : 'currentColor'} />
                  </button>
                ))}
              </div>
            </div>
            <div className="my-1 border-t border-[var(--color-border)]" />
            <ContextMenuItem
              icon={<Trash2 size={13} />}
              label="Delete Task"
              danger
              onClick={() => {
                setContextMenu(null)
                setContextMenuTaskId(null)
                deleteTask.mutate()
              }}
            />
          </div>,
          document.body
        )}
    </>
  )
}

// ── Sub-components ────────────────────────────────────────────────────────────

function ContextMenuItem({
  icon,
  label,
  danger,
  onClick,
}: {
  icon: React.ReactNode
  label: string
  danger?: boolean
  onClick: () => void
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`w-full flex items-center gap-2 px-3 py-1.5 text-left transition-colors hover:bg-[var(--color-bg-hover)] ${
        danger ? 'text-[var(--color-overdue)]' : 'text-[var(--color-text-primary)]'
      }`}
    >
      {icon}
      <span>{label}</span>
    </button>
  )
}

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
  actionState: 'idle' | 'complete' | 'wontdo' | 'discard'
  priority: Priority
  onClick: (e: React.MouseEvent) => void
}

const CHECKBOX_BORDER: Record<Priority, string> = {
  none:   'border-[var(--color-border)]',
  low:    'border-[var(--color-priority-low)]',
  medium: 'border-[var(--color-priority-medium)]',
  high:   'border-[var(--color-priority-high)]',
}

function Checkbox({ checked, actionState, priority, onClick }: CheckboxProps) {
  const isWontDo = actionState === 'wontdo'
  const isDiscard = actionState === 'discard'

  return (
    <button
      aria-label={checked ? 'Mark incomplete' : 'Mark complete'}
      onClick={onClick}
      className={`
        shrink-0 w-[18px] h-[18px] rounded-[5px] border-[1.8px] flex items-center justify-center
        transition-[transform,background-color,border-color] duration-220 ease-[cubic-bezier(0.22,1,0.36,1)]
        active:scale-90 hover:scale-110
        ${isWontDo
          ? 'bg-rose-500 border-rose-500 shadow-[0_0_0_4px_rgba(244,63,94,0.22)]'
          : isDiscard
          ? 'bg-slate-400/20 border-slate-400 shadow-[0_0_0_4px_rgba(148,163,184,0.20)]'
          : checked
          ? 'bg-[var(--color-success)] border-[var(--color-success)] shadow-[0_0_0_4px_rgba(52,199,89,0.22)]'
          : `${CHECKBOX_BORDER[priority]} hover:border-[var(--color-success)]`
        }
      `}
    >
      {isWontDo ? (
        <svg width="10" height="10" viewBox="0 0 10 10" fill="none">
          <path
            d="M2 2L8 8"
            stroke="white"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeDasharray={24}
            style={{ animation: 'drawStroke 220ms var(--ease-fluid) forwards' }}
          />
          <path
            d="M8 2L2 8"
            stroke="white"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeDasharray={24}
            style={{ animation: 'drawStroke 220ms var(--ease-fluid) 80ms backwards' }}
          />
        </svg>
      ) : isDiscard ? (
        <span className="w-2 h-2 rounded-full bg-slate-400 animate-pulse" />
      ) : checked ? (
        <svg width="10" height="8" viewBox="0 0 10 8" fill="none">
          <path
            d="M1 4L3.5 6.5L9 1"
            stroke="white"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeDasharray={24}
            style={{ animation: 'drawStroke 260ms var(--ease-fluid) forwards' }}
          />
        </svg>
      ) : null}
    </button>
  )
}

function WontDoCheckbox({
  active,
  onClick,
}: {
  active: boolean
  onClick: (e: React.MouseEvent) => void
}) {
  return (
    <button
      type="button"
      title="I won't do this"
      aria-label="I won't do this"
      onClick={onClick}
      className={`
        shrink-0 w-[18px] h-[18px] rounded-[5px] border-[1.8px] flex items-center justify-center
        transition-[transform,background-color,border-color] duration-220 ease-[cubic-bezier(0.22,1,0.36,1)]
        active:scale-90 hover:scale-110
        ${
          active
            ? 'bg-rose-500 border-rose-500 shadow-[0_0_0_4px_rgba(244,63,94,0.25)]'
            : 'border-rose-500/60 hover:border-rose-500 hover:bg-rose-500/15'
        }
      `}
    >
      <svg width="9" height="9" viewBox="0 0 10 10" fill="none">
        <path
          d="M2.2 2.2L7.8 7.8"
          stroke={active ? 'white' : 'rgba(244, 63, 94, 0.7)'}
          strokeWidth="1.7"
          strokeLinecap="round"
        />
        <path
          d="M7.8 2.2L2.2 7.8"
          stroke={active ? 'white' : 'rgba(244, 63, 94, 0.7)'}
          strokeWidth="1.7"
          strokeLinecap="round"
        />
      </svg>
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
