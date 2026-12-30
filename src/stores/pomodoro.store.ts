import { create } from 'zustand'
import { playCompletionChime } from '@lib/widgetUtils'

export type PomodoroMode = 'focus' | 'short_break' | 'long_break'

export const POMODORO_MODES: Record<
  PomodoroMode,
  { label: string; minutes: number; color: string }
> = {
  focus:       { label: 'Focus',       minutes: 25, color: '#4772FA' },
  short_break: { label: 'Short Break', minutes: 5,  color: '#34C759' },
  long_break:  { label: 'Long Break',  minutes: 15, color: '#7066EE' },
}

const DEFAULT_DURATIONS: Record<PomodoroMode, number> = {
  focus: 25,
  short_break: 5,
  long_break: 15,
}

const STORAGE_KEY = 'tickflow:pomodoro-state'

export interface CompletionPrompt {
  visible: boolean
  completedMode: PomodoroMode
  suggestedBreakMinutes: number
}

interface PersistedPomodoro {
  mode: PomodoroMode
  durations: Record<PomodoroMode, number>
  isRunning: boolean
  endAtEpochMs: number | null
  remainingSeconds: number
  selectedTaskId: number | null
  activeSessionId: number | null
  completionPrompt: CompletionPrompt | null
}

function clampMinutes(val: number): number {
  if (!Number.isFinite(val)) return 25
  return Math.max(1, Math.min(180, Math.round(val)))
}

function loadState(): PersistedPomodoro {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<PersistedPomodoro>
      const mode: PomodoroMode =
        parsed.mode && parsed.mode in POMODORO_MODES ? parsed.mode : 'focus'
      const durations: Record<PomodoroMode, number> = {
        focus: clampMinutes(parsed.durations?.focus ?? DEFAULT_DURATIONS.focus),
        short_break: clampMinutes(parsed.durations?.short_break ?? DEFAULT_DURATIONS.short_break),
        long_break: clampMinutes(parsed.durations?.long_break ?? DEFAULT_DURATIONS.long_break),
      }
      const defaultSecs = durations[mode] * 60
      if (parsed.isRunning && typeof parsed.endAtEpochMs === 'number') {
        const left = Math.max(0, Math.ceil((parsed.endAtEpochMs - Date.now()) / 1000))
        return {
          mode,
          durations,
          isRunning: left > 0,
          endAtEpochMs: left > 0 ? parsed.endAtEpochMs : null,
          remainingSeconds: left > 0 ? left : defaultSecs,
          selectedTaskId: parsed.selectedTaskId ?? null,
          activeSessionId: parsed.activeSessionId ?? null,
          completionPrompt: parsed.completionPrompt ?? null,
        }
      }
      return {
        mode,
        durations,
        isRunning: false,
        endAtEpochMs: null,
        remainingSeconds:
          typeof parsed.remainingSeconds === 'number' ? parsed.remainingSeconds : defaultSecs,
        selectedTaskId: parsed.selectedTaskId ?? null,
        activeSessionId: parsed.activeSessionId ?? null,
        completionPrompt: parsed.completionPrompt ?? null,
      }
    }
  } catch {
    // Ignore storage errors
  }
  return {
    mode: 'focus',
    durations: { ...DEFAULT_DURATIONS },
    isRunning: false,
    endAtEpochMs: null,
    remainingSeconds: DEFAULT_DURATIONS.focus * 60,
    selectedTaskId: null,
    activeSessionId: null,
    completionPrompt: null,
  }
}

function saveState(state: PersistedPomodoro) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
  } catch {
    // Ignore storage errors
  }
}

interface PomodoroStore extends PersistedPomodoro {
  secondsLeft: number
  toggleRun: () => Promise<void>
  reset: () => void
  switchMode: (mode: PomodoroMode) => void
  skip: () => void
  setSelectedTaskId: (taskId: number | null) => void
  setModeDuration: (mode: PomodoroMode, minutes: number) => void
  extendFocus: (minutes: number) => Promise<void>
  startBreakWithMinutes: (minutes: number) => void
  dismissPrompt: () => void
  syncFromStorage: () => void
  tick: () => void
}

