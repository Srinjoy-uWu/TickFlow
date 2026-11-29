import { useState, useRef, useEffect, KeyboardEvent } from 'react'
import { Plus, Calendar, Flag, Hash, X } from 'lucide-react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { format, addDays } from 'date-fns'
import { parseTaskInput } from '@lib/taskParser'
import { useUIStore } from '@stores/ui.store'
import type { ParsedTaskInput } from '@/types'

interface QuickAddBarProps {
  inputRef?: React.RefObject<HTMLInputElement>
}

/**
 * TickTick-style Quick-Add bar — always visible at top of list.
 *
 * UX behaviour:
 * - Resting state: a clean "+ Add task" placeholder row
 * - Focused state: expands with a subtle border highlight + action chips row
 * - Type anywhere in a task-list view → auto-focuses this input
 * - Enter → save task (Shift+Enter → save + open detail panel)
 * - Escape → clear & blur
 * - Shows NLP-parsed tokens (date/priority/tag) as dismissible chips inline
 */
export function QuickAddBar({ inputRef: externalRef }: QuickAddBarProps) {
  const [inputValue, setInputValue] = useState('')
  const [isFocused, setIsFocused] = useState(false)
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
  }

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value
    setInputValue(value)
    setParsed(value.trim() ? parseTaskInput(value) : null)
  }

  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault()
      if (!inputValue.trim()) return
      createTask.mutate({ parsedInput: parsed ?? parseTaskInput(inputValue), openDetail: e.shiftKey })
    }
    if (e.key === 'Escape') {
      reset()
      inputRef.current?.blur()
    }
  }

  const handleSubmit = () => {
    if (!inputValue.trim()) return
    createTask.mutate({ parsedInput: parsed ?? parseTaskInput(inputValue), openDetail: false })
  }

  if (activeSmartListId === 'completed' || searchQuery.trim().length > 0) return null

  const hasTokens = parsed && (parsed.dueDate || parsed.priority !== 'none' || parsed.tags.length > 0 || parsed.listName)

  return (
    <div className="px-4 pb-2 pt-1 shrink-0">
      <div
        className={`quick-add-box rounded-xl border cursor-text ${
          isFocused
            ? 'border-[var(--color-primary)]/60 bg-[var(--color-bg-surface)]'
            : 'border-transparent bg-[var(--color-bg-input)] hover:border-[var(--color-border)] hover:bg-[var(--color-bg-hover)]'
        }`}
        onClick={() => inputRef.current?.focus()}
      >
        {/* ── Main input row ──────────────────────────────────────── */}
        <div className="flex items-center gap-2.5 px-3.5 py-2.5">
          <button
            type="button"
            onClick={(e) => { e.stopPropagation(); handleSubmit() }}
            aria-label="Add task"
            className={`icon-touch shrink-0 w-[22px] h-[22px] rounded-full flex items-center justify-center transition-colors ${
              inputValue.trim()
                ? 'bg-[var(--color-primary)] text-white'
                : 'bg-[var(--color-primary-light)] text-[var(--color-primary)]'
            }`}
          >
            <Plus size={13} strokeWidth={2.5} />
          </button>

          <input
            ref={inputRef}
            type="text"
            value={inputValue}
            onChange={handleInputChange}
            onKeyDown={handleKeyDown}
            onFocus={() => setIsFocused(true)}
            onBlur={() => setIsFocused(false)}
            placeholder="Add task… (Enter to save · Shift+Enter for details)"
            className="flex-1 bg-transparent border-none outline-none text-[13.5px] text-[var(--color-text-primary)] placeholder:text-[var(--color-text-secondary)]"
          />

          {inputValue && (
            <button
              type="button"
              onClick={(e) => { e.stopPropagation(); reset(); inputRef.current?.blur() }}
              aria-label="Clear"
              className="icon-touch shrink-0 p-1 rounded-md text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]"
            >
              <X size={13} />
            </button>
          )}
        </div>

        {/* ── NLP token chips — only when focused & tokens detected ── */}
        {isFocused && hasTokens && (
          <div className="flex items-center gap-1.5 px-3.5 pb-2.5 flex-wrap animate-fade-scale">
            {parsed!.dueDate && (
              <TokenChip icon={<Calendar size={10} />}>
                {parsed!.dueDate}{parsed!.dueTime ? ` ${parsed!.dueTime}` : ''}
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
            {parsed!.tags.map((tag) => (
              <TokenChip key={tag} icon={<Hash size={10} />}>
                {tag}
              </TokenChip>
            ))}
          </div>
        )}

        {/* ── Hint row — only when focused and no tokens yet ──────── */}
        {isFocused && !hasTokens && (
          <div className="px-3.5 pb-2 animate-fade-scale">
            <p className="text-[11px] text-[var(--color-text-secondary)]">
              Tip: "Review slides tomorrow 9am #work !high" — NLP auto-fills date, time, tag & priority
            </p>
          </div>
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
