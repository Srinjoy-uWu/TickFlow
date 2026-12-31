/**
 * Shared TypeScript types used across the main process and renderer.
 * Keep this file free of any runtime imports — types only.
 */

// ─────────────────────────────────────────────────────────────────────────────
// Priority
// ─────────────────────────────────────────────────────────────────────────────

export type Priority = 'none' | 'low' | 'medium' | 'high'

// ─────────────────────────────────────────────────────────────────────────────
// Tasks
// ─────────────────────────────────────────────────────────────────────────────

export interface Task {
  id: number
  title: string
  description: string | null
  listId: number | null
  parentTaskId: number | null
  priority: Priority
  dueDate: string | null       // ISO 8601 date string
  startDate: string | null     // ISO 8601 date string
  dueTime: string | null       // "HH:MM" 24-hour format
  durationMinutes: number | null
  completed: boolean
  completedAt: string | null   // ISO 8601 datetime string
  wontDo?: boolean
  recurrenceRule: string | null
  tags: string[]
  sortOrder: number
  kanbanColumn: string
  createdAt: string            // ISO 8601 datetime string
  updatedAt: string            // ISO 8601 datetime string
}

export interface CreateTaskInput {
  title: string
  description?: string
  listId?: number
  parentTaskId?: number
  priority?: Priority
  dueDate?: string
  startDate?: string
  dueTime?: string
  durationMinutes?: number
  recurrenceRule?: string
  tags?: string[]
}

export interface UpdateTaskInput extends Partial<CreateTaskInput> {
  id: number
  completed?: boolean
  wontDo?: boolean
  kanbanColumn?: string
}

// ─────────────────────────────────────────────────────────────────────────────
// Lists & Folders
// ─────────────────────────────────────────────────────────────────────────────

export type ViewType = 'list' | 'kanban' | 'timeline'

export interface TaskList {
  id: number
  name: string
  color: string
  icon: string
  folderId: number | null
  viewType: ViewType
  sortOrder: number
  isSmartList: boolean
  smartFilterJson: string | null
  taskCount?: number           // populated at query time
  createdAt: string
}

export interface Folder {
  id: number
  name: string
  sortOrder: number
  lists?: TaskList[]           // populated at query time
}

export interface CreateListInput {
  name: string
  color?: string
  icon?: string
  folderId?: number
  viewType?: ViewType
}

export interface CreateFolderInput {
  name: string
}

// ─────────────────────────────────────────────────────────────────────────────
// Smart List identifiers (not stored in DB — derived views)
// ─────────────────────────────────────────────────────────────────────────────

export type SmartListId =
  | 'inbox'
  | 'today'
  | 'tomorrow'
  | 'next7days'
  | 'all'
  | 'high-priority'
  | 'completed'

export type ActiveToolView = 'calendar' | 'habits' | 'pomodoro' | 'stats' | 'ai-planner' | 'settings' | null

export interface CustomFilterConfig {
  priority?: Priority | 'any'
  tag?: string
  listId?: number | null
  dateRange?: 'any' | 'today' | 'next7days' | 'overdue'
}

export interface TagSummary {
  name: string
  count: number
}

export interface HabitWithLogs extends Habit {
  todayCount: number
  logs: HabitLog[]
}

export interface ApiKeyStatus {
  openai: string | null
  claude: string | null
  gemini: string | null
}

export interface AIChatMessage {
  role: 'user' | 'assistant'
  content: string
}

// ─────────────────────────────────────────────────────────────────────────────
// Habits
// ─────────────────────────────────────────────────────────────────────────────

export type HabitFrequency = 'daily' | 'weekdays' | 'weekends' | 'custom'

export interface Habit {
  id: number
  name: string
  icon: string
  color: string
  frequency: HabitFrequency
  customDays: number[]         // 0 = Sunday … 6 = Saturday
  targetCount: number          // how many times per day
  reminderTime: string | null  // "HH:MM"
  createdAt: string
}

export interface HabitLog {
  id: number
  habitId: number
  logDate: string              // "YYYY-MM-DD"
  count: number
  loggedAt: string
}

export interface CreateHabitInput {
  name: string
  icon?: string
  color?: string
  frequency?: HabitFrequency
  customDays?: number[]
  targetCount?: number
  reminderTime?: string
}

// ─────────────────────────────────────────────────────────────────────────────
// Pomodoro
// ─────────────────────────────────────────────────────────────────────────────

export interface PomodoroSession {
  id: number
  taskId: number | null
  durationMinutes: number
  startedAt: string
  endedAt: string | null
  completed: boolean
}

// ─────────────────────────────────────────────────────────────────────────────
// Settings
// ─────────────────────────────────────────────────────────────────────────────

export type Theme = 'light' | 'dark' | 'system'
export type LLMProvider = 'openai' | 'claude' | 'gemini'

export interface AppSettings {
  theme: Theme
  accentColor: string
  language: string
  timezone: string
  weekStartsOn: 0 | 1          // 0 = Sunday, 1 = Monday
  defaultView: ViewType
  workHoursStart: string       // "HH:MM"
  workHoursEnd: string         // "HH:MM"
  pomodoroWorkMinutes: number
  pomodoroShortBreakMinutes: number
  pomodoroLongBreakMinutes: number
  pomodoroAutoStart: boolean
  defaultLLMProvider: LLMProvider
  minimizeToTray: boolean
  launchOnStartup: boolean
}

export interface UserPreferences {
  accentColor: string
  defaultSmartList: SmartListId
  defaultView: ViewType
  notificationsEnabled: boolean
  soundEnabled: boolean
  minimizeToTray: boolean
  launchOnStartup: boolean
}

export interface ExportResult {
  canceled: boolean
  filePath?: string
  count?: number
}

// ─────────────────────────────────────────────────────────────────────────────
// NLP Parser result
// ─────────────────────────────────────────────────────────────────────────────

export interface ParsedTaskInput {
  title: string
  dueDate: string | null
  dueTime: string | null
  priority: Priority
  tags: string[]
  listName: string | null
}
