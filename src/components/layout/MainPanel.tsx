import { useRef } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { ArrowUpDown, BarChart2, Bot, Calendar, Columns3, Flame, GanttChart, List, Settings, Timer } from 'lucide-react'
import { useUIStore } from '@stores/ui.store'
import { TaskList as TaskListView } from '@components/tasks/TaskList'
import { QuickAddBar } from '@components/tasks/QuickAddBar'
import { CalendarView } from '@components/calendar/CalendarView'
import { HabitsView } from '@components/habits/HabitsView'
import { PomodoroView } from '@components/pomodoro/PomodoroView'
import { StatsPage } from '@components/stats/StatsPage'
import { AIPlannerView } from '@components/ai-planner/AIPlannerView'
import { SettingsView } from '@components/settings/SettingsView'
import type { TaskSortBy } from '@lib/taskUtils'
import type { TaskList, ViewType } from '@/types'

const SMART_LIST_TITLES: Record<string, string> = {
  inbox:           'Inbox',
  today:           'Today',
  tomorrow:        'Tomorrow',
  next7days:       'Next 7 Days',
  all:             'All Tasks',
  'high-priority': 'High Priority',
  completed:       'Completed',
}

const SORT_OPTIONS: { value: TaskSortBy; label: string }[] = [
  { value: 'default',  label: 'Default order' },
  { value: 'dueDate',  label: 'Due date' },
  { value: 'priority', label: 'Priority' },
  { value: 'title',    label: 'Title (A–Z)' },
]

const VIEW_MODES: { value: ViewType; label: string; icon: React.ReactNode }[] = [
  { value: 'list',     label: 'List',     icon: <List size={14} /> },
  { value: 'kanban',   label: 'Kanban',   icon: <Columns3 size={14} /> },
  { value: 'timeline', label: 'Timeline', icon: <GanttChart size={14} /> },
]

/**
 * Middle panel — renders CalendarView or the active task list (List / Kanban / Timeline).
 */
