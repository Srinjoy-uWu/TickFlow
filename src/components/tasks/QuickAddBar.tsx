import { useState, useRef, KeyboardEvent } from 'react'
import { Plus } from 'lucide-react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { parseTaskInput } from '@lib/taskParser'
import { useUIStore } from '@stores/ui.store'
import type { ParsedTaskInput } from '@/types'

/**
 * Quick-add bar — pinned to the bottom of the main panel.
 *
 * Behaviour:
 * - Type a task title (with optional NLP hints) and press Enter to save.
 * - Press Shift+Enter to open the full task editor in the right panel.
 * - Parsed tokens (date, priority, tags) appear as preview chips while typing.
 */
export function QuickAddBar() {
  const [inputValue, setInputValue] = useState('')
  const [parsed, setParsed] = useState<ParsedTaskInput | null>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const queryClient = useQueryClient()
  const { activeListId, activeSmartListId } = useUIStore()

  const createTask = useMutation({
    mutationFn: (parsedInput: ParsedTaskInput) =>
      window.api.tasks.create({
        title: parsedInput.title,
        listId: activeListId ?? undefined,
        priority: parsedInput.priority,
        dueDate: parsedInput.dueDate ?? undefined,
        dueTime: parsedInput.dueTime ?? undefined,
        tags: parsedInput.tags,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tasks'] })
      setInputValue('')
      setParsed(null)
    },
  })

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value
    setInputValue(value)

    if (value.trim()) {
      setParsed(parseTaskInput(value))
    } else {
      setParsed(null)
    }
  }

  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      if (!inputValue.trim()) return

      const parsedInput = parsed ?? parseTaskInput(inputValue)
      createTask.mutate(parsedInput)
    }

    if (e.key === 'Escape') {
      setInputValue('')
      setParsed(null)
      inputRef.current?.blur()
    }
  }

  // Don't show the quick-add bar in the completed smart list
  if (activeSmartListId === 'completed') return null

  return (
    <div className="shrink-0 border-t border-[var(--color-border)] bg-[var(--color-bg-surface)]">
      {/* Parsed token preview chips */}
      {parsed && (inputValue.length > 0) && (
        <ParsedPreview parsed={parsed} />
      )}

      {/* Input row */}
      <div className="flex items-center gap-3 px-5 py-3">
        <Plus size={18} className="text-[var(--color-text-secondary)] shrink-0" />
        <input
          ref={inputRef}
          type="text"
          value={inputValue}
          onChange={handleInputChange}
          onKeyDown={handleKeyDown}
          placeholder="Add task, press Enter to save · Shift+Enter for more"
          className="
            flex-1 bg-transparent border-none outline-none
            text-[14px] text-[var(--color-text-primary)]
            placeholder:text-[var(--color-text-secondary)]
          "
        />
      </div>
    </div>
  )
}

// ─────────────────────────────────────────────────────────────────────────────
// NLP parsed token preview
// ─────────────────────────────────────────────────────────────────────────────

const PRIORITY_LABELS = { none: null, low: '🔵 Low', medium: '🟡 Medium', high: '🔴 High' }

interface ParsedPreviewProps {
  parsed: ParsedTaskInput
}

function ParsedPreview({ parsed }: ParsedPreviewProps) {
  const hasAnything =
    parsed.dueDate || parsed.priority !== 'none' || parsed.tags.length > 0

  if (!hasAnything) return null

  return (
    <div className="flex items-center gap-1.5 px-5 pt-2 flex-wrap">
      {parsed.dueDate && (
        <PreviewChip>
          📅 {parsed.dueDate}
          {parsed.dueTime ? ` ${parsed.dueTime}` : ''}
        </PreviewChip>
      )}
      {parsed.priority !== 'none' && PRIORITY_LABELS[parsed.priority] && (
        <PreviewChip>{PRIORITY_LABELS[parsed.priority]}</PreviewChip>
      )}
      {parsed.tags.map((tag) => (
        <PreviewChip key={tag}>#{tag}</PreviewChip>
      ))}
    </div>
  )
}

function PreviewChip({ children }: { children: React.ReactNode }) {
  return (
    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium bg-[var(--color-primary-light)] text-[var(--color-primary)]">
      {children}
    </span>
  )
}
