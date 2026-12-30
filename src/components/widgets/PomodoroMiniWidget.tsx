import { useState, useEffect } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { Play, Pause, RotateCcw, SkipForward, ExternalLink, X, Timer, Eye, Pin, PinOff } from 'lucide-react'
import { getNextOpacity } from '@lib/widgetUtils'
import { GlassSelect } from '@components/common/GlassSelect'
import { POMODORO_MODES, usePomodoroStore } from '@stores/pomodoro.store'
import type { Task } from '@/types'

/**
 * Floating always-on-top Pomodoro mini-window synced with the main Pomodoro store.
 */
export function PomodoroMiniWidget() {
  const queryClient = useQueryClient()
  const {
    mode,
    secondsLeft,
    isRunning,
    selectedTaskId,
    toggleRun,
    reset,
    skip,
    setSelectedTaskId,
  } = usePomodoroStore()
  const [opacity, setOpacity] = useState(() => {
    try {
      const saved = Number(localStorage.getItem('tickflow:widget-opacity'))
      return Number.isFinite(saved) && saved >= 0.4 && saved <= 1 ? saved : 1
    } catch {
      return 1
    }
  })
  const [pinned, setPinned] = useState(true)

  const { data: activeTasks = [] } = useQuery<Task[]>({
    queryKey: ['widget-pomo-tasks'],
    queryFn: () => window.api.tasks.getBySmartList('all'),
  })

  useEffect(() => {
    const onTasksUpdated = () => {
      queryClient.invalidateQueries({ queryKey: ['widget-pomo-tasks'] })
    }
    window.api.on('tasks-updated', onTasksUpdated)
    return () => window.api.off('tasks-updated', onTasksUpdated)
  }, [queryClient])

  const totalSeconds = POMODORO_MODES[mode].minutes * 60
  const progressPct = Math.round(((totalSeconds - secondsLeft) / totalSeconds) * 100)
  const mins = String(Math.floor(secondsLeft / 60)).padStart(2, '0')
  const secs = String(secondsLeft % 60).padStart(2, '0')

  const handleCycleOpacity = async () => {
    const next = await window.api.widgets.setOpacity(getNextOpacity(opacity))
    try {
      localStorage.setItem('tickflow:widget-opacity', String(next))
    } catch {
      // Ignore storage errors
    }
    setOpacity(next)
  }

  const handleTogglePin = async () => {
    const next = await window.api.widgets.setAlwaysOnTop(!pinned)
    setPinned(next)
  }

  return (
    <div
      className="aurora-glass flex flex-col h-full select-none overflow-hidden transition-opacity duration-200 !rounded-none"
      style={{ opacity }}
    >
      {/* Draggable header */}
      <div
        data-tauri-drag-region
        className="drag-region flex items-center justify-between px-3 py-1.5 bg-[var(--color-bg-sidebar)] border-b border-[var(--color-border)]"
      >
        <div className="flex items-center gap-1.5 text-[11px] font-medium text-[var(--color-text-secondary)]">
          <Timer size={12} className="text-[var(--color-primary)]" />
          <span>{POMODORO_MODES[mode].label}</span>
        </div>

        <div className="no-drag flex items-center gap-1" onMouseDown={(e) => e.stopPropagation()}>
          <button
            type="button"
            title={`Opacity: ${Math.round(opacity * 100)}% (click to cycle)`}
            aria-label="Cycle widget opacity"
            onClick={handleCycleOpacity}
            className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded text-[10px] font-medium text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] hover:bg-[var(--color-bg-hover)]"
          >
            <Eye size={10} />
            <span>{Math.round(opacity * 100)}%</span>
          </button>
          <button
            type="button"
            title={pinned ? 'Unpin from top' : 'Pin always on top'}
            aria-label={pinned ? 'Unpin from top' : 'Pin always on top'}
            onClick={handleTogglePin}
            className={`p-1 rounded transition-colors ${
              pinned
                ? 'text-[var(--color-primary)] bg-[var(--color-primary-light)]'
                : 'text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] hover:bg-[var(--color-bg-hover)]'
            }`}
          >
            {pinned ? <Pin size={11} /> : <PinOff size={11} />}
          </button>
          <button
            type="button"
            title="Open main window"
            aria-label="Open main window"
            onClick={() => window.api.widgets.focusMain()}
            className="p-1 rounded text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] hover:bg-[var(--color-bg-hover)]"
          >
            <ExternalLink size={11} />
          </button>
          <button
            type="button"
            title="Close mini widget"
            aria-label="Close mini widget"
            onClick={() => window.api.widgets.closeCurrent()}
            className="p-1 rounded text-[var(--color-text-secondary)] hover:text-[var(--color-overdue)] hover:bg-[var(--color-bg-hover)]"
          >
            <X size={11} />
          </button>
        </div>
      </div>

      {/* Timer body */}
      <div className="flex-1 flex flex-col justify-center px-3.5 gap-1.5">
        <div className="flex items-center justify-between">
          <div className="text-[30px] leading-none font-bold tracking-tight tabular-nums text-[var(--color-text-primary)]">
            {mins}:{secs}
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => void toggleRun()}
              aria-label={isRunning ? 'Pause' : 'Start'}
              className="icon-touch w-8 h-8 rounded-full bg-[var(--color-primary)] text-white flex items-center justify-center hover:bg-[var(--color-primary-hover)]"
            >
              {isRunning ? <Pause size={14} /> : <Play size={14} className="ml-0.5" />}
            </button>

            <button
              type="button"
              onClick={reset}
              title="Reset"
              aria-label="Reset timer"
              className="icon-touch w-7 h-7 rounded-full border border-[var(--color-border)] text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] flex items-center justify-center"
            >
              <RotateCcw size={12} />
            </button>

            <button
              type="button"
              onClick={skip}
              title="Switch Focus / Break"
              aria-label="Switch mode"
              className="icon-touch w-7 h-7 rounded-full border border-[var(--color-border)] text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] flex items-center justify-center"
            >
              <SkipForward size={12} />
            </button>
          </div>
        </div>

        {/* Linked task selector */}
        <GlassSelect
          ariaLabel="Link task to focus session"
          value={selectedTaskId ? String(selectedTaskId) : ''}
          onChange={(val) => setSelectedTaskId(val ? Number(val) : null)}
          className="w-full"
          options={[
            { value: '', label: 'No linked task' },
            ...activeTasks
              .filter((t) => !t.completed)
              .slice(0, 25)
              .map((t) => ({ value: String(t.id), label: t.title })),
          ]}
        />
      </div>

      {/* Thin progress bar at bottom */}
      <div className="h-1 bg-[var(--color-bg-input)]">
        <div
          className="h-full bg-[var(--color-primary)] transition-all duration-500"
          style={{ width: `${progressPct}%` }}
        />
      </div>
    </div>
  )
}
