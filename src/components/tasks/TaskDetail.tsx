import { useState, useEffect } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import {
  Calendar,
  Clock,
  Repeat,
  Flag,
  FolderKanban,
  Tag,
  Plus,
  Trash2,
  Check,
  X,
} from 'lucide-react'
import { format } from 'date-fns'
import { toast } from 'sonner'
import { useUIStore } from '@stores/ui.store'
import type { Priority, Task, TaskList, UpdateTaskInput } from '@/types'

interface TaskDetailProps {
  taskId: number
}

const PRIORITY_OPTIONS: { value: Priority; label: string; colorClass: string }[] = [
  { value: 'none',   label: 'None',   colorClass: 'text-[var(--color-text-secondary)]' },
  { value: 'low',    label: 'Low',    colorClass: 'text-[var(--color-priority-low)]' },
  { value: 'medium', label: 'Medium', colorClass: 'text-[var(--color-priority-medium)]' },
  { value: 'high',   label: 'High',   colorClass: 'text-[var(--color-priority-high)]' },
]

const REPEAT_OPTIONS = [
  { value: '',             label: 'Does not repeat' },
  { value: 'FREQ=DAILY',   label: 'Daily' },
  { value: 'FREQ=WEEKLY',  label: 'Weekly' },
  { value: 'FREQ=MONTHLY', label: 'Monthly' },
]

/**
 * Full task editor rendered inside the right detail panel.
 */
