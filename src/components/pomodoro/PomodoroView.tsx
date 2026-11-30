import { useState, useEffect, useRef } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Play, Pause, RotateCcw, SkipForward, Volume2, VolumeX, PictureInPicture2 } from 'lucide-react'
import { format } from 'date-fns'
import { toast } from 'sonner'
import type { PomodoroSession, Task } from '@/types'

type TimerMode = 'focus' | 'short_break' | 'long_break'
type AmbientSound = 'off' | 'white' | 'brown'

const MODE_CONFIG: Record<TimerMode, { label: string; minutes: number; color: string }> = {
  focus:       { label: 'Focus',       minutes: 25, color: '#4772FA' },
  short_break: { label: 'Short Break', minutes: 5,  color: '#34C759' },
  long_break:  { label: 'Long Break',  minutes: 15, color: '#7066EE' },
}

const CIRCLE_RADIUS = 104
const CIRCLE_CIRCUMFERENCE = 2 * Math.PI * CIRCLE_RADIUS

/**
 * TickTick-style Pomodoro focus timer with task linking and offline Web Audio ambient noise.
 */
export function PomodoroView() {
  const queryClient = useQueryClient()
  const [mode, setMode] = useState<TimerMode>('focus')
  const [secondsLeft, setSecondsLeft] = useState(MODE_CONFIG.focus.minutes * 60)
  const [isRunning, setIsRunning] = useState(false)
  const [selectedTaskId, setSelectedTaskId] = useState<number | null>(null)
  const [activeSessionId, setActiveSessionId] = useState<number | null>(null)
  const [ambient, setAmbient] = useState<AmbientSound>('off')

  const audioCtxRef = useRef<AudioContext | null>(null)
  const noiseSourceRef = useRef<AudioBufferSourceNode | null>(null)

  const { data: activeTasks = [] } = useQuery<Task[]>({
    queryKey: ['tasks', 'smart', 'all'],
    queryFn: () => window.api.tasks.getBySmartList('all'),
  })

  const { data: sessions = [] } = useQuery<PomodoroSession[]>({
    queryKey: ['pomodoro', 'sessions'],
    queryFn: () => window.api.pomodoro.getSessions(30),
  })

  const startSession = useMutation({
    mutationFn: () =>
      window.api.pomodoro.startSession({
        taskId: selectedTaskId,
        durationMinutes: MODE_CONFIG[mode].minutes,
      }),
    onSuccess: (session) => {
      setActiveSessionId(session.id)
    },
  })

  const completeSession = useMutation({
    mutationFn: (sessionId: number) => window.api.pomodoro.completeSession(sessionId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['pomodoro', 'sessions'] })
      setActiveSessionId(null)
    },
  })

  // Countdown tick
  useEffect(() => {
    if (!isRunning) return

    const timer = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setIsRunning(false)
          if (mode === 'focus' && activeSessionId !== null) {
            completeSession.mutate(activeSessionId)
            toast.success('Focus session complete! Time for a break.')
          } else {
            toast.info('Break finished!')
          }
          return 0
        }
        return prev - 1
      })
    }, 1000)

    return () => window.clearInterval(timer)
  }, [isRunning, mode, activeSessionId, completeSession])

  // Offline Web Audio ambient noise generator
  useEffect(() => {
    const stopAudio = () => {
      try {
        noiseSourceRef.current?.stop()
      } catch {
        // Ignore already stopped
      }
      noiseSourceRef.current = null
      if (audioCtxRef.current) {
        audioCtxRef.current.close().catch(() => {})
        audioCtxRef.current = null
      }
    }

    if (ambient === 'off') {
      stopAudio()
      return
    }

    const ctx = new AudioContext()
    const bufferSize = ctx.sampleRate * 2
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate)
    const data = buffer.getChannelData(0)

    let lastOut = 0
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1
      if (ambient === 'brown') {
        lastOut = (lastOut + 0.02 * white) / 1.02
        data[i] = lastOut * 2.2
      } else {
        data[i] = white * 0.18
      }
    }

    const source = ctx.createBufferSource()
    source.buffer = buffer
    source.loop = true

    const gain = ctx.createGain()
    gain.gain.value = 0.25

    source.connect(gain)
    gain.connect(ctx.destination)
    source.start()

    audioCtxRef.current = ctx
    noiseSourceRef.current = source

    return stopAudio
  }, [ambient])

  const switchMode = (nextMode: TimerMode) => {
    setIsRunning(false)
    setActiveSessionId(null)
    setMode(nextMode)
    setSecondsLeft(MODE_CONFIG[nextMode].minutes * 60)
  }

  const handleToggleRun = () => {
    if (!isRunning && mode === 'focus' && activeSessionId === null) {
      startSession.mutate()
    }
    setIsRunning((prev) => !prev)
  }

  const handleReset = () => {
    setIsRunning(false)
    setActiveSessionId(null)
    setSecondsLeft(MODE_CONFIG[mode].minutes * 60)
  }

  const totalSeconds = MODE_CONFIG[mode].minutes * 60
  const progress = 1 - secondsLeft / totalSeconds
  const dashOffset = CIRCLE_CIRCUMFERENCE * (1 - progress)

  const mins = String(Math.floor(secondsLeft / 60)).padStart(2, '0')
  const secs = String(secondsLeft % 60).padStart(2, '0')

  const todayStr = format(new Date(), 'yyyy-MM-dd')
  const todayCompleted = sessions.filter(
    (s) => s.completed && s.startedAt.startsWith(todayStr)
  )

  return (
    <div className="flex-1 overflow-y-auto px-6 py-6 flex flex-col items-center">
      {/* Mode selector + Floating Mini Widget button */}
      <div className="flex items-center gap-3 mb-8 flex-wrap justify-center">
        <div className="flex items-center gap-1 p-1 rounded-xl bg-[var(--color-bg-app)] border border-[var(--color-border)]">
          {(Object.keys(MODE_CONFIG) as TimerMode[]).map((key) => (
            <button
              key={key}
              onClick={() => switchMode(key)}
              className={`px-3.5 py-1.5 rounded-lg text-[13px] font-medium transition-colors ${
                mode === key
                  ? 'bg-[var(--color-bg-surface)] text-[var(--color-primary)]'
                  : 'text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]'
              }`}
            >
              {MODE_CONFIG[key].label}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={() => window.api.widgets.openPomodoro()}
          title="Pop out floating mini timer"
          className="icon-touch inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-[var(--color-border)] bg-[var(--color-bg-app)] text-[12.5px] font-medium text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] hover:bg-[var(--color-bg-hover)]"
        >
          <PictureInPicture2 size={14} />
          <span>Mini Widget</span>
        </button>
      </div>

      {/* Circular SVG countdown */}
      <div className="relative w-60 h-60 flex items-center justify-center mb-6">
        <svg className="w-full h-full -rotate-90" viewBox="0 0 240 240">
          <circle
            cx="120"
            cy="120"
            r={CIRCLE_RADIUS}
            fill="none"
            stroke="var(--color-border)"
            strokeWidth="10"
          />
          <circle
            cx="120"
            cy="120"
            r={CIRCLE_RADIUS}
            fill="none"
            stroke={MODE_CONFIG[mode].color}
            strokeWidth="10"
            strokeLinecap="round"
            strokeDasharray={CIRCLE_CIRCUMFERENCE}
            strokeDashoffset={dashOffset}
            className="transition-all duration-500"
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-[44px] font-bold tracking-tight text-[var(--color-text-primary)] tabular-nums">
            {mins}:{secs}
          </span>
          <span className="text-[12px] uppercase tracking-widest text-[var(--color-text-secondary)]">
            {MODE_CONFIG[mode].label}
          </span>
        </div>
      </div>

      {/* Controls */}
      <div className="flex items-center gap-3 mb-6">
        <button
          aria-label="Reset timer"
          onClick={handleReset}
          className="p-2.5 rounded-full border border-[var(--color-border)] text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] hover:bg-[var(--color-bg-hover)]"
        >
          <RotateCcw size={18} />
        </button>

        <button
          onClick={handleToggleRun}
          className="inline-flex items-center gap-2 px-7 py-2.5 rounded-full text-[14px] font-semibold text-white shadow-sm transition-transform active:scale-95"
          style={{ backgroundColor: MODE_CONFIG[mode].color }}
        >
          {isRunning ? <Pause size={18} /> : <Play size={18} />}
          {isRunning ? 'Pause' : 'Start'}
        </button>

        <button
          aria-label="Skip to next mode"
          onClick={() => switchMode(mode === 'focus' ? 'short_break' : 'focus')}
          className="p-2.5 rounded-full border border-[var(--color-border)] text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] hover:bg-[var(--color-bg-hover)]"
        >
          <SkipForward size={18} />
        </button>
      </div>

      {/* Task linker + Ambient sound */}
      <div className="w-full max-w-md grid grid-cols-1 sm:grid-cols-2 gap-3 mb-8">
        <select
          aria-label="Link task to focus session"
          value={selectedTaskId ?? ''}
          onChange={(e) => setSelectedTaskId(e.target.value ? Number(e.target.value) : null)}
          className="px-3 py-2 rounded-lg bg-[var(--color-bg-app)] border border-[var(--color-border)] text-[13px] text-[var(--color-text-primary)]"
        >
          <option value="">No linked task</option>
          {activeTasks.map((t) => (
            <option key={t.id} value={t.id}>
              {t.title}
            </option>
          ))}
        </select>

        <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-[var(--color-bg-app)] border border-[var(--color-border)]">
          {ambient === 'off' ? (
            <VolumeX size={15} className="text-[var(--color-text-secondary)] shrink-0" />
          ) : (
            <Volume2 size={15} className="text-[var(--color-primary)] shrink-0" />
          )}
          <select
            aria-label="Ambient focus sound"
            value={ambient}
            onChange={(e) => setAmbient(e.target.value as AmbientSound)}
            className="flex-1 bg-transparent text-[13px] text-[var(--color-text-primary)] outline-none"
          >
            <option value="off" className="bg-[var(--color-bg-surface)]">Ambient: Off</option>
            <option value="white" className="bg-[var(--color-bg-surface)]">White Noise</option>
            <option value="brown" className="bg-[var(--color-bg-surface)]">Deep Rain / Brown</option>
          </select>
        </div>
      </div>

      {/* Today's summary */}
      <div className="w-full max-w-md rounded-xl bg-[var(--color-bg-app)] border border-[var(--color-border)] p-4">
        <div className="flex items-center justify-between text-[13px]">
          <span className="font-medium text-[var(--color-text-primary)]">
            Today&apos;s Focus
          </span>
          <span className="text-[var(--color-primary)] font-semibold">
            {todayCompleted.length} sessions ·{' '}
            {todayCompleted.reduce((acc, s) => acc + s.durationMinutes, 0)} min
          </span>
        </div>
      </div>
    </div>
  )
}
