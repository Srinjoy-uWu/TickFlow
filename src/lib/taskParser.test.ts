import { describe, it, expect } from 'vitest'
import { parseTaskInput } from './taskParser'

describe('parseTaskInput', () => {
  it('extracts title, priority, tags, and list name', () => {
    const result = parseTaskInput('Buy milk !high #groceries #errands ^Personal')

    expect(result.title).toBe('Buy milk')
    expect(result.priority).toBe('high')
    expect(result.tags).toEqual(['groceries', 'errands'])
    expect(result.listName).toBe('Personal')
  })

  it('parses shorthand priority flags !1, !2, !3', () => {
    expect(parseTaskInput('Urgent !1').priority).toBe('high')
    expect(parseTaskInput('Normal !2').priority).toBe('medium')
    expect(parseTaskInput('Later !3').priority).toBe('low')
    expect(parseTaskInput('Plain task').priority).toBe('none')
  })

  it('extracts natural language date and explicit time', () => {
    const result = parseTaskInput('Team standup tomorrow at 9am')

    expect(result.title).toBe('Team standup')
    expect(result.dueDate).toMatch(/^\d{4}-\d{2}-\d{2}$/)
    expect(result.dueTime).toBe('09:00')
  })

  it('leaves dueTime null when no explicit time is provided', () => {
    const result = parseTaskInput('Pay rent tomorrow')

    expect(result.title).toBe('Pay rent')
    expect(result.dueDate).toMatch(/^\d{4}-\d{2}-\d{2}$/)
    expect(result.dueTime).toBeNull()
  })

  it('handles tokens at the beginning of the input and normalizes tag casing', () => {
    const result = parseTaskInput('#Work !2 ^Projects Finish quarterly report')

    expect(result.title).toBe('Finish quarterly report')
    expect(result.priority).toBe('medium')
    expect(result.tags).toEqual(['work'])
    expect(result.listName).toBe('Projects')
  })

  it('falls back to trimmed raw text if only tokens were entered', () => {
    const result = parseTaskInput('  !high  ')
    expect(result.title).toBe('!high')
    expect(result.priority).toBe('high')
  })
})
