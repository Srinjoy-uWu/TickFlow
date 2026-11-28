import { describe, it, expect } from 'vitest'
import type { Task } from '@/types'
import {
  extractUniqueTagsWithCounts,
  getTaskCalendarBounds,
  matchesCustomFilter,
} from './filterUtils'

function makeTask(overrides: Partial<Task> & { id: number; title: string }): Task {
  return {
    description: null,
    listId: null,
    parentTaskId: null,
    priority: 'none',
    dueDate: null,
    startDate: null,
    dueTime: null,
    durationMinutes: null,
    completed: false,
    completedAt: null,
    recurrenceRule: null,
    tags: [],
    sortOrder: 0,
    kanbanColumn: 'todo',
    createdAt: '2026-11-28T00:00:00.000Z',
    updatedAt: '2026-11-28T00:00:00.000Z',
    ...overrides,
  }
}

describe('extractUniqueTagsWithCounts', () => {
  it('counts tags on active tasks and ignores completed tasks', () => {
    const tasks = [
      makeTask({ id: 1, title: 'A', tags: ['work', 'urgent'] }),
      makeTask({ id: 2, title: 'B', tags: ['work'] }),
      makeTask({ id: 3, title: 'C', tags: ['work'], completed: true }),
    ]

    expect(extractUniqueTagsWithCounts(tasks)).toEqual([
      { name: 'work', count: 2 },
      { name: 'urgent', count: 1 },
    ])
  })
})

describe('matchesCustomFilter', () => {
  const ref = new Date('2026-11-28T10:00:00')

  it('filters by priority, tag, and dateRange together', () => {
    const matching = makeTask({
      id: 1,
      title: 'Match',
      priority: 'high',
      tags: ['work'],
      dueDate: '2026-11-28',
    })
    const wrongPriority = makeTask({
      id: 2,
      title: 'Wrong priority',
      priority: 'low',
      tags: ['work'],
      dueDate: '2026-11-28',
    })
    const overdue = makeTask({
      id: 3,
      title: 'Overdue',
      priority: 'high',
      tags: ['work'],
      dueDate: '2026-11-25',
    })

    const filter = { priority: 'high' as const, tag: 'work', dateRange: 'today' as const }
    expect(matchesCustomFilter(matching, filter, ref)).toBe(true)
    expect(matchesCustomFilter(wrongPriority, filter, ref)).toBe(false)
    expect(matchesCustomFilter(overdue, filter, ref)).toBe(false)

    expect(matchesCustomFilter(overdue, { dateRange: 'overdue' }, ref)).toBe(true)
  })
})

describe('getTaskCalendarBounds', () => {
  it('returns timed bounds when dueTime is set and allDay otherwise', () => {
    const timed = makeTask({
      id: 1,
      title: 'Meeting',
      dueDate: '2026-11-28',
      dueTime: '14:30',
      durationMinutes: 90,
    })
    const bounds = getTaskCalendarBounds(timed)
    expect(bounds?.allDay).toBe(false)
    expect(bounds?.start.getHours()).toBe(14)
    expect(bounds?.start.getMinutes()).toBe(30)
    expect(bounds?.end.getHours()).toBe(16)
    expect(bounds?.end.getMinutes()).toBe(0)

    const allDay = makeTask({ id: 2, title: 'Errand', dueDate: '2026-11-28' })
    expect(getTaskCalendarBounds(allDay)?.allDay).toBe(true)
  })
})
