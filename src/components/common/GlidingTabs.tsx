import { useRef, useState, useLayoutEffect } from 'react'

export interface GlidingTabOption<T extends string = string> {
  value: T
  label: string
  icon?: React.ReactNode
}

interface GlidingTabsProps<T extends string = string> {
  value: T
  options: GlidingTabOption<T>[]
  onChange: (value: T) => void
  className?: string
  size?: 'sm' | 'md'
}

/**
 * Segmented tab switcher with a smooth gliding indicator pill.
 */
export function GlidingTabs<T extends string = string>({
  value,
  options,
  onChange,
  className = '',
  size = 'md',
}: GlidingTabsProps<T>) {
  const containerRef = useRef<HTMLDivElement>(null)
  const btnRefs = useRef<Record<string, HTMLButtonElement | null>>({})
  const [pill, setPill] = useState<{ left: number; width: number }>({ left: 0, width: 0 })

  useLayoutEffect(() => {
    const updatePill = () => {
      const btn = btnRefs.current[value]
      if (!btn) return
      setPill({ left: btn.offsetLeft, width: btn.offsetWidth })
    }
    updatePill()
    window.addEventListener('resize', updatePill)
    return () => window.removeEventListener('resize', updatePill)
  }, [value, options])

  return (
    <div
      ref={containerRef}
      className={`relative inline-flex items-center rounded-xl border border-[var(--color-border)] p-0.5 bg-[var(--color-bg-input)] ${className}`}
    >
      {pill.width > 0 && (
        <span
          aria-hidden="true"
          className="absolute top-0.5 bottom-0.5 rounded-lg bg-[var(--color-bg-popover)] shadow-sm border border-[var(--color-border)]/60 transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]"
          style={{ left: `${pill.left}px`, width: `${pill.width}px` }}
        />
      )}

      {options.map((opt) => {
        const isActive = opt.value === value
        return (
          <button
            key={opt.value}
            ref={(el) => {
              btnRefs.current[opt.value] = el
            }}
            type="button"
            onClick={() => onChange(opt.value)}
            className={`relative z-10 flex items-center gap-1 font-medium rounded-lg transition-colors duration-200 ${
              size === 'sm' ? 'px-2 py-0.5 text-[11px]' : 'px-2.5 py-1 text-[12px]'
            } ${
              isActive
                ? 'text-[var(--color-primary)]'
                : 'text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]'
            }`}
          >
            {opt.icon}
            <span>{opt.label}</span>
          </button>
        )
      })}
    </div>
  )
}
