import {
  CheckSquare,
  Calendar,
  Flame,
  Timer,
  BarChart2,
  Search,
  Bot,
  Sun,
  Moon,
  Settings,
  PictureInPicture2,
} from 'lucide-react'
import { useUIStore } from '@stores/ui.store'

interface IconRailProps {
  onFocusSearch: () => void
}

/**
 * Far-left 48px vertical icon rail matching TickTick's Windows desktop layout.
 */
export function IconRail({ onFocusSearch }: IconRailProps) {
  const { activeToolView, setActiveToolView, setActiveSmartList, theme, toggleTheme } =
    useUIStore()

  const isTasksActive = activeToolView === null

  return (
    <nav
      aria-label="Primary modules"
      className="
        flex flex-col items-center justify-between w-12 shrink-0 py-3
        bg-[var(--color-bg-rail)] border-r border-[var(--color-border)]
      "
    >
      {/* Top: App badge + module icons */}
      <div className="flex flex-col items-center gap-2">
        <div
          title="TickFlow"
          className="w-8 h-8 rounded-lg bg-[var(--color-primary)] text-white flex items-center justify-center font-bold text-[14px] mb-2 select-none transition-transform duration-200 hover:scale-105 active:scale-95"
        >
          T
        </div>

        <RailButton
          label="Tasks"
          isActive={isTasksActive}
          onClick={() => setActiveSmartList('inbox')}
        >
          <CheckSquare size={18} />
        </RailButton>

        <RailButton
          label="Calendar"
          isActive={activeToolView === 'calendar'}
          onClick={() => setActiveToolView('calendar')}
        >
          <Calendar size={18} />
        </RailButton>

        <RailButton
          label="Habits"
          isActive={activeToolView === 'habits'}
          onClick={() => setActiveToolView('habits')}
        >
          <Flame size={18} />
        </RailButton>

        <RailButton
          label="Pomodoro"
          isActive={activeToolView === 'pomodoro'}
          onClick={() => setActiveToolView('pomodoro')}
        >
          <Timer size={18} />
        </RailButton>

        <RailButton
          label="Statistics"
          isActive={activeToolView === 'stats'}
          onClick={() => setActiveToolView('stats')}
        >
          <BarChart2 size={18} />
        </RailButton>

        <RailButton label="Search (Ctrl+K)" isActive={false} onClick={onFocusSearch}>
          <Search size={18} />
        </RailButton>
      </div>

      {/* Bottom: Desktop Widget + AI Planner + Theme + Settings */}
      <div className="flex flex-col items-center gap-2">
        <RailButton
          label="Desktop Tasks Widget"
          isActive={false}
          onClick={() => window.api.widgets.openTasks()}
        >
          <PictureInPicture2 size={18} />
        </RailButton>

        <RailButton
          label="AI Planner"
          isActive={activeToolView === 'ai-planner'}
          onClick={() => setActiveToolView('ai-planner')}
        >
          <Bot size={18} />
        </RailButton>

        <RailButton
          label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
          isActive={false}
          onClick={toggleTheme}
        >
          {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
        </RailButton>

        <RailButton
          label="Settings"
          isActive={activeToolView === 'settings'}
          onClick={() => setActiveToolView('settings')}
        >
          <Settings size={18} />
        </RailButton>
      </div>
    </nav>
  )
}

interface RailButtonProps {
  label: string
  isActive: boolean
  onClick: () => void
  children: React.ReactNode
}

function RailButton({ label, isActive, onClick, children }: RailButtonProps) {
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      onClick={onClick}
      className={`
        icon-touch w-9 h-9 rounded-lg flex items-center justify-center
        ${
          isActive
            ? 'bg-[var(--color-primary-light)] text-[var(--color-primary)]'
            : 'text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] hover:bg-[var(--color-bg-hover)]'
        }
      `}
    >
      {children}
    </button>
  )
}
