use std::path::PathBuf;
use std::sync::Mutex;

use chrono::{Duration, Local};
use rusqlite::{params, Connection, Result};
use serde::{Deserialize, Serialize};

pub struct DbState {
    pub conn: Mutex<Connection>,
    pub path: PathBuf,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Task {
    pub id: i64,
    pub title: String,
    pub description: Option<String>,
    pub list_id: Option<i64>,
    pub parent_task_id: Option<i64>,
    pub priority: String,
    pub due_date: Option<String>,
    pub start_date: Option<String>,
    pub due_time: Option<String>,
    pub duration_minutes: Option<i64>,
    pub completed: bool,
    pub completed_at: Option<String>,
    pub wont_do: bool,
    pub recurrence_rule: Option<String>,
    pub tags: Vec<String>,
    pub sort_order: i64,
    pub kanban_column: String,
    pub created_at: String,
    pub updated_at: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct TaskList {
    pub id: i64,
    pub name: String,
    pub color: String,
    pub icon: String,
    pub folder_id: Option<i64>,
    pub view_type: String,
    pub sort_order: i64,
    pub is_smart_list: bool,
    pub smart_filter_json: Option<String>,
    pub task_count: Option<usize>,
    pub created_at: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Folder {
    pub id: i64,
    pub name: String,
    pub sort_order: i64,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct TagSummary {
    pub name: String,
    pub count: usize,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct HabitLog {
    pub id: i64,
    pub habit_id: i64,
    pub log_date: String,
    pub count: i64,
    pub logged_at: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct HabitWithLogs {
    pub id: i64,
    pub name: String,
    pub icon: String,
    pub color: String,
    pub frequency: String,
    pub custom_days: Vec<i64>,
    pub target_count: i64,
    pub reminder_time: Option<String>,
    pub created_at: String,
    pub today_count: i64,
    pub logs: Vec<HabitLog>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct PomodoroSession {
    pub id: i64,
    pub task_id: Option<i64>,
    pub duration_minutes: i64,
    pub started_at: String,
    pub ended_at: Option<String>,
    pub completed: bool,
}

impl DbState {
    pub fn open_default() -> Result<Self> {
        let base_dir = dirs::data_dir()
            .unwrap_or_else(|| PathBuf::from("."))
            .join("TickFlow");
        std::fs::create_dir_all(&base_dir).ok();
        let db_path = base_dir.join("tickflow.db");
        let conn = Connection::open(&db_path)?;
        let state = Self {
            conn: Mutex::new(conn),
            path: db_path,
        };
        state.init_schema()?;
        Ok(state)
    }

    fn init_schema(&self) -> Result<()> {
        let conn = self.conn.lock().unwrap();
        conn.execute_batch(
            "
            PRAGMA journal_mode = WAL;
            PRAGMA synchronous = NORMAL;
            PRAGMA cache_size = -4000;
            PRAGMA temp_store = MEMORY;
            PRAGMA mmap_size = 0;
            PRAGMA foreign_keys = ON;

            CREATE TABLE IF NOT EXISTS folders (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                name TEXT NOT NULL,
                sort_order INTEGER NOT NULL DEFAULT 0,
                created_at TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS lists (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                name TEXT NOT NULL,
                color TEXT NOT NULL DEFAULT '#4772FA',
                icon TEXT NOT NULL DEFAULT 'list',
                folder_id INTEGER REFERENCES folders(id) ON DELETE SET NULL,
                view_type TEXT NOT NULL DEFAULT 'list',
                sort_order INTEGER NOT NULL DEFAULT 0,
                is_smart_list INTEGER NOT NULL DEFAULT 0,
                smart_filter_json TEXT,
                created_at TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS tasks (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                title TEXT NOT NULL,
                description TEXT,
                list_id INTEGER REFERENCES lists(id) ON DELETE SET NULL,
                parent_task_id INTEGER,
                priority TEXT NOT NULL DEFAULT 'none',
                due_date TEXT,
                start_date TEXT,
                due_time TEXT,
                duration_minutes INTEGER,
                completed INTEGER NOT NULL DEFAULT 0,
                completed_at TEXT,
                wont_do INTEGER NOT NULL DEFAULT 0,
                recurrence_rule TEXT,
                tags_json TEXT NOT NULL DEFAULT '[]',
                sort_order INTEGER NOT NULL DEFAULT 0,
                kanban_column TEXT NOT NULL DEFAULT 'todo',
                created_at TEXT NOT NULL,
                updated_at TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS habits (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                name TEXT NOT NULL,
                icon TEXT NOT NULL DEFAULT 'flame',
                color TEXT NOT NULL DEFAULT '#4772FA',
                frequency TEXT NOT NULL DEFAULT 'daily',
                custom_days_json TEXT NOT NULL DEFAULT '[]',
                target_count INTEGER NOT NULL DEFAULT 1,
                reminder_time TEXT,
                created_at TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS habit_logs (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                habit_id INTEGER NOT NULL REFERENCES habits(id) ON DELETE CASCADE,
                log_date TEXT NOT NULL,
                count INTEGER NOT NULL DEFAULT 1,
                logged_at TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS pomodoro_sessions (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                task_id INTEGER REFERENCES tasks(id) ON DELETE SET NULL,
                duration_minutes INTEGER NOT NULL,
                started_at TEXT NOT NULL,
                ended_at TEXT,
                completed INTEGER NOT NULL DEFAULT 0
            );

            CREATE TABLE IF NOT EXISTS settings (
                key TEXT PRIMARY KEY,
                value TEXT NOT NULL,
                updated_at TEXT NOT NULL
            );
            ",
        )?;
        // Idempotent migration for existing databases
        let _ = conn.execute(
            "ALTER TABLE tasks ADD COLUMN wont_do INTEGER NOT NULL DEFAULT 0",
            [],
        );
        Ok(())
    }
}

pub fn now_iso() -> String {
    Local::now().to_rfc3339()
}

pub fn today_str() -> String {
    Local::now().format("%Y-%m-%d").to_string()
}

pub fn tomorrow_str() -> String {
    (Local::now().date_naive() + Duration::days(1))
        .format("%Y-%m-%d")
        .to_string()
}

pub fn next7_str() -> String {
    (Local::now().date_naive() + Duration::days(7))
        .format("%Y-%m-%d")
        .to_string()
}

pub fn row_to_task(row: &rusqlite::Row) -> Result<Task> {
    let tags_json: String = row.get(13)?;
    let tags: Vec<String> = serde_json::from_str(&tags_json).unwrap_or_default();
    let completed_int: i64 = row.get(10)?;
    let wont_do_int: i64 = row.get(18).unwrap_or(0);
    Ok(Task {
        id: row.get(0)?,
        title: row.get(1)?,
        description: row.get(2)?,
        list_id: row.get(3)?,
        parent_task_id: row.get(4)?,
        priority: row.get(5)?,
        due_date: row.get(6)?,
        start_date: row.get(7)?,
        due_time: row.get(8)?,
        duration_minutes: row.get(9)?,
        completed: completed_int != 0,
        completed_at: row.get(11)?,
        wont_do: wont_do_int != 0,
        recurrence_rule: row.get(12)?,
        tags,
        sort_order: row.get(14)?,
        kanban_column: row.get(15)?,
        created_at: row.get(16)?,
        updated_at: row.get(17)?,
    })
}

pub const TASK_COLS: &str = "id, title, description, list_id, parent_task_id, priority, due_date, start_date, due_time, duration_minutes, completed, completed_at, recurrence_rule, tags_json, sort_order, kanban_column, created_at, updated_at, wont_do";

pub fn query_task_by_id(conn: &Connection, id: i64) -> Result<Option<Task>> {
    let mut stmt = conn.prepare(&format!("SELECT {TASK_COLS} FROM tasks WHERE id = ?1"))?;
    let mut rows = stmt.query_map(params![id], row_to_task)?;
    match rows.next() {
        Some(res) => Ok(Some(res?)),
        None => Ok(None),
    }
}
