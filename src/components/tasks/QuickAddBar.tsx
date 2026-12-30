import { useState, useRef, useEffect, KeyboardEvent } from 'react'
import { Plus, Calendar, Flag, Hash, X } from 'lucide-react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { format, addDays } from 'date-fns'
import { parseTaskInput, findDateSpan, type DateSpanMatch } from '@lib/taskParser'
import { useUIStore } from '@stores/ui.store'
import type { ParsedTaskInput } from '@/types'

interface QuickAddBarProps {
  inputRef?: React.RefObject<HTMLInputElement>
}

/**
 * TickTick-style Quick-Add bar — single calm surface, no nested boxes.
 *
 * - Type anywhere in a task-list view → auto-focuses this input
 * - NLP-detected tokens (date, priority, list, #tag) appear inline on the right
 * - Enter → save task (Shift+Enter → save + open detail panel)
 * - Escape → clear & blur
 */
export function QuickAddBar({ inputRef: externalRef }: QuickAddBarProps) {
  const [inputValue, setInputValue] = useState('')
  const [isFocused, setIsFocused] = useState(false)
  const [parsed, setParsed] = useState<ParsedTaskInput | null>(null)
  const [dateSpan, setDateSpan] = useState<DateSpanMatch | null>(null)
  const [revertedDateText, setRevertedDateText] = useState<string | null>(null)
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

  // ── Type-anywhere focus ───────────────────────────────────────────────────
  useEffect(() => {
    const onKeyDown = (e: globalThis.KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && !e.shiftKey && e.key.toLowerCase() === 'n') {
        e.preventDefault()
        inputRef.current?.focus()
        return
      }

      if (isQuickAddOpen || isFilterModalOpen || activeToolView !== null) return
      if (activeSmartListId === 'completed' || searchQuery.trim().length > 0) return
      if (e.ctrlKey || e.metaKey || e.altKey) return
      if (e.key.length !== 1) return

      const activeEl = document.activeElement as HTMLElement | null
      const tag = activeEl?.tagName
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || activeEl?.isContentEditable) return

      // Only start creating a task when hovering over the middle card or right card
      if (!document.querySelector('[data-task-hover-card="true"]:hover')) return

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
      reset()
      if (openDetail) setSelectedTask(task.id)
    },
  })

  const reset = () => {
    setInputValue('')
    setParsed(null)
    setDateSpan(null)
    setRevertedDateText(null)
  }

  const computeEffectiveParsed = (
    value: string,
    revertedText: string | null
  ): { nextParsed: ParsedTaskInput | null; nextSpan: DateSpanMatch | null } => {
    if (!value.trim()) return { nextParsed: null, nextSpan: null }
    const nextSpan = findDateSpan(value)
    const baseParsed = parseTaskInput(value)
    if (nextSpan && revertedText === nextSpan.text) {
      // Keep the matched date text as part of the task title and ignore date/time
      const stripNonDate = parseTaskInput(
        value.slice(0, nextSpan.start) + ' ' + value.slice(nextSpan.end)
      )
      const fullTitle = `${stripNonDate.title ? value.replace(/!(high|medium|low|[123])\b/gi, '').replace(/#[a-zA-Z0-9_-]+/g, '').replace(/\^[a-zA-Z0-9_-]+/g, '').replace(/\s+/g, ' ').trim() : value.trim()}`
      return {
        nextParsed: {
          ...baseParsed,
          title: fullTitle || value.trim(),
          dueDate: null,
          dueTime: null,
        },
        nextSpan,
      }
    }
    return { nextParsed: baseParsed, nextSpan }
  }

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value
    setInputValue(value)
    const nextSpan = value.trim() ? findDateSpan(value) : null
    const nextReverted =
      revertedDateText && nextSpan && nextSpan.text === revertedDateText
        ? revertedDateText
        : null
    if (nextReverted !== revertedDateText) setRevertedDateText(nextReverted)
    const { nextParsed } = computeEffectiveParsed(value, nextReverted)
    setDateSpan(nextSpan)
    setParsed(nextParsed)
  }

  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (
      e.key === 'Backspace' &&
      dateSpan &&
      revertedDateText !== dateSpan.text &&
      e.currentTarget.selectionStart === e.currentTarget.selectionEnd
    ) {
      const pos = e.currentTarget.selectionStart ?? 0
      if (pos >= dateSpan.start && pos <= dateSpan.end) {
        e.preventDefault()
        setRevertedDateText(dateSpan.text)
        const { nextParsed } = computeEffectiveParsed(inputValue, dateSpan.text)
        setParsed(nextParsed)
        return
      }
    }
    if (e.key === 'Enter') {
      e.preventDefault()
      if (!inputValue.trim()) return
      const { nextParsed } = computeEffectiveParsed(inputValue, revertedDateText)
      createTask.mutate({
        parsedInput: nextParsed ?? parseTaskInput(inputValue),
        openDetail: e.shiftKey,
      })
    }
    if (e.key === 'Escape') {
      reset()
      inputRef.current?.blur()
    }
  }

  const handleSubmit = () => {
    if (!inputValue.trim()) return
    const { nextParsed } = computeEffectiveParsed(inputValue, revertedDateText)
    createTask.mutate({
      parsedInput: nextParsed ?? parseTaskInput(inputValue),
      openDetail: false,
    })
  }

  if (activeSmartListId === 'completed' || searchQuery.trim().length > 0) return null

  const hasTokens =
    parsed &&
    (parsed.dueDate || parsed.priority !== 'none' || parsed.tags.length > 0 || parsed.listName)

  const isExpanded = isFocused || inputValue.trim().length > 0

  return (
    <div className="px-4 pb-2 pt-1 shrink-0">
      <div
        onClick={() => inputRef.current?.focus()}
        className={`
          flex items-center gap-2.5 px-3.5 rounded-xl cursor-text
          transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]
          ${
            isExpanded
              ? 'h-11 bg-[var(--color-bg-input)] border border-[var(--color-primary)]/60 opacity-100'
              : 'h-8 bg-[var(--color-bg-input)]/60 border border-transparent opacity-70 hover:opacity-95 hover:border-[var(--color-border)]'
          }
        `}
      >
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation()
            handleSubmit()
          }}
          aria-label="Add task"
          className={`icon-touch shrink-0 flex items-center justify-center rounded-md transition-all duration-300 ${
            inputValue.trim()
              ? 'w-7 h-7 bg-[var(--color-primary)] text-white'
              : 'w-5 h-5 text-[var(--color-text-secondary)]'
          }`}
        >
          <Plus size={isExpanded ? 15 : 14} strokeWidth={2.2} />
        </button>

        <div className="relative flex-1 min-w-0 flex items-center">
          {dateSpan && revertedDateText !== dateSpan.text && inputValue && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 flex items-center text-[13.5px] whitespace-pre overflow-hidden text-transparent"
            >
              <span>{inputValue.slice(0, dateSpan.start)}</span>
              <mark className="bg-[var(--color-primary)]/20 text-transparent rounded-md ring-1 ring-[var(--color-primary)]/45">
                {inputValue.slice(dateSpan.start, dateSpan.end)}
              </mark>
              <span>{inputValue.slice(dateSpan.end)}</span>
            </div>
          )}
          <input
            ref={inputRef}
            type="text"
            value={inputValue}
            onChange={handleInputChange}
            onKeyDown={handleKeyDown}
            onFocus={() => setIsFocused(true)}
            onBlur={() => setIsFocused(false)}
            placeholder={isExpanded ? 'Add task (Enter to save · Shift+Enter for details)' : 'Add task'}
            className="relative z-10 w-full bg-transparent border-none outline-none text-[13.5px] text-[var(--color-text-primary)] placeholder:text-[var(--color-text-secondary)]"
          />
        </div>

        {/* Inline NLP token pills — compact on the right, never expands height */}
        {hasTokens && (
          <div className="hidden sm:flex items-center gap-1 shrink-0">
            {parsed!.dueDate && (
              <TokenChip icon={<Calendar size={10} />}>
                {parsed!.dueDate}
                {parsed!.dueTime ? ` ${parsed!.dueTime}` : ''}
              </TokenChip>
            )}
            {parsed!.priority !== 'none' && PRIORITY_CHIPS[parsed!.priority] && (
              <TokenChip icon={<Flag size={10} />}>
                {PRIORITY_CHIPS[parsed!.priority]}
              </TokenChip>
            )}
            {parsed!.listName && (
              <TokenChip icon={<span className="text-[9px]">📋</span>}>
                {parsed!.listName}
              </TokenChip>
            )}
            {parsed!.tags.slice(0, 2).map((tag) => (
              <TokenChip key={tag} icon={<Hash size={10} />}>
                {tag}
              </TokenChip>
            ))}
          </div>
        )}

        {inputValue && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation()
              reset()
              inputRef.current?.blur()
            }}
            aria-label="Clear"
            className="shrink-0 p-0.5 rounded text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] transition-colors"
          >
            <X size={14} />
          </button>
        )}
      </div>
    </div>
  )
}

const PRIORITY_CHIPS: Record<string, string> = {
  low: 'Low',
  medium: 'Medium',
  high: 'High',
}

function TokenChip({ icon, children }: { icon: React.ReactNode; children: React.ReactNode }) {
  return (
    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium bg-[var(--color-primary-light)] text-[var(--color-primary)]">
      {icon}
      {children}
    </span>
  )
}
