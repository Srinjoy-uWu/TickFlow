import { useEffect, useRef } from 'react'
import { useUIStore } from '@stores/ui.store'

interface Flake {
  x: number
  y: number
  r: number
  speedY: number
  swayAmp: number
  swaySpeed: number
  phase: number
  alpha: number
}

/**
 * Seasonal Christmas & New Year snow overlay.
 * Non-interactive (pointer-events-none) and respects `prefers-reduced-motion`.
 */
export function SnowOverlay() {
  const snowEnabled = useUIStore((s) => s.snowEnabled)
  const theme = useUIStore((s) => s.theme)
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    if (!snowEnabled) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return

    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    let width = (canvas.width = window.innerWidth)
    let height = (canvas.height = window.innerHeight)

    const onResize = () => {
      if (!canvas) return
      width = canvas.width = window.innerWidth
      height = canvas.height = window.innerHeight
    }
    window.addEventListener('resize', onResize)

    const count = 36
    const flakes: Flake[] = Array.from({ length: count }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      r: 1.2 + Math.random() * 2.1,
      speedY: 0.55 + Math.random() * 1.1,
      swayAmp: 0.4 + Math.random() * 0.7,
      swaySpeed: 0.014 + Math.random() * 0.02,
      phase: Math.random() * Math.PI * 2,
      alpha: 0.25 + Math.random() * 0.45,
    }))

    let rafId = 0
    let lastFrame = 0
    const tick = (now: number) => {
      rafId = window.requestAnimationFrame(tick)
      if (document.hidden || now - lastFrame < 33) return
      lastFrame = now
      ctx.clearRect(0, 0, width, height)

      for (const f of flakes) {
        f.phase += f.swaySpeed
        f.y += f.speedY
        f.x += Math.sin(f.phase) * f.swayAmp

        if (f.y > height + 8) {
          f.y = -8
          f.x = Math.random() * width
        }
        if (f.x > width + 8) f.x = -8
        if (f.x < -8) f.x = width + 8

        ctx.beginPath()
        ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2)
        ctx.fillStyle =
          theme === 'dark'
            ? `rgba(226, 238, 255, ${f.alpha})`
            : `rgba(71, 114, 250, ${f.alpha * 0.45})`
        ctx.fill()
      }
    }

    rafId = window.requestAnimationFrame(tick)
    return () => {
      window.cancelAnimationFrame(rafId)
      window.removeEventListener('resize', onResize)
    }
  }, [snowEnabled, theme])

  if (!snowEnabled) return null

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-10"
    />
  )
}
