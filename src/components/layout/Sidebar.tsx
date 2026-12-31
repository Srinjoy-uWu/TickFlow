import {
  Inbox,
  Star,
  Calendar,
  CalendarDays,
  ListTodo,
  Flag,
  CheckCircle2,
  Plus,
  FolderPlus,
  Folder as FolderIcon,
  ChevronDown,
  ChevronRight,
  Search,
  Trash2,
  X,
  Filter,
  Tag,
} from 'lucide-react'
import { useState, useEffect } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { useUIStore } from '@stores/ui.store'
import type { SmartListId, TagSummary, TaskList, Folder } from '@/types'

const LIST_COLORS = ['#4772FA', '#34C759', '#FF9500', '#FF3B30', '#7066EE', '#00C7BE']

interface SidebarProps {
  searchInputRef: React.RefObject<HTMLInputElement>
}

/**
 * Second column — TickTick-style navigation sidebar with rounded pill selections.
 */
export function Sidebar({ searchInputRef }: SidebarProps) {
  const { sidebarWidth, setSidebarWidth, isMobileSidebarOpen, setMobileSidebarOpen } =
    useUIStore()

  const startResizing = (e: React.MouseEvent) => {
    e.preventDefault()
    const onMouseMove = (moveEvent: MouseEvent) => {
      // Offset by the 48px IconRail width
      setSidebarWidth(moveEvent.clientX - 48)
    }
    const onMouseUp = () => {
      window.removeEventListener('mousemove', onMouseMove)
      window.removeEventListener('mouseup', onMouseUp)
    }
    window.addEventListener('mousemove', onMouseMove)
    window.addEventListener('mouseup', onMouseUp)
  }

  return (
    <>
      {isMobileSidebarOpen && (
        <div
          className="fixed inset-0 z-20 bg-black/40 md:hidden"
          onClick={() => setMobileSidebarOpen(false)}
        />
      )}
      <aside
        className={`
          aurora-glass rounded-2xl
          flex-col shrink-0 overflow-y-auto overflow-x-hidden fluid-scroll px-2.5 py-3
          ${
            isMobileSidebarOpen
              ? 'flex fixed inset-y-2.5 left-16 z-30 w-[min(260px,calc(100vw-84px))]'
              : 'hidden md:flex relative'
          }
        `}
        style={isMobileSidebarOpen ? undefined : { width: `${sidebarWidth}px` }}
      >
        <SearchBar inputRef={searchInputRef} />
        <PrimarySmartLists />
        <div className="my-2 border-t border-[var(--color-border)]" />
        <MyListsSection />
        <TagsSection />
        <CustomFiltersSection />
        <div className="mt-auto pt-2 border-t border-[var(--color-border)]">
          <BottomSmartLists />
        </div>

        {/* Drag-to-resize handle (desktop only) */}
        <div
          role="separator"
          aria-orientation="vertical"
          aria-label="Resize sidebar"
          onMouseDown={startResizing}
          className="hidden md:block absolute top-0 right-0 w-1 h-full cursor-col-resize hover:bg-[var(--color-primary)] transition-colors"
        />
      </aside>
    </>
  )
}

// ─────────────────────────────────────────────────────────────────────────────
// Search Bar (Ctrl+K)
// ─────────────────────────────────────────────────────────────────────────────

function SearchBar({ inputRef }: { inputRef: React.RefObject<HTMLInputElement> }) {
  const { searchQuery, setSearchQuery } = useUIStore()

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        inputRef.current?.focus()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [inputRef])

  return (
    <div className="px-1 pb-2">
      <div className="quick-add-box flex items-center gap-2 px-2.5 py-1.5 rounded-lg bg-[var(--color-bg-input)] border border-transparent">
        <Search size={13} className="text-[var(--color-text-secondary)] shrink-0" />
        <input
          ref={inputRef}
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Search... (Ctrl+K)"
          className="flex-1 min-w-0 bg-transparent text-[12px] text-[var(--color-text-primary)] placeholder:text-[var(--color-text-secondary)] outline-none"
        />
        {searchQuery && (
          <button
            aria-label="Clear search"
            onClick={() => setSearchQuery('')}
            className="text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]"
          >
            <X size={12} />
          </button>
        )}
      </div>
    </div>
  )
}

