import { z } from 'zod'

export const TimeBlockSchema = z.object({
  title: z.string().min(1),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  start_time: z.string().regex(/^\d{2}:\d{2}$/),
  end_time: z.string().regex(/^\d{2}:\d{2}$/),
  category: z
    .enum(['Deep Work', 'Meeting', 'Break', 'Admin', 'Exercise', 'Learning'])
    .default('Deep Work'),
  priority: z.enum(['high', 'medium', 'low', 'none']).default('medium'),
  notes: z.string().optional(),
  list_name: z.string().optional(),
})

export const ScheduleSchema = z.object({
  date: z.string().min(1),
  summary: z.string().min(1),
  time_blocks: z.array(TimeBlockSchema).min(1),
  tips: z.array(z.string()).default([]),
})

export type TimeBlock = z.infer<typeof TimeBlockSchema>
export type GeneratedSchedule = z.infer<typeof ScheduleSchema>

/**
 * Strips optional markdown code fences from an LLM response and validates
 * it against ScheduleSchema.
 */
export function parseAIJsonResponse(rawText: string): GeneratedSchedule {
  const cleaned = rawText
    .trim()
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim()

  const parsed = JSON.parse(cleaned) as unknown
  return ScheduleSchema.parse(parsed)
}

/**
 * Computes duration in minutes between two "HH:MM" strings.
 * Falls back to 30 minutes if end_time <= start_time.
 */
export function calculateDurationMinutes(startTime: string, endTime: string): number {
  const [sh, sm] = startTime.split(':').map(Number)
  const [eh, em] = endTime.split(':').map(Number)
  const diff = (eh * 60 + em) - (sh * 60 + sm)
  return diff > 0 ? diff : 30
}
