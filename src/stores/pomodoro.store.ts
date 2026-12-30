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

const STORAGE_KEY = 'tickflow:pomodoro-state'

interface PersistedPomodoro {
  mode: PomodoroMode
  isRunning: boolean
  endAtEpochMs: number | null
  remainingSeconds: number
  selectedTaskId: number | null
  activeSessionId: number | null
}

function loadState(): PersistedPomodoro {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<PersistedPomodoro>
      const mode: PomodoroMode =
        parsed.mode && parsed.mode in POMODORO_MODES ? parsed.mode : 'focus'
      const defaultSecs = POMODORO_MODES[mode].minutes * 60
      if (parsed.isRunning && typeof parsed.endAtEpochMs === 'number') {
        const left = Math.max(0, Math.ceil((parsed.endAtEpochMs - Date.now()) / 1000))
        return {
          mode,
          isRunning: left > 0,
          endAtEpochMs: left > 0 ? parsed.endAtEpochMs : null,
          remainingSeconds: left > 0 ? left : defaultSecs,
          selectedTaskId: parsed.selectedTaskId ?? null,
          activeSessionId: parsed.activeSessionId ?? null,
        }
      }
      return {
        mode,
        isRunning: false,
        endAtEpochMs: null,
        remainingSeconds:
          typeof parsed.remainingSeconds === 'number' ? parsed.remainingSeconds : defaultSecs,
        selectedTaskId: parsed.selectedTaskId ?? null,
        activeSessionId: parsed.activeSessionId ?? null,
      }
    }
  } catch {
    // Ignore storage errors
  }
  return {
    mode: 'focus',
    isRunning: false,
    endAtEpochMs: null,
    remainingSeconds: POMODORO_MODES.focus.minutes * 60,
    selectedTaskId: null,
    activeSessionId: null,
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
        isRunning: false,
        endAtEpochMs: null,
        remainingSeconds: left,
        selectedTaskId: s.selectedTaskId,
        activeSessionId: s.activeSessionId,
      }
      saveState(next)
      set({ ...next, secondsLeft: left })
    } else {
      let sessionId = s.activeSessionId
      if (s.mode === 'focus' && sessionId === null && typeof window !== 'undefined' && window.api) {
        try {
          const session = await window.api.pomodoro.startSession({
            taskId: s.selectedTaskId,
            durationMinutes: POMODORO_MODES[s.mode].minutes,
          })
          sessionId = session.id
        } catch {
          // Continue timer even if DB session logging fails
        }
      }
      const left = s.secondsLeft > 0 ? s.secondsLeft : POMODORO_MODES[s.mode].minutes * 60
      const endAt = Date.now() + left * 1000
      const next: PersistedPomodoro = {
        mode: s.mode,
        isRunning: true,
        endAtEpochMs: endAt,
        remainingSeconds: left,
        selectedTaskId: s.selectedTaskId,
        activeSessionId: sessionId,
      }
      saveState(next)
      set({ ...next, secondsLeft: left })
    }
  },

  reset: () => {
    const s = get()
    const full = POMODORO_MODES[s.mode].minutes * 60
    const next: PersistedPomodoro = {
      mode: s.mode,
      isRunning: false,
      endAtEpochMs: null,
      remainingSeconds: full,
      selectedTaskId: s.selectedTaskId,
      activeSessionId: null,
    }
    saveState(next)
    set({ ...next, secondsLeft: full })
  },

  switchMode: (mode) => {
    const s = get()
    const full = POMODORO_MODES[mode].minutes * 60
    const next: PersistedPomodoro = {
      mode,
      isRunning: false,
      endAtEpochMs: null,
      remainingSeconds: full,
      selectedTaskId: s.selectedTaskId,
      activeSessionId: null,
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
      isRunning: s.isRunning,
      endAtEpochMs: s.endAtEpochMs,
      remainingSeconds: s.secondsLeft,
      selectedTaskId: taskId,
      activeSessionId: s.activeSessionId,
    }
    saveState(next)
    set({ selectedTaskId: taskId })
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
      const next: PersistedPomodoro = {
        mode: s.mode,
        isRunning: false,
        endAtEpochMs: null,
        remainingSeconds: 0,
        selectedTaskId: s.selectedTaskId,
        activeSessionId: null,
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
              ? 'Focus session complete! Time for a short break.'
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