// ─────────────────────────────────────────────────────────────────────────────
// Top & Bottom Smart Lists
// ─────────────────────────────────────────────────────────────────────────────

function PrimarySmartLists() {
  const { activeSmartListId, searchQuery, setActiveSmartList } = useUIStore()
  const isSearching = searchQuery.trim().length > 0

  const { data: counts = {} } = useQuery({
    queryKey: ['tasks', 'smart-counts'],
    queryFn: () => window.api.tasks.getSmartCounts(),
  })

  const items: { id: SmartListId; label: string; icon: React.ReactNode }[] = [
    { id: 'today',     label: 'Today',       icon: <Star size={15} /> },
    { id: 'tomorrow',  label: 'Tomorrow',    icon: <Calendar size={15} /> },
    { id: 'next7days', label: 'Next 7 Days', icon: <CalendarDays size={15} /> },
    { id: 'inbox',     label: 'Inbox',       icon: <Inbox size={15} /> },
  ]

  return (
    <section className="space-y-0.5">
      {items.map((item) => (
        <SidebarItem
          key={item.id}
          icon={item.icon}
          label={item.label}
          badge={counts[item.id]}
          isActive={!isSearching && activeSmartListId === item.id}
          onClick={() => setActiveSmartList(item.id)}
        />
      ))}
    </section>
  )
}

function BottomSmartLists() {
  const { activeSmartListId, searchQuery, setActiveSmartList } = useUIStore()
  const isSearching = searchQuery.trim().length > 0

  const { data: counts = {} } = useQuery({
    queryKey: ['tasks', 'smart-counts'],
    queryFn: () => window.api.tasks.getSmartCounts(),
  })

  const items: { id: SmartListId; label: string; icon: React.ReactNode }[] = [
    { id: 'all',           label: 'All Tasks',     icon: <ListTodo size={15} /> },
    { id: 'high-priority', label: 'High Priority', icon: <Flag size={15} /> },
    { id: 'completed',     label: 'Completed',     icon: <CheckCircle2 size={15} /> },
  ]

  return (
    <section className="space-y-0.5">
      {items.map((item) => (
        <SidebarItem
          key={item.id}
          icon={item.icon}
          label={item.label}
          badge={counts[item.id]}
          isActive={!isSearching && activeSmartListId === item.id}
          onClick={() => setActiveSmartList(item.id)}
        />
      ))}
    </section>
  )
}

// ─────────────────────────────────────────────────────────────────────────────
// My Lists & Folders
// ─────────────────────────────────────────────────────────────────────────────

