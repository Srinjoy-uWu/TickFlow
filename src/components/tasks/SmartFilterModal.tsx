import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Filter, X } from 'lucide-react'
import { toast } from 'sonner'
import { useUIStore } from '@stores/ui.store'
import type { CustomFilterConfig, Priority, TaskList } from '@/types'

const FILTER_COLORS = ['#7066EE', '#4772FA', '#34C759', '#FF9500', '#FF3B30']

/**
 * Modal for creating a saved custom Smart Filter list.
 */
export function SmartFilterModal() {
  const { isFilterModalOpen, setFilterModalOpen, setActiveCustomFilter } = useUIStore()
  const queryClient = useQueryClient()

  const [name, setName] = useState('')
  const [color, setColor] = useState(FILTER_COLORS[0])
  const [priority, setPriority] = useState<Priority | 'any'>('any')
  const [tag, setTag] = useState('')
  const [listId, setListId] = useState<string>('any')
  const [dateRange, setDateRange] = useState<CustomFilterConfig['dateRange']>('any')

  const { data: lists = [] } = useQuery<TaskList[]>({
    queryKey: ['lists'],
    queryFn: () => window.api.lists.getAll(),
  })

  const createFilter = useMutation({
    mutationFn: () =>
      window.api.lists.createSmartList({
        name,
        color,
        filter: {
          priority,
          tag: tag.trim().replace(/^#/, '').toLowerCase() || undefined,
          listId: listId === 'any' ? undefined : listId === 'inbox' ? null : Number(listId),
          dateRange,
        },
      }),
    onSuccess: (created) => {
      queryClient.invalidateQueries({ queryKey: ['smart-lists'] })
      setFilterModalOpen(false)
      setName('')
      setTag('')
      setPriority('any')
      setListId('any')
      setDateRange('any')
      setActiveCustomFilter(created.id)
      toast.success(`Filter "${created.name}" created`)
    },
  })

  if (!isFilterModalOpen) return null

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40"
      onClick={() => setFilterModalOpen(false)}
    >
      <div
        className="w-full max-w-md rounded-xl bg-[var(--color-bg-surface)] border border-[var(--color-border)] shadow-xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-4 py-3 border-b border-[var(--color-border)]">
          <div className="flex items-center gap-2 text-[14px] font-semibold text-[var(--color-text-primary)]">
            <Filter size={15} className="text-[var(--color-accent)]" />
            New Smart Filter
          </div>
          <button
            aria-label="Close filter modal"
            onClick={() => setFilterModalOpen(false)}
            className="text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]"
          >
            <X size={16} />
          </button>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault()
            if (name.trim()) createFilter.mutate()
          }}
          className="p-4 space-y-3"
        >
          <div>
            <label className="block text-[12px] font-medium text-[var(--color-text-secondary)] mb-1">
              Filter Name
            </label>
            <input
              autoFocus
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Urgent Work Today"
              className="w-full px-3 py-1.5 rounded-lg bg-[var(--color-bg-app)] border border-[var(--color-border)] text-[13px] text-[var(--color-text-primary)] outline-none focus:border-[var(--color-primary)]"
            />
          </div>

          <div className="flex items-center gap-2">
            {FILTER_COLORS.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setColor(c)}
                className={`w-5 h-5 rounded-full ${
                  color === c ? 'ring-2 ring-offset-1 ring-[var(--color-primary)]' : ''
                }`}
                style={{ backgroundColor: c }}
              />
            ))}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[12px] font-medium text-[var(--color-text-secondary)] mb-1">
                Priority
              </label>
              <select
                value={priority}
                onChange={(e) => setPriority(e.target.value as Priority | 'any')}
                className="w-full px-2.5 py-1.5 rounded-lg bg-[var(--color-bg-app)] border border-[var(--color-border)] text-[13px] text-[var(--color-text-primary)]"
              >
                <option value="any">Any</option>
                <option value="high">High</option>
                <option value="medium">Medium</option>
                <option value="low">Low</option>
                <option value="none">None</option>
              </select>
            </div>

            <div>
              <label className="block text-[12px] font-medium text-[var(--color-text-secondary)] mb-1">
                Date Range
              </label>
              <select
                value={dateRange}
                onChange={(e) =>
                  setDateRange(e.target.value as CustomFilterConfig['dateRange'])
                }
                className="w-full px-2.5 py-1.5 rounded-lg bg-[var(--color-bg-app)] border border-[var(--color-border)] text-[13px] text-[var(--color-text-primary)]"
              >
                <option value="any">Any date</option>
                <option value="today">Today</option>
                <option value="next7days">Next 7 Days</option>
                <option value="overdue">Overdue</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[12px] font-medium text-[var(--color-text-secondary)] mb-1">
                List
              </label>
              <select
                value={listId}
                onChange={(e) => setListId(e.target.value)}
                className="w-full px-2.5 py-1.5 rounded-lg bg-[var(--color-bg-app)] border border-[var(--color-border)] text-[13px] text-[var(--color-text-primary)]"
              >
                <option value="any">All Lists</option>
                <option value="inbox">Inbox</option>
                {lists.map((l) => (
                  <option key={l.id} value={l.id}>
                    {l.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[12px] font-medium text-[var(--color-text-secondary)] mb-1">
                Tag (optional)
              </label>
              <input
                type="text"
                value={tag}
                onChange={(e) => setTag(e.target.value)}
                placeholder="#work"
                className="w-full px-2.5 py-1.5 rounded-lg bg-[var(--color-bg-app)] border border-[var(--color-border)] text-[13px] text-[var(--color-text-primary)] outline-none focus:border-[var(--color-primary)]"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setFilterModalOpen(false)}
              className="px-3 py-1.5 rounded-lg text-[13px] text-[var(--color-text-secondary)] hover:bg-[var(--color-bg-hover)]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={!name.trim()}
              className="px-4 py-1.5 rounded-lg text-[13px] font-medium bg-[var(--color-primary)] text-white hover:bg-[var(--color-primary-hover)] disabled:opacity-50"
            >
              Create Filter
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
