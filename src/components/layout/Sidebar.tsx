import {
  Inbox,
  Star,
  Calendar,
  CalendarDays,
  ListTodo,
  Flag,
  CheckCircle2,
  Flame,
  Timer,
  BarChart2,
  Bot,
  Settings,
  Plus,
  FolderPlus,
  Folder as FolderIcon,
  ChevronDown,
  ChevronRight,
  Search,
  Sun,
  Moon,
  Trash2,
  X,
  Filter,
  Tag,
} from 'lucide-react'
import { useState, useRef, useEffect } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { useUIStore } from '@stores/ui.store'
import type { SmartListId, TagSummary, TaskList, Folder } from '@/types'

const LIST_COLORS = ['#4772FA', '#34C759', '#FF9500', '#FF3B30', '#7066EE', '#00C7BE']

/**
 * Left sidebar — the primary navigation panel.
 */
export function Sidebar() {
  const { sidebarWidth, setSidebarWidth } = useUIStore()

  const startResizing = (e: React.MouseEvent) => {
    e.preventDefault()
    const onMouseMove = (moveEvent: MouseEvent) => {
      setSidebarWidth(moveEvent.clientX)
    }
    const onMouseUp = () => {
      window.removeEventListener('mousemove', onMouseMove)
      window.removeEventListener('mouseup', onMouseUp)
    }
    window.addEventListener('mousemove', onMouseMove)
    window.addEventListener('mouseup', onMouseUp)
  }

  return (
    <aside
      className="
        relative flex flex-col shrink-0 overflow-y-auto
        bg-[var(--color-bg-sidebar)]
        border-r border-[var(--color-border)]
      "
      style={{ width: `${sidebarWidth}px` }}
    >
      <SearchBar />
      <SmartListsSection />
      <CustomFiltersSection />
      <MyListsSection />
      <TagsSection />
      <ToolLinksSection />
      <SidebarFooter />

      {/* Drag-to-resize handle */}
      <div
        role="separator"
        aria-orientation="vertical"
        aria-label="Resize sidebar"
        onMouseDown={startResizing}
        className="absolute top-0 right-0 w-1 h-full cursor-col-resize hover:bg-[var(--color-primary)] transition-colors"
      />
    </aside>
  )
}

// ─────────────────────────────────────────────────────────────────────────────
// Search Bar (Ctrl+K)
// ─────────────────────────────────────────────────────────────────────────────