export function TaskDetail({ taskId }: TaskDetailProps) {
  const queryClient = useQueryClient()
  const setSelectedTask = useUIStore((state) => state.setSelectedTask)

  const { data: task, isLoading } = useQuery<Task | null>({
    queryKey: ['task', taskId],
    queryFn: () => window.api.tasks.getById(taskId),
  })

  const { data: subtasks = [] } = useQuery<Task[]>({
    queryKey: ['tasks', 'subtasks', taskId],
    queryFn: () => window.api.tasks.getSubtasks(taskId),
  })

  const { data: lists = [] } = useQuery<TaskList[]>({
    queryKey: ['lists'],
    queryFn: () => window.api.lists.getAll(),
  })

  const [titleDraft, setTitleDraft] = useState('')
  const [descriptionDraft, setDescriptionDraft] = useState('')
  const [newSubtaskTitle, setNewSubtaskTitle] = useState('')
  const [newTag, setNewTag] = useState('')

  useEffect(() => {
    if (task) {
      setTitleDraft(task.title)
      setDescriptionDraft(task.description ?? '')
    }
  }, [task])

  const invalidateAll = () => {
    queryClient.invalidateQueries({ queryKey: ['task', taskId] })
    queryClient.invalidateQueries({ queryKey: ['tasks'] })
    queryClient.invalidateQueries({ queryKey: ['lists'] })
  }

  const updateTask = useMutation({
    mutationFn: (patch: Omit<UpdateTaskInput, 'id'>) =>
      window.api.tasks.update({ id: taskId, ...patch }),
    onSuccess: invalidateAll,
  })

  const toggleComplete = useMutation({
    mutationFn: (id: number) => window.api.tasks.toggleComplete(id),
    onSuccess: invalidateAll,
  })

  const createSubtask = useMutation({
    mutationFn: (title: string) =>
      window.api.tasks.create({ title, parentTaskId: taskId }),
    onSuccess: () => {
      setNewSubtaskTitle('')
      queryClient.invalidateQueries({ queryKey: ['tasks', 'subtasks', taskId] })
    },
  })

  const deleteTask = useMutation({
    mutationFn: (id: number) => window.api.tasks.delete(id),
    onSuccess: (_res, deletedId) => {
      if (deletedId === taskId) {
        setSelectedTask(null)
        toast.success('Task deleted')
      }
      invalidateAll()
    },
  })

  if (isLoading || !task) {
    return (
      <div className="p-5 space-y-3">
        <div className="h-7 rounded bg-[var(--color-bg-hover)] animate-pulse" />
        <div className="h-24 rounded bg-[var(--color-bg-hover)] animate-pulse" />
      </div>
    )
  }

  const commitTitle = () => {
    const trimmed = titleDraft.trim()
    if (trimmed && trimmed !== task.title) {
      updateTask.mutate({ title: trimmed })
    } else {
      setTitleDraft(task.title)
    }
  }

  const commitDescription = () => {
    const trimmed = descriptionDraft.trim()
    const current = task.description ?? ''
    if (trimmed !== current) {
      updateTask.mutate({ description: trimmed })
    }
  }

  const handleAddTag = (e: React.FormEvent) => {
    e.preventDefault()
    const clean = newTag.trim().replace(/^#/, '').toLowerCase()
    if (!clean) return
    if (!task.tags.includes(clean)) {
      updateTask.mutate({ tags: [...task.tags, clean] })
    }
    setNewTag('')
  }

  const handleRemoveTag = (tagToRemove: string) => {
    updateTask.mutate({ tags: task.tags.filter((t) => t !== tagToRemove) })
  }

  const handleAddSubtask = (e: React.FormEvent) => {
    e.preventDefault()
    const trimmed = newSubtaskTitle.trim()
    if (!trimmed) return
    createSubtask.mutate(trimmed)
  }

  return (
    <div className="flex flex-col flex-1 overflow-y-auto">
      {/* Title + completion toggle */}
      <div className="flex items-start gap-3 px-4 py-4 border-b border-[var(--color-border)]">
        <button
          aria-label={task.completed ? 'Mark incomplete' : 'Mark complete'}
          onClick={() => toggleComplete.mutate(task.id)}
          className={`
            mt-1 shrink-0 w-5 h-5 rounded-[4px] border-2 flex items-center justify-center transition-colors
            ${
              task.completed
                ? 'bg-[var(--color-success)] border-[var(--color-success)] text-white'
                : 'border-[var(--color-border)] hover:border-[var(--color-success)]'
            }
          `}
        >
          {task.completed && <Check size={12} strokeWidth={3} />}
        </button>

        <input
          type="text"
          value={titleDraft}
          onChange={(e) => setTitleDraft(e.target.value)}
          onBlur={commitTitle}
          onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
          className={`
            flex-1 bg-transparent border-none outline-none text-[16px] font-semibold
            ${task.completed ? 'line-through text-[var(--color-text-secondary)]' : 'text-[var(--color-text-primary)]'}
          `}
        />
      </div>

      {/* Scheduling & organisation metadata */}
      <div className="px-4 py-2 space-y-1 border-b border-[var(--color-border)]">
        <MetaRow icon={<Calendar size={14} />} label="Due date">
          <div className="flex items-center gap-1.5">
            <input
              type="date"
              value={task.dueDate ?? ''}
              onChange={(e) =>
                updateTask.mutate({ dueDate: e.target.value || undefined })
              }
              className="bg-transparent text-[13px] text-[var(--color-text-primary)] border border-[var(--color-border)] rounded px-2 py-1"
            />
            {task.dueDate && (
              <button
                aria-label="Clear due date"
                onClick={() => updateTask.mutate({ dueDate: '' })}
                className="text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]"
              >
                <X size={13} />
              </button>
            )}
          </div>
        </MetaRow>

        <MetaRow icon={<Clock size={14} />} label="Time">
          <input
            type="time"
            value={task.dueTime ?? ''}
            onChange={(e) =>
              updateTask.mutate({ dueTime: e.target.value || undefined })
            }
            className="bg-transparent text-[13px] text-[var(--color-text-primary)] border border-[var(--color-border)] rounded px-2 py-1"
          />
        </MetaRow>

        <MetaRow icon={<Repeat size={14} />} label="Repeat">
          <select
            value={task.recurrenceRule ?? ''}
            onChange={(e) =>
              updateTask.mutate({ recurrenceRule: e.target.value || undefined })
            }
            className="bg-[var(--color-bg-surface)] text-[13px] text-[var(--color-text-primary)] border border-[var(--color-border)] rounded px-2 py-1"
          >
            {REPEAT_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </MetaRow>

        <MetaRow icon={<Flag size={14} />} label="Priority">
          <select
            value={task.priority}
            onChange={(e) =>
              updateTask.mutate({ priority: e.target.value as Priority })
            }
            className="bg-[var(--color-bg-surface)] text-[13px] text-[var(--color-text-primary)] border border-[var(--color-border)] rounded px-2 py-1"
          >
            {PRIORITY_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </MetaRow>

        <MetaRow icon={<FolderKanban size={14} />} label="List">
          <select
            value={task.listId ?? ''}
            onChange={(e) =>
              updateTask.mutate({
                listId: e.target.value ? Number(e.target.value) : undefined,
              })
            }
            className="bg-[var(--color-bg-surface)] text-[13px] text-[var(--color-text-primary)] border border-[var(--color-border)] rounded px-2 py-1"
          >
            <option value="">Inbox</option>
            {lists.map((l) => (
              <option key={l.id} value={l.id}>
                {l.name}
              </option>
            ))}
          </select>
        </MetaRow>

        {/* Tags */}
        <div className="py-1.5">
          <div className="flex items-center gap-2 text-[12px] text-[var(--color-text-secondary)] mb-1.5">
            <Tag size={14} />
            <span>Tags</span>
          </div>
          <div className="flex flex-wrap gap-1.5 items-center">
            {task.tags.map((tag) => (
              <span
                key={tag}
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium bg-[var(--color-primary-light)] text-[var(--color-primary)]"
              >
                #{tag}
                <button
                  aria-label={`Remove tag ${tag}`}
                  onClick={() => handleRemoveTag(tag)}
                  className="hover:text-[var(--color-overdue)]"
                >
                  <X size={10} />
                </button>
              </span>
            ))}
            <form onSubmit={handleAddTag} className="inline-flex">
              <input
                type="text"
                value={newTag}
                onChange={(e) => setNewTag(e.target.value)}
                placeholder="+ tag"
                className="w-20 bg-transparent text-[12px] text-[var(--color-text-primary)] placeholder:text-[var(--color-text-secondary)] border border-dashed border-[var(--color-border)] rounded-full px-2 py-0.5 outline-none focus:border-[var(--color-primary)]"
              />
            </form>
          </div>
        </div>
      </div>

      {/* Subtasks */}
      <div className="px-4 py-3 border-b border-[var(--color-border)]">
        <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--color-text-secondary)] mb-2">
          Subtasks ({subtasks.filter((s) => s.completed).length}/{subtasks.length})
        </p>

        <div className="space-y-1">
          {subtasks.map((sub) => (
            <div
              key={sub.id}
              className="group flex items-center gap-2 py-1 px-1 rounded hover:bg-[var(--color-bg-hover)]"
            >
              <button
                aria-label={sub.completed ? 'Mark subtask incomplete' : 'Mark subtask complete'}
                onClick={() => toggleComplete.mutate(sub.id)}
                className={`
                  shrink-0 w-4 h-4 rounded-[3px] border flex items-center justify-center
                  ${
                    sub.completed
                      ? 'bg-[var(--color-success)] border-[var(--color-success)] text-white'
                      : 'border-[var(--color-border)]'
                  }
                `}
              >
                {sub.completed && <Check size={10} strokeWidth={3} />}
              </button>
              <span
                className={`flex-1 text-[13px] truncate ${
                  sub.completed
                    ? 'line-through text-[var(--color-text-secondary)]'
                    : 'text-[var(--color-text-primary)]'
                }`}
              >
                {sub.title}
              </span>
              <button
                aria-label="Delete subtask"
                onClick={() => deleteTask.mutate(sub.id)}
                className="opacity-0 group-hover:opacity-100 text-[var(--color-text-secondary)] hover:text-[var(--color-overdue)] transition-opacity"
              >
                <Trash2 size={12} />
              </button>
            </div>
          ))}
        </div>

        <form onSubmit={handleAddSubtask} className="flex items-center gap-2 mt-2">
          <Plus size={14} className="text-[var(--color-text-secondary)] shrink-0" />
          <input
            type="text"
            value={newSubtaskTitle}
            onChange={(e) => setNewSubtaskTitle(e.target.value)}
            placeholder="Add subtask..."
            className="flex-1 bg-transparent text-[13px] text-[var(--color-text-primary)] placeholder:text-[var(--color-text-secondary)] outline-none"
          />
        </form>
      </div>

      {/* Description / Notes */}
      <div className="px-4 py-3 flex-1">
        <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--color-text-secondary)] mb-1.5">
          Description
        </p>
        <textarea
          value={descriptionDraft}
          onChange={(e) => setDescriptionDraft(e.target.value)}
          onBlur={commitDescription}
          placeholder="Add notes, links, or details..."
          rows={5}
          className="w-full bg-transparent text-[13px] text-[var(--color-text-primary)] placeholder:text-[var(--color-text-secondary)] outline-none resize-none"
        />
      </div>

      {/* Footer: Activity + Delete */}
      <div className="flex items-center justify-between px-4 py-3 border-t border-[var(--color-border)] text-[11px] text-[var(--color-text-secondary)]">
        <span>Created {format(new Date(task.createdAt), 'MMM d, h:mm a')}</span>
        <button
          onClick={() => deleteTask.mutate(task.id)}
          className="inline-flex items-center gap-1 text-[var(--color-overdue)] hover:underline"
        >
          <Trash2 size={12} />
          Delete
        </button>
      </div>
    </div>
  )
}

interface MetaRowProps {
  icon: React.ReactNode
  label: string
  children: React.ReactNode
}

function MetaRow({ icon, label, children }: MetaRowProps) {
  return (
    <div className="flex items-center justify-between py-1">
      <div className="flex items-center gap-2 text-[12px] text-[var(--color-text-secondary)]">
        {icon}
        <span>{label}</span>
      </div>
      {children}
    </div>
  )
}
