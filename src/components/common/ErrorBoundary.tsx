import React from 'react'
import { AlertTriangle, RotateCw } from 'lucide-react'

interface ErrorBoundaryState {
  hasError: boolean
  message: string
}

/**
 * Production React ErrorBoundary to prevent blank screens on unexpected runtime errors.
 */
export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props)
    this.state = { hasError: false, message: '' }
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error?.message || 'An unexpected error occurred.',
    }
  }

  render() {
    if (!this.state.hasError) {
      return this.props.children
    }

    return (
      <div className="flex flex-col items-center justify-center h-full p-6 text-center bg-[var(--color-bg-app)] text-[var(--color-text-primary)]">
        <div className="w-11 h-11 rounded-2xl bg-[var(--color-priority-high)]/15 text-[var(--color-priority-high)] flex items-center justify-center mb-3">
          <AlertTriangle size={20} />
        </div>
        <h2 className="text-[15px] font-semibold">Something went wrong</h2>
        <p className="text-[12.5px] text-[var(--color-text-secondary)] mt-1 max-w-sm break-words">
          {this.state.message}
        </p>
        <button
          type="button"
          onClick={() => window.location.reload()}
          className="mt-4 inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-[12.5px] font-medium bg-[var(--color-primary)] text-white hover:bg-[var(--color-primary-hover)] transition-colors"
        >
          <RotateCw size={13} />
          Reload TickFlow
        </button>
      </div>
    )
  }
}
