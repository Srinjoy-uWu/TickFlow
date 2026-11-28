import Database from 'better-sqlite3'
import { drizzle } from 'drizzle-orm/better-sqlite3'
import { app } from 'electron'
import { join } from 'path'
import * as schema from './schema'

/**
 * Opens (or creates) the SQLite database in the user's app data directory.
 * The database file location:
 *   Windows: C:\Users\<user>\AppData\Roaming\TickFlow\tickflow.db
 */
function openDatabase() {
  const dataDir = app.getPath('userData')
  const dbPath = join(dataDir, 'tickflow.db')

  const sqlite = new Database(dbPath)

  // Enable WAL mode for significantly better concurrent read performance
  sqlite.pragma('journal_mode = WAL')

  // Enforce foreign key constraints
  sqlite.pragma('foreign_keys = ON')

  return sqlite
}

/**
 * Runs all table creation statements.
 * Uses "CREATE TABLE IF NOT EXISTS" so it is safe to call on every startup.
 */
function runMigrations(sqlite: Database.Database) {
  sqlite.exec(`
    CREATE TABLE IF NOT EXISTS folders (
      id          INTEGER PRIMARY KEY AUTOINCREMENT,
      name        TEXT    NOT NULL,
      sort_order  INTEGER NOT NULL DEFAULT 0,
      created_at  TEXT    NOT NULL
    );

    CREATE TABLE IF NOT EXISTS lists (
      id               INTEGER PRIMARY KEY AUTOINCREMENT,
      name             TEXT    NOT NULL,
      color            TEXT    NOT NULL DEFAULT '#4772FA',
      icon             TEXT    NOT NULL DEFAULT 'list',
      folder_id        INTEGER REFERENCES folders(id) ON DELETE SET NULL,
      view_type        TEXT    NOT NULL DEFAULT 'list'
                               CHECK(view_type IN ('list', 'kanban', 'timeline')),
      sort_order       INTEGER NOT NULL DEFAULT 0,
      is_smart_list    INTEGER NOT NULL DEFAULT 0,
      smart_filter_json TEXT,
      created_at       TEXT    NOT NULL
    );

    CREATE TABLE IF NOT EXISTS tasks (
      id               INTEGER PRIMARY KEY AUTOINCREMENT,
      title            TEXT    NOT NULL,
      description      TEXT,
      list_id          INTEGER REFERENCES lists(id) ON DELETE SET NULL,
      parent_task_id   INTEGER,
      priority         TEXT    NOT NULL DEFAULT 'none'
                               CHECK(priority IN ('none', 'low', 'medium', 'high')),
      due_date         TEXT,
      start_date       TEXT,
      due_time         TEXT,
      duration_minutes INTEGER,
      completed        INTEGER NOT NULL DEFAULT 0,
      completed_at     TEXT,
      recurrence_rule  TEXT,
      tags_json        TEXT    NOT NULL DEFAULT '[]',
      kanban_column    TEXT    NOT NULL DEFAULT 'todo',
      sort_order       INTEGER NOT NULL DEFAULT 0,
      created_at       TEXT    NOT NULL,
      updated_at       TEXT    NOT NULL
    );

    CREATE TABLE IF NOT EXISTS reminders (
      id              INTEGER PRIMARY KEY AUTOINCREMENT,
      task_id         INTEGER NOT NULL REFERENCES tasks(id) ON DELETE CASCADE,
      minutes_before  INTEGER NOT NULL,
      created_at      TEXT    NOT NULL
    );

    CREATE TABLE IF NOT EXISTS habits (
      id               INTEGER PRIMARY KEY AUTOINCREMENT,
      name             TEXT    NOT NULL,
      icon             TEXT    NOT NULL DEFAULT 'star',
      color            TEXT    NOT NULL DEFAULT '#4772FA',
      frequency        TEXT    NOT NULL DEFAULT 'daily'
                               CHECK(frequency IN ('daily', 'weekdays', 'weekends', 'custom')),
      custom_days_json TEXT    NOT NULL DEFAULT '[]',
      target_count     INTEGER NOT NULL DEFAULT 1,
      reminder_time    TEXT,
      created_at       TEXT    NOT NULL
    );

    CREATE TABLE IF NOT EXISTS habit_logs (
      id         INTEGER PRIMARY KEY AUTOINCREMENT,
      habit_id   INTEGER NOT NULL REFERENCES habits(id) ON DELETE CASCADE,
      log_date   TEXT    NOT NULL,
      count      INTEGER NOT NULL DEFAULT 1,
      logged_at  TEXT    NOT NULL
    );

    CREATE TABLE IF NOT EXISTS pomodoro_sessions (
      id               INTEGER PRIMARY KEY AUTOINCREMENT,
      task_id          INTEGER REFERENCES tasks(id) ON DELETE SET NULL,
      duration_minutes INTEGER NOT NULL,
      started_at       TEXT    NOT NULL,
      ended_at         TEXT,
      completed        INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS settings (
      key        TEXT PRIMARY KEY,
      value      TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    -- Indexes for common query patterns
    CREATE INDEX IF NOT EXISTS idx_tasks_list_id    ON tasks(list_id);
    CREATE INDEX IF NOT EXISTS idx_tasks_due_date   ON tasks(due_date);
    CREATE INDEX IF NOT EXISTS idx_tasks_completed  ON tasks(completed);
    CREATE INDEX IF NOT EXISTS idx_habit_logs_habit ON habit_logs(habit_id, log_date);
  `)
}

// ─────────────────────────────────────────────────────────────────────────────
// Module-level singleton — opened once when the main process starts
// ─────────────────────────────────────────────────────────────────────────────

const sqlite = openDatabase()
runMigrations(sqlite)

/**
 * Seeds starter lists on first launch so the sidebar is immediately usable.
 */
function seedDefaults(sqliteDb: Database.Database) {
  const row = sqliteDb.prepare('SELECT COUNT(*) as count FROM lists').get() as { count: number }
  if (row.count > 0) return

  const timestamp = new Date().toISOString()
  const insertList = sqliteDb.prepare(
    'INSERT INTO lists (name, color, icon, sort_order, is_smart_list, created_at) VALUES (?, ?, ?, ?, 0, ?)'
  )
  insertList.run('Personal', '#4772FA', 'list', 0, timestamp)
  insertList.run('Work', '#34C759', 'list', 1, timestamp)
}

seedDefaults(sqlite)

export const db = drizzle(sqlite, { schema })
export { sqlite }
