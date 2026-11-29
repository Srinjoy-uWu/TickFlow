import { describe, it, expect } from 'vitest'
import { calculateDurationMinutes, parseAIJsonResponse } from './aiSchemas'

describe('parseAIJsonResponse', () => {
  it('parses valid raw JSON schedule', () => {
    const raw = JSON.stringify({
      date: '2026-11-29',
      summary: 'Focused morning with deep work blocks.',
      time_blocks: [
        {
          title: 'Write API spec',
          start_time: '09:00',
          end_time: '10:30',
          category: 'Deep Work',
          priority: 'high',
        },
      ],
      tips: ['Take a 5m walk after deep work'],
    })

    const result = parseAIJsonResponse(raw)
    expect(result.time_blocks).toHaveLength(1)
    expect(result.time_blocks[0].title).toBe('Write API spec')
    expect(result.tips).toHaveLength(1)
  })

  it('strips markdown ```json fences before parsing', () => {
    const fenced = [
      '```json',
      '{',
      '  "date": "2026-11-29",',
      '  "summary": "Balanced day",',
      '  "time_blocks": [',
      '    { "title": "Study", "start_time": "14:00", "end_time": "15:00", "category": "Learning", "priority": "medium" }',
      '  ]',
      '}',
      '```',
    ].join('\n')

    const result = parseAIJsonResponse(fenced)
    expect(result.time_blocks[0].category).toBe('Learning')
    expect(result.tips).toEqual([])
  })

  it('throws on invalid schema or missing time_blocks', () => {
    expect(() => parseAIJsonResponse('{"date": "2026-11-29", "summary": "Empty", "time_blocks": []}')).toThrow()
  })
})

describe('calculateDurationMinutes', () => {
  it('calculates minutes between HH:MM timestamps', () => {
    expect(calculateDurationMinutes('09:00', '10:30')).toBe(90)
    expect(calculateDurationMinutes('14:15', '15:00')).toBe(45)
  })

  it('falls back to 30 when end is not after start', () => {
    expect(calculateDurationMinutes('12:00', '11:00')).toBe(30)
  })
})
