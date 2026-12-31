import { lazy, Suspense, useRef } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { ArrowUpDown, BarChart2, Bot, Calendar, Columns3, Flame, GanttChart, List, PanelLeft, Settings, Timer } from 'lucide-react'
import { useUIStore } from '@stores/ui.store'
import { GlassSelect } from '@components/common/GlassSelect'
import { TaskList as TaskListView } from '@components/tasks/TaskList'
import { QuickAddBar } from '@components/tasks/QuickAddBar'
import { CompletedTasksStack } from '@components/tasks/CompletedTasksStack'
import { IncompleteTasksSection } from '@components/tasks/IncompleteTasksSection'
import { GlidingTabs } from '@components/common/GlidingTabs'
import type { TaskSortBy } from '@lib/taskUtils'
import type { TaskList, ViewType } from '@/types'

const CalendarView = lazy(() =>
  import('@components/calendar/CalendarView').then((m) => ({ default: m.CalendarView }))
)
const HabitsView = lazy(() =>
  import('@components/habits/HabitsView').then((m) => ({ default: m.HabitsView }))
)
const PomodoroView = lazy(() =>
  import('@components/pomodoro/PomodoroView').then((m) => ({ default: m.PomodoroView }))
)
const StatsPage = lazy(() =>
  import('@components/stats/StatsPage').then((m) => ({ default: m.StatsPage }))
)
const AIPlannerView = lazy(() =>
  import('@components/ai-planner/AIPlannerView').then((m) => ({ default: m.AIPlannerView }))
)
const SettingsView = lazy(() =>
  import('@components/settings/SettingsView').then((m) => ({ default: m.SettingsView }))
)

