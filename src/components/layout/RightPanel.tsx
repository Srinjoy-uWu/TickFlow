import { useState, useEffect } from 'react'
import { X } from 'lucide-react'
import { useUIStore } from '@stores/ui.store'
import { TaskDetail } from '@components/tasks/TaskDetail'

interface RightPanelProps {
  taskId: number | null
}

/**
 * Right detail panel — smooth open/close wipe transitions across all screen sizes.
 */
export function RightPanel({ taskId }: RightPanelProps) {
  const setSelectedTask = useUIStore((state) => state.setSelectedTask)
  const [displayedTaskId, setDisplayedTaskId] = useState<number | null>(taskId)
  const [isClosing, setIsClosing] = useState(false)

  useEffect(() => {
    if (taskId !== null) {
      setDisplayedTaskId(taskId)
      setIsClosing(false)
    } else if (displayedTaskId !== null) {
      setIsClosing(true)
      const timer = window.setTimeout(() => {
        setDisplayedTaskId(null)
        setIsClosing(false)
      }, 260)
      return () => window.clearTimeout(timer)
    }
    return undefined
  }, [taskId, displayedTaskId])

  const isOpen = displayedTaskId !== null

  return (
    <>
      {isOpen && (
        <div
          className={`fixed inset-0 z-20 bg-black/40 lg:hidden transition-opacity duration-300 ${
            isClosing ? 'opacity-0 pointer-events-none' : 'opacity-100'
          }`}
          onClick={() => setSelectedTask(null)}
        />
      )}
      <aside
        data-task-hover-card="true"
        className={`
          ${
            isOpen
              ? 'flex fixed inset-y-2.5 right-2.5 z-30 w-[min(380px,calc(100vw-20px))] lg:static lg:z-auto lg:w-[var(--detail-panel-width)]'
              : 'hidden xl:flex xl:w-[var(--detail-panel-width)]'
          }
          aurora-glass rounded-2xl
          flex-col shrink-0 overflow-hidden
          transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]
          ${isClosing ? 'opacity-0 translate-x-3 lg:opacity-100 lg:translate-x-0' : 'opacity-100 translate-x-0'}
        `}
      >
      {displayedTaskId === null ? (
        <div className="flex-1 flex flex-col animate-fade-scale">
          <EmptyDetailWatermark />
        </div>
      ) : (
        <div
          key={displayedTaskId}
          className={`flex flex-col flex-1 overflow-hidden transition-all duration-260 ease-[cubic-bezier(0.22,1,0.36,1)] ${
            isClosing ? 'opacity-0 translate-x-3' : 'animate-slide-in-right'
          }`}
        >
          <div className="flex items-center justify-between px-4 py-3 border-b border-[var(--color-border)] shrink-0">
            <span className="text-[13px] font-medium text-[var(--color-text-secondary)]">
              Task Detail
            </span>
            <button
              aria-label="Close detail panel"
              onClick={() => setSelectedTask(null)}
              className="icon-touch p-1 rounded text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]"
            >
              <X size={16} />
            </button>
          </div>

          <TaskDetail taskId={displayedTaskId} />
        </div>
      )}
      </aside>
    </>
  )
}

function EmptyDetailWatermark() {
  return (
    <div className="flex-1 flex flex-col items-center justify-center p-8 select-none pointer-events-none opacity-[0.07]">
      <svg
        width="180"
        height="180"
        viewBox="0 0 180 180"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="text-[var(--color-text-primary)]"
      >
        {/* Subtle notebook & checklist sketch */}
        <rect x="28" y="34" width="124" height="96" rx="10" stroke="currentColor" strokeWidth="3" />
        <line x1="90" y1="34" x2="90" y2="130" stroke="currentColor" strokeWidth="2.5" />
        <rect x="44" y="54" width="14" height="14" rx="3" stroke="currentColor" strokeWidth="2.5" />
        <path d="M47 61L50 64L55 58" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
        <line x1="65" y1="61" x2="80" y2="61" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
        <rect x="44" y="80" width="14" height="14" rx="3" stroke="currentColor" strokeWidth="2.5" />
        <line x1="65" y1="87" x2="80" y2="87" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
        <line x1="104" y1="58" x2="136" y2="58" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
        <line x1="104" y1="76" x2="132" y2="76" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
        <line x1="104" y1="94" x2="128" y2="94" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
      </svg>
      <p className="text-[12px] text-[var(--color-text-primary)] mt-2">
        Select a task to view details
      </p>
    </div>
  )
}
