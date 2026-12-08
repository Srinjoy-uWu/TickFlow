import { useState, useEffect } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Play, Pause, RotateCcw, SkipForward, ExternalLink, X, Timer, Eye } from 'lucide-react'
import { getNextOpacity, playCompletionChime } from '@lib/widgetUtils'
import type { Task } from '@/types'

type MiniMode = 'focus' | 'short_break' | 'long_break'

const MODE_CONFIG: Record<MiniMode, { label: string; minutes: number }> = {
  focus:       { label: 'Focus',       minutes: 25 },
  short_break: { label: 'Short Break', minutes: 5 },
  long_break:  { label: 'Long Break',  minutes: 15 },
}

/**
 * Floating always-on-top Pomodoro mini-window (296×162) with task linking,
 * opacity control, completion chime, and desktop notifications.
 */
export function PomodoroMiniWidget() {
  const queryClient = useQueryClient()
  const [mode, setMode] = useState<MiniMode>('focus')
  const [secondsLeft, setSecondsLeft] = useState(MODE_CONFIG.focus.minutes * 60)
  const [isRunning, setIsRunning] = useState(false)
  const [selectedTaskId, setSelectedTaskId] = useState<number | null>(null)
  const [activeSessionId, setActiveSessionId] = useState<number | null>(null)
  const [opacity, setOpacity] = useState(1)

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

  const startSession = useMutation({
    mutationFn: () =>
      window.api.pomodoro.startSession({
        taskId: selectedTaskId,
        durationMinutes: MODE_CONFIG[mode].minutes,
      }),
    onSuccess: (session) => setActiveSessionId(session.id),
  })

  const completeSession = useMutation({
    mutationFn: (sessionId: number) => window.api.pomodoro.completeSession(sessionId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['pomodoro', 'sessions'] })
      setActiveSessionId(null)
    },
  })

  useEffect(() => {
    if (!isRunning) return
    const timer = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setIsRunning(false)
          if (mode === 'focus' && activeSessionId !== null) {
            completeSession.mutate(activeSessionId)
          }
          playCompletionChime()
          if (typeof Notification !== 'undefined' && Notification.permission !== 'denied') {
            new Notification('TickFlow Focus', {
              body:
                mode === 'focus'
                  ? 'Focus session complete! Time for a short break.'
                  : 'Break finished! Ready for your next focus block.',
            })
          }
          return 0
        }
        return prev - 1
      })
    }, 1000)
    return () => window.clearInterval(timer)
  }, [isRunning, mode, activeSessionId, completeSession])

  const totalSeconds = MODE_CONFIG[mode].minutes * 60
  const progressPct = Math.round(((totalSeconds - secondsLeft) / totalSeconds) * 100)
  const mins = String(Math.floor(secondsLeft / 60)).padStart(2, '0')
  const secs = String(secondsLeft % 60).padStart(2, '0')

  const handleToggle = () => {
    if (!isRunning && mode === 'focus' && activeSessionId === null) {
      startSession.mutate()
    }
    setIsRunning((prev) => !prev)
  }

  const handleReset = () => {
    setIsRunning(false)
    setSecondsLeft(MODE_CONFIG[mode].minutes * 60)
    setActiveSessionId(null)
  }

  const handleSkip = () => {
    const nextMode: MiniMode = mode === 'focus' ? 'short_break' : 'focus'
    setIsRunning(false)
    setMode(nextMode)
    setSecondsLeft(MODE_CONFIG[nextMode].minutes * 60)
    setActiveSessionId(null)
  }

  const handleCycleOpacity = async () => {
    const next = await window.api.widgets.setOpacity(getNextOpacity(opacity))
    setOpacity(next)
  }

  return (
    <div className="flex flex-col h-full bg-[var(--color-bg-surface)] border border-[var(--color-border)] select-none overflow-hidden">
      {/* Draggable header */}
      <div className="drag-region flex items-center justify-between px-3 py-1.5 bg-[var(--color-bg-sidebar)] border-b border-[var(--color-border)]">
        <div className="flex items-center gap-1.5 text-[11px] font-medium text-[var(--color-text-secondary)]">
          <Timer size={12} className="text-[var(--color-primary)]" />
          <span>{MODE_CONFIG[mode].label}</span>
        </div>

        <div className="no-drag flex items-center gap-1">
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
              onClick={handleToggle}
              aria-label={isRunning ? 'Pause' : 'Start'}
              className="icon-touch w-8 h-8 rounded-full bg-[var(--color-primary)] text-white flex items-center justify-center hover:bg-[var(--color-primary-hover)]"
            >
              {isRunning ? <Pause size={14} /> : <Play size={14} className="ml-0.5" />}
            </button>

            <button
              type="button"
              onClick={handleReset}
              title="Reset"
              aria-label="Reset timer"
              className="icon-touch w-7 h-7 rounded-full border border-[var(--color-border)] text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] flex items-center justify-center"
            >
              <RotateCcw size={12} />
            </button>

            <button
              type="button"
              onClick={handleSkip}
              title="Switch Focus / Break"
              aria-label="Switch mode"
              className="icon-touch w-7 h-7 rounded-full border border-[var(--color-border)] text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] flex items-center justify-center"
            >
              <SkipForward size={12} />
            </button>
          </div>
        </div>

        {/* Linked task selector */}
        <select
          aria-label="Link task to focus session"
          value={selectedTaskId ?? ''}
          onChange={(e) => setSelectedTaskId(e.target.value ? Number(e.target.value) : null)}
          className="w-full h-7 rounded-md border border-[var(--color-border)] bg-[var(--color-bg-app)] px-2 text-[11.5px] text-[var(--color-text-secondary)] outline-none focus:border-[var(--color-primary)] truncate"
        >
          <option value="">No linked task</option>
          {activeTasks
            .filter((t) => !t.completed)
            .slice(0, 25)
            .map((t) => (
              <option key={t.id} value={t.id}>
                {t.title}
              </option>
            ))}
        </select>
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
