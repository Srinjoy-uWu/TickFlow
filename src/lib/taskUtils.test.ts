import { describe, it, expect } from 'vitest'
import type { Task } from '@/types'
import {
  formatDueDateInfo,
  getNextPriority,
  sortTasks,
  splitActiveAndCompleted,
} from './taskUtils'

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

describe('getNextPriority', () => {
  it('cycles through none -> low -> medium -> high -> none', () => {
    expect(getNextPriority('none')).toBe('low')
    expect(getNextPriority('low')).toBe('medium')
    expect(getNextPriority('medium')).toBe('high')
    expect(getNextPriority('high')).toBe('none')
  })
})

describe('splitActiveAndCompleted', () => {
  it('separates active and completed tasks cleanly', () => {
    const tasks = [
      makeTask({ id: 1, title: 'Open task', completed: false }),
      makeTask({ id: 2, title: 'Done task', completed: true }),
      makeTask({ id: 3, title: 'Another open', completed: false }),
    ]

    const { active, completed } = splitActiveAndCompleted(tasks)
    expect(active.map((t) => t.id)).toEqual([1, 3])
    expect(completed.map((t) => t.id)).toEqual([2])
  })
})

describe('sortTasks', () => {
  it('sorts by priority descending (high -> medium -> low -> none)', () => {
    const tasks = [
      makeTask({ id: 1, title: 'Low', priority: 'low' }),
      makeTask({ id: 2, title: 'High', priority: 'high' }),
      makeTask({ id: 3, title: 'None', priority: 'none' }),
      makeTask({ id: 4, title: 'Medium', priority: 'medium' }),
    ]

    const sorted = sortTasks(tasks, 'priority')
    expect(sorted.map((t) => t.priority)).toEqual(['high', 'medium', 'low', 'none'])
  })

  it('sorts by dueDate ascending and pushes undated tasks to the end', () => {
    const tasks = [
      makeTask({ id: 1, title: 'No date', dueDate: null }),
      makeTask({ id: 2, title: 'Later', dueDate: '2026-12-05' }),
      makeTask({ id: 3, title: 'Earlier PM', dueDate: '2026-11-29', dueTime: '18:00' }),
      makeTask({ id: 4, title: 'Earlier AM', dueDate: '2026-11-29', dueTime: '09:00' }),
    ]

    const sorted = sortTasks(tasks, 'dueDate')
    expect(sorted.map((t) => t.id)).toEqual([4, 3, 2, 1])
  })

  it('sorts alphabetically by title', () => {
    const tasks = [
      makeTask({ id: 1, title: 'Zebra' }),
      makeTask({ id: 2, title: 'apple' }),
      makeTask({ id: 3, title: 'Mango' }),
    ]

    const sorted = sortTasks(tasks, 'title')
    expect(sorted.map((t) => t.title)).toEqual(['apple', 'Mango', 'Zebra'])
  })
})

describe('formatDueDateInfo', () => {
  it('flags past dates as overdue when incomplete', () => {
    const ref = new Date('2026-11-28T12:00:00')
    const info = formatDueDateInfo('2026-11-26', false, ref)
    expect(info.status).toBe('overdue')
    expect(info.label).toBe('Nov 26')
  })

  it('returns completed status even for past dates when completed', () => {
    const ref = new Date('2026-11-28T12:00:00')
    const info = formatDueDateInfo('2026-11-26', true, ref)
    expect(info.status).toBe('completed')
  })
})