const initial = loadState()

export const usePomodoroStore = create<PomodoroStore>((set, get) => ({
  ...initial,
  secondsLeft: initial.remainingSeconds,

  toggleRun: async () => {
    const s = get()
    if (s.isRunning) {
      const left = s.endAtEpochMs
        ? Math.max(0, Math.ceil((s.endAtEpochMs - Date.now()) / 1000))
        : s.secondsLeft
      const next: PersistedPomodoro = {
        mode: s.mode,
        durations: s.durations,
        isRunning: false,
        endAtEpochMs: null,
        remainingSeconds: left,
        selectedTaskId: s.selectedTaskId,
        activeSessionId: s.activeSessionId,
        completionPrompt: null,
      }
      saveState(next)
      set({ ...next, secondsLeft: left })
    } else {
      let sessionId = s.activeSessionId
      if (s.mode === 'focus' && sessionId === null && typeof window !== 'undefined' && window.api) {
        try {
          const session = await window.api.pomodoro.startSession({
            taskId: s.selectedTaskId,
            durationMinutes: s.durations[s.mode],
          })
          sessionId = session.id
        } catch {
          // Continue timer even if DB session logging fails
        }
      }
      const left = s.secondsLeft > 0 ? s.secondsLeft : s.durations[s.mode] * 60
      const endAt = Date.now() + left * 1000
      const next: PersistedPomodoro = {
        mode: s.mode,
        durations: s.durations,
        isRunning: true,
        endAtEpochMs: endAt,
        remainingSeconds: left,
        selectedTaskId: s.selectedTaskId,
        activeSessionId: sessionId,
        completionPrompt: null,
      }
      saveState(next)
      set({ ...next, secondsLeft: left })
    }
  },

  reset: () => {
    const s = get()
    const full = s.durations[s.mode] * 60
    const next: PersistedPomodoro = {
      mode: s.mode,
      durations: s.durations,
      isRunning: false,
      endAtEpochMs: null,
      remainingSeconds: full,
      selectedTaskId: s.selectedTaskId,
      activeSessionId: null,
      completionPrompt: null,
    }
    saveState(next)
    set({ ...next, secondsLeft: full })
  },

  switchMode: (mode) => {
    const s = get()
    const full = s.durations[mode] * 60
    const next: PersistedPomodoro = {
      mode,
      durations: s.durations,
      isRunning: false,
      endAtEpochMs: null,
      remainingSeconds: full,
      selectedTaskId: s.selectedTaskId,
      activeSessionId: null,
      completionPrompt: null,
    }
    saveState(next)
    set({ ...next, secondsLeft: full })
  },

  skip: () => {
    const s = get()
    const nextMode: PomodoroMode = s.mode === 'focus' ? 'short_break' : 'focus'
    get().switchMode(nextMode)
  },

  setSelectedTaskId: (taskId) => {
    const s = get()
    const next: PersistedPomodoro = {
      mode: s.mode,
      durations: s.durations,
      isRunning: s.isRunning,
      endAtEpochMs: s.endAtEpochMs,
      remainingSeconds: s.secondsLeft,
      selectedTaskId: taskId,
      activeSessionId: s.activeSessionId,
      completionPrompt: s.completionPrompt,
    }
    saveState(next)
    set({ selectedTaskId: taskId })
  },

  setModeDuration: (mode, minutes) => {
    const s = get()
    const clamped = clampMinutes(minutes)
    const nextDurations = { ...s.durations, [mode]: clamped }
    const shouldUpdateRemaining = !s.isRunning && s.mode === mode
    const nextRemaining = shouldUpdateRemaining ? clamped * 60 : s.secondsLeft
    const next: PersistedPomodoro = {
      mode: s.mode,
      durations: nextDurations,
      isRunning: s.isRunning,
      endAtEpochMs: s.endAtEpochMs,
      remainingSeconds: nextRemaining,
      selectedTaskId: s.selectedTaskId,
      activeSessionId: s.activeSessionId,
      completionPrompt: s.completionPrompt,
    }
    saveState(next)
    set({
      durations: nextDurations,
      remainingSeconds: nextRemaining,
      secondsLeft: nextRemaining,
    })
  },

  extendFocus: async (minutes) => {
    const s = get()
    const clamped = clampMinutes(minutes)
    let sessionId: number | null = null
    if (typeof window !== 'undefined' && window.api) {
      try {
        const session = await window.api.pomodoro.startSession({
          taskId: s.selectedTaskId,
          durationMinutes: clamped,
        })
        sessionId = session.id
      } catch {
        // Continue timer even if DB logging fails
      }
    }
    const left = clamped * 60
    const next: PersistedPomodoro = {
      mode: 'focus',
      durations: s.durations,
      isRunning: true,
      endAtEpochMs: Date.now() + left * 1000,
      remainingSeconds: left,
      selectedTaskId: s.selectedTaskId,
      activeSessionId: sessionId,
      completionPrompt: null,
    }
    saveState(next)
    set({ ...next, secondsLeft: left })
  },

  startBreakWithMinutes: (minutes) => {
    const s = get()
    const clamped = clampMinutes(minutes)
    const nextDurations = { ...s.durations, short_break: clamped }
    const left = clamped * 60
    const next: PersistedPomodoro = {
      mode: 'short_break',
      durations: nextDurations,
      isRunning: true,
      endAtEpochMs: Date.now() + left * 1000,
      remainingSeconds: left,
      selectedTaskId: s.selectedTaskId,
      activeSessionId: null,
      completionPrompt: null,
    }
    saveState(next)
    set({ ...next, secondsLeft: left })
  },

  dismissPrompt: () => {
    const s = get()
    const full = s.durations[s.mode] * 60
    const next: PersistedPomodoro = {
      mode: s.mode,
      durations: s.durations,
      isRunning: false,
      endAtEpochMs: null,
      remainingSeconds: full,
      selectedTaskId: s.selectedTaskId,
      activeSessionId: null,
      completionPrompt: null,
    }
    saveState(next)
    set({ ...next, secondsLeft: full })
  },

  syncFromStorage: () => {
    const loaded = loadState()
    set({ ...loaded, secondsLeft: loaded.remainingSeconds })
  },

  tick: () => {
    const s = get()
    if (!s.isRunning || !s.endAtEpochMs) return
    const left = Math.max(0, Math.ceil((s.endAtEpochMs - Date.now()) / 1000))
    if (left <= 0) {
      const completedSessionId = s.activeSessionId
      const completedMode = s.mode
      const prompt: CompletionPrompt | null =
        completedMode === 'focus'
          ? {
              visible: true,
              completedMode,
              suggestedBreakMinutes: s.durations.short_break,
            }
          : null

      const next: PersistedPomodoro = {
        mode: s.mode,
        durations: s.durations,
        isRunning: false,
        endAtEpochMs: null,
        remainingSeconds: 0,
        selectedTaskId: s.selectedTaskId,
        activeSessionId: null,
        completionPrompt: prompt,
      }
      saveState(next)
      set({ ...next, secondsLeft: 0 })

      if (completedMode === 'focus' && completedSessionId !== null && window.api) {
        void window.api.pomodoro.completeSession(completedSessionId)
      }
      playCompletionChime()
      if (typeof Notification !== 'undefined' && Notification.permission !== 'denied') {
        new Notification('TickFlow Focus', {
          body:
            completedMode === 'focus'
              ? `Focus complete! Take a ${s.durations.short_break}m break or keep focusing.`
              : 'Break finished! Ready for your next focus block.',
        })
      }
    } else if (left !== s.secondsLeft) {
      set({ secondsLeft: left })
    }
  },
}))

// Global background interval + cross-window storage sync
if (typeof window !== 'undefined') {
  window.setInterval(() => {
    usePomodoroStore.getState().tick()
  }, 500)

  window.addEventListener('storage', (e) => {
    if (e.key === STORAGE_KEY) {
      usePomodoroStore.getState().syncFromStorage()
    }
  })
}
