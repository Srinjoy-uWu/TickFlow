import { useState, useRef, useEffect } from 'react'
import { Calendar, Clock, ChevronLeft, ChevronRight, X } from 'lucide-react'
import {
  format,
  parseISO,
  startOfMonth,
  endOfMonth,
  startOfWeek,
  endOfWeek,
  eachDayOfInterval,
  isSameMonth,
  isSameDay,
  addMonths,
  subMonths,
  addDays,
} from 'date-fns'

interface GlassDatePickerProps {
  value: string
  onChange: (value: string) => void
  ariaLabel?: string
}

/**
 * Opaque theme-matched date picker — instant selection, theme-adaptive icons, rounded-2xl popover.
 */
export function GlassDatePicker({ value, onChange, ariaLabel }: GlassDatePickerProps) {
  const [open, setOpen] = useState(false)
  const containerRef = useRef<HTMLDivElement>(null)
  const selectedDate = value ? parseISO(value) : null
  const [viewMonth, setViewMonth] = useState<Date>(() => selectedDate ?? new Date())

  useEffect(() => {
    if (!open) return
    const onPointerDown = (e: PointerEvent) => {
      if (!containerRef.current?.contains(e.target as Node)) setOpen(false)
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false)
    }
    window.addEventListener('pointerdown', onPointerDown)
    window.addEventListener('keydown', onKeyDown)
    return () => {
      window.removeEventListener('pointerdown', onPointerDown)
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [open])

  const monthStart = startOfMonth(viewMonth)
  const monthEnd = endOfMonth(viewMonth)
  const gridDays = eachDayOfInterval({
    start: startOfWeek(monthStart, { weekStartsOn: 1 }),
    end: endOfWeek(monthEnd, { weekStartsOn: 1 }),
  })

  const selectDate = (d: Date | null) => {
    onChange(d ? format(d, 'yyyy-MM-dd') : '')
    setOpen(false)
  }

  return (
    <div ref={containerRef} className="relative inline-block">
      <button
        type="button"
        aria-label={ariaLabel ?? 'Select due date'}
        onClick={() => {
          if (!open && selectedDate) setViewMonth(selectedDate)
          setOpen((prev) => !prev)
        }}
        className="icon-touch flex items-center gap-2 px-3 py-1.5 rounded-xl border border-[var(--color-border)] bg-[var(--color-bg-input)] hover:bg-[var(--color-bg-hover)] text-[12.5px] font-medium text-[var(--color-text-primary)] tabular-nums"
      >
        <span>{selectedDate ? format(selectedDate, 'dd MMM yyyy') : 'Set date'}</span>
        <Calendar size={13} className="text-[var(--color-text-secondary)] shrink-0" />
      </button>

      {open && (
        <div className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-bg-popover)] shadow-2xl absolute right-0 mt-1.5 w-[256px] p-3 z-50">
          {/* Quick presets */}
          <div className="grid grid-cols-3 gap-1.5 mb-2.5">
            <button
              type="button"
              onClick={() => selectDate(new Date())}
              className="px-2 py-1 rounded-lg text-[11px] font-medium bg-[var(--color-bg-input)] hover:bg-[var(--color-primary-light)] hover:text-[var(--color-primary)] text-[var(--color-text-primary)]"
            >
              Today
            </button>
            <button
              type="button"
              onClick={() => selectDate(addDays(new Date(), 1))}
              className="px-2 py-1 rounded-lg text-[11px] font-medium bg-[var(--color-bg-input)] hover:bg-[var(--color-primary-light)] hover:text-[var(--color-primary)] text-[var(--color-text-primary)]"
            >
              Tomorrow
            </button>
            <button
              type="button"
              onClick={() => selectDate(addDays(new Date(), 7))}
              className="px-2 py-1 rounded-lg text-[11px] font-medium bg-[var(--color-bg-input)] hover:bg-[var(--color-primary-light)] hover:text-[var(--color-primary)] text-[var(--color-text-primary)]"
            >
              +7 Days
            </button>
          </div>

          {/* Month header */}
          <div className="flex items-center justify-between mb-2">
            <button
              type="button"
              aria-label="Previous month"
              onClick={() => setViewMonth((m) => subMonths(m, 1))}
              className="p-1 rounded-lg text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] hover:bg-[var(--color-bg-hover)]"
            >
              <ChevronLeft size={14} />
            </button>
            <span className="text-[12px] font-semibold text-[var(--color-text-primary)]">
              {format(viewMonth, 'MMMM yyyy')}
            </span>
            <button
              type="button"
              aria-label="Next month"
              onClick={() => setViewMonth((m) => addMonths(m, 1))}
              className="p-1 rounded-lg text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] hover:bg-[var(--color-bg-hover)]"
            >
              <ChevronRight size={14} />
            </button>
          </div>

          {/* Weekday headers */}
          <div className="grid grid-cols-7 gap-0.5 mb-1 text-center text-[10px] font-medium text-[var(--color-text-secondary)]">
            {['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'].map((d) => (
              <div key={d} className="py-0.5">
                {d}
              </div>
            ))}
          </div>

          {/* Day grid */}
          <div className="grid grid-cols-7 gap-0.5 text-center">
            {gridDays.map((day) => {
              const inMonth = isSameMonth(day, viewMonth)
              const isSelected = selectedDate ? isSameDay(day, selectedDate) : false
              const isToday = isSameDay(day, new Date())
              return (
                <button
                  key={day.toISOString()}
                  type="button"
                  onClick={() => selectDate(day)}
                  className={`h-7 rounded-lg text-[11.5px] tabular-nums flex items-center justify-center ${
                    isSelected
                      ? 'bg-[var(--color-primary)] text-white font-semibold'
                      : isToday
                      ? 'bg-[var(--color-primary-light)] text-[var(--color-primary)] font-semibold'
                      : inMonth
                      ? 'text-[var(--color-text-primary)] hover:bg-[var(--color-bg-hover)]'
                      : 'text-[var(--color-text-secondary)]/45 hover:bg-[var(--color-bg-hover)]'
                  }`}
                >
                  {format(day, 'd')}
                </button>
              )
            })}
          </div>
        </div>
      )}
    </div>
  )
}