function MyListsSection() {
  const [isExpanded, setIsExpanded] = useState(true)
  const [isAddingList, setIsAddingList] = useState(false)
  const [isAddingFolder, setIsAddingFolder] = useState(false)
  const [newName, setNewName] = useState('')
  const [newColor, setNewColor] = useState(LIST_COLORS[0])
  const [collapsedFolders, setCollapsedFolders] = useState<Set<number>>(new Set())

  const queryClient = useQueryClient()
  const { activeListId, searchQuery, setActiveList, setActiveSmartList } = useUIStore()
  const isSearching = searchQuery.trim().length > 0

  const { data: lists = [] } = useQuery({
    queryKey: ['lists'],
    queryFn: () => window.api.lists.getAll(),
  })

  const { data: folders = [] } = useQuery({
    queryKey: ['folders'],
    queryFn: () => window.api.folders.getAll(),
  })

  const createList = useMutation({
    mutationFn: () => window.api.lists.create({ name: newName, color: newColor }),
    onSuccess: (created) => {
      queryClient.invalidateQueries({ queryKey: ['lists'] })
      setNewName('')
      setIsAddingList(false)
      setActiveList(created.id, created.viewType)
    },
  })

  const createFolder = useMutation({
    mutationFn: () => window.api.folders.create({ name: newName }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['folders'] })
      setNewName('')
      setIsAddingFolder(false)
    },
  })

  const deleteList = useMutation({
    mutationFn: (listId: number) => window.api.lists.delete(listId),
    onSuccess: (_res, deletedId) => {
      if (activeListId === deletedId) setActiveSmartList('today')
      queryClient.invalidateQueries({ queryKey: ['lists'] })
      queryClient.invalidateQueries({ queryKey: ['tasks'] })
      toast.success('List deleted (tasks moved to Inbox)')
    },
  })

  const toggleFolder = (folderId: number) => {
    setCollapsedFolders((prev) => {
      const next = new Set(prev)
      if (next.has(folderId)) next.delete(folderId)
      else next.add(folderId)
      return next
    })
  }

  const ungroupedLists = lists.filter((l) => l.folderId === null)

  return (
    <section className="py-1">
      <div className="flex items-center justify-between px-2 py-1">
        <button
          className="flex items-center gap-1 text-[11px] font-medium text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] transition-colors"
          onClick={() => setIsExpanded((prev) => !prev)}
        >
          {isExpanded ? <ChevronDown size={12} /> : <ChevronRight size={12} />}
          Lists
        </button>

        <div className="flex items-center gap-1">
          <button
            aria-label="New folder"
            title="New folder"
            onClick={() => {
              setIsAddingFolder((v) => !v)
              setIsAddingList(false)
              setNewName('')
            }}
            className="icon-touch p-0.5 rounded text-[var(--color-text-secondary)] hover:text-[var(--color-primary)]"
          >
            <FolderPlus size={13} />
          </button>
          <button
            aria-label="New list"
            title="New list"
            onClick={() => {
              setIsAddingList((v) => !v)
              setIsAddingFolder(false)
              setNewName('')
            }}
            className="icon-touch p-0.5 rounded text-[var(--color-text-secondary)] hover:text-[var(--color-primary)]"
          >
            <Plus size={14} />
          </button>
        </div>
      </div>

      {isAddingList && (
        <form
          onSubmit={(e) => {
            e.preventDefault()
            if (newName.trim()) createList.mutate()
          }}
          className="mx-1 my-1.5 p-2 rounded-xl bg-[var(--color-bg-input)] border border-[var(--color-border)] focus-within:border-[var(--color-primary)]/40 transition-colors space-y-2"
        >
          <input
            autoFocus
            type="text"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            onKeyDown={(e) => e.key === 'Escape' && setIsAddingList(false)}
            placeholder="List name..."
            className="w-full bg-transparent text-[13px] text-[var(--color-text-primary)] placeholder:text-[var(--color-text-secondary)] outline-none"
          />
          <div className="flex items-center gap-1.5">
            {LIST_COLORS.map((c) => (
              <button
                key={c}
                type="button"
                aria-label={`Color ${c}`}
                onClick={() => setNewColor(c)}
                className={`w-4 h-4 rounded-full transition-transform ${
                  newColor === c ? 'scale-125 ring-2 ring-offset-1 ring-[var(--color-primary)]' : ''
                }`}
                style={{ backgroundColor: c }}
              />
            ))}
          </div>
        </form>
      )}

      {isAddingFolder && (
        <form
          onSubmit={(e) => {
            e.preventDefault()
            if (newName.trim()) createFolder.mutate()
          }}
          className="mx-1 my-1.5 p-2 rounded-xl bg-[var(--color-bg-input)] border border-[var(--color-border)] focus-within:border-[var(--color-primary)]/40 transition-colors"
        >
          <input
            autoFocus
            type="text"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            onKeyDown={(e) => e.key === 'Escape' && setIsAddingFolder(false)}
            placeholder="Folder name..."
            className="w-full bg-transparent text-[13px] text-[var(--color-text-primary)] placeholder:text-[var(--color-text-secondary)] outline-none"
          />
        </form>
      )}

      {isExpanded && (
        <div className="space-y-0.5">
          {folders.map((folder) => (
            <FolderGroup
              key={folder.id}
              folder={folder}
              lists={lists.filter((l) => l.folderId === folder.id)}
              isCollapsed={collapsedFolders.has(folder.id)}
              onToggle={() => toggleFolder(folder.id)}
              activeListId={isSearching ? null : activeListId}
              onSelectList={(id, vt) => setActiveList(id, vt)}
              onDeleteList={(id) => deleteList.mutate(id)}
            />
          ))}

          {ungroupedLists.map((list) => (
            <ListRow
              key={list.id}
              list={list}
              isActive={!isSearching && activeListId === list.id}
              onSelect={() => setActiveList(list.id, list.viewType)}
              onDelete={() => deleteList.mutate(list.id)}
            />
          ))}
        </div>
      )}
    </section>
  )
}