function ToolFallback() {
  return (
    <div className="flex-1 flex items-center justify-center text-[13px] text-[var(--color-text-secondary)]">
      Loading…
    </div>
  )
}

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
  const scrollContainerRef = useRef<HTMLDivElement>(null)
  const contentWrapperRef = useRef<HTMLDivElement>(null)
  const elasticTimerRef = useRef<number | null>(null)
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
    toggleMobileSidebar,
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

  const toolHeader = (icon: React.ReactNode, label: string) => (
    <div className="flex items-center gap-2.5 px-4 sm:px-6 pt-5 pb-2 shrink-0 min-w-0">
      <button
        type="button"
        aria-label="Toggle sidebar"
        onClick={toggleMobileSidebar}
        className="md:hidden icon-touch p-1.5 rounded-lg text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] hover:bg-[var(--color-bg-hover)] shrink-0"
      >
        <PanelLeft size={16} />
      </button>
      {icon}
      <h1 className="text-[20px] sm:text-[24px] font-bold text-[var(--color-text-primary)] truncate">
        {label}
      </h1>
    </div>
  )

  if (activeToolView === 'calendar') {
    return (
      <main
      data-task-hover-card="true"
      className="aurora-glass rounded-2xl flex flex-col flex-1 min-w-0 overflow-hidden"
    >
        {toolHeader(<Calendar size={20} className="text-[var(--color-primary)] shrink-0" />, 'Calendar')}
        <Suspense fallback={<ToolFallback />}>
          <CalendarView />
        </Suspense>
      </main>
    )
  }

  if (activeToolView === 'habits') {
    return (
      <main
      data-task-hover-card="true"
      className="aurora-glass rounded-2xl flex flex-col flex-1 min-w-0 overflow-hidden"
    >
        {toolHeader(<Flame size={20} className="text-[#FF9500] shrink-0" />, 'Habits')}
        <Suspense fallback={<ToolFallback />}>
          <HabitsView />
        </Suspense>
      </main>
    )
  }

  if (activeToolView === 'pomodoro') {
    return (
      <main
      data-task-hover-card="true"
      className="aurora-glass rounded-2xl flex flex-col flex-1 min-w-0 overflow-hidden"
    >
        {toolHeader(<Timer size={20} className="text-[var(--color-primary)] shrink-0" />, 'Pomodoro Focus')}
        <Suspense fallback={<ToolFallback />}>
          <PomodoroView />
        </Suspense>
      </main>
    )
  }

  if (activeToolView === 'stats') {
    return (
      <main
      data-task-hover-card="true"
      className="aurora-glass rounded-2xl flex flex-col flex-1 min-w-0 overflow-hidden"
    >
        {toolHeader(<BarChart2 size={20} className="text-[var(--color-accent)] shrink-0" />, 'Statistics')}
        <Suspense fallback={<ToolFallback />}>
          <StatsPage />
        </Suspense>
      </main>
    )
  }

  if (activeToolView === 'ai-planner') {
    return (
      <main
      data-task-hover-card="true"
      className="aurora-glass rounded-2xl flex flex-col flex-1 min-w-0 overflow-hidden"
    >
        {toolHeader(<Bot size={20} className="text-[var(--color-accent)] shrink-0" />, 'AI Planner')}
        <Suspense fallback={<ToolFallback />}>
          <AIPlannerView />
        </Suspense>
      </main>
    )
  }

  if (activeToolView === 'settings') {
    return (
      <main
      data-task-hover-card="true"
      className="aurora-glass rounded-2xl flex flex-col flex-1 min-w-0 overflow-hidden"
    >
        {toolHeader(<Settings size={20} className="text-[var(--color-primary)] shrink-0" />, 'Settings')}
        <Suspense fallback={<ToolFallback />}>
          <SettingsView />
        </Suspense>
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
    <main
      data-task-hover-card="true"
      className="aurora-glass rounded-2xl flex flex-col flex-1 min-w-0 overflow-hidden"
    >
      {/* Panel header */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 sm:px-5 pt-4 pb-2.5 shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          <button
            type="button"
            aria-label="Toggle sidebar"
            onClick={toggleMobileSidebar}
            className="md:hidden icon-touch p-1.5 rounded-lg text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] hover:bg-[var(--color-bg-hover)] shrink-0"
          >
            <PanelLeft size={16} />
          </button>
          {(activeList || activeCustomFilter) && !trimmedSearch && (
            <span
              className="w-2.5 h-2.5 rounded-full shrink-0"
              style={{
                backgroundColor: activeList?.color ?? activeCustomFilter?.color ?? '#4772FA',
              }}
            />
          )}
          <h1 className="text-[18px] sm:text-[20px] font-semibold tracking-tight text-[var(--color-text-primary)] truncate">
            {title}
          </h1>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {/* Gliding view mode switcher */}
          {!trimmedSearch && (
            <GlidingTabs
              value={viewType}
              onChange={(val) => handleViewChange(val as ViewType)}
              options={VIEW_MODES.map((m) => ({
                value: m.value,
                label: m.label,
                icon: m.icon,
              }))}
            />
          )}

          {/* Sort selector */}
          {viewType === 'list' && (
            <div className="flex items-center gap-1.5">
              <ArrowUpDown size={12} className="text-[var(--color-text-secondary)] shrink-0" />
              <GlassSelect
                ariaLabel="Sort tasks"
                value={sortBy}
                options={SORT_OPTIONS}
                onChange={(val) => setSortBy(val as TaskSortBy)}
              />
            </div>
          )}
        </div>
      </div>

      {/* Quick-add bar — pinned at the top like TickTick */}
      <QuickAddBar inputRef={quickAddInputRef} />

      {/* Content with elastic pull overscroll (direct DOM transform for 144Hz zero-rerender) */}
      <div
        ref={scrollContainerRef}
        onWheel={(e) => {
          const el = scrollContainerRef.current
          const wrapper = contentWrapperRef.current
          if (!el || !wrapper) return
          const atTop = el.scrollTop <= 0 && e.deltaY < 0
          const atBottom =
            el.scrollTop + el.clientHeight >= el.scrollHeight - 1 && e.deltaY > 0
          if (!atTop && !atBottom) return
          const delta = Math.max(-18, Math.min(18, -e.deltaY * 0.14))
          wrapper.style.transform = `translate3d(0, ${delta}px, 0)`
          if (elasticTimerRef.current) window.clearTimeout(elasticTimerRef.current)
          elasticTimerRef.current = window.setTimeout(() => {
            if (contentWrapperRef.current) {
              contentWrapperRef.current.style.transform = 'translate3d(0, 0, 0)'
            }
          }, 140)
        }}
        className="flex-1 overflow-y-auto px-4 fluid-scroll"
      >
        <div
          ref={contentWrapperRef}
          className="transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] will-change-transform"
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
      </div>

      <IncompleteTasksSection />
      <CompletedTasksStack />
    </main>
  )
}