function SearchBar() {
  const { searchQuery, setSearchQuery } = useUIStore()
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        inputRef.current?.focus()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])

  return (
    <div className="px-3 pt-3 pb-1">
      <div className="flex items-center gap-2 px-2.5 py-1.5 rounded-lg bg-[var(--color-bg-surface)] border border-[var(--color-border)]">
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
// Smart Lists
// ─────────────────────────────────────────────────────────────────────────────

function SmartListsSection() {
  const { activeSmartListId, searchQuery, setActiveSmartList } = useUIStore()
  const isSearching = searchQuery.trim().length > 0

  const { data: counts = {} } = useQuery({
    queryKey: ['tasks', 'smart-counts'],
    queryFn: () => window.api.tasks.getSmartCounts(),
  })

  const smartLists: { id: SmartListId; label: string; icon: React.ReactNode }[] = [
    { id: 'inbox',         label: 'Inbox',         icon: <Inbox size={16} /> },
    { id: 'today',         label: 'Today',         icon: <Star size={16} /> },
    { id: 'tomorrow',      label: 'Tomorrow',      icon: <Calendar size={16} /> },
    { id: 'next7days',     label: 'Next 7 Days',   icon: <CalendarDays size={16} /> },
    { id: 'all',           label: 'All Tasks',     icon: <ListTodo size={16} /> },
    { id: 'high-priority', label: 'High Priority', icon: <Flag size={16} /> },
    { id: 'completed',     label: 'Completed',     icon: <CheckCircle2 size={16} /> },
  ]

  return (
    <section className="pt-2 pb-1">
      <SectionLabel>Smart Lists</SectionLabel>
      {smartLists.map((item) => (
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
    <section className="py-1">
      <div className="flex items-center justify-between px-4 py-1">
        <span className="text-[10px] font-semibold uppercase tracking-widest text-[var(--color-text-secondary)]">
          Filters
        </span>
        <button
          aria-label="New smart filter"
          title="New smart filter"
          onClick={() => setFilterModalOpen(true)}
          className="text-[var(--color-text-secondary)] hover:text-[var(--color-primary)] transition-colors"
        >
          <Plus size={14} />
        </button>
      </div>

      {smartLists.map((filter) => (
        <div key={filter.id} className="group relative flex items-center">
          <SidebarItem
            icon={<Filter size={15} style={{ color: filter.color }} />}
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
      setActiveList(created.id)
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
      if (activeListId === deletedId) {
        setActiveSmartList('today')
      }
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
      <div className="flex items-center justify-between px-3 py-1">
        <button
          className="flex items-center gap-1 text-[10px] font-semibold uppercase tracking-widest text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] transition-colors"
          onClick={() => setIsExpanded((prev) => !prev)}
        >
          {isExpanded ? <ChevronDown size={12} /> : <ChevronRight size={12} />}
          My Lists
        </button>

        <div className="flex items-center gap-1.5">
          <button
            aria-label="New folder"
            title="New folder"
            onClick={() => {
              setIsAddingFolder((v) => !v)
              setIsAddingList(false)
              setNewName('')
            }}
            className="text-[var(--color-text-secondary)] hover:text-[var(--color-primary)] transition-colors"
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
            className="text-[var(--color-text-secondary)] hover:text-[var(--color-primary)] transition-colors"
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
          className="mx-3 my-1.5 p-2 rounded-lg bg-[var(--color-bg-surface)] border border-[var(--color-border)] space-y-2"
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
          className="mx-3 my-1.5 p-2 rounded-lg bg-[var(--color-bg-surface)] border border-[var(--color-border)]"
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
        <div className="mt-0.5">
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
        className="flex items-center gap-2 w-full px-3.5 py-1.5 text-[13px] text-[var(--color-text-secondary)] hover:bg-[var(--color-bg-hover)]"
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
        className="
          opacity-0 group-hover:opacity-100
          absolute right-2 p-1 rounded
          text-[var(--color-text-secondary)] hover:text-[var(--color-overdue)]
          bg-[var(--color-bg-sidebar)] transition-opacity
        "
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
    <section className="py-1">
      <SectionLabel>Tags</SectionLabel>
      {tags.map((tag) => (
        <SidebarItem
          key={tag.name}
          icon={<Tag size={14} />}
          label={`#${tag.name}`}
          badge={tag.count}
          isActive={!isSearching && activeTag === tag.name}
          onClick={() => setActiveTag(tag.name)}
        />
      ))}
    </section>
  )
}

// ─────────────────────────────────────────────────────────────────────────────
// Tool links — Calendar (Phase 2) + upcoming phases
// ─────────────────────────────────────────────────────────────────────────────

function ToolLinksSection() {
  const { activeToolView, setActiveToolView } = useUIStore()

  return (
    <section className="mt-auto py-1 border-t border-[var(--color-border)]">
      <SidebarItem
        icon={<Calendar size={16} />}
        label="Calendar"
        isActive={activeToolView === 'calendar'}
        onClick={() => setActiveToolView('calendar')}
      />
      <SidebarItem
        icon={<Flame size={16} />}
        label="Habits"
        isActive={activeToolView === 'habits'}
        onClick={() => setActiveToolView('habits')}
      />
      <SidebarItem
        icon={<Timer size={16} />}
        label="Pomodoro"
        isActive={activeToolView === 'pomodoro'}
        onClick={() => setActiveToolView('pomodoro')}
      />
      <SidebarItem
        icon={<BarChart2 size={16} />}
        label="Statistics"
        isActive={activeToolView === 'stats'}
        onClick={() => setActiveToolView('stats')}
      />
      <SidebarItem
        icon={<Bot size={16} />}
        label="AI Planner"
        isActive={false}
        onClick={() => toast.info('AI Planner is coming in Phase 4')}
      />
    </section>
  )
}

function SidebarFooter() {
  const { theme, toggleTheme } = useUIStore()

  return (
    <div className="flex items-center justify-between border-t border-[var(--color-border)] pr-2">
      <SidebarItem
        icon={<Settings size={16} />}
        label="Settings"
        isActive={false}
        onClick={() => toast.info('Settings panel is coming in Phase 5')}
      />
      <button
        aria-label="Toggle theme"
        title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
        onClick={toggleTheme}
        className="icon-touch p-1.5 rounded-lg text-[var(--color-text-secondary)] hover:text-[var(--color-primary)] hover:bg-[var(--color-bg-hover)]"
      >
        {theme === 'dark' ? <Sun size={15} /> : <Moon size={15} />}
      </button>
    </div>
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
        group flex items-center gap-2.5 w-full px-4
        min-h-[34px] text-[13.5px] rounded-none
        transition-all duration-150 active:scale-[0.99]
        ${
          isActive
            ? 'bg-[var(--color-primary-light)] text-[var(--color-primary)] font-medium border-l-[3px] border-[var(--color-primary)] pl-[13px]'
            : 'text-[var(--color-text-primary)] hover:bg-[var(--color-bg-hover)] border-l-[3px] border-transparent pl-[13px]'
        }
      `}
    >
      <span
        className={`transition-transform duration-150 group-hover:scale-110 ${
          isActive
            ? 'text-[var(--color-primary)] drop-shadow-[0_0_6px_rgba(71,114,250,0.4)]'
            : 'text-[var(--color-text-secondary)] group-hover:text-[var(--color-primary)]'
        }`}
      >
        {icon}
      </span>
      <span className="flex-1 text-left truncate">{label}</span>
      {badge !== undefined && badge > 0 && (
        <span className="text-[11px] font-medium px-1.5 py-0.5 rounded-full bg-[var(--color-primary-light)] text-[var(--color-primary)]">
          {badge}
        </span>
      )}
    </button>
  )
}

function SectionLabel({ children }: { children: React.ReactNode }) {
  return (
    <p className="px-4 py-1 text-[10px] font-semibold uppercase tracking-widest text-[var(--color-text-secondary)]">
      {children}
    </p>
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