interface FolderGroupProps {
  folder: Folder
  lists: TaskList[]
  isCollapsed: boolean
  onToggle: () => void
  activeListId: number | null
  onSelectList: (id: number, viewType: TaskList['viewType']) => void
  onDeleteList: (id: number) => void
}

function FolderGroup({
  folder,
  lists,
  isCollapsed,
  onToggle,
  activeListId,
  onSelectList,
  onDeleteList,
}: FolderGroupProps) {
  return (
    <div>
      <button
        onClick={onToggle}
        className="flex items-center gap-2 w-full px-2.5 py-1.5 rounded-lg text-[13px] text-[var(--color-text-secondary)] hover:bg-[var(--color-bg-hover)]"
      >
        {isCollapsed ? <ChevronRight size={12} /> : <ChevronDown size={12} />}
        <FolderIcon size={14} />
        <span className="truncate font-medium">{folder.name}</span>
      </button>

      {!isCollapsed &&
        lists.map((list) => (
          <div key={list.id} className="pl-3">
            <ListRow
              list={list}
              isActive={activeListId === list.id}
              onSelect={() => onSelectList(list.id, list.viewType)}
              onDelete={() => onDeleteList(list.id)}
            />
          </div>
        ))}
    </div>
  )
}

interface ListRowProps {
  list: TaskList
  isActive: boolean
  onSelect: () => void
  onDelete: () => void
}

function ListRow({ list, isActive, onSelect, onDelete }: ListRowProps) {
  return (
    <div className="group relative flex items-center">
      <SidebarItem
        icon={<ListDot color={list.color} />}
        label={list.name}
        badge={list.taskCount}
        isActive={isActive}
        onClick={onSelect}
      />
      <button
        aria-label={`Delete ${list.name}`}
        onClick={(e) => {
          e.stopPropagation()
          onDelete()
        }}
        className="opacity-0 group-hover:opacity-100 absolute right-2 p-1 rounded text-[var(--color-text-secondary)] hover:text-[var(--color-overdue)] bg-[var(--color-bg-sidebar)] transition-opacity"
      >
        <Trash2 size={12} />
      </button>
    </div>
  )
}

// ─────────────────────────────────────────────────────────────────────────────
// Tags
// ─────────────────────────────────────────────────────────────────────────────

function TagsSection() {
  const { activeTag, searchQuery, setActiveTag } = useUIStore()
  const isSearching = searchQuery.trim().length > 0

  const { data: tags = [] } = useQuery<TagSummary[]>({
    queryKey: ['tasks', 'tags'],
    queryFn: () => window.api.tasks.getAllTags(),
  })

  if (tags.length === 0) return null

  return (
    <section className="py-1.5">
      <p className="px-2 py-1 text-[11px] font-medium text-[var(--color-text-secondary)]">
        Tags
      </p>
      <div className="space-y-0.5">
        {tags.map((tag) => (
          <SidebarItem
            key={tag.name}
            icon={<Tag size={14} />}
            label={tag.name}
            badge={tag.count}
            isActive={!isSearching && activeTag === tag.name}
            onClick={() => setActiveTag(tag.name)}
          />
        ))}
      </div>
    </section>
  )
}

// ─────────────────────────────────────────────────────────────────────────────
// Custom Smart Filters
// ─────────────────────────────────────────────────────────────────────────────

