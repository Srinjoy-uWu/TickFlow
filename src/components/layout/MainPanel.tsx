import { useUIStore } from '@stores/ui.store'
import { TaskList } from '@components/tasks/TaskList'
import { QuickAddBar } from '@components/tasks/QuickAddBar'

const SMART_LIST_TITLES: Record<string, string> = {
  inbox:       'Inbox',
  today:       'Today',
  tomorrow:    'Tomorrow',
  next7days:   'Next 7 Days',
  all:         'All Tasks',
  'high-priority': 'High Priority',
  completed:   'Completed',
}

/**
 * Middle panel — shows the task list for the currently selected list or smart list.
 */
export function MainPanel() {
  const { activeSmartListId, activeListId } = useUIStore()

  const title = activeSmartListId
    ? SMART_LIST_TITLES[activeSmartListId] ?? 'Tasks'
    : 'List'

  return (
    <main className="flex flex-col flex-1 overflow-hidden bg-[var(--color-bg-surface)]">
      {/* Panel header */}
      <div className="flex items-center justify-between px-6 pt-5 pb-3 shrink-0">
        <h1 className="text-[24px] font-bold text-[var(--color-text-primary)]">
          {title}
        </h1>
      </div>

      {/* Task list — scrollable */}
      <div className="flex-1 overflow-y-auto px-4">
        {activeSmartListId && (
          <TaskList smartListId={activeSmartListId} />
        )}
        {activeListId !== null && !activeSmartListId && (
          <TaskList listId={activeListId} />
        )}
      </div>

      {/* Quick-add bar — pinned to the bottom */}
      <QuickAddBar />
    </main>
  )
}
