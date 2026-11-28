import {
  Inbox,
  Star,
  Calendar,
  CalendarDays,
  Tag,
  Flame,
  Timer,
  BarChart2,
  Bot,
  Settings,
  Plus,
  ChevronDown,
  ChevronRight,
} from 'lucide-react'
import { useState } from 'react'
import { useUIStore } from '@stores/ui.store'
import type { SmartListId } from '@/types'

/**
 * Left sidebar — the primary navigation panel.
 *
 * Sections:
 *  1. Smart Lists  (Inbox, Today, Tomorrow, Next 7 Days)
 *  2. My Lists     (user-created folders + lists)
 *  3. Tags
 *  4. Tool links   (Calendar, Habits, Pomodoro, Stats, AI Planner)
 *  5. Settings
 */
export function Sidebar() {
  return (
    <aside
      className="
        flex flex-col shrink-0 overflow-y-auto
        bg-[var(--color-bg-sidebar)]
        border-r border-[var(--color-border)]
      "
      style={{ width: 'var(--sidebar-width)' }}
    >
      <SmartListsSection />
      <MyListsSection />
      <TagsSection />
      <ToolLinksSection />
      <SettingsLink />
    </aside>
  )
}

// ─────────────────────────────────────────────────────────────────────────────
// Smart Lists
// ─────────────────────────────────────────────────────────────────────────────

function SmartListsSection() {
  const { activeSmartListId, setActiveSmartList } = useUIStore()

  const smartLists: { id: SmartListId; label: string; icon: React.ReactNode }[] = [
    { id: 'inbox',      label: 'Inbox',       icon: <Inbox size={16} /> },
    { id: 'today',      label: 'Today',       icon: <Star size={16} /> },
    { id: 'tomorrow',   label: 'Tomorrow',    icon: <Calendar size={16} /> },
    { id: 'next7days',  label: 'Next 7 Days', icon: <CalendarDays size={16} /> },
  ]

  return (
    <section className="pt-3 pb-1">
      <SectionLabel>Smart Lists</SectionLabel>
      {smartLists.map((item) => (
        <SidebarItem
          key={item.id}
          icon={item.icon}
          label={item.label}
          isActive={activeSmartListId === item.id}
          onClick={() => setActiveSmartList(item.id)}
        />
      ))}
    </section>
  )
}

// ─────────────────────────────────────────────────────────────────────────────
// My Lists — will be populated from the DB in a later phase
// ─────────────────────────────────────────────────────────────────────────────

function MyListsSection() {
  const [isExpanded, setIsExpanded] = useState(true)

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
        <button
          aria-label="New list"
          className="text-[var(--color-text-secondary)] hover:text-[var(--color-primary)] transition-colors"
        >
          <Plus size={14} />
        </button>
      </div>

      {isExpanded && (
        <div className="mt-0.5">
          {/* Placeholder — real list will be fetched from DB */}
          <SidebarItem
            icon={<ListDot color="#4772FA" />}
            label="Personal"
            isActive={false}
            onClick={() => {}}
          />
          <SidebarItem
            icon={<ListDot color="#34C759" />}
            label="Work"
            isActive={false}
            onClick={() => {}}
          />
        </div>
      )}
    </section>
  )
}

// ─────────────────────────────────────────────────────────────────────────────
// Tags
// ─────────────────────────────────────────────────────────────────────────────

function TagsSection() {
  return (
    <section className="py-1">
      <SectionLabel icon={<Tag size={10} />}>Tags</SectionLabel>
      <p className="px-4 text-[12px] text-[var(--color-text-secondary)] italic">
        No tags yet
      </p>
    </section>
  )
}

// ─────────────────────────────────────────────────────────────────────────────
// Tool links — Calendar, Habits, Pomodoro, Stats, AI Planner
// ─────────────────────────────────────────────────────────────────────────────

function ToolLinksSection() {
  const tools = [
    { label: 'Calendar',   icon: <Calendar size={16} /> },
    { label: 'Habits',     icon: <Flame size={16} /> },
    { label: 'Pomodoro',   icon: <Timer size={16} /> },
    { label: 'Statistics', icon: <BarChart2 size={16} /> },
    { label: 'AI Planner', icon: <Bot size={16} /> },
  ]

  return (
    <section className="mt-auto py-1 border-t border-[var(--color-border)]">
      {tools.map((tool) => (
        <SidebarItem
          key={tool.label}
          icon={tool.icon}
          label={tool.label}
          isActive={false}
          onClick={() => {}}
        />
      ))}
    </section>
  )
}

function SettingsLink() {
  return (
    <div className="border-t border-[var(--color-border)]">
      <SidebarItem
        icon={<Settings size={16} />}
        label="Settings"
        isActive={false}
        onClick={() => {}}
      />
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
        flex items-center gap-2.5 w-full px-4
        min-h-[36px] text-[14px] rounded-none
        transition-colors duration-150
        ${
          isActive
            ? 'bg-[var(--color-primary-light)] text-[var(--color-primary)] font-medium border-l-[3px] border-[var(--color-primary)] pl-[13px]'
            : 'text-[var(--color-text-primary)] hover:bg-[var(--color-bg-hover)] border-l-[3px] border-transparent pl-[13px]'
        }
      `}
    >
      <span className={isActive ? 'text-[var(--color-primary)]' : 'text-[var(--color-text-secondary)]'}>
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

interface SectionLabelProps {
  children: React.ReactNode
  icon?: React.ReactNode
}

function SectionLabel({ children, icon }: SectionLabelProps) {
  return (
    <p className="flex items-center gap-1.5 px-4 py-1 text-[10px] font-semibold uppercase tracking-widest text-[var(--color-text-secondary)]">
      {icon}
      {children}
    </p>
  )
}

interface ListDotProps {
  color: string
}

function ListDot({ color }: ListDotProps) {
  return (
    <span
      className="inline-block w-2.5 h-2.5 rounded-full shrink-0"
      style={{ backgroundColor: color }}
    />
  )
}
