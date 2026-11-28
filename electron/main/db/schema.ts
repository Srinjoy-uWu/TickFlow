import { sqliteTable, text, integer, real } from 'drizzle-orm/sqlite-core'

/**
 * Database schema for TickFlow.
 *
 * Rules:
 * - All datetime values are stored as ISO 8601 strings (UTC).
 * - Boolean values are stored as integers: 0 = false, 1 = true.
 * - JSON arrays/objects are stored as TEXT (serialised JSON strings).
 * - Every table has a createdAt column for auditing purposes.
 */

// ─────────────────────────────────────────────────────────────────────────────
// Folders — group multiple lists together
// ─────────────────────────────────────────────────────────────────────────────

export const folders = sqliteTable('folders', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  name: text('name').notNull(),
  sortOrder: integer('sort_order').notNull().default(0),
  createdAt: text('created_at').notNull(),
})

// ─────────────────────────────────────────────────────────────────────────────
// Lists — a named collection of tasks
// ─────────────────────────────────────────────────────────────────────────────

export const lists = sqliteTable('lists', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  name: text('name').notNull(),
  color: text('color').notNull().default('#4772FA'),
  icon: text('icon').notNull().default('list'),
  folderId: integer('folder_id').references(() => folders.id, { onDelete: 'set null' }),
  viewType: text('view_type', { enum: ['list', 'kanban', 'timeline'] })
    .notNull()
    .default('list'),
  sortOrder: integer('sort_order').notNull().default(0),
  isSmartList: integer('is_smart_list', { mode: 'boolean' }).notNull().default(false),
  smartFilterJson: text('smart_filter_json'),
  createdAt: text('created_at').notNull(),
})

// ─────────────────────────────────────────────────────────────────────────────
// Tasks — the core entity
// ─────────────────────────────────────────────────────────────────────────────

export const tasks = sqliteTable('tasks', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  title: text('title').notNull(),
  description: text('description'),

  // Organisation
  listId: integer('list_id').references(() => lists.id, { onDelete: 'set null' }),
  parentTaskId: integer('parent_task_id'),  // self-reference handled at query level

  // Priority: 'none' | 'low' | 'medium' | 'high'
  priority: text('priority', { enum: ['none', 'low', 'medium', 'high'] })
    .notNull()
    .default('none'),

  // Scheduling
  dueDate: text('due_date'),           // "YYYY-MM-DD"
  startDate: text('start_date'),       // "YYYY-MM-DD"
  dueTime: text('due_time'),           // "HH:MM"
  durationMinutes: integer('duration_minutes'),

  // State
  completed: integer('completed', { mode: 'boolean' }).notNull().default(false),
  completedAt: text('completed_at'),

  // Recurrence (iCal RRULE string, e.g. "FREQ=WEEKLY;BYDAY=MO,WE,FR")
  recurrenceRule: text('recurrence_rule'),

  // Tags stored as a JSON array: ["work", "urgent"]
  tagsJson: text('tags_json').notNull().default('[]'),

  // Kanban column name when in kanban view
  kanbanColumn: text('kanban_column').notNull().default('todo'),

  // Display order within its list
  sortOrder: integer('sort_order').notNull().default(0),

  createdAt: text('created_at').notNull(),
  updatedAt: text('updated_at').notNull(),
})

// ─────────────────────────────────────────────────────────────────────────────
// Reminders — a task can have multiple reminder triggers
// ─────────────────────────────────────────────────────────────────────────────

export const reminders = sqliteTable('reminders', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  taskId: integer('task_id')
    .notNull()
    .references(() => tasks.id, { onDelete: 'cascade' }),
  // Minutes before due date/time to trigger the reminder
  minutesBefore: integer('minutes_before').notNull(),
  createdAt: text('created_at').notNull(),
})

// ─────────────────────────────────────────────────────────────────────────────
// Habits — recurring personal goals to track
// ─────────────────────────────────────────────────────────────────────────────

export const habits = sqliteTable('habits', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  name: text('name').notNull(),
  icon: text('icon').notNull().default('star'),
  color: text('color').notNull().default('#4772FA'),

  // 'daily' | 'weekdays' | 'weekends' | 'custom'
  frequency: text('frequency', { enum: ['daily', 'weekdays', 'weekends', 'custom'] })
    .notNull()
    .default('daily'),

  // JSON array of day numbers for 'custom' frequency: [1, 3, 5] = Mon, Wed, Fri
  customDaysJson: text('custom_days_json').notNull().default('[]'),

  // Target check-ins per active day (usually 1)
  targetCount: integer('target_count').notNull().default(1),

  reminderTime: text('reminder_time'),  // "HH:MM" or null
  createdAt: text('created_at').notNull(),
})

// ─────────────────────────────────────────────────────────────────────────────
// Habit logs — record of each check-in
// ─────────────────────────────────────────────────────────────────────────────

export const habitLogs = sqliteTable('habit_logs', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  habitId: integer('habit_id')
    .notNull()
    .references(() => habits.id, { onDelete: 'cascade' }),
  logDate: text('log_date').notNull(),  // "YYYY-MM-DD"
  count: integer('count').notNull().default(1),
  loggedAt: text('logged_at').notNull(),
})

// ─────────────────────────────────────────────────────────────────────────────
// Pomodoro sessions — focus timer records
// ─────────────────────────────────────────────────────────────────────────────

export const pomodoroSessions = sqliteTable('pomodoro_sessions', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  taskId: integer('task_id').references(() => tasks.id, { onDelete: 'set null' }),
  durationMinutes: integer('duration_minutes').notNull(),
  startedAt: text('started_at').notNull(),
  endedAt: text('ended_at'),
  completed: integer('completed', { mode: 'boolean' }).notNull().default(false),
})

// ─────────────────────────────────────────────────────────────────────────────
// Settings — key-value store for all app settings
// ─────────────────────────────────────────────────────────────────────────────

export const settings = sqliteTable('settings', {
  key: text('key').primaryKey(),
  value: text('value').notNull(),
  updatedAt: text('updated_at').notNull(),
})
