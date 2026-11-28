import { format, isToday, isTomorrow, isBefore, startOfDay, parseISO } from 'date-fns'
import type { Priority, Task } from '@/types'

export type TaskSortBy = 'default' | 'dueDate' | 'priority' | 'title'

const PRIORITY_RANK: Record<Priority, number> = {
  high: 3,
  medium: 2,
  low: 1,
  none: 0,
}

const NEXT_PRIORITY: Record<Priority, Priority> = {
  none: 'low',
  low: 'medium',
  medium: 'high',
  high: 'none',
}

/**
 * Returns the next priority in the cycle: none -> low -> medium -> high -> none.
 */
export function getNextPriority(current: Priority): Priority {
  return NEXT_PRIORITY[current]
}

/**
 * Splits tasks into active (incomplete) and completed arrays without mutating the input.
 */
export function splitActiveAndCompleted(tasks: Task[]): {
  active: Task[]
  completed: Task[]
} {
  const active: Task[] = []
  const completed: Task[] = []

  for (const task of tasks) {
    if (task.completed) {
      completed.push(task)
    } else {
      active.push(task)
    }
  }

  return { active, completed }
}

/**
 * Sorts a task array according to the chosen sort mode without mutating the original array.
 */
export function sortTasks(tasks: Task[], sortBy: TaskSortBy): Task[] {
  if (sortBy === 'default') {
    return [...tasks].sort((a, b) => a.sortOrder - b.sortOrder || b.id - a.id)
  }

  return [...tasks].sort((a, b) => {
    if (sortBy === 'priority') {
      const diff = PRIORITY_RANK[b.priority] - PRIORITY_RANK[a.priority]
      return diff !== 0 ? diff : b.id - a.id
    }

    if (sortBy === 'title') {
      return a.title.localeCompare(b.title, undefined, { sensitivity: 'base' })
    }

    if (sortBy === 'dueDate') {
      if (!a.dueDate && !b.dueDate) return b.id - a.id
      if (!a.dueDate) return 1
      if (!b.dueDate) return -1
      const dateDiff = a.dueDate.localeCompare(b.dueDate)
      if (dateDiff !== 0) return dateDiff
      return (a.dueTime ?? '99:99').localeCompare(b.dueTime ?? '99:99')
    }

    return 0
  })
}

/**
 * Formats a YYYY-MM-DD due date string into a human-friendly label and status.
 */
export function formatDueDateInfo(
  dueDate: string,
  completed: boolean,
  referenceDate: Date = new Date()
): {
  label: string
  status: 'completed' | 'overdue' | 'today' | 'upcoming'
} {
  const parsed = parseISO(dueDate)
  const todayStart = startOfDay(referenceDate)

  const label = isToday(parsed)
    ? 'Today'
    : isTomorrow(parsed)
    ? 'Tomorrow'
    : format(parsed, 'MMM d')

  if (completed) {
    return { label, status: 'completed' }
  }

  if (isBefore(parsed, todayStart)) {
    return { label, status: 'overdue' }
  }

  if (isToday(parsed)) {
    return { label, status: 'today' }
  }

  return { label, status: 'upcoming' }
}
