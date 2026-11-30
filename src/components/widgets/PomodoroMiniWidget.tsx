import { useState, useEffect } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Play, Pause, RotateCcw, SkipForward, ExternalLink, X, Timer } from 'lucide-react'

type MiniMode = 'focus' | 'short_break' | 'long_break'

const MODE_CONFIG: Record<MiniMode, { label: string; minutes: number }> = {
  focus:       { label: 'Focus',       minutes: 25 },
  short_break: { label: 'Short Break', minutes: 5 },
  long_break:  { label: 'Long Break',  minutes: 15 },
}

/**
 * Floating always-on-top Pomodoro mini-window (280×126).
 */
export function PomodoroMiniWidget() {
  const queryClient = useQueryClient()
  const [mode, setMode] = useState<MiniMode>('focus')
  const [secondsLeft, setSecondsLeft] = useState(MODE_CONFIG.focus.minutes * 60)
  const [isRunning, setIsRunning] = useState(false)
  const [activeSessionId, setActiveSessionId] = useState<number | null>(null)

  const startSession = useMutation({
    mutationFn: () =>
      window.api.pomodoro.startSession({
        taskId: null,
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
      <div className="flex-1 flex items-center justify-between px-4">
        <div className="text-[32px] font-bold tracking-tight tabular-nums text-[var(--color-text-primary)]">
          {mins}:{secs}
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={handleToggle}
            aria-label={isRunning ? 'Pause' : 'Start'}
            className="icon-touch w-9 h-9 rounded-full bg-[var(--color-primary)] text-white flex items-center justify-center hover:bg-[var(--color-primary-hover)]"
          >
            {isRunning ? <Pause size={15} /> : <Play size={15} className="ml-0.5" />}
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
