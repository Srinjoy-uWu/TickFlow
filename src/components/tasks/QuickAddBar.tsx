import { useState, useRef, useEffect, KeyboardEvent } from 'react'
import { Plus } from 'lucide-react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { format, addDays } from 'date-fns'
import { parseTaskInput } from '@lib/taskParser'
import { useUIStore } from '@stores/ui.store'
import type { ParsedTaskInput } from '@/types'

interface QuickAddBarProps {
  inputRef?: React.RefObject<HTMLInputElement>
}

/**
 * TickTick-style Quick-Add bar pinned at the top of the task list.
 *
 * - Hovering or focusing gives a soft primary glow.
 * - Typing any printable character anywhere in a task list view automatically
 *   focuses this input so you can capture tasks without clicking first.
 */
export function QuickAddBar({ inputRef: externalRef }: QuickAddBarProps) {
  const [inputValue, setInputValue] = useState('')
  const [parsed, setParsed] = useState<ParsedTaskInput | null>(null)
  const internalRef = useRef<HTMLInputElement>(null)
  const inputRef = externalRef ?? internalRef
  const queryClient = useQueryClient()
  const {
    activeListId,
    activeSmartListId,
    activeToolView,
    searchQuery,
    isQuickAddOpen,
    isFilterModalOpen,
    setSelectedTask,
  } = useUIStore()

  // Focus the quick-add input on Ctrl+N / Cmd+N or when typing any letter in a list view
  useEffect(() => {
    const onKeyDown = (e: globalThis.KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && !e.shiftKey && e.key.toLowerCase() === 'n') {
        e.preventDefault()
        inputRef.current?.focus()
        return
      }

      // Skip if modals or non-list views are open, or modifier keys are held
      if (isQuickAddOpen || isFilterModalOpen || activeToolView !== null) return
      if (activeSmartListId === 'completed' || searchQuery.trim().length > 0) return
      if (e.ctrlKey || e.metaKey || e.altKey) return
      if (e.key.length !== 1) return

      // Skip if user is already typing in any form element
      const activeEl = document.activeElement as HTMLElement | null
      const tag = activeEl?.tagName
      if (
        tag === 'INPUT' ||
        tag === 'TEXTAREA' ||
        tag === 'SELECT' ||
        activeEl?.isContentEditable
      ) {
        return
      }

      // Focus the quick-add input so the keystroke lands naturally inside it
      inputRef.current?.focus()
    }

    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [activeSmartListId, activeToolView, searchQuery, isQuickAddOpen, isFilterModalOpen, inputRef])

  const { data: lists = [] } = useQuery({
    queryKey: ['lists'],
    queryFn: () => window.api.lists.getAll(),
  })

  const createTask = useMutation({
    mutationFn: async (vars: { parsedInput: ParsedTaskInput; openDetail: boolean }) => {
      const { parsedInput } = vars

      const matchedList = parsedInput.listName
        ? lists.find((l) => l.name.toLowerCase() === parsedInput.listName?.toLowerCase())
        : undefined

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
    <div className="px-5 pb-3 pt-1 shrink-0">
      <div
        onClick={() => inputRef.current?.focus()}
        className="
          quick-add-box group cursor-text
          rounded-xl border border-[var(--color-border)]
          bg-[var(--color-bg-app)]
        "
      >
        <div className="flex items-center gap-3 px-4 py-2.5">
          <span className="w-5 h-5 rounded-md flex items-center justify-center text-[var(--color-primary)] bg-[var(--color-primary-light)] transition-transform duration-150 group-hover:scale-110 group-focus-within:scale-110">
            <Plus size={14} strokeWidth={2.5} />
          </span>
          <input
            ref={inputRef}
            type="text"
            value={inputValue}
            onChange={handleInputChange}
            onKeyDown={handleKeyDown}
            placeholder="Add task to inbox... (just start typing, Enter to save · Shift+Enter for details)"
            className="
              flex-1 bg-transparent border-none outline-none
              text-[14px] text-[var(--color-text-primary)]
              placeholder:text-[var(--color-text-secondary)]
            "
          />
        </div>

        {parsed && inputValue.length > 0 && <ParsedPreview parsed={parsed} />}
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
    <div className="flex items-center gap-1.5 px-4 pb-2.5 flex-wrap animate-fade-scale">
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
