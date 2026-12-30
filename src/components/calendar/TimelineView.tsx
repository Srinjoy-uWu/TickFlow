import { addDays, format, isSameDay, parseISO, startOfDay } from 'date-fns'
import { useUIStore } from '@stores/ui.store'
import type { Priority, Task } from '@/types'

interface TimelineViewProps {
  tasks: Task[]
}

const PRIORITY_COLORS: Record<Priority, string> = {
  high:   '#FF3B30',
  medium: '#FF9500',
  low:    '#5856D6',
  none:   '#4772FA',
}

const DAYS_TO_SHOW = 14

/**
 * Horizontal 14-day timeline / lightweight Gantt view for tasks with due/start dates.
 */
export function TimelineView({ tasks }: TimelineViewProps) {
  const setSelectedTask = useUIStore((state) => state.setSelectedTask)
  const today = startOfDay(new Date())
  const days = Array.from({ length: DAYS_TO_SHOW }, (_, i) => addDays(today, i))

  const scheduled = tasks.filter((t) => t.dueDate !== null || t.startDate !== null)

  if (scheduled.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-center">
        <p className="text-[15px] text-[var(--color-text-secondary)]">
          No dated tasks to display on the timeline
        </p>
        <p className="text-[13px] text-[var(--color-text-secondary)] mt-1">
          Add a due date to tasks to see them mapped across the next 14 days
        </p>
      </div>
    )
  }

  return (
    <div className="w-full py-3">
      <div className="w-full border border-[var(--color-border)] rounded-2xl overflow-hidden bg-[var(--color-bg-surface)]">
        {/* Header row */}
        <div
          className="grid border-b border-[var(--color-border)] bg-[var(--color-bg-sidebar)]"
          style={{ gridTemplateColumns: `minmax(100px, 1.8fr) repeat(${DAYS_TO_SHOW}, minmax(0, 1fr))` }}
        >
          <div className="px-3 py-2 text-[11px] font-semibold uppercase tracking-wider text-[var(--color-text-secondary)] border-r border-[var(--color-border)]">
            Task
          </div>
          {days.map((day) => {
            const isCurrentDay = isSameDay(day, today)
            return (
              <div
                key={day.toISOString()}
                className={`px-1 py-2 text-center border-r border-[var(--color-border)] last:border-r-0 ${
                  isCurrentDay ? 'bg-[var(--color-primary-light)] text-[var(--color-primary)] font-semibold' : 'text-[var(--color-text-secondary)]'
                }`}
              >
                <div className="text-[10px] uppercase">{format(day, 'EEE')}</div>
                <div className="text-[12px]">{format(day, 'd')}</div>
              </div>
            )
          })}
        </div>

        {/* Task rows */}
        {scheduled.map((task) => {
          const targetDateStr = task.dueDate ?? task.startDate ?? ''
          const targetDate = parseISO(targetDateStr)
          const dayIndex = days.findIndex((d) => isSameDay(d, targetDate))

          return (
            <div
              key={task.id}
              onClick={() => setSelectedTask(task.id)}
              className="grid items-center border-b border-[var(--color-border)] last:border-b-0 hover:bg-[var(--color-bg-hover)] cursor-pointer transition-colors"
              style={{ gridTemplateColumns: `minmax(100px, 1.8fr) repeat(${DAYS_TO_SHOW}, minmax(0, 1fr))` }}
            >
              <div className="px-3 py-2.5 text-[13px] truncate border-r border-[var(--color-border)] text-[var(--color-text-primary)]">
                {task.title}
              </div>

              {days.map((day, idx) => (
                <div
                  key={day.toISOString()}
                  className="h-9 flex items-center justify-center border-r border-[var(--color-border)] last:border-r-0 px-0.5"
                >
                  {idx === dayIndex && (
                    <div
                      className="w-full h-5 rounded text-[10px] font-medium text-white flex items-center justify-center truncate px-1"
                      style={{
                        backgroundColor: task.completed
                          ? '#8A9099'
                          : PRIORITY_COLORS[task.priority],
                      }}
                      title={`${task.title}${task.dueTime ? ` (${task.dueTime})` : ''}`}
                    >
                      {task.dueTime ?? '•'}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )
        })}
      </div>
    </div>
  )
}
