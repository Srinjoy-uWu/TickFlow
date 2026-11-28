import { useState, useRef, useEffect, KeyboardEvent } from 'react'
import { Plus } from 'lucide-react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { format, addDays } from 'date-fns'
import { parseTaskInput } from '@lib/taskParser'
import { useUIStore } from '@stores/ui.store'
import type { ParsedTaskInput } from '@/types'

/**
 * Quick-add bar — pinned to the bottom of the main panel.
 *
 * Behaviour:
 * - Type a task title (with optional NLP hints) and press Enter to save.
 * - Press Shift+Enter to save and open the task in the right detail panel.
 * - Parsed tokens (date, priority, list, tags) appear as preview chips while typing.
 */
export function QuickAddBar() {
  const [inputValue, setInputValue] = useState('')
  const [parsed, setParsed] = useState<ParsedTaskInput | null>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const queryClient = useQueryClient()

  // Focus the quick-add input on Ctrl+N / Cmd+N
  useEffect(() => {
    const onKeyDown = (e: globalThis.KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && !e.shiftKey && e.key.toLowerCase() === 'n') {
        e.preventDefault()
        inputRef.current?.focus()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])
  const { activeListId, activeSmartListId, searchQuery, setSelectedTask } = useUIStore()

  const { data: lists = [] } = useQuery({
    queryKey: ['lists'],
    queryFn: () => window.api.lists.getAll(),
  })

  const createTask = useMutation({
    mutationFn: async (vars: { parsedInput: ParsedTaskInput; openDetail: boolean }) => {
      const { parsedInput } = vars

      // Route ^ListName if specified, otherwise use the active list
      const matchedList = parsedInput.listName
        ? lists.find((l) => l.name.toLowerCase() === parsedInput.listName?.toLowerCase())
        : undefined

      // Default dueDate when adding inside Today or Tomorrow smart lists
      let defaultDueDate: string | undefined
      if (!parsedInput.dueDate) {
        if (activeSmartListId === 'today') {
          defaultDueDate = format(new Date(), 'yyyy-MM-dd')
        } else if (activeSmartListId === 'tomorrow') {
          defaultDueDate = format(addDays(new Date(), 1), 'yyyy-MM-dd')
        }
      }

      const task = await window.api.tasks.create({
        title: parsedInput.title,
        listId: matchedList?.id ?? activeListId ?? undefined,
        priority: parsedInput.priority,
        dueDate: parsedInput.dueDate ?? defaultDueDate,
        dueTime: parsedInput.dueTime ?? undefined,
        tags: parsedInput.tags,
      })

      return { task, openDetail: vars.openDetail }
    },
    onSuccess: ({ task, openDetail }) => {
      queryClient.invalidateQueries({ queryKey: ['tasks'] })
      queryClient.invalidateQueries({ queryKey: ['lists'] })
      setInputValue('')
      setParsed(null)
      if (openDetail) {
        setSelectedTask(task.id)
      }
    },
  })

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value
    setInputValue(value)
    setParsed(value.trim() ? parseTaskInput(value) : null)
  }

  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault()
      if (!inputValue.trim()) return

      const parsedInput = parsed ?? parseTaskInput(inputValue)
      createTask.mutate({ parsedInput, openDetail: e.shiftKey })
    }

    if (e.key === 'Escape') {
      setInputValue('')
      setParsed(null)
      inputRef.current?.blur()
    }
  }

  if (activeSmartListId === 'completed' || searchQuery.trim().length > 0) {
    return null
  }

  return (
    <div className="shrink-0 border-t border-[var(--color-border)] bg-[var(--color-bg-surface)]">
      {parsed && inputValue.length > 0 && <ParsedPreview parsed={parsed} />}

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

const PRIORITY_LABELS = { none: null, low: '🔵 Low', medium: '🟡 Medium', high: '🔴 High' }

function ParsedPreview({ parsed }: { parsed: ParsedTaskInput }) {
  const hasAnything =
    parsed.dueDate || parsed.priority !== 'none' || parsed.tags.length > 0 || parsed.listName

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
      {parsed.listName && <PreviewChip>📋 {parsed.listName}</PreviewChip>}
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
