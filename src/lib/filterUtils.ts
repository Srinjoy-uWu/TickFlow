import { addDays, format, isBefore, parseISO, startOfDay } from 'date-fns'
import type { CustomFilterConfig, TagSummary, Task } from '@/types'

/**
 * Extracts all unique tags across tasks with their active (incomplete) task counts,
 * sorted by count descending then alphabetically.
 */
export function extractUniqueTagsWithCounts(tasks: Task[]): TagSummary[] {
  const counts = new Map<string, number>()

  for (const task of tasks) {
    if (task.completed) continue
    for (const tag of task.tags) {
      const normalized = tag.trim().toLowerCase()
      if (!normalized) continue
      counts.set(normalized, (counts.get(normalized) ?? 0) + 1)
    }
  }

  return Array.from(counts.entries())
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name))
}

/**
 * Evaluates whether a task matches a saved custom smart-filter configuration.
 */
export function matchesCustomFilter(
  task: Task,
  filter: CustomFilterConfig,
  referenceDate: Date = new Date()
): boolean {
  if (task.completed) return false

  if (filter.priority && filter.priority !== 'any' && task.priority !== filter.priority) {
    return false
  }

  if (filter.listId !== undefined && task.listId !== filter.listId) {
    return false
  }

  if (filter.tag) {
    const targetTag = filter.tag.trim().toLowerCase()
    if (!task.tags.some((t) => t.toLowerCase() === targetTag)) {
      return false
    }
  }

  if (filter.dateRange && filter.dateRange !== 'any') {
    if (!task.dueDate) return false
    const todayStart = startOfDay(referenceDate)
    const todayStr = format(todayStart, 'yyyy-MM-dd')
    const in7DaysStr = format(addDays(todayStart, 7), 'yyyy-MM-dd')

    if (filter.dateRange === 'today' && task.dueDate !== todayStr) {
      return false
    }
    if (
      filter.dateRange === 'next7days' &&
      (task.dueDate < todayStr || task.dueDate > in7DaysStr)
    ) {
      return false
    }
    if (filter.dateRange === 'overdue' && !isBefore(parseISO(task.dueDate), todayStart)) {
      return false
    }
  }

  return true
}

/**
 * Computes a task's start and end dates for calendar / timeline rendering.
 */
export function getTaskCalendarBounds(task: Task): { start: Date; end: Date; allDay: boolean } | null {
  const dateStr = task.dueDate ?? task.startDate
  if (!dateStr) return null

  const base = parseISO(dateStr)

  if (task.dueTime) {
    const [hoursStr, minsStr] = task.dueTime.split(':')
    const hours = Number(hoursStr)
    const mins = Number(minsStr)
    if (Number.isFinite(hours) && Number.isFinite(mins)) {
      const start = new Date(base.getFullYear(), base.getMonth(), base.getDate(), hours, mins)
      const durationMs = (task.durationMinutes ?? 60) * 60 * 1000
      return {
        start,
        end: new Date(start.getTime() + durationMs),
        allDay: false,
      }
    }
  }

  return {
    start: base,
    end: base,
    allDay: true,
  }
}
