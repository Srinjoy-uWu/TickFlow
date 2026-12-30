import React from 'react'
import ReactDOM from 'react-dom/client'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { getAccentPreset } from '@lib/exportUtils'
import { installTauriBridge } from '@lib/tauriApi'
import { useUIStore } from '@stores/ui.store'
import App from './App'
import { ErrorBoundary } from '@components/common/ErrorBoundary'
import { PomodoroMiniWidget } from '@components/widgets/PomodoroMiniWidget'
import { TasksDesktopWidget } from '@components/widgets/TasksDesktopWidget'
import './styles/global.css'

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      // Data in this app comes from local SQLite — no need for background refetching
      staleTime: Infinity,
      gcTime: 1000 * 60 * 5,
      refetchOnWindowFocus: false,
    },
  },
})

function applyStoredThemeForWidget() {
  try {
    const theme = localStorage.getItem('tickflow:theme') ?? 'dark'
    if (theme === 'dark') {
      document.documentElement.classList.add('dark')
    } else {
      document.documentElement.classList.remove('dark')
    }
    const accent = localStorage.getItem('tickflow:accent-color') ?? '#4772FA'
    const preset = getAccentPreset(accent)
    document.documentElement.style.setProperty('--color-primary', preset.hex)
    document.documentElement.style.setProperty('--color-primary-hover', preset.hoverHex)
    document.documentElement.style.setProperty('--color-primary-light', preset.lightRgba)
  } catch {
    document.documentElement.classList.add('dark')
  }
}

installTauriBridge()

// Suppress the default WebView2 browser context menu outside editable inputs
window.addEventListener('contextmenu', (e) => {
  const target = e.target as HTMLElement | null
  if (!target?.closest('[data-task-context-trigger="true"]')) {
    useUIStore.getState().setContextMenuTaskId(null)
  }
  const tag = target?.tagName
  if (tag === 'INPUT' || tag === 'TEXTAREA' || target?.isContentEditable) {
    return
  }
  e.preventDefault()
})

const hash = window.location.hash
const isPomodoroWidget = hash === '#/widget/pomodoro'
const isTasksWidget = hash === '#/widget/tasks'

if (isPomodoroWidget || isTasksWidget) {
  applyStoredThemeForWidget()
}

ReactDOM.createRoot(document.getElementById('root') as HTMLElement).render(
  <React.StrictMode>
    <ErrorBoundary>
      <QueryClientProvider client={queryClient}>
        {isPomodoroWidget ? (
          <PomodoroMiniWidget />
        ) : isTasksWidget ? (
          <TasksDesktopWidget />
        ) : (
          <App />
        )}
      </QueryClientProvider>
    </ErrorBoundary>
  </React.StrictMode>
)