interface GlassTimePickerProps {
  value: string
  onChange: (value: string) => void
  ariaLabel?: string
}

const CLOCK_HOURS = [12, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]
const CLOCK_MINUTES = [0, 5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55]

function parseTimeParts(val: string): { h24: number; min: number } {
  const match = /^(\d{1,2}):(\d{2})$/.exec(val.trim())
  if (!match) return { h24: 9, min: 0 }
  const h = Math.min(23, Math.max(0, Number(match[1])))
  const m = Math.min(59, Math.max(0, Number(match[2])))
  return { h24: h, min: m }
}

function formatHHMM(h24: number, min: number): string {
  return `${String(h24).padStart(2, '0')}:${String(min).padStart(2, '0')}`
}

/**
 * Opaque theme-matched time picker with an interactive analog clock face
 * plus direct HH:mm text input.
 */
export function GlassTimePicker({ value, onChange, ariaLabel }: GlassTimePickerProps) {
  const [open, setOpen] = useState(false)
  const [dialMode, setDialMode] = useState<'hour' | 'minute'>('hour')
  const [draftText, setDraftText] = useState(value)
  const containerRef = useRef<HTMLDivElement>(null)

  const { h24, min } = parseTimeParts(value || '09:00')
  const isPM = h24 >= 12
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12

  useEffect(() => {
    setDraftText(value)
  }, [value])

  useEffect(() => {
    if (!open) return
    const onPointerDown = (e: PointerEvent) => {
      if (!containerRef.current?.contains(e.target as Node)) setOpen(false)
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false)
    }
    window.addEventListener('pointerdown', onPointerDown)
    window.addEventListener('keydown', onKeyDown)
    return () => {
      window.removeEventListener('pointerdown', onPointerDown)
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [open])

  const commitTextInput = () => {
    const clean = draftText.trim()
    if (!clean) {
      onChange('')
      return
    }
    const digitsOnly = clean.replace(/\D/g, '')
    if (/^\d{1,2}:\d{2}$/.test(clean)) {
      const parsed = parseTimeParts(clean)
      const formatted = formatHHMM(parsed.h24, parsed.min)
      setDraftText(formatted)
      onChange(formatted)
    } else if (digitsOnly.length === 4) {
      const h = Math.min(23, Number(digitsOnly.slice(0, 2)))
      const m = Math.min(59, Number(digitsOnly.slice(2, 4)))
      const formatted = formatHHMM(h, m)
      setDraftText(formatted)
      onChange(formatted)
    } else {
      setDraftText(value)
    }
  }

  const selectHour12 = (hr12: number) => {
    const nextH24 = isPM ? (hr12 === 12 ? 12 : hr12 + 12) : hr12 === 12 ? 0 : hr12
    onChange(formatHHMM(nextH24, min))
    setDialMode('minute')
  }

  const selectMinute = (nextMin: number) => {
    onChange(formatHHMM(h24, nextMin))
  }

  const togglePeriod = (nextPM: boolean) => {
    if (nextPM === isPM) return
    const nextH24 = nextPM ? (h24 + 12) % 24 : (h24 + 12) % 24
    onChange(formatHHMM(nextH24, min))
  }

  const angleDeg = dialMode === 'hour' ? (h12 % 12) * 30 : min * 6
  const angleRad = ((angleDeg - 90) * Math.PI) / 180
  const handRadius = 62
  const handX = 90 + Math.cos(angleRad) * handRadius
  const handY = 90 + Math.sin(angleRad) * handRadius

  return (
    <div ref={containerRef} className="relative inline-flex items-center gap-1.5">
      <button
        type="button"
        aria-label={ariaLabel ?? 'Select time'}
        onClick={() => {
          setDialMode('hour')
          setOpen((prev) => !prev)
        }}
        className="icon-touch flex items-center gap-2 px-3 py-1.5 rounded-xl border border-[var(--color-border)] bg-[var(--color-bg-input)] hover:bg-[var(--color-bg-hover)] text-[12.5px] font-medium text-[var(--color-text-primary)] tabular-nums"
      >
        <span>{value || '--:--'}</span>
        <Clock size={13} className="text-[var(--color-text-secondary)] shrink-0" />
      </button>

      {value && (
        <button
          type="button"
          aria-label="Clear time"
          onClick={() => onChange('')}
          className="text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]"
        >
          <X size={13} />
        </button>
      )}

      {open && (
        <div className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-bg-popover)] shadow-2xl absolute right-0 top-full mt-1.5 w-[232px] p-3 z-50">
          {/* Direct HH:mm input + AM/PM toggle */}
          <div className="flex items-center justify-between gap-2 mb-2.5">
            <input
              type="text"
              value={draftText}
              onChange={(e) => setDraftText(e.target.value)}
              onBlur={commitTextInput}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  commitTextInput()
                  setOpen(false)
                }
              }}
              placeholder="HH:mm"
              aria-label="Type time in HH:mm"
              className="w-20 px-2.5 py-1 rounded-xl border border-[var(--color-border)] bg-[var(--color-bg-input)] text-[13px] font-semibold text-center tabular-nums text-[var(--color-text-primary)] outline-none focus:border-[var(--color-primary)]"
            />

            <div className="flex items-center rounded-xl bg-[var(--color-bg-input)] border border-[var(--color-border)] p-0.5 text-[11px] font-semibold">
              <button
                type="button"
                onClick={() => togglePeriod(false)}
                className={`px-2 py-0.5 rounded-lg ${
                  !isPM
                    ? 'bg-[var(--color-primary)] text-white'
                    : 'text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]'
                }`}
              >
                AM
              </button>
              <button
                type="button"
                onClick={() => togglePeriod(true)}
                className={`px-2 py-0.5 rounded-lg ${
                  isPM
                    ? 'bg-[var(--color-primary)] text-white'
                    : 'text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]'
                }`}
              >
                PM
              </button>
            </div>
          </div>

          {/* Hour / Minute mode tabs */}
          <div className="grid grid-cols-2 gap-1 mb-2 text-[11px] font-medium">
            <button
              type="button"
              onClick={() => setDialMode('hour')}
              className={`py-1 rounded-lg ${
                dialMode === 'hour'
                  ? 'bg-[var(--color-primary-light)] text-[var(--color-primary)]'
                  : 'bg-[var(--color-bg-input)] text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]'
              }`}
            >
              Hour ({String(h12).padStart(2, '0')})
            </button>
            <button
              type="button"
              onClick={() => setDialMode('minute')}
              className={`py-1 rounded-lg ${
                dialMode === 'minute'
                  ? 'bg-[var(--color-primary-light)] text-[var(--color-primary)]'
                  : 'bg-[var(--color-bg-input)] text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]'
              }`}
            >
              Min (:{String(min).padStart(2, '0')})
            </button>
          </div>

          {/* Interactive analog clock face */}
          <div className="relative w-[180px] h-[180px] mx-auto rounded-full bg-[var(--color-bg-input)] border border-[var(--color-border)] select-none">
            <svg
              width="180"
              height="180"
              viewBox="0 0 180 180"
              className="absolute inset-0 pointer-events-none"
            >
              <line
                x1="90"
                y1="90"
                x2={handX}
                y2={handY}
                stroke="var(--color-primary)"
                strokeWidth="2"
                strokeLinecap="round"
              />
              <circle cx="90" cy="90" r="3.5" fill="var(--color-primary)" />
              <circle cx={handX} cy={handY} r="13" fill="var(--color-primary-light)" />
            </svg>

            {(dialMode === 'hour' ? CLOCK_HOURS : CLOCK_MINUTES).map((num, idx) => {
              const rad = ((idx * 30 - 90) * Math.PI) / 180
              const x = 90 + Math.cos(rad) * 64
              const y = 90 + Math.sin(rad) * 64
              const active = dialMode === 'hour' ? h12 === num : min === num

              return (
                <button
                  key={num}
                  type="button"
                  onClick={() => (dialMode === 'hour' ? selectHour12(num) : selectMinute(num))}
                  style={{ left: `${x - 13}px`, top: `${y - 13}px` }}
                  className={`absolute w-[26px] h-[26px] rounded-full text-[11px] font-medium tabular-nums flex items-center justify-center transition-colors ${
                    active
                      ? 'bg-[var(--color-primary)] text-white font-semibold'
                      : 'text-[var(--color-text-primary)] hover:bg-[var(--color-bg-hover)]'
                  }`}
                >
                  {dialMode === 'minute' ? String(num).padStart(2, '0') : num}
                </button>
              )
            })}
          </div>

          <div className="flex items-center justify-between mt-2.5 pt-2 border-t border-[var(--color-border)]">
            <button
              type="button"
              onClick={() => {
                onChange(format(new Date(), 'HH:mm'))
                setOpen(false)
              }}
              className="px-2.5 py-1 rounded-lg text-[11px] font-medium text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] hover:bg-[var(--color-bg-hover)]"
            >
              Now
            </button>
            <button
              type="button"
              onClick={() => {
                commitTextInput()
                setOpen(false)
              }}
              className="px-3 py-1 rounded-lg text-[11px] font-semibold bg-[var(--color-primary)] text-white hover:bg-[var(--color-primary-hover)]"
            >
              Done
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
