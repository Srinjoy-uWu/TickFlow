import { useState, useRef, useEffect } from 'react'
import { ChevronDown, Check } from 'lucide-react'

export interface GlassSelectOption<T extends string = string> {
  value: T
  label: string
}

interface GlassSelectProps<T extends string = string> {
  value: T
  options: GlassSelectOption<T>[]
  onChange: (value: T) => void
  ariaLabel?: string
  className?: string
}

/**
 * Custom Aurora Glass dropdown replacing native <select> popups,
 * with smooth 340ms wipeDown animation and full dark/light contrast.
 */
export function GlassSelect<T extends string = string>({
  value,
  options,
  onChange,
  ariaLabel,
  className = '',
}: GlassSelectProps<T>) {
  const [open, setOpen] = useState(false)
  const [visible, setVisible] = useState(false)
  const containerRef = useRef<HTMLDivElement>(null)

  const closeMenu = () => {
    setVisible(false)
    window.setTimeout(() => setOpen(false), 180)
  }

  const toggleMenu = () => {
    if (open) {
      closeMenu()
    } else {
      setOpen(true)
      window.requestAnimationFrame(() => setVisible(true))
    }
  }

  useEffect(() => {
    if (!open) return
    const onPointerDown = (e: PointerEvent) => {
      if (!containerRef.current?.contains(e.target as Node)) {
        closeMenu()
      }
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeMenu()
    }
    window.addEventListener('pointerdown', onPointerDown)
    window.addEventListener('keydown', onKeyDown)
    return () => {
      window.removeEventListener('pointerdown', onPointerDown)
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [open])

  const selected = options.find((o) => o.value === value) ?? options[0]

  return (
    <div ref={containerRef} className={`relative inline-block ${className}`}>
      <button
        type="button"
        aria-label={ariaLabel}
        aria-expanded={open}
        onClick={toggleMenu}
        className="icon-touch w-full flex items-center justify-between gap-2 px-3 py-1.5 rounded-xl border border-[var(--color-border)] bg-[var(--color-bg-input)] text-[12.5px] font-medium text-[var(--color-text-primary)] hover:bg-[var(--color-bg-hover)] transition-all duration-300 ease-[var(--ease-fluid)]"
      >
        <span className="truncate">{selected?.label ?? ''}</span>
        <ChevronDown
          size={13}
          className={`shrink-0 text-[var(--color-text-secondary)] transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
            visible ? 'rotate-180' : ''
          }`}
        />
      </button>

      {open && (
        <div
          role="listbox"
          className={`absolute right-0 mt-1.5 min-w-full w-max max-w-[260px] max-h-56 overflow-y-auto overflow-x-hidden fluid-scroll z-50 rounded-2xl border border-[var(--color-border)] bg-[var(--color-bg-popover)] shadow-2xl py-1.5 px-1 transition-all duration-260 ease-[cubic-bezier(0.22,1,0.36,1)] origin-top ${
            visible
              ? 'opacity-100 scale-100 translate-y-0'
              : 'opacity-0 scale-95 -translate-y-1 pointer-events-none'
          }`}
        >
          {options.map((opt) => {
            const isSelected = opt.value === value
            return (
              <button
                key={opt.value}
                type="button"
                role="option"
                aria-selected={isSelected}
                onClick={() => {
                  onChange(opt.value)
                  closeMenu()
                }}
                className={`w-full flex items-center justify-between gap-3 px-2.5 py-1.5 rounded-xl text-left text-[12.5px] transition-all duration-200 ease-[var(--ease-fluid)] ${
                  isSelected
                    ? 'bg-[var(--color-primary-light)] text-[var(--color-primary)] font-medium'
                    : 'text-[var(--color-text-primary)] hover:bg-[var(--color-bg-hover)]'
                }`}
              >
                <span className="truncate">{opt.label}</span>
                {isSelected && <Check size={12} className="shrink-0" />}
              </button>
            )
          })}
        </div>
      )}
    </div>
  )
}
