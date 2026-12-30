import { useMemo, useState } from 'react'
import { Calendar as BigCalendar, dateFnsLocalizer, View } from 'react-big-calendar'
import { format, parse, startOfWeek, getDay } from 'date-fns'
import { enUS } from 'date-fns/locale'
import { useQuery } from '@tanstack/react-query'
import { X, Layers } from 'lucide-react'
import { getTaskCalendarBounds } from '@lib/filterUtils'
import { useUIStore } from '@stores/ui.store'
import type { Task } from '@/types'
import 'react-big-calendar/lib/css/react-big-calendar.css'

const localizer = dateFnsLocalizer({
  format,
  parse,
  startOfWeek: () => startOfWeek(new Date(), { weekStartsOn: 1 }),
  getDay,
  locales: { 'en-US': enUS },
})

interface CalendarEvent {
  id: number
  title: string
  start: Date
  end: Date
  allDay: boolean
  resource: Task
}

const PRIORITY_BG: Record<Task['priority'], string> = {
  high:   '#FF3B30',
  medium: '#FF9500',
  low:    '#5856D6',
  none:   '#4772FA',
}

/**
 * Full Month / Week / Day / Agenda calendar with Toast Stack overflow
 * ordered by most recently created task first.
 */
export function CalendarView() {
  const [view, setView] = useState<View>('month')
  const [date, setDate] = useState<Date>(new Date())
  const [stackedDay, setStackedDay] = useState<{ date: Date; events: CalendarEvent[] } | null>(null)
  const [expandedStack, setExpandedStack] = useState(false)
  const setSelectedTask = useUIStore((state) => state.setSelectedTask)

  const { data: scheduledTasks = [] } = useQuery<Task[]>({
    queryKey: ['tasks', 'scheduled'],
    queryFn: () => window.api.tasks.getScheduled(),
  })

  const events = useMemo<CalendarEvent[]>(() => {
    const sorted = [...scheduledTasks].sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    )
    const items: CalendarEvent[] = []
    for (const task of sorted) {
      const bounds = getTaskCalendarBounds(task)
      if (!bounds) continue
      items.push({
        id: task.id,
        title: task.title,
        start: bounds.start,
        end: bounds.end,
        allDay: bounds.allDay,
        resource: task,
      })
    }
    return items
  }, [scheduledTasks])

  return (
    <div className="relative flex-1 p-5 overflow-hidden flex flex-col">
      <div className="flex-1 min-h-0 tickflow-calendar">
        <BigCalendar
          localizer={localizer}
          events={events}
          view={view}
          onView={setView}
          date={date}
          onNavigate={setDate}
          onSelectEvent={(event) => setSelectedTask(event.id)}
          onShowMore={(dayEvents, targetDate) => {
            const ordered = [...dayEvents].sort(
              (a, b) =>
                new Date(b.resource.createdAt).getTime() -
                new Date(a.resource.createdAt).getTime()
            )
            setExpandedStack(false)
            setStackedDay({ date: targetDate, events: ordered })
          }}
          eventPropGetter={(event) => ({
            style: {
              backgroundColor: event.resource.completed
                ? '#8A9099'
                : PRIORITY_BG[event.resource.priority],
              border: 'none',
              borderRadius: '8px',
              fontSize: '12px',
              opacity: event.resource.completed ? 0.6 : 1,
            },
          })}
          style={{ height: '100%' }}
        />
      </div>

      {/* Toast Stack for days with many tasks (newest created on top) */}
      {stackedDay && (
        <div
          className="fixed bottom-5 right-5 z-50 w-[min(340px,calc(100vw-32px))]"
          role="dialog"
          aria-label={`Tasks for ${format(stackedDay.date, 'MMM d')}`}
        >
          <div className="flex items-center justify-between px-3 py-2 mb-2 rounded-2xl border border-[var(--color-border)] bg-[var(--color-bg-popover)] shadow-xl">
            <div className="flex items-center gap-2 text-[12px] font-semibold text-[var(--color-text-primary)]">
              <Layers size={13} className="text-[var(--color-primary)]" />
              <span>{format(stackedDay.date, 'EEE, MMM d')}</span>
              <span className="px-1.5 py-0.5 rounded-full text-[10.5px] bg-[var(--color-primary-light)] text-[var(--color-primary)]">
                {stackedDay.events.length}
              </span>
            </div>
            <div className="flex items-center gap-1.5">
              {stackedDay.events.length > 1 && (
                <button
                  type="button"
                  onClick={() => setExpandedStack((v) => !v)}
                  className="px-2 py-0.5 rounded-lg text-[11px] font-medium bg-[var(--color-bg-input)] hover:bg-[var(--color-bg-hover)] text-[var(--color-text-primary)]"
                >
                  {expandedStack ? 'Stack' : 'Expand all'}
                </button>
              )}
              <button
                type="button"
                aria-label="Close task stack"
                onClick={() => setStackedDay(null)}
                className="p-1 rounded-lg text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] hover:bg-[var(--color-bg-hover)]"
              >
                <X size={13} />
              </button>
            </div>
          </div>

          <div
            onClick={() => {
              if (!expandedStack && stackedDay.events.length > 1) setExpandedStack(true)
            }}
            className={`relative transition-all duration-300 ease-[var(--ease-fluid)] ${
              expandedStack
                ? 'space-y-1.5 max-h-64 overflow-y-auto fluid-scroll pr-0.5'
                : 'cursor-pointer pb-4'
            }`}
          >
            {(expandedStack ? stackedDay.events : stackedDay.events.slice(0, 3)).map((ev, idx) => (
              <button
                key={ev.id}
                type="button"
                onClick={(e) => {
                  e.stopPropagation()
                  setSelectedTask(ev.id)
                  setStackedDay(null)
                }}
                style={
                  expandedStack
                    ? undefined
                    : {
                        transform: `translateY(${idx * 6}px) scale(${1 - idx * 0.035})`,
                        zIndex: 30 - idx,
                        opacity: 1 - idx * 0.16,
                      }
                }
                className={`${
                  expandedStack ? 'relative' : idx === 0 ? 'relative' : 'absolute inset-x-0 top-0'
                } w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-2xl border border-[var(--color-border)] bg-[var(--color-bg-popover)] shadow-lg text-left transition-all duration-300 ease-[var(--ease-fluid)] hover:border-[var(--color-primary)]/40`}
              >
                <span
                  className="w-2.5 h-2.5 rounded-full shrink-0"
                  style={{ backgroundColor: PRIORITY_BG[ev.resource.priority] }}
                />
                <span
                  className={`flex-1 min-w-0 truncate text-[12.5px] font-medium ${
                    ev.resource.completed
                      ? 'line-through text-[var(--color-text-secondary)]'
                      : 'text-[var(--color-text-primary)]'
                  }`}
                >
                  {ev.title}
                </span>
                {ev.resource.dueTime && (
                  <span className="text-[11px] tabular-nums text-[var(--color-text-secondary)] shrink-0">
                    {ev.resource.dueTime}
                  </span>
                )}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
