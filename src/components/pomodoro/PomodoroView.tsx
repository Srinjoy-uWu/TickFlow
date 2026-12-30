import { useState, useEffect, useRef } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Play, Pause, RotateCcw, SkipForward, Volume2, VolumeX, PictureInPicture2, Minus, Plus, Coffee, Sparkles } from 'lucide-react'
import { format } from 'date-fns'
import { GlassSelect } from '@components/common/GlassSelect'
import { GlidingTabs } from '@components/common/GlidingTabs'
import { POMODORO_MODES, usePomodoroStore, type PomodoroMode } from '@stores/pomodoro.store'
import type { PomodoroSession, Task } from '@/types'

type AmbientSound = 'off' | 'white' | 'brown'

const CIRCLE_RADIUS = 104
const CIRCLE_CIRCUMFERENCE = 2 * Math.PI * CIRCLE_RADIUS

/**
 * TickTick-style Pomodoro focus timer backed by a persistent global store
 * so the countdown keeps running across tab switches and floating widgets.
 */
export function PomodoroView() {
  const {
    mode,
    durations,
    secondsLeft,
    isRunning,
    selectedTaskId,
    completionPrompt,
    toggleRun,
    reset,
    switchMode,
    setSelectedTaskId,
    setModeDuration,
    extendFocus,
    startBreakWithMinutes,
    dismissPrompt,
  } = usePomodoroStore()
  const [ambient, setAmbient] = useState<AmbientSound>('off')
  const [breakChoice, setBreakChoice] = useState(durations.short_break)

  useEffect(() => {
    if (completionPrompt?.suggestedBreakMinutes) {
      setBreakChoice(completionPrompt.suggestedBreakMinutes)
    }
  }, [completionPrompt])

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

  const totalSeconds = durations[mode] * 60
  const progress = totalSeconds > 0 ? 1 - secondsLeft / totalSeconds : 0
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
        <GlidingTabs
          value={mode}
          onChange={(val) => switchMode(val as PomodoroMode)}
          options={(Object.keys(POMODORO_MODES) as PomodoroMode[]).map((key) => ({
            value: key,
            label: POMODORO_MODES[key].label,
          }))}
        />

        <button
          type="button"
          onClick={() => window.api.widgets.openPomodoro()}
          title="Toggle floating Pomodoro timer widget (pin to top)"
          className="icon-touch inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-[var(--color-border)] bg-[var(--color-bg-input)] text-[12.5px] font-medium text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] hover:bg-[var(--color-bg-hover)]"
        >
          <PictureInPicture2 size={14} />
          <span>Mini Widget</span>
        </button>
      </div>

      {/* Custom duration control (syncs with floating widget) */}
      <div className="flex items-center gap-2 mb-5 px-3 py-1.5 rounded-xl border border-[var(--color-border)] bg-[var(--color-bg-input)] text-[12px]">
        <span className="text-[var(--color-text-secondary)]">
          {POMODORO_MODES[mode].label} length:
        </span>
        <button
          type="button"
          disabled={isRunning || durations[mode] <= 1}
          aria-label="Decrease minutes"
          onClick={() => setModeDuration(mode, durations[mode] - 1)}
          className="p-1 rounded-lg hover:bg-[var(--color-bg-hover)] text-[var(--color-text-primary)] disabled:opacity-40"
        >
          <Minus size={12} />
        </button>
        <input
          type="number"
          min={1}
          max={180}
          disabled={isRunning}
          aria-label="Custom timer minutes"
          value={durations[mode]}
          onChange={(e) => setModeDuration(mode, Number(e.target.value))}
          className="w-12 text-center font-semibold tabular-nums bg-transparent text-[var(--color-text-primary)] outline-none"
        />
        <span className="text-[var(--color-text-secondary)]">min</span>
        <button
          type="button"
          disabled={isRunning || durations[mode] >= 180}
          aria-label="Increase minutes"
          onClick={() => setModeDuration(mode, durations[mode] + 5)}
          className="p-1 rounded-lg hover:bg-[var(--color-bg-hover)] text-[var(--color-text-primary)] disabled:opacity-40"
        >
          <Plus size={12} />
        </button>
      </div>

      {/* Post-focus interactive prompt */}
      {completionPrompt?.visible && (
        <div className="w-full max-w-md mb-5 p-4 rounded-2xl border border-[var(--color-primary)]/40 bg-[var(--color-bg-popover)] shadow-xl space-y-3 animate-bottom-menu">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-[13.5px] font-semibold text-[var(--color-text-primary)]">
              <Sparkles size={15} className="text-[var(--color-primary)]" />
              <span>Focus session complete! What would you like to do?</span>
            </div>
            <button
              type="button"
              onClick={dismissPrompt}
              className="text-[11.5px] text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]"
            >
              Dismiss
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => void extendFocus(5)}
              className="px-3 py-1.5 rounded-xl bg-[var(--color-primary)] text-white text-[12px] font-medium hover:bg-[var(--color-primary-hover)]"
            >
              Focus +5m
            </button>
            <button
              type="button"
              onClick={() => void extendFocus(10)}
              className="px-3 py-1.5 rounded-xl bg-[var(--color-primary-light)] text-[var(--color-primary)] text-[12px] font-medium"
            >
              Focus +10m
            </button>

            <div className="ml-auto flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setBreakChoice((b) => Math.max(1, b - 1))}
                className="p-1 rounded-lg border border-[var(--color-border)] text-[var(--color-text-secondary)]"
                aria-label="Shorter break"
              >
                <Minus size={11} />
              </button>
              <button
                type="button"
                onClick={() => startBreakWithMinutes(breakChoice)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-500 text-white text-[12px] font-medium hover:bg-emerald-600"
              >
                <Coffee size={13} />
                <span>Take {breakChoice}m Break</span>
              </button>
              <button
                type="button"
                onClick={() => setBreakChoice((b) => Math.min(60, b + 5))}
                className="p-1 rounded-lg border border-[var(--color-border)] text-[var(--color-text-secondary)]"
                aria-label="Longer break"
              >
                <Plus size={11} />
              </button>
            </div>
          </div>
        </div>
      )}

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
            stroke={POMODORO_MODES[mode].color}
            strokeWidth="10"
            strokeLinecap="round"
            strokeDasharray={CIRCLE_CIRCUMFERENCE}
            strokeDashoffset={dashOffset}
            className="transition-all duration-500"
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-2.5">
          <span className="text-[44px] leading-none font-bold tracking-tight text-[var(--color-text-primary)] tabular-nums">
            {mins}:{secs}
          </span>
          <span className="text-[11.5px] font-semibold uppercase tracking-[0.2em] text-[var(--color-text-secondary)]">
            {POMODORO_MODES[mode].label}
          </span>
        </div>
      </div>

      {/* Controls */}
      <div className="flex items-center gap-3.5 mb-6">
        <button
          aria-label="Reset timer"
          onClick={reset}
          className="icon-touch p-2.5 rounded-full border border-[var(--color-border)] text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] hover:bg-[var(--color-bg-hover)]"
        >
          <RotateCcw size={16} />
        </button>

        <button
          onClick={() => void toggleRun()}
          className="icon-touch inline-flex items-center gap-2 px-8 py-3 rounded-full text-[15px] font-semibold text-white"
          style={{ backgroundColor: POMODORO_MODES[mode].color }}
        >
          <span key={String(isRunning)} className="animate-icon-blur flex items-center justify-center">
            {isRunning ? <Pause size={18} /> : <Play size={18} />}
          </span>
          {isRunning ? 'Pause' : 'Start'}
        </button>

        <button
          aria-label="Skip to next mode"
          onClick={() => switchMode(mode === 'focus' ? 'short_break' : 'focus')}
          className="icon-touch p-2.5 rounded-full border border-[var(--color-border)] text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] hover:bg-[var(--color-bg-hover)]"
        >
          <SkipForward size={16} />
        </button>
      </div>

      {/* Task linker + Ambient sound */}
      <div className="w-full max-w-md grid grid-cols-1 sm:grid-cols-2 gap-3 mb-8">
        <GlassSelect
          ariaLabel="Link task to focus session"
          value={selectedTaskId ? String(selectedTaskId) : ''}
          onChange={(val) => setSelectedTaskId(val ? Number(val) : null)}
          className="w-full"
          options={[
            { value: '', label: 'No linked task' },
            ...activeTasks.map((t) => ({ value: String(t.id), label: t.title })),
          ]}
        />

        <div className="flex items-center gap-2">
          {ambient === 'off' ? (
            <VolumeX size={15} className="text-[var(--color-text-secondary)] shrink-0" />
          ) : (
            <Volume2 size={15} className="text-[var(--color-primary)] shrink-0" />
          )}
          <GlassSelect
            ariaLabel="Ambient focus sound"
            value={ambient}
            onChange={(val) => setAmbient(val as AmbientSound)}
            className="flex-1"
            options={[
              { value: 'off', label: 'Ambient: Off' },
              { value: 'white', label: 'White Noise' },
              { value: 'brown', label: 'Deep Rain / Brown' },
            ]}
          />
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
