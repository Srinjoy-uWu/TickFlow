import { contextBridge, ipcRenderer } from 'electron'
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
} from '../../src/types'
import type { GeneratedSchedule, TimeBlock } from '../../src/lib/aiSchemas'
import type { UpdateCheckResult } from '../../src/lib/updateUtils'

/**
 * The context bridge is the ONLY communication channel between the renderer
 * (React) and the main process (Electron/Node.js).
 *
 * Everything exposed here becomes available as `window.api` in the renderer.
 * Only expose what the renderer actually needs — keep the surface area small.
 */
contextBridge.exposeInMainWorld('api', {
  // ── Window controls ────────────────────────────────────────────────────────
  window: {
    minimise: () => ipcRenderer.send('window:minimise'),
    maximise: () => ipcRenderer.send('window:maximise'),
    close: () => ipcRenderer.send('window:close'),
  },

  // ── Floating Desktop Widgets ───────────────────────────────────────────────
  widgets: {
    openPomodoro: (): Promise<void> => ipcRenderer.invoke('widget:openPomodoro'),
    openTasks: (): Promise<void> => ipcRenderer.invoke('widget:openTasks'),
    closeCurrent: () => ipcRenderer.send('widget:closeCurrent'),
    setAlwaysOnTop: (pinned: boolean): Promise<boolean> =>
      ipcRenderer.invoke('widget:setAlwaysOnTop', pinned),
    setOpacity: (opacity: number): Promise<number> =>
      ipcRenderer.invoke('widget:setOpacity', opacity),
    focusMain: () => ipcRenderer.send('widget:focusMain'),
    notifyTasksChanged: () => ipcRenderer.send('tasks:changed'),
  },

  // ── Tasks ──────────────────────────────────────────────────────────────────
  tasks: {
    getById: (taskId: number): Promise<Task | null> =>
      ipcRenderer.invoke('tasks:getById', taskId),

    search: (query: string): Promise<Task[]> =>
      ipcRenderer.invoke('tasks:search', query),

    getSmartCounts: (): Promise<Record<string, number>> =>
      ipcRenderer.invoke('tasks:getSmartCounts'),

    getAllTags: (): Promise<TagSummary[]> =>
      ipcRenderer.invoke('tasks:getAllTags'),

    getByTag: (tag: string): Promise<Task[]> =>
      ipcRenderer.invoke('tasks:getByTag', tag),

    getByCustomFilter: (filterJson: string): Promise<Task[]> =>
      ipcRenderer.invoke('tasks:getByCustomFilter', filterJson),

    getScheduled: (): Promise<Task[]> =>
      ipcRenderer.invoke('tasks:getScheduled'),

    getAllForStats: (): Promise<Task[]> =>
      ipcRenderer.invoke('tasks:getAllForStats'),

    getByList: (listId: number): Promise<Task[]> =>
      ipcRenderer.invoke('tasks:getByList', listId),

    getBySmartList: (smartListId: SmartListId): Promise<Task[]> =>
      ipcRenderer.invoke('tasks:getBySmartList', smartListId),

    getSubtasks: (parentTaskId: number): Promise<Task[]> =>
      ipcRenderer.invoke('tasks:getSubtasks', parentTaskId),

    create: (input: CreateTaskInput): Promise<Task> =>
      ipcRenderer.invoke('tasks:create', input),

    update: (input: UpdateTaskInput): Promise<Task> =>
      ipcRenderer.invoke('tasks:update', input),

    toggleComplete: (taskId: number): Promise<Task> =>
      ipcRenderer.invoke('tasks:toggleComplete', taskId),

    delete: (taskId: number): Promise<{ success: boolean }> =>
      ipcRenderer.invoke('tasks:delete', taskId),

    move: (taskId: number, targetListId: number | null): Promise<{ success: boolean }> =>
      ipcRenderer.invoke('tasks:move', taskId, targetListId),

    updateKanbanColumn: (taskId: number, column: string): Promise<{ success: boolean }> =>
      ipcRenderer.invoke('tasks:updateKanbanColumn', taskId, column),
  },

  // ── Lists & Folders ────────────────────────────────────────────────────────
  lists: {
    getAll: (): Promise<TaskList[]> =>
      ipcRenderer.invoke('lists:getAll'),

    getSmartLists: (): Promise<TaskList[]> =>
      ipcRenderer.invoke('lists:getSmartLists'),

    createSmartList: (input: {
      name: string
      color?: string
      filter: CustomFilterConfig
    }): Promise<TaskList> =>
      ipcRenderer.invoke('lists:createSmartList', input),

    create: (input: CreateListInput): Promise<TaskList> =>
      ipcRenderer.invoke('lists:create', input),

    update: (input: {
      id: number
      name?: string
      color?: string
      folderId?: number | null
      viewType?: ViewType
    }): Promise<TaskList> =>
      ipcRenderer.invoke('lists:update', input),

    delete: (listId: number): Promise<{ success: boolean }> =>
      ipcRenderer.invoke('lists:delete', listId),
  },

  folders: {
    getAll: (): Promise<Folder[]> =>
      ipcRenderer.invoke('folders:getAll'),

    create: (input: CreateFolderInput): Promise<Folder> =>
      ipcRenderer.invoke('folders:create', input),

    delete: (folderId: number): Promise<{ success: boolean }> =>
      ipcRenderer.invoke('folders:delete', folderId),
  },

  // ── Habits ─────────────────────────────────────────────────────────────────
  habits: {
    getAll: (): Promise<HabitWithLogs[]> =>
      ipcRenderer.invoke('habits:getAll'),

    create: (input: CreateHabitInput): Promise<HabitWithLogs> =>
      ipcRenderer.invoke('habits:create', input),

    toggleCheckIn: (habitId: number, dateStr?: string): Promise<{ count: number }> =>
      ipcRenderer.invoke('habits:toggleCheckIn', habitId, dateStr),

    delete: (habitId: number): Promise<{ success: boolean }> =>
      ipcRenderer.invoke('habits:delete', habitId),
  },

  // ── Pomodoro ───────────────────────────────────────────────────────────────
  pomodoro: {
    startSession: (input: { taskId?: number | null; durationMinutes: number }): Promise<PomodoroSession> =>
      ipcRenderer.invoke('pomodoro:startSession', input),

    completeSession: (sessionId: number): Promise<PomodoroSession> =>
      ipcRenderer.invoke('pomodoro:completeSession', sessionId),

    getSessions: (days?: number): Promise<PomodoroSession[]> =>
      ipcRenderer.invoke('pomodoro:getSessions', days),
  },

  // ── Settings, Preferences & Backup ─────────────────────────────────────────
  settings: {
    getApiKeyStatus: (): Promise<ApiKeyStatus> =>
      ipcRenderer.invoke('settings:getApiKeyStatus'),

    setApiKey: (
      provider: LLMProvider,
      apiKey: string
    ): Promise<{ configured: boolean; masked?: string }> =>
      ipcRenderer.invoke('settings:setApiKey', provider, apiKey),

    getPreferences: (): Promise<UserPreferences> =>
      ipcRenderer.invoke('settings:getPreferences'),

    setPreferences: (patch: Partial<UserPreferences>): Promise<UserPreferences> =>
      ipcRenderer.invoke('settings:setPreferences', patch),

    getDbPath: (): Promise<string> =>
      ipcRenderer.invoke('settings:getDbPath'),

    exportData: (format: 'json' | 'csv'): Promise<ExportResult> =>
      ipcRenderer.invoke('settings:exportData', format),

    checkForUpdates: (): Promise<UpdateCheckResult> =>
      ipcRenderer.invoke('settings:checkForUpdates'),

    openExternal: (url: string): Promise<void> =>
      ipcRenderer.invoke('settings:openExternal', url),
  },

  // ── AI Planner ─────────────────────────────────────────────────────────────
  ai: {
    generateSchedule: (input: {
      prompt: string
      provider: LLMProvider
      mode: 'daily' | 'weekly'
    }): Promise<GeneratedSchedule> =>
      ipcRenderer.invoke('ai:generateSchedule', input),

    chat: (input: { messages: AIChatMessage[]; provider: LLMProvider }): Promise<string> =>
      ipcRenderer.invoke('ai:chat', input),

    importSchedule: (input: {
      defaultDate: string
      blocks: TimeBlock[]
    }): Promise<{ importedCount: number }> =>
      ipcRenderer.invoke('ai:importSchedule', input),
  },

  // ── Events from main → renderer ────────────────────────────────────────────
  on: (channel: string, callback: (...args: unknown[]) => void) => {
    const allowedChannels = ['open-quick-add', 'tasks-updated']
    if (allowedChannels.includes(channel)) {
      ipcRenderer.on(channel, (_event, ...args) => callback(...args))
    }
  },

  off: (channel: string, callback: (...args: unknown[]) => void) => {
    ipcRenderer.removeListener(channel, callback)
  },
})