export function MainPanel() {
  const queryClient = useQueryClient()
  const quickAddInputRef = useRef<HTMLInputElement>(null)
  const {
    activeSmartListId,
    activeListId,
    activeTag,
    activeCustomFilterId,
    activeToolView,
    searchQuery,
    sortBy,
    viewType,
    setSortBy,
    setViewType,
  } = useUIStore()

  const { data: lists = [] } = useQuery<TaskList[]>({
    queryKey: ['lists'],
    queryFn: () => window.api.lists.getAll(),
  })

  const { data: smartLists = [] } = useQuery<TaskList[]>({
    queryKey: ['smart-lists'],
    queryFn: () => window.api.lists.getSmartLists(),
  })

  const updateListView = useMutation({
    mutationFn: ({ id, nextView }: { id: number; nextView: ViewType }) =>
      window.api.lists.update({ id, viewType: nextView }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['lists'] })
    },
  })

  if (activeToolView === 'calendar') {
    return (
      <main className="flex flex-col flex-1 min-w-0 overflow-hidden bg-[var(--color-bg-surface)]">
        <div className="flex items-center gap-2.5 px-6 pt-5 pb-2 shrink-0">
          <Calendar size={20} className="text-[var(--color-primary)]" />
          <h1 className="text-[24px] font-bold text-[var(--color-text-primary)]">
            Calendar
          </h1>
        </div>
        <CalendarView />
      </main>
    )
  }

  if (activeToolView === 'habits') {
    return (
      <main className="flex flex-col flex-1 min-w-0 overflow-hidden bg-[var(--color-bg-surface)]">
        <div className="flex items-center gap-2.5 px-6 pt-5 pb-2 shrink-0">
          <Flame size={20} className="text-[#FF9500]" />
          <h1 className="text-[24px] font-bold text-[var(--color-text-primary)]">
            Habits
          </h1>
        </div>
        <HabitsView />
      </main>
    )
  }

  if (activeToolView === 'pomodoro') {
    return (
      <main className="flex flex-col flex-1 min-w-0 overflow-hidden bg-[var(--color-bg-surface)]">
        <div className="flex items-center gap-2.5 px-6 pt-5 pb-2 shrink-0">
          <Timer size={20} className="text-[var(--color-primary)]" />
          <h1 className="text-[24px] font-bold text-[var(--color-text-primary)]">
            Pomodoro Focus
          </h1>
        </div>
        <PomodoroView />
      </main>
    )
  }

  if (activeToolView === 'stats') {
    return (
      <main className="flex flex-col flex-1 min-w-0 overflow-hidden bg-[var(--color-bg-surface)]">
        <div className="flex items-center gap-2.5 px-6 pt-5 pb-2 shrink-0">
          <BarChart2 size={20} className="text-[var(--color-accent)]" />
          <h1 className="text-[24px] font-bold text-[var(--color-text-primary)]">
            Statistics
          </h1>
        </div>
        <StatsPage />
      </main>
    )
  }

  if (activeToolView === 'ai-planner') {
    return (
      <main className="flex flex-col flex-1 min-w-0 overflow-hidden bg-[var(--color-bg-surface)]">
        <div className="flex items-center gap-2.5 px-6 pt-5 pb-2 shrink-0">
          <Bot size={20} className="text-[var(--color-accent)]" />
          <h1 className="text-[24px] font-bold text-[var(--color-text-primary)]">
            AI Planner
          </h1>
        </div>
        <AIPlannerView />
      </main>
    )
  }

  if (activeToolView === 'settings') {
    return (
      <main className="flex flex-col flex-1 min-w-0 overflow-hidden bg-[var(--color-bg-surface)]">
        <div className="flex items-center gap-2.5 px-6 pt-5 pb-2 shrink-0">
          <Settings size={20} className="text-[var(--color-primary)]" />
          <h1 className="text-[24px] font-bold text-[var(--color-text-primary)]">
            Settings
          </h1>
        </div>
        <SettingsView />
      </main>
    )
  }

  const activeList = activeListId !== null
    ? lists.find((l) => l.id === activeListId)
    : undefined

  const activeCustomFilter = activeCustomFilterId !== null
    ? smartLists.find((f) => f.id === activeCustomFilterId)
    : undefined

  const trimmedSearch = searchQuery.trim()
  const title = trimmedSearch
    ? `Search: "${trimmedSearch}"`
    : activeTag
    ? `#${activeTag}`
    : activeCustomFilter
    ? activeCustomFilter.name
    : activeSmartListId
    ? SMART_LIST_TITLES[activeSmartListId] ?? 'Tasks'
    : activeList?.name ?? 'List'

  const handleViewChange = (nextView: ViewType) => {
    setViewType(nextView)
    if (activeList) {
      updateListView.mutate({ id: activeList.id, nextView })
    }
  }

  return (
    <main className="flex flex-col flex-1 min-w-0 overflow-hidden bg-[var(--color-bg-surface)]">
      {/* Panel header */}
      <div className="flex items-center justify-between gap-3 px-5 pt-4 pb-2.5 shrink-0">
        <div className="flex items-center gap-2.5 min-w-0">
          {(activeList || activeCustomFilter) && !trimmedSearch && (
            <span
              className="w-2.5 h-2.5 rounded-full shrink-0"
              style={{
                backgroundColor: activeList?.color ?? activeCustomFilter?.color ?? '#4772FA',
              }}
            />
          )}
          <h1 className="text-[20px] font-semibold tracking-tight text-[var(--color-text-primary)] truncate">
            {title}
          </h1>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {/* View mode switcher */}
          {!trimmedSearch && (
            <div className="flex items-center rounded-lg border border-[var(--color-border)] p-0.5 bg-[var(--color-bg-app)]">
              {VIEW_MODES.map((mode) => (
                <button
                  key={mode.value}
                  type="button"
                  title={mode.label}
                  aria-label={`${mode.label} view`}
                  onClick={() => handleViewChange(mode.value)}
                  className={`icon-touch flex items-center gap-1 px-2 py-1 rounded-md text-[12px] font-medium transition-colors ${
                    viewType === mode.value
                      ? 'bg-[var(--color-bg-surface)] text-[var(--color-primary)]'
                      : 'text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]'
                  }`}
                >
                  {mode.icon}
                  <span className="hidden sm:inline">{mode.label}</span>
                </button>
              ))}
            </div>
          )}

          {/* Sort selector */}
          {viewType === 'list' && (
            <div className="flex items-center gap-1 rounded-lg border border-[var(--color-border)] px-2 py-1 bg-[var(--color-bg-app)] hover:border-[var(--color-text-secondary)]/40 transition-colors">
              <ArrowUpDown size={12} className="text-[var(--color-text-secondary)] shrink-0" />
              <select
                aria-label="Sort tasks"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as TaskSortBy)}
                className="bg-transparent text-[12px] font-medium text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] cursor-pointer outline-none"
              >
                {SORT_OPTIONS.map((opt) => (
                  <option
                    key={opt.value}
                    value={opt.value}
                    className="bg-[var(--color-bg-surface)] text-[var(--color-text-primary)]"
                  >
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>
      </div>

      {/* Quick-add bar — pinned at the top like TickTick */}
      <QuickAddBar inputRef={quickAddInputRef} />

      {/* Content — clicking blank space or empty state focuses quick-add */}
      <div
        className="flex-1 overflow-y-auto px-4"
        onClick={(e) => {
          const target = e.target as HTMLElement
          if (e.target === e.currentTarget || target.closest('[data-blank-area="true"]')) {
            quickAddInputRef.current?.focus()
          }
        }}
      >
        {trimmedSearch ? (
          <TaskListView searchQuery={trimmedSearch} />
        ) : activeTag ? (
          <TaskListView tag={activeTag} />
        ) : activeCustomFilter?.smartFilterJson ? (
          <TaskListView customFilterJson={activeCustomFilter.smartFilterJson} />
        ) : activeSmartListId ? (
          <TaskListView smartListId={activeSmartListId} />
        ) : activeListId !== null ? (
          <TaskListView listId={activeListId} />
        ) : null}
      </div>
    </main>
  )
}
