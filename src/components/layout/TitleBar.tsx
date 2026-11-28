import { Minus, Square, X } from 'lucide-react'

/**
 * Custom title bar with window controls.
 * The drag region lets users move the frameless window by clicking and dragging.
 * Buttons sit outside the drag region so they remain clickable.
 */
export function TitleBar() {
  return (
    <div
      className="
        drag-region flex items-center justify-between
        h-10 px-4 shrink-0
        bg-[var(--color-bg-sidebar)]
        border-b border-[var(--color-border)]
      "
    >
      {/* App name */}
      <span className="no-drag text-[13px] font-semibold text-[var(--color-text-primary)] select-none">
        TickFlow
      </span>

      {/* Window control buttons */}
      <div className="no-drag flex items-center gap-1">
        <TitleBarButton
          label="Minimise"
          onClick={() => window.api.window.minimise()}
        >
          <Minus size={12} />
        </TitleBarButton>

        <TitleBarButton
          label="Maximise / Restore"
          onClick={() => window.api.window.maximise()}
        >
          <Square size={11} />
        </TitleBarButton>

        <TitleBarButton
          label="Close"
          onClick={() => window.api.window.close()}
          isClose
        >
          <X size={12} />
        </TitleBarButton>
      </div>
    </div>
  )
}

interface TitleBarButtonProps {
  label: string
  onClick: () => void
  isClose?: boolean
  children: React.ReactNode
}

function TitleBarButton({ label, onClick, isClose, children }: TitleBarButtonProps) {
  return (
    <button
      aria-label={label}
      onClick={onClick}
      className={`
        flex items-center justify-center
        w-8 h-6 rounded
        text-[var(--color-text-secondary)]
        transition-colors duration-150
        hover:bg-[var(--color-bg-hover)]
        ${isClose ? 'hover:!bg-red-500 hover:!text-white' : ''}
      `}
    >
      {children}
    </button>
  )
}