function CustomFiltersSection() {
  const queryClient = useQueryClient()
  const {
    activeCustomFilterId,
    searchQuery,
    setActiveCustomFilter,
    setActiveSmartList,
    setFilterModalOpen,
  } = useUIStore()
  const isSearching = searchQuery.trim().length > 0

  const { data: smartLists = [] } = useQuery<TaskList[]>({
    queryKey: ['smart-lists'],
    queryFn: () => window.api.lists.getSmartLists(),
  })

  const deleteFilter = useMutation({
    mutationFn: (id: number) => window.api.lists.delete(id),
    onSuccess: (_res, deletedId) => {
      if (activeCustomFilterId === deletedId) setActiveSmartList('today')
      queryClient.invalidateQueries({ queryKey: ['smart-lists'] })
      toast.success('Filter deleted')
    },
  })

  return (
    <section className="py-1.5">
      <div className="flex items-center justify-between px-2 py-1">
        <span className="text-[11px] font-medium text-[var(--color-text-secondary)]">
          Filters
        </span>
        <button
          aria-label="New smart filter"
          title="New smart filter"
          onClick={() => setFilterModalOpen(true)}
          className="icon-touch p-0.5 rounded text-[var(--color-text-secondary)] hover:text-[var(--color-primary)]"
        >
          <Plus size={14} />
        </button>
      </div>

      {smartLists.length === 0 ? (
        <button
          type="button"
          onClick={() => setFilterModalOpen(true)}
          className="group w-full min-w-0 text-left px-3 py-2 mt-1 rounded-xl bg-[var(--color-bg-input)] border border-transparent hover:border-[var(--color-border)] hover:bg-[var(--color-bg-hover)]/70 text-[12px] leading-relaxed text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] whitespace-normal transition-all duration-300 ease-[var(--ease-fluid)] hover:scale-[1.01]"
        >
          <span className="block overflow-hidden max-h-[20px] group-hover:max-h-[96px] group-focus-visible:max-h-[96px] line-clamp-1 group-hover:line-clamp-none group-focus-visible:line-clamp-none transition-all duration-300 ease-[var(--ease-fluid)]">
            Display tasks filtered by list, date, priority, tag, and more
          </span>
        </button>
      ) : (
        <div className="space-y-0.5">
          {smartLists.map((filter) => (
            <div key={filter.id} className="group relative flex items-center">
              <SidebarItem
                icon={<Filter size={14} style={{ color: filter.color }} />}
                label={filter.name}
                isActive={!isSearching && activeCustomFilterId === filter.id}
                onClick={() => setActiveCustomFilter(filter.id)}
              />
              <button
                aria-label={`Delete ${filter.name}`}
                onClick={(e) => {
                  e.stopPropagation()
                  deleteFilter.mutate(filter.id)
                }}
                className="opacity-0 group-hover:opacity-100 absolute right-2 p-1 rounded text-[var(--color-text-secondary)] hover:text-[var(--color-overdue)] bg-[var(--color-bg-sidebar)] transition-opacity"
              >
                <Trash2 size={12} />
              </button>
            </div>
          ))}
        </div>
      )}
    </section>
  )
}

// ─────────────────────────────────────────────────────────────────────────────
// Shared primitive components
// ─────────────────────────────────────────────────────────────────────────────

interface SidebarItemProps {
  icon: React.ReactNode
  label: string
  isActive: boolean
  onClick: () => void
  badge?: number
}

function SidebarItem({ icon, label, isActive, onClick, badge }: SidebarItemProps) {
  return (
    <button
      onClick={onClick}
      className={`
        group flex items-center gap-2.5 w-full px-2.5
        min-h-[34px] text-[13.5px] rounded-lg
        transition-[background-color,color,transform] duration-150 active:scale-[0.99]
        ${
          isActive
            ? 'bg-[var(--color-bg-hover)] text-[var(--color-text-primary)] font-medium shadow-sm'
            : 'text-[var(--color-text-primary)] hover:bg-[var(--color-bg-hover)]/70'
        }
      `}
    >
      <span
        className={`transition-transform duration-150 group-hover:scale-110 ${
          isActive
            ? 'text-[var(--color-primary)]'
            : 'text-[var(--color-text-secondary)] group-hover:text-[var(--color-text-primary)]'
        }`}
      >
        {icon}
      </span>
      <span className="flex-1 min-w-0 text-left whitespace-normal overflow-hidden max-h-[20px] group-hover:max-h-[72px] group-focus-visible:max-h-[72px] line-clamp-1 group-hover:line-clamp-none group-focus-visible:line-clamp-none transition-all duration-300 ease-[var(--ease-fluid)]">
        {label}
      </span>
      {badge !== undefined && badge > 0 && (
        <span className="text-[11.5px] text-[var(--color-text-secondary)] tabular-nums">
          {badge}
        </span>
      )}
    </button>
  )
}

function ListDot({ color }: { color: string }) {
  return (
    <span
      className="inline-block w-2.5 h-2.5 rounded-full shrink-0"
      style={{ backgroundColor: color }}
    />
  )
}
