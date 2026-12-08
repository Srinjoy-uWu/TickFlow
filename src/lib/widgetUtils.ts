export interface WidgetBounds {
  x: number
  y: number
  width: number
  height: number
}

export interface DisplayWorkArea {
  x: number
  y: number
  width: number
  height: number
}

export const OPACITY_STEPS = [1, 0.85, 0.7] as const

/**
 * Cycles widget window opacity: 100% -> 85% -> 70% -> 100%.
 */
export function getNextOpacity(current: number): number {
  const idx = OPACITY_STEPS.findIndex((step) => Math.abs(step - current) < 0.03)
  if (idx === -1) return OPACITY_STEPS[0]
  return OPACITY_STEPS[(idx + 1) % OPACITY_STEPS.length]
}

/**
 * Ensures restored widget bounds stay within the visible display workArea.
 */
export function clampWidgetBounds(
  saved: Partial<WidgetBounds>,
  workArea: DisplayWorkArea,
  defaults: { width: number; height: number; minWidth: number; minHeight: number }
): WidgetBounds {
  const width = Math.max(
    defaults.minWidth,
    Math.min(workArea.width, typeof saved.width === 'number' ? saved.width : defaults.width)
  )
  const height = Math.max(
    defaults.minHeight,
    Math.min(workArea.height, typeof saved.height === 'number' ? saved.height : defaults.height)
  )

  const maxX = workArea.x + workArea.width - width
  const maxY = workArea.y + workArea.height - height

  const defaultX = workArea.x + workArea.width - width - 24
  const defaultY = workArea.y + workArea.height - height - 24

  const rawX = typeof saved.x === 'number' ? saved.x : defaultX
  const rawY = typeof saved.y === 'number' ? saved.y : defaultY

  return {
    x: Math.round(Math.max(workArea.x, Math.min(maxX, rawX))),
    y: Math.round(Math.max(workArea.y, Math.min(maxY, rawY))),
    width: Math.round(width),
    height: Math.round(height),
  }
}

/**
 * Plays a gentle offline two-tone chime via Web Audio API when a timer completes.
 */
export function playCompletionChime() {
  try {
    const ctx = new AudioContext()
    const now = ctx.currentTime

    const playNote = (freq: number, startOffset: number, duration: number) => {
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.type = 'sine'
      osc.frequency.setValueAtTime(freq, now + startOffset)
      gain.gain.setValueAtTime(0.001, now + startOffset)
      gain.gain.exponentialRampToValueAtTime(0.14, now + startOffset + 0.03)
      gain.gain.exponentialRampToValueAtTime(0.001, now + startOffset + duration)
      osc.connect(gain)
      gain.connect(ctx.destination)
      osc.start(now + startOffset)
      osc.stop(now + startOffset + duration)
    }

    playNote(587.33, 0, 0.35) // D5
    playNote(880.0, 0.16, 0.55) // A5

    window.setTimeout(() => {
      ctx.close().catch(() => {})
    }, 1000)
  } catch {
    // Ignore audio errors in environments without audio device
  }
}
