import { useState, useEffect, useRef } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Plus, X } from 'lucide-react'
import { parseTaskInput } from '@lib/taskParser'
import { useUIStore } from '@stores/ui.store'

/**
 * Floating Quick-Add modal triggered by the global shortcut (Ctrl+Shift+N).
 */
export function QuickAddModal() {
  const { isQuickAddOpen, setQuickAddOpen, activeListId } = useUIStore()
  const [value, setValue] = useState('')
  const inputRef = useRef<HTMLInputElement>(null)
  const queryClient = useQueryClient()

  const { data: lists = [] } = useQuery({
    queryKey: ['lists'],
    queryFn: () => window.api.lists.getAll(),
  })

  useEffect(() => {
    if (isQuickAddOpen) {
      setTimeout(() => inputRef.current?.focus(), 20)
    } else {
      setValue('')
    }
  }, [isQuickAddOpen])

  const createTask = useMutation({
    mutationFn: () => {
      const parsed = parseTaskInput(value)
      const matchedList = parsed.listName
        ? lists.find((l) => l.name.toLowerCase() === parsed.listName?.toLowerCase())
        : undefined

      return window.api.tasks.create({
        title: parsed.title,
        listId: matchedList?.id ?? activeListId ?? undefined,
        priority: parsed.priority,
        dueDate: parsed.dueDate ?? undefined,
        dueTime: parsed.dueTime ?? undefined,
        tags: parsed.tags,
      })
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tasks'] })
      queryClient.invalidateQueries({ queryKey: ['lists'] })
      setQuickAddOpen(false)
    },
  })

  if (!isQuickAddOpen) return null

  const parsed = value.trim() ? parseTaskInput(value) : null

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center pb-6 sm:pb-10 px-4 bg-black/40"
      onClick={() => setQuickAddOpen(false)}
    >
      <div
        className="animate-bottom-menu w-full max-w-lg rounded-2xl bg-[var(--color-bg-popover)] border border-[var(--color-border)] shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-4 py-2.5 border-b border-[var(--color-border)]">
          <span className="text-[12px] font-semibold text-[var(--color-text-secondary)]">
            Quick Add Task
          </span>
          <button
            aria-label="Close quick add"
            onClick={() => setQuickAddOpen(false)}
            className="text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]"
          >
            <X size={15} />
          </button>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault()
            if (value.trim()) createTask.mutate()
          }}
          className="p-4"
        >
          <div className="flex items-center gap-2.5">
            <Plus size={18} className="text-[var(--color-primary)] shrink-0" />
            <input
              ref={inputRef}
              type="text"
              value={value}
              onChange={(e) => setValue(e.target.value)}
              onKeyDown={(e) => e.key === 'Escape' && setQuickAddOpen(false)}
              placeholder='e.g. "Pay rent tomorrow 9am !high #finance ^Personal"'
              className="flex-1 bg-transparent text-[14px] text-[var(--color-text-primary)] placeholder:text-[var(--color-text-secondary)] outline-none"
            />
          </div>

          {parsed && (parsed.dueDate || parsed.priority !== 'none' || parsed.tags.length > 0 || parsed.listName) && (
            <div className="flex items-center gap-1.5 mt-3 flex-wrap">
              {parsed.dueDate && (
                <span className="px-2 py-0.5 rounded-full text-[11px] font-medium bg-[var(--color-primary-light)] text-[var(--color-primary)]">
                  📅 {parsed.dueDate}{parsed.dueTime ? ` ${parsed.dueTime}` : ''}
                </span>
              )}
              {parsed.priority !== 'none' && (
                <span className="px-2 py-0.5 rounded-full text-[11px] font-medium bg-[var(--color-primary-light)] text-[var(--color-primary)]">
                  🚩 {parsed.priority}
                </span>
              )}
              {parsed.listName && (
                <span className="px-2 py-0.5 rounded-full text-[11px] font-medium bg-[var(--color-primary-light)] text-[var(--color-primary)]">
                  📋 {parsed.listName}
                </span>
              )}
              {parsed.tags.map((t) => (
                <span key={t} className="px-2 py-0.5 rounded-full text-[11px] font-medium bg-[var(--color-primary-light)] text-[var(--color-primary)]">
                  #{t}
                </span>
              ))}
            </div>
          )}
        </form>
      </div>
    </div>
  )
}
