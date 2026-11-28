import { useQuery } from '@tanstack/react-query'
import { useUIStore } from '@stores/ui.store'
import { TaskList } from '@components/tasks/TaskList'
import { QuickAddBar } from '@components/tasks/QuickAddBar'

const SMART_LIST_TITLES: Record<string, string> = {
  inbox:           'Inbox',
  today:           'Today',
  tomorrow:        'Tomorrow',
  next7days:       'Next 7 Days',
  all:             'All Tasks',
  'high-priority': 'High Priority',
  completed:       'Completed',
}

/**
 * Middle panel — shows the task list for the currently selected list, smart list, or search query.
 */
export function MainPanel() {
  const { activeSmartListId, activeListId, searchQuery } = useUIStore()

  const { data: lists = [] } = useQuery({
    queryKey: ['lists'],
    queryFn: () => window.api.lists.getAll(),
  })

  const activeList = activeListId !== null
    ? lists.find((l) => l.id === activeListId)
    : undefined

  const trimmedSearch = searchQuery.trim()
  const title = trimmedSearch
    ? `Search: "${trimmedSearch}"`
    : activeSmartListId
    ? SMART_LIST_TITLES[activeSmartListId] ?? 'Tasks'
    : activeList?.name ?? 'List'

  return (
    <main className="flex flex-col flex-1 overflow-hidden bg-[var(--color-bg-surface)]">
      {/* Panel header */}
      <div className="flex items-center gap-2.5 px-6 pt-5 pb-3 shrink-0">
        {activeList && !trimmedSearch && (
          <span
            className="w-3 h-3 rounded-full shrink-0"
            style={{ backgroundColor: activeList.color }}
          />
        )}
        <h1 className="text-[24px] font-bold text-[var(--color-text-primary)] truncate">
          {title}
        </h1>
      </div>

      {/* Task list — scrollable */}
      <div className="flex-1 overflow-y-auto px-4">
        {trimmedSearch ? (
          <TaskList searchQuery={trimmedSearch} />
        ) : activeSmartListId ? (
          <TaskList smartListId={activeSmartListId} />
        ) : activeListId !== null ? (
          <TaskList listId={activeListId} />
        ) : null}
      </div>

      {/* Quick-add bar — pinned to the bottom */}
      <QuickAddBar />
    </main>
  )
}
