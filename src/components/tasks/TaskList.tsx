import { useQuery } from '@tanstack/react-query'
import { useUIStore } from '@stores/ui.store'
import { sortTasks, splitActiveAndCompleted } from '@lib/taskUtils'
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
  const sortedActive = sortTasks(active, sortBy)

  return (
    <div className="py-2">
      {sortedActive.map((task) => (
        <TaskItem key={task.id} task={task} />
      ))}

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
          className="h-12 rounded-lg bg-[var(--color-bg-hover)] animate-pulse"
        />
      ))}
    </div>
  )
}

function EmptyState({ isSearch }: { isSearch: boolean }) {
  return (
    <div
      data-blank-area="true"
      className="flex flex-col items-center justify-center py-20 text-center cursor-text"
    >
      <p className="text-[16px] text-[var(--color-text-secondary)]">
        {isSearch ? 'No matching tasks found' : 'No tasks here'}
      </p>
      <p className="text-[13px] text-[var(--color-text-secondary)] mt-1">
        {isSearch
          ? 'Try a different keyword'
          : 'Just start typing or click anywhere to add a task'}
      </p>
    </div>
  )
}

function CompletedSection({ tasks }: { tasks: Task[] }) {
  return (
    <div className="mt-4">
      <details>
        <summary className="flex items-center gap-2 cursor-pointer select-none py-2 px-2 text-[12px] font-medium text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] transition-colors list-none">
          <span>Completed</span>
          <span className="text-[11px]">({tasks.length})</span>
        </summary>
        <div className="mt-1">
          {tasks.map((task) => (
            <TaskItem key={task.id} task={task} />
          ))}
        </div>
      </details>
    </div>
  )
}
