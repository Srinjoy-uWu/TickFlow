import { describe, it, expect } from 'vitest'
import type { HabitLog, PomodoroSession, Task } from '@/types'
import {
  buildDailyCompletionSeries,
  buildDailyFocusSeries,
  calculateHabitStreak,
  calculateProductivityScore,
} from './statsUtils'

describe('calculateHabitStreak', () => {
  const ref = new Date('2026-11-28T12:00:00')

  it('counts consecutive completed days including today', () => {
    const logs: HabitLog[] = [
      { id: 1, habitId: 1, logDate: '2026-11-28', count: 1, loggedAt: '' },
      { id: 2, habitId: 1, logDate: '2026-11-27', count: 1, loggedAt: '' },
      { id: 3, habitId: 1, logDate: '2026-11-26', count: 1, loggedAt: '' },
      { id: 4, habitId: 1, logDate: '2026-11-24', count: 1, loggedAt: '' },
    ]
    expect(calculateHabitStreak(logs, 1, ref)).toBe(3)
  })

  it('preserves streak from yesterday if today is not checked in yet', () => {
    const logs: HabitLog[] = [
      { id: 1, habitId: 1, logDate: '2026-11-27', count: 2, loggedAt: '' },
      { id: 2, habitId: 1, logDate: '2026-11-26', count: 2, loggedAt: '' },
    ]
    expect(calculateHabitStreak(logs, 2, ref)).toBe(2)
  })

  it('ignores logs below targetCount', () => {
    const logs: HabitLog[] = [
      { id: 1, habitId: 1, logDate: '2026-11-28', count: 1, loggedAt: '' },
    ]
    expect(calculateHabitStreak(logs, 3, ref)).toBe(0)
  })
})

describe('buildDailyCompletionSeries', () => {
  it('aggregates completed tasks by date over the requested window', () => {
    const ref = new Date('2026-11-28T12:00:00')
    const tasks = [
      { completed: true, completedAt: '2026-11-28T10:00:00.000Z' },
      { completed: true, completedAt: '2026-11-28T15:00:00.000Z' },
      { completed: true, completedAt: '2026-11-26T09:00:00.000Z' },
      { completed: false, completedAt: null },
    ] as Task[]

    const series = buildDailyCompletionSeries(tasks, 3, ref)
    expect(series.map((p) => p.count)).toEqual([1, 0, 2])
  })
})

describe('buildDailyFocusSeries', () => {
  it('sums completed Pomodoro session minutes per day', () => {
    const ref = new Date('2026-11-28T12:00:00')
    const sessions: PomodoroSession[] = [
      { id: 1, taskId: null, durationMinutes: 25, startedAt: '2026-11-28T09:00:00Z', endedAt: null, completed: true },
      { id: 2, taskId: null, durationMinutes: 25, startedAt: '2026-11-28T10:00:00Z', endedAt: null, completed: true },
      { id: 3, taskId: null, durationMinutes: 25, startedAt: '2026-11-27T10:00:00Z', endedAt: null, completed: false },
    ]

    const series = buildDailyFocusSeries(sessions, 2, ref)
    expect(series.map((p) => p.count)).toEqual([0, 50])
  })
})

describe('calculateProductivityScore', () => {
  it('caps at 100 and weights tasks, focus, and habits', () => {
    expect(calculateProductivityScore(0, 0, 0)).toBe(0)
    expect(calculateProductivityScore(2, 50, 1)).toBe(50)
    expect(calculateProductivityScore(10, 200, 5)).toBe(100)
  })
})
