import { Minus, Square, X } from 'lucide-react'

/**
 * Frameless Aurora Glass title bar with native Tauri drag region.
 */
export function TitleBar() {
  return (
    <div
      data-tauri-drag-region
      className="
        drag-region aurora-glass rounded-2xl
        flex items-center justify-between
        h-9 px-3 shrink-0
      "
    >
      <div data-tauri-drag-region className="flex items-center gap-2 select-none">
        <span className="w-4 h-4 rounded bg-[var(--color-primary)] text-white flex items-center justify-center text-[10px] font-bold">
          T
        </span>
        <span className="text-[12px] font-medium text-[var(--color-text-primary)]">
          TickFlow
        </span>
      </div>

      <div className="no-drag flex items-center gap-1">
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
      type="button"
      aria-label={label}
      onMouseDown={(e) => e.stopPropagation()}
      onClick={(e) => {
        e.stopPropagation()
        onClick()
      }}
      className={`
        flex items-center justify-center
        w-7 h-6 rounded-lg
        text-[var(--color-text-secondary)]
        transition-colors duration-150
        hover:bg-[var(--color-bg-hover)] hover:text-[var(--color-text-primary)]
        ${isClose ? 'hover:!bg-rose-500/80 hover:!text-white' : ''}
      `}
    >
      {children}
    </button>
  )
}
