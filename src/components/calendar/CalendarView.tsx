import { useMemo, useState } from 'react'
import { Calendar as BigCalendar, dateFnsLocalizer, View } from 'react-big-calendar'
import { format, parse, startOfWeek, getDay } from 'date-fns'
import { enUS } from 'date-fns/locale'
import { useQuery } from '@tanstack/react-query'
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
 * Full Month / Week / Day / Agenda calendar powered by react-big-calendar.
 */
export function CalendarView() {
  const [view, setView] = useState<View>('month')
  const [date, setDate] = useState<Date>(new Date())
  const setSelectedTask = useUIStore((state) => state.setSelectedTask)

  const { data: scheduledTasks = [] } = useQuery<Task[]>({
    queryKey: ['tasks', 'scheduled'],
    queryFn: () => window.api.tasks.getScheduled(),
  })

  const events = useMemo<CalendarEvent[]>(() => {
    const items: CalendarEvent[] = []
    for (const task of scheduledTasks) {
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
    <div className="flex-1 p-5 overflow-hidden flex flex-col">
      <div className="flex-1 min-h-0 tickflow-calendar">
        <BigCalendar
          localizer={localizer}
          events={events}
          view={view}
          onView={setView}
          date={date}
          onNavigate={setDate}
          onSelectEvent={(event) => setSelectedTask(event.id)}
          eventPropGetter={(event) => ({
            style: {
              backgroundColor: event.resource.completed
                ? '#8A9099'
                : PRIORITY_BG[event.resource.priority],
              border: 'none',
              borderRadius: '6px',
              fontSize: '12px',
              opacity: event.resource.completed ? 0.6 : 1,
            },
          })}
          style={{ height: '100%' }}
        />
      </div>
    </div>
  )
}
