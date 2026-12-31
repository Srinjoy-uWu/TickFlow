import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { ChevronRight, CheckCircle2, Search } from 'lucide-react'
import { useUIStore } from '@stores/ui.store'
import { formatDueDateInfo, sortTasks, splitActiveAndCompleted } from '@lib/taskUtils'
import { KanbanBoard } from '@components/kanban/KanbanBoard'
import { TimelineView } from '@components/calendar/TimelineView'
import type { SmartListId, Task } from '@/types'
import { TaskItem } from './TaskItem'

interface TaskListProps {
  smartListId?: SmartListId
  listId?: number
  tag?: string
  customFilterJson?: string
  searchQuery?: string
}

/**
 * Fetches and renders tasks for the active view in List, Kanban, or Timeline mode.
 */
export function TaskList({
  smartListId,
  listId,
  tag,
  customFilterJson,
  searchQuery,
}: TaskListProps) {
  const { sortBy, viewType } = useUIStore()
  const trimmedSearch = searchQuery?.trim() ?? ''

  const queryKey = trimmedSearch
    ? ['tasks', 'search', trimmedSearch]
    : tag
    ? ['tasks', 'tag', tag]
    : customFilterJson
    ? ['tasks', 'filter', customFilterJson]
    : smartListId
    ? ['tasks', 'smart', smartListId]
    : ['tasks', 'list', listId]

  const { data: tasks = [], isLoading } = useQuery<Task[]>({
    queryKey,
    queryFn: () => {
      if (trimmedSearch) return window.api.tasks.search(trimmedSearch)
      if (tag) return window.api.tasks.getByTag(tag)
      if (customFilterJson) return window.api.tasks.getByCustomFilter(customFilterJson)
      if (smartListId) return window.api.tasks.getBySmartList(smartListId)
      if (listId !== undefined) return window.api.tasks.getByList(listId)
      return Promise.resolve([])
    },
  })

  if (isLoading) {
    return <TaskListSkeleton />
  }

  if (viewType === 'kanban' && !trimmedSearch) {
    return <KanbanBoard tasks={tasks} />
  }

  if (viewType === 'timeline' && !trimmedSearch) {
    return <TimelineView tasks={tasks} />
  }

  if (tasks.length === 0) {
    return <EmptyState isSearch={trimmedSearch.length > 0} />
  }

  const { active, completed } = splitActiveAndCompleted(tasks)
  const normalActive = active.filter(
    (t) =>
      !t.wontDo &&
      !(t.dueDate && formatDueDateInfo(t.dueDate, t.completed).status === 'overdue')
  )
  const wontDoTasks = active.filter((t) => t.wontDo)
  const sortedActive = sortTasks(normalActive, sortBy)
  const sortedWontDo = sortTasks(wontDoTasks, sortBy)

  return (
    <div className="py-1.5 space-y-0.5">
      {sortedActive.map((task) => (
        <TaskItem key={task.id} task={task} />
      ))}

      {sortedWontDo.length > 0 && (
        <div className="pt-1.5 space-y-0.5">
          {sortedWontDo.map((task) => (
            <TaskItem key={task.id} task={task} />
          ))}
        </div>
      )}

      {completed.length > 0 && <CompletedSection tasks={completed} />}
    </div>
  )
}

function TaskListSkeleton() {
  return (
    <div className="py-2 space-y-1.5">
      {[1, 2, 3, 4].map((i) => (
        <div
          key={i}
          className="h-11 rounded-lg bg-[var(--color-bg-hover)]/60 animate-pulse"
        />
      ))}
    </div>
  )
}

function EmptyState({ isSearch }: { isSearch: boolean }) {
  return (
    <div
      data-blank-area="true"
      className="flex flex-col items-center justify-center py-24 text-center cursor-text select-none"
    >
      <div className="w-11 h-11 rounded-2xl bg-[var(--color-bg-input)] flex items-center justify-center mb-3 text-[var(--color-text-secondary)]">
        {isSearch ? <Search size={20} strokeWidth={1.6} /> : <CheckCircle2 size={20} strokeWidth={1.6} />}
      </div>
      <p className="text-[14px] font-medium text-[var(--color-text-secondary)]">
        {isSearch ? 'No matching tasks' : 'All clear'}
      </p>
      <p className="text-[12.5px] text-[var(--color-text-secondary)]/75 mt-1">
        {isSearch
          ? 'Try a different keyword or filter'
          : 'Click here or start typing anywhere to add a task'}
      </p>
    </div>
  )
}

function CompletedSection({ tasks }: { tasks: Task[] }) {
  const [isOpen, setIsOpen] = useState(false)

  return (
    <div className="pt-3">
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        className="flex items-center gap-1.5 py-1.5 px-2.5 rounded-md text-[12px] font-medium text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] hover:bg-[var(--color-bg-hover)]/60 transition-colors select-none"
      >
        <ChevronRight
          size={13}
          className={`transition-transform duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] ${
            isOpen ? 'rotate-90' : ''
          }`}
        />
        <span>Completed</span>
        <span className="px-1.5 py-px rounded-full text-[10.5px] bg-[var(--color-bg-input)] text-[var(--color-text-secondary)]">
          {tasks.length}
        </span>
      </button>

      <div
        className={`grid transition-[grid-template-rows,opacity] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
          isOpen ? 'grid-rows-[1fr] opacity-100 mt-1' : 'grid-rows-[0fr] opacity-0'
        }`}
      >
        <div className="overflow-hidden space-y-0.5">
          {tasks.map((task) => (
            <TaskItem key={task.id} task={task} />
          ))}
        </div>
      </div>
    </div>
  )
}
