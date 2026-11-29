import { describe, it, expect } from 'vitest'
import { ACCENT_PRESETS, escapeCsvCell, getAccentPreset, tasksToCsv } from './exportUtils'

describe('exportUtils', () => {
  it('escapes commas, quotes, and newlines in CSV cells', () => {
    expect(escapeCsvCell('simple')).toBe('simple')
    expect(escapeCsvCell('hello, world')).toBe('"hello, world"')
    expect(escapeCsvCell('say "hi"')).toBe('"say ""hi"""')
    expect(escapeCsvCell('line1\nline2')).toBe('"line1\nline2"')
    expect(escapeCsvCell(null)).toBe('')
  })

  it('formats tasks into RFC-4180 CSV with headers', () => {
    const csv = tasksToCsv([
      {
        id: 1,
        title: 'Write "Phase 5" docs, tests',
        description: null,
        listId: 2,
        priority: 'high',
        dueDate: '2026-11-29',
        dueTime: '14:00',
        completed: 0,
        completedAt: null,
        tags: '["work","release"]',
        createdAt: '2026-11-29T10:00:00.000Z',
      },
    ])

    const lines = csv.split('\r\n')
    expect(lines).toHaveLength(2)
    expect(lines[0]).toContain('ID,Title,Description')
    expect(lines[1]).toBe(
      '1,"Write ""Phase 5"" docs, tests",,2,high,2026-11-29,14:00,false,,work; release,2026-11-29T10:00:00.000Z'
    )
  })

  it('resolves accent presets case-insensitively and falls back to default blue', () => {
    expect(getAccentPreset('#34c759').id).toBe('emerald')
    expect(getAccentPreset('#000000').id).toBe(ACCENT_PRESETS[0].id)
  })
})
