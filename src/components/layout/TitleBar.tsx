import { Minus, Square, X } from 'lucide-react'

/**
 * Minimal, frameless title bar that blends seamlessly into the app background.
 */
export function TitleBar() {
  return (
    <div
      className="
        drag-region flex items-center justify-between
        h-8 px-3 shrink-0
        bg-[var(--color-bg-rail)]
        border-b border-[var(--color-border)]
      "
    >
      <span className="no-drag text-[12px] font-medium text-[var(--color-text-secondary)] select-none">
        TickFlow
      </span>

      <div className="no-drag flex items-center gap-0.5">
        <TitleBarButton label="Minimise" onClick={() => window.api.window.minimise()}>
          <Minus size={12} />
        </TitleBarButton>

        <TitleBarButton label="Maximise / Restore" onClick={() => window.api.window.maximise()}>
          <Square size={10} />
        </TitleBarButton>

        <TitleBarButton label="Close" onClick={() => window.api.window.close()} isClose>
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
        hover:bg-[var(--color-bg-hover)] hover:text-[var(--color-text-primary)]
        ${isClose ? 'hover:!bg-red-500 hover:!text-white' : ''}
      `}
    >
      {children}
    </button>
  )
}
