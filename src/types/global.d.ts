import type {
  Task,
  CreateTaskInput,
  UpdateTaskInput,
  SmartListId,
  TaskList,
  Folder,
  CreateListInput,
  CreateFolderInput,
  ViewType,
  CustomFilterConfig,
  TagSummary,
  HabitWithLogs,
  CreateHabitInput,
  PomodoroSession,
  ApiKeyStatus,
  AIChatMessage,
  LLMProvider,
  UserPreferences,
  ExportResult,
} from './types'
import type { GeneratedSchedule, TimeBlock } from '../lib/aiSchemas'
import type { UpdateCheckResult } from '../lib/updateUtils'

/**
 * Extends the global Window interface with the TickFlow API bridge.
 * This is the shape of the object exposed by electron/preload/index.ts
 * via contextBridge.exposeInMainWorld('api', ...).
 */
declare global {
  interface Window {
    api: {
      window: {
        minimise: () => void
        maximise: () => void
        close: () => void
      }

      widgets: {
        openPomodoro: () => Promise<void>
        openTasks: () => Promise<void>
        closeCurrent: () => void
        setAlwaysOnTop: (pinned: boolean) => Promise<boolean>
        setOpacity: (opacity: number) => Promise<number>
        focusMain: () => void
        notifyTasksChanged: () => void
      }

      tasks: {
        getById: (taskId: number) => Promise<Task | null>
        search: (query: string) => Promise<Task[]>
        getSmartCounts: () => Promise<Record<string, number>>
        getAllTags: () => Promise<TagSummary[]>
        getByTag: (tag: string) => Promise<Task[]>
        getByCustomFilter: (filterJson: string) => Promise<Task[]>
        getScheduled: () => Promise<Task[]>
        getAllForStats: () => Promise<Task[]>
        getByList: (listId: number) => Promise<Task[]>
        getBySmartList: (smartListId: SmartListId) => Promise<Task[]>
        getSubtasks: (parentTaskId: number) => Promise<Task[]>
        create: (input: CreateTaskInput) => Promise<Task>
        update: (input: UpdateTaskInput) => Promise<Task>
        toggleComplete: (taskId: number) => Promise<Task>
        delete: (taskId: number) => Promise<{ success: boolean }>
        move: (taskId: number, targetListId: number | null) => Promise<{ success: boolean }>
        updateKanbanColumn: (taskId: number, column: string) => Promise<{ success: boolean }>
      }

      lists: {
        getAll: () => Promise<TaskList[]>
        getSmartLists: () => Promise<TaskList[]>
        createSmartList: (input: {
          name: string
          color?: string
          filter: CustomFilterConfig
        }) => Promise<TaskList>
        create: (input: CreateListInput) => Promise<TaskList>
        update: (input: {
          id: number
          name?: string
          color?: string
          folderId?: number | null
          viewType?: ViewType
        }) => Promise<TaskList>
        delete: (listId: number) => Promise<{ success: boolean }>
      }

      folders: {
        getAll: () => Promise<Folder[]>
        create: (input: CreateFolderInput) => Promise<Folder>
        delete: (folderId: number) => Promise<{ success: boolean }>
      }

      habits: {
        getAll: () => Promise<HabitWithLogs[]>
        create: (input: CreateHabitInput) => Promise<HabitWithLogs>
        toggleCheckIn: (habitId: number, dateStr?: string) => Promise<{ count: number }>
        delete: (habitId: number) => Promise<{ success: boolean }>
      }

      pomodoro: {
        startSession: (input: { taskId?: number | null; durationMinutes: number }) => Promise<PomodoroSession>
        completeSession: (sessionId: number) => Promise<PomodoroSession>
        getSessions: (days?: number) => Promise<PomodoroSession[]>
      }

      settings: {
        getApiKeyStatus: () => Promise<ApiKeyStatus>
        setApiKey: (
          provider: LLMProvider,
          apiKey: string
        ) => Promise<{ configured: boolean; masked?: string }>
        getPreferences: () => Promise<UserPreferences>
        setPreferences: (patch: Partial<UserPreferences>) => Promise<UserPreferences>
        getDbPath: () => Promise<string>
        exportData: (format: 'json' | 'csv') => Promise<ExportResult>
        checkForUpdates: () => Promise<UpdateCheckResult>
        openExternal: (url: string) => Promise<void>
      }

      ai: {
        generateSchedule: (input: {
          prompt: string
          provider: LLMProvider
          mode: 'daily' | 'weekly'
        }) => Promise<GeneratedSchedule>
        chat: (input: { messages: AIChatMessage[]; provider: LLMProvider }) => Promise<string>
        importSchedule: (input: {
          defaultDate: string
          blocks: TimeBlock[]
        }) => Promise<{ importedCount: number }>
      }

      on: (channel: string, callback: (...args: unknown[]) => void) => void
      off: (channel: string, callback: (...args: unknown[]) => void) => void
    }
  }
}

export {}
