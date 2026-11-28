import { subDays, format } from 'date-fns'
import type { HabitLog, PomodoroSession, Task } from '@/types'

/**
 * Calculates the current consecutive-day streak for a habit.
 * If today is not yet completed, checks starting from yesterday so an
 * ongoing streak isn't prematurely zeroed before the user checks in today.
 */
export function calculateHabitStreak(
  logs: HabitLog[],
  targetCount: number,
  referenceDate: Date = new Date()
): number {
  const completedDates = new Set(
    logs.filter((l) => l.count >= targetCount).map((l) => l.logDate)
  )

  const todayStr = format(referenceDate, 'yyyy-MM-dd')
  let cursor = completedDates.has(todayStr) ? referenceDate : subDays(referenceDate, 1)
  let streak = 0

  while (completedDates.has(format(cursor, 'yyyy-MM-dd'))) {
    streak += 1
    cursor = subDays(cursor, 1)
  }

  return streak
}

export interface DailyMetricPoint {
  date: string
  label: string
  count: number
}

/**
 * Builds a daily series of completed task counts for the last `days` days (inclusive of today).
 */
export function buildDailyCompletionSeries(
  tasks: Task[],
  days = 14,
  referenceDate: Date = new Date()
): DailyMetricPoint[] {
  const countsByDate = new Map<string, number>()

  for (const task of tasks) {
    if (!task.completed || !task.completedAt) continue
    const dateKey = task.completedAt.slice(0, 10)
    countsByDate.set(dateKey, (countsByDate.get(dateKey) ?? 0) + 1)
  }

  const series: DailyMetricPoint[] = []
  for (let i = days - 1; i >= 0; i -= 1) {
    const d = subDays(referenceDate, i)
    const key = format(d, 'yyyy-MM-dd')
    series.push({
      date: key,
      label: format(d, 'MMM d'),
      count: countsByDate.get(key) ?? 0,
    })
  }

  return series
}

/**
 * Builds a daily series of completed Pomodoro focus minutes for the last `days` days.
 */
export function buildDailyFocusSeries(
  sessions: PomodoroSession[],
  days = 14,
  referenceDate: Date = new Date()
): DailyMetricPoint[] {
  const minutesByDate = new Map<string, number>()

  for (const session of sessions) {
    if (!session.completed) continue
    const dateKey = session.startedAt.slice(0, 10)
    minutesByDate.set(
      dateKey,
      (minutesByDate.get(dateKey) ?? 0) + session.durationMinutes
    )
  }

  const series: DailyMetricPoint[] = []
  for (let i = days - 1; i >= 0; i -= 1) {
    const d = subDays(referenceDate, i)
    const key = format(d, 'yyyy-MM-dd')
    series.push({
      date: key,
      label: format(d, 'MMM d'),
      count: minutesByDate.get(key) ?? 0,
    })
  }

  return series
}

/**
 * Computes a simple 0–100 daily productivity score from tasks, focus minutes, and habits.
 */
export function calculateProductivityScore(
  completedTasksToday: number,
  focusMinutesToday: number,
  habitsCompletedToday: number
): number {
  const taskPoints = Math.min(40, completedTasksToday * 10)
  const focusPoints = Math.min(40, Math.round((focusMinutesToday / 100) * 40))
  const habitPoints = Math.min(20, habitsCompletedToday * 10)
  return Math.min(100, taskPoints + focusPoints + habitPoints)
}
