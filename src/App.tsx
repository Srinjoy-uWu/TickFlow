import { useEffect, useRef, useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { Toaster, toast } from 'sonner'
import { GripHorizontal } from 'lucide-react'
import { useUIStore, type CardKey } from '@stores/ui.store'
import { usePomodoroStore } from '@stores/pomodoro.store'
import { getAccentPreset } from '@lib/exportUtils'
import { TitleBar } from '@components/layout/TitleBar'
import { IconRail } from '@components/layout/IconRail'
import { Sidebar } from '@components/layout/Sidebar'
import { MainPanel } from '@components/layout/MainPanel'
import { RightPanel } from '@components/layout/RightPanel'
import { QuickAddModal } from '@components/tasks/QuickAddModal'
import { SmartFilterModal } from '@components/tasks/SmartFilterModal'
import { SnowOverlay } from '@components/common/SnowOverlay'

/**
 * Root application component — TickTick-faithful 4-column desktop layout:
 *   IconRail (48px) | Sidebar (240px) | MainPanel (flex) | RightPanel (380px)
 */
export default function App() {
  const queryClient = useQueryClient()
  const theme = useUIStore((state) => state.theme)
  const accentColor = useUIStore((state) => state.accentColor)
  const selectedTaskId = useUIStore((state) => state.selectedTaskId)
  const cardOrder = useUIStore((state) => state.cardOrder)
  const setCardOrder = useUIStore((state) => state.setCardOrder)
  const completionPrompt = usePomodoroStore((state) => state.completionPrompt)
  const [draggedCard, setDraggedCard] = useState<CardKey | null>(null)
  const [dropTargetCard, setDropTargetCard] = useState<CardKey | null>(null)
  const dragStartRef = useRef<{ x: number; y: number; key: CardKey } | null>(null)
  const dragRafRef = useRef<number | null>(null)
  const cardRefs = useRef<Record<CardKey, HTMLDivElement | null>>({
    sidebar: null,
    main: null,
    detail: null,
  })
  const searchInputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (!completionPrompt?.visible) return
    const mins = completionPrompt.suggestedBreakMinutes
    toast('Focus session complete! Keep going or take a break?', {
      duration: 12000,
      action: {
        label: `Break (${mins}m)`,
        onClick: () => usePomodoroStore.getState().startBreakWithMinutes(mins),
      },
      cancel: {
        label: 'Focus +5m',
        onClick: () => void usePomodoroStore.getState().extendFocus(5),
      },
    })
  }, [completionPrompt])

  useEffect(() => {
    const root = document.documentElement
    if (theme === 'dark') {
      root.classList.add('dark')
    } else {
      root.classList.remove('dark')
    }
  }, [theme])

  useEffect(() => {
    const preset = getAccentPreset(accentColor)
    const root = document.documentElement
    root.style.setProperty('--color-primary', preset.hex)
    root.style.setProperty('--color-primary-hover', preset.hoverHex)
    root.style.setProperty('--color-primary-light', preset.lightRgba)
    root.style.setProperty('--color-due-today', preset.hex)
  }, [accentColor])

  useEffect(() => {
    window.api.settings
      .getPreferences()
      .then((prefs) => {
        const store = useUIStore.getState()
        if (prefs.accentColor) store.setAccentColor(prefs.accentColor)
        if (prefs.defaultSmartList) store.setDefaultSmartList(prefs.defaultSmartList)
        if (prefs.defaultView) store.setDefaultView(prefs.defaultView)
        store.setNotificationsEnabled(prefs.notificationsEnabled)
        store.setSoundEnabled(prefs.soundEnabled)
        store.setMinimizeToTray(prefs.minimizeToTray)
        store.setLaunchOnStartup(prefs.launchOnStartup)
      })
      .catch(() => {
        // Ignore if preferences are not yet initialized
      })
  }, [])

  useEffect(() => {
    const handleOpenQuickAdd = () => {
      useUIStore.getState().setQuickAddOpen(true)
    }
    const handleTasksUpdated = () => {
      queryClient.invalidateQueries({ queryKey: ['tasks'] })
      queryClient.invalidateQueries({ queryKey: ['lists'] })
    }

    window.api.on('open-quick-add', handleOpenQuickAdd)
    window.api.on('tasks-updated', handleTasksUpdated)

    return () => {
      window.api.off('open-quick-add', handleOpenQuickAdd)
      window.api.off('tasks-updated', handleTasksUpdated)
    }
  }, [queryClient])

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const mod = e.ctrlKey || e.metaKey

      if (mod && e.key === '/') {
        e.preventDefault()
        searchInputRef.current?.focus()
        return
      }

      if (mod && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        searchInputRef.current?.focus()
        return
      }

      if (mod && e.shiftKey && e.key.toLowerCase() === 'p') {
        e.preventDefault()
        useUIStore.getState().setActiveToolView('pomodoro')
        return
      }

      if (mod && e.key === ',') {
        e.preventDefault()
        useUIStore.getState().setActiveToolView('settings')
        return
      }

      if (mod && !e.shiftKey && !e.altKey) {
        const smartMap: Record<string, 'inbox' | 'today' | 'tomorrow' | 'next7days'> = {
          '1': 'inbox',
          '2': 'today',
          '3': 'tomorrow',
          '4': 'next7days',
        }
        const target = smartMap[e.key]
        if (target) {
          e.preventDefault()
          useUIStore.getState().setActiveSmartList(target)
          return
        }
      }

      if (e.key !== 'Escape') return
      const tag = (e.target as HTMLElement | null)?.tagName
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return
      const state = useUIStore.getState()
      if (state.selectedTaskId !== null && !state.isQuickAddOpen) {
        state.setSelectedTask(null)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])

  return (
    <div className="aurora-canvas relative flex flex-col h-full p-2.5 gap-2.5">
      <SnowOverlay />
      <TitleBar />

      <div className="flex flex-1 gap-2.5 overflow-hidden">
        <IconRail onFocusSearch={() => searchInputRef.current?.focus()} />
        {cardOrder.map((cardKey) => {
          const isDragging = draggedCard === cardKey
          const isDropTarget = dropTargetCard === cardKey && draggedCard !== cardKey
          const isMain = cardKey === 'main'
          const wrapperClass = isMain
            ? 'group/card relative flex flex-1 min-w-0'
            : 'group/card relative flex shrink-0'

          return (
            <div
              key={cardKey}
              ref={(el) => {
                cardRefs.current[cardKey] = el
              }}
              style={
                isDragging
                  ? {
                      transition: 'opacity 180ms ease',
                      willChange: 'transform',
                    }
                  : undefined
              }
              className={`${wrapperClass} rounded-2xl transition-[transform,opacity] duration-300 ease-[var(--ease-fluid)] ${
                isDragging
                  ? 'shadow-2xl ring-2 ring-[var(--color-primary)]/50 opacity-95 z-30'
                  : isDropTarget
                  ? 'ring-2 ring-[var(--color-primary)]/60 scale-[0.985]'
                  : ''
              }`}
            >
              <button
                type="button"
                title="Drag to swap panel position"
                aria-label={`Drag to swap ${cardKey} panel`}
                onPointerDown={(e) => {
                  e.stopPropagation()
                  e.currentTarget.setPointerCapture(e.pointerId)
                  dragStartRef.current = { x: e.clientX, y: e.clientY, key: cardKey }
                  setDraggedCard(cardKey)
                  setDropTargetCard(null)
                }}
                onPointerMove={(e) => {
                  const start = dragStartRef.current
                  if (!start || start.key !== cardKey) return
                  const dx = e.clientX - start.x
                  const dy = Math.max(-10, Math.min(10, e.clientY - start.y))
                  const clientX = e.clientX

                  if (dragRafRef.current !== null) {
                    window.cancelAnimationFrame(dragRafRef.current)
                  }
                  dragRafRef.current = window.requestAnimationFrame(() => {
                    dragRafRef.current = null
                    const draggedEl = cardRefs.current[cardKey]
                    if (draggedEl) {
                      draggedEl.style.transform = `translate3d(${dx}px, ${dy}px, 0) scale(1.015)`
                    }
                    let found: CardKey | null = null
                    for (const otherKey of cardOrder) {
                      if (otherKey === cardKey) continue
                      const el = cardRefs.current[otherKey]
                      if (!el) continue
                      const rect = el.getBoundingClientRect()
                      if (rect.width > 0 && clientX >= rect.left && clientX <= rect.right) {
                        found = otherKey
                        break
                      }
                    }
                    setDropTargetCard((prev) => (prev === found ? prev : found))
                  })
                }}
                onPointerUp={(e) => {
                  if (e.currentTarget.hasPointerCapture(e.pointerId)) {
                    e.currentTarget.releasePointerCapture(e.pointerId)
                  }
                  if (dragRafRef.current !== null) {
                    window.cancelAnimationFrame(dragRafRef.current)
                    dragRafRef.current = null
                  }
                  const draggedEl = cardRefs.current[cardKey]
                  if (draggedEl) draggedEl.style.transform = ''
                  if (dropTargetCard && dropTargetCard !== cardKey) {
                    const next = [...cardOrder]
                    const fromIdx = next.indexOf(cardKey)
                    const toIdx = next.indexOf(dropTargetCard)
                    if (fromIdx !== -1 && toIdx !== -1) {
                      const swapped = next[fromIdx]
                      next[fromIdx] = next[toIdx]
                      next[toIdx] = swapped
                      setCardOrder(next)
                    }
                  }
                  dragStartRef.current = null
                  setDraggedCard(null)
                  setDropTargetCard(null)
                }}
                onPointerCancel={() => {
                  if (dragRafRef.current !== null) {
                    window.cancelAnimationFrame(dragRafRef.current)
                    dragRafRef.current = null
                  }
                  const draggedEl = cardRefs.current[cardKey]
                  if (draggedEl) draggedEl.style.transform = ''
                  dragStartRef.current = null
                  setDraggedCard(null)
                  setDropTargetCard(null)
                }}
                className="hidden md:flex items-center justify-center absolute top-1 left-1/2 -translate-x-1/2 z-20 w-9 h-3.5 rounded-full bg-[var(--color-bg-hover)]/90 text-[var(--color-text-secondary)] opacity-35 group-hover/card:opacity-100 cursor-grab active:cursor-grabbing transition-opacity duration-200 touch-none"
              >
                <GripHorizontal size={11} />
              </button>
              {cardKey === 'sidebar' ? (
                <Sidebar searchInputRef={searchInputRef} />
              ) : cardKey === 'main' ? (
                <MainPanel />
              ) : (
                <RightPanel taskId={selectedTaskId} />
              )}
            </div>
          )
        })}
      </div>

      <QuickAddModal />
      <SmartFilterModal />
      <Toaster
        position="bottom-right"
        theme={theme}
        offset={{ bottom: 22, right: 22 }}
        toastOptions={{
          className:
            'aurora-glass !rounded-2xl !bg-[var(--color-bg-surface)] !text-[var(--color-text-primary)] !border !border-[var(--color-border)] !backdrop-blur-2xl !shadow-xl',
          style: {
            width: 'min(356px, calc(100vw - 44px))',
          },
        }}
      />
    </div>
  )
}
