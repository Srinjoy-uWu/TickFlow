import { describe, it, expect } from 'vitest'
import { clampWidgetBounds, getNextOpacity } from './widgetUtils'

describe('widgetUtils', () => {
  it('cycles opacity steps cleanly', () => {
    expect(getNextOpacity(1)).toBe(0.85)
    expect(getNextOpacity(0.85)).toBe(0.7)
    expect(getNextOpacity(0.7)).toBe(1)
    expect(getNextOpacity(0.5)).toBe(1)
  })

  it('clamps off-screen widget bounds into the display workArea', () => {
    const workArea = { x: 0, y: 0, width: 1920, height: 1040 }
    const defaults = { width: 320, height: 420, minWidth: 260, minHeight: 280 }

    expect(
      clampWidgetBounds({ x: 3000, y: 2000, width: 100, height: 100 }, workArea, defaults)
    ).toEqual({
      x: 1660,
      y: 760,
      width: 260,
      height: 280,
    })

    expect(
      clampWidgetBounds({ x: -200, y: -50, width: 350, height: 450 }, workArea, defaults)
    ).toEqual({
      x: 0,
      y: 0,
      width: 350,
      height: 450,
    })
  })
})
