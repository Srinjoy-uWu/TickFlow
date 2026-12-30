import * as chrono from 'chrono-node'
import { format } from 'date-fns'
import type { ParsedTaskInput, Priority } from '@/types'

/**
 * Parses a free-text task input string into structured fields.
 *
 * Supported syntax (all optional, order doesn't matter):
 *   - Due date/time: "tomorrow", "next Friday", "Dec 14", "at 6pm"
 *   - Priority:      "!high" / "!1", "!medium" / "!2", "!low" / "!3"
 *   - Tags:          "#tagname" (multiple allowed)
 *   - List:          "^ListName"
 *
 * Example:
 *   "Buy groceries tomorrow at 6pm !high #errands ^Personal"
 *   → { title: "Buy groceries", dueDate: "2024-12-01", dueTime: "18:00",
 *       priority: "high", tags: ["errands"], listName: "Personal" }
 */
export interface DateSpanMatch {
  start: number
  end: number
  text: string
  dueDate: string
  dueTime: string | null
}

/**
 * Finds the character span of any detected date/time token in the raw input
 * for inline highlighting in QuickAddBar.
 */
export function findDateSpan(raw: string): DateSpanMatch | null {
  const results = chrono.parse(raw, new Date(), { forwardDate: true })
  if (results.length === 0) return null
  const first = results[0]
  const d = first.date()
  return {
    start: first.index,
    end: first.index + first.text.length,
    text: first.text,
    dueDate: format(d, 'yyyy-MM-dd'),
    dueTime: first.start.isCertain('hour') ? format(d, 'HH:mm') : null,
  }
}

export function parseTaskInput(raw: string): ParsedTaskInput {
  let remaining = raw

  // ── Priority ────────────────────────────────────────────────────────────────
  const priority = extractPriority(remaining)
  remaining = removePriorityToken(remaining)

  // ── Tags ────────────────────────────────────────────────────────────────────
  const tags = extractTags(remaining)
  remaining = removeTagTokens(remaining)

  // ── List name ───────────────────────────────────────────────────────────────
  const listName = extractListName(remaining)
  remaining = removeListToken(remaining)

  // ── Date / time (using chrono-node) ─────────────────────────────────────────
  const refDate = new Date()
  const chronoResult = chrono.parse(remaining, refDate, { forwardDate: true })

  let dueDate: string | null = null
  let dueTime: string | null = null

  if (chronoResult.length > 0) {
    const parsed = chronoResult[0]
    const date = parsed.date()

    dueDate = format(date, 'yyyy-MM-dd')

    // Only include time if chrono found an explicit time component
    const hasExplicitTime = parsed.start.isCertain('hour')
    if (hasExplicitTime) {
      dueTime = format(date, 'HH:mm')
    }

    // Remove the matched date text from the title
    remaining =
      remaining.slice(0, parsed.index) +
      remaining.slice(parsed.index + parsed.text.length)
  }

  // ── Clean up remaining text to use as the title ─────────────────────────────
  const title = remaining.replace(/\s+/g, ' ').trim()

  return {
    title: title || raw.trim(),
    dueDate,
    dueTime,
    priority,
    tags,
    listName,
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// Helpers
// ─────────────────────────────────────────────────────────────────────────────

function extractPriority(text: string): Priority {
  if (/!high|!1\b/i.test(text)) return 'high'
  if (/!medium|!2\b/i.test(text)) return 'medium'
  if (/!low|!3\b/i.test(text)) return 'low'
  return 'none'
}

function removePriorityToken(text: string): string {
  return text.replace(/!(high|medium|low|[123])\b/gi, '').trim()
}

function extractTags(text: string): string[] {
  const matches = text.match(/#([a-zA-Z0-9_-]+)/g) ?? []
  return matches.map((tag) => tag.slice(1).toLowerCase())
}

function removeTagTokens(text: string): string {
  return text.replace(/#[a-zA-Z0-9_-]+/g, '').trim()
}

function extractListName(text: string): string | null {
  const match = text.match(/\^([^\s^]+)/)
  return match ? match[1] : null
}

function removeListToken(text: string): string {
  return text.replace(/\^[^\s^]+/, '').trim()
}
