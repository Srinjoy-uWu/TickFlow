import { useState, useRef, useEffect } from 'react'
import { createPortal } from 'react-dom'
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
  Snowflake,
  AlarmClock,
  ListTodo,
} from 'lucide-react'
import { useUIStore } from '@stores/ui.store'

interface IconRailProps {
  onFocusSearch: () => void
}

/**
 * Far-left 48px vertical icon rail matching TickTick's Windows desktop layout.
 */
export function IconRail({ onFocusSearch }: IconRailProps) {
  const {
    activeToolView,
    setActiveToolView,
    setActiveSmartList,
    theme,
    toggleTheme,
    snowEnabled,
    toggleSnow,
  } = useUIStore()

  const [widgetMenuOpen, setWidgetMenuOpen] = useState(false)
  const widgetMenuRef = useRef<HTMLDivElement>(null)
  const widgetBtnRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!widgetMenuOpen) return
    const onPointerDown = (e: PointerEvent) => {
      const target = e.target as Node
      if (
        !widgetMenuRef.current?.contains(target) &&
        !widgetBtnRef.current?.contains(target)
      ) {
        setWidgetMenuOpen(false)
      }
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setWidgetMenuOpen(false)
    }
    window.addEventListener('pointerdown', onPointerDown)
    window.addEventListener('keydown', onKeyDown)
    return () => {
      window.removeEventListener('pointerdown', onPointerDown)
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [widgetMenuOpen])

  const isTasksActive = activeToolView === null

  return (
    <nav
      aria-label="Primary modules"
      className="
        aurora-glass rounded-2xl
        flex flex-col items-center justify-between w-12 shrink-0 py-3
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

      {/* Bottom: Desktop Widgets Menu + AI Planner + Theme + Settings */}
      <div className="flex flex-col items-center gap-2">
        <div ref={widgetBtnRef} className="relative">
          <RailButton
            label="Desktop Widgets"
            isActive={widgetMenuOpen}
            onClick={() => setWidgetMenuOpen((v) => !v)}
          >
            <PictureInPicture2 size={18} />
          </RailButton>

          {widgetMenuOpen &&
            createPortal(
              <div
                ref={widgetMenuRef}
                className="animate-bottom-menu fixed left-16 bottom-14 z-[100] w-60 rounded-2xl border border-[var(--color-border)] bg-[var(--color-bg-popover)] p-1.5 shadow-2xl space-y-1"
              >
                <p className="px-2.5 py-1 text-[10.5px] font-semibold uppercase tracking-wider text-[var(--color-text-secondary)]">
                  Floating Widgets
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setWidgetMenuOpen(false)
                    void window.api.widgets.openPomodoro()
                  }}
                  className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-left hover:bg-[var(--color-bg-hover)] transition-colors"
                >
                  <AlarmClock size={15} className="text-[var(--color-primary)] shrink-0" />
                  <div className="min-w-0">
                    <p className="text-[12.5px] font-medium text-[var(--color-text-primary)]">
                      Pomodoro Timer
                    </p>
                    <p className="text-[10.5px] text-[var(--color-text-secondary)] truncate">
                      Separate floating countdown
                    </p>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setWidgetMenuOpen(false)
                    void window.api.widgets.openTasks()
                  }}
                  className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-left hover:bg-[var(--color-bg-hover)] transition-colors"
                >
                  <ListTodo size={15} className="text-[var(--color-success)] shrink-0" />
                  <div className="min-w-0">
                    <p className="text-[12.5px] font-medium text-[var(--color-text-primary)]">
                      Desktop Tasks
                    </p>
                    <p className="text-[10.5px] text-[var(--color-text-secondary)] truncate">
                      Separate floating task list
                    </p>
                  </div>
                </button>
              </div>,
              document.body
            )}
        </div>

        <RailButton
          label="AI Planner"
          isActive={activeToolView === 'ai-planner'}
          onClick={() => setActiveToolView('ai-planner')}
        >
          <Bot size={18} />
        </RailButton>

        <RailButton
          label={snowEnabled ? 'Turn off Holiday Snow' : 'Turn on Holiday Snow'}
          isActive={snowEnabled}
          onClick={toggleSnow}
        >
          <span key={String(snowEnabled)} className="animate-icon-blur flex items-center justify-center">
            <Snowflake size={17} />
          </span>
        </RailButton>

        <RailButton
          label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
          isActive={false}
          onClick={toggleTheme}
        >
          <span key={theme} className="animate-icon-blur flex items-center justify-center">
            {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
          </span>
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
