use std::collections::HashMap;

use chrono::{Duration, Local};
use rusqlite::params;
use serde::{Deserialize, Serialize};
use tauri::{AppHandle, Emitter, Manager, State, WebviewUrl, WebviewWindowBuilder};

use crate::ai::{call_llm, extract_json_block, AIChatMessage, GeneratedSchedule, TimeBlock};
use crate::db::{
    next7_str, now_iso, query_task_by_id, row_to_task, today_str, tomorrow_str, DbState, Folder,
    HabitLog, HabitWithLogs, PomodoroSession, TagSummary, Task, TaskList, TASK_COLS,
};

#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct CreateTaskInput {
    pub title: String,
    pub description: Option<String>,
    pub list_id: Option<i64>,
    pub parent_task_id: Option<i64>,
    pub priority: Option<String>,
    pub due_date: Option<String>,
    pub start_date: Option<String>,
    pub due_time: Option<String>,
    pub duration_minutes: Option<i64>,
    pub recurrence_rule: Option<String>,
    pub tags: Option<Vec<String>>,
}

#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct UpdateTaskInput {
    pub id: i64,
    pub title: Option<String>,
    pub description: Option<String>,
    pub list_id: Option<i64>,
    pub priority: Option<String>,
    pub due_date: Option<String>,
    pub start_date: Option<String>,
    pub due_time: Option<String>,
    pub duration_minutes: Option<i64>,
    pub completed: Option<bool>,
    pub wont_do: Option<bool>,
    pub recurrence_rule: Option<String>,
    pub tags: Option<Vec<String>>,
    pub kanban_column: Option<String>,
}

#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct CustomFilterConfig {
    pub priority: Option<String>,
    pub tag: Option<String>,
    pub list_id: Option<i64>,
    pub date_range: Option<String>,
}

#[derive(Debug, Serialize, Deserialize, Clone)]
#[serde(rename_all = "camelCase")]
pub struct UserPreferences {
    pub accent_color: String,
    pub default_smart_list: String,
    pub default_view: String,
    pub notifications_enabled: bool,
    pub sound_enabled: bool,
    pub minimize_to_tray: bool,
    pub launch_on_startup: bool,
}

impl Default for UserPreferences {
    fn default() -> Self {
        Self {
            accent_color: "#4772FA".into(),
            default_smart_list: "today".into(),
            default_view: "list".into(),
            notifications_enabled: true,
            sound_enabled: true,
            minimize_to_tray: true,
            launch_on_startup: false,
        }
    }
}

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ApiKeyStatus {
    pub openai: Option<String>,
    pub claude: Option<String>,
    pub gemini: Option<String>,
}

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ExportResult {
    pub canceled: bool,
    pub file_path: Option<String>,
    pub count: Option<usize>,
}

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct UpdateCheckResult {
    pub current_version: String,
    pub latest_version: String,
    pub update_available: bool,
    pub release_url: String,
}

// ── Tasks ────────────────────────────────────────────────────────────────────

#[tauri::command]
pub fn tasks_get_by_id(state: State<DbState>, task_id: i64) -> Result<Option<Task>, String> {
    let conn = state.conn.lock().unwrap();
    query_task_by_id(&conn, task_id).map_err(|e| e.to_string())
}

#[tauri::command]
pub fn tasks_search(state: State<DbState>, query: String) -> Result<Vec<Task>, String> {
    let conn = state.conn.lock().unwrap();
    let pattern = format!("%{}%", query.trim());
    let mut stmt = conn
        .prepare(&format!(
            "SELECT {TASK_COLS} FROM tasks WHERE parent_task_id IS NULL AND (title LIKE ?1 OR COALESCE(description, '') LIKE ?1 OR tags_json LIKE ?1) ORDER BY completed ASC, sort_order ASC"
        ))
        .map_err(|e| e.to_string())?;
    let rows = stmt
        .query_map(params![pattern], row_to_task)
        .map_err(|e| e.to_string())?;
    rows.collect::<Result<Vec<_>, _>>().map_err(|e| e.to_string())
}

#[tauri::command]
pub fn tasks_get_smart_counts(state: State<DbState>) -> Result<HashMap<String, usize>, String> {
    let conn = state.conn.lock().unwrap();
    let today = today_str();
    let tomorrow = tomorrow_str();
    let next7 = next7_str();

    let count = |sql: &str, p: &[&dyn rusqlite::ToSql]| -> usize {
        conn.query_row(sql, p, |r| r.get::<_, i64>(0))
            .unwrap_or(0) as usize
    };

    let mut map = HashMap::new();
    map.insert(
        "inbox".into(),
        count("SELECT COUNT(*) FROM tasks WHERE list_id IS NULL AND completed = 0 AND parent_task_id IS NULL", &[]),
    );
    map.insert(
        "today".into(),
        count("SELECT COUNT(*) FROM tasks WHERE due_date = ?1 AND completed = 0 AND parent_task_id IS NULL", &[&today]),
    );
    map.insert(
        "tomorrow".into(),
        count("SELECT COUNT(*) FROM tasks WHERE due_date = ?1 AND completed = 0 AND parent_task_id IS NULL", &[&tomorrow]),
    );
    map.insert(
        "next7days".into(),
        count("SELECT COUNT(*) FROM tasks WHERE due_date >= ?1 AND due_date <= ?2 AND completed = 0 AND parent_task_id IS NULL", &[&today, &next7]),
    );
    map.insert(
        "all".into(),
        count("SELECT COUNT(*) FROM tasks WHERE completed = 0 AND parent_task_id IS NULL", &[]),
    );
    map.insert(
        "high-priority".into(),
        count("SELECT COUNT(*) FROM tasks WHERE priority = 'high' AND completed = 0 AND parent_task_id IS NULL", &[]),
    );
    map.insert(
        "completed".into(),
        count("SELECT COUNT(*) FROM tasks WHERE completed = 1 AND parent_task_id IS NULL", &[]),
    );
    Ok(map)
}

#[tauri::command]
pub fn tasks_get_all_tags(state: State<DbState>) -> Result<Vec<TagSummary>, String> {
    let conn = state.conn.lock().unwrap();
    let mut stmt = conn
        .prepare("SELECT tags_json FROM tasks WHERE completed = 0 AND parent_task_id IS NULL")
        .map_err(|e| e.to_string())?;
    let rows = stmt
        .query_map([], |r| r.get::<_, String>(0))
        .map_err(|e| e.to_string())?;

    let mut counts: HashMap<String, usize> = HashMap::new();
    for row in rows.flatten() {
        if let Ok(tags) = serde_json::from_str::<Vec<String>>(&row) {
            for t in tags {
                *counts.entry(t).or_insert(0) += 1;
            }
        }
    }
    let mut list: Vec<TagSummary> = counts
        .into_iter()
        .map(|(name, count)| TagSummary { name, count })
        .collect();
    list.sort_by(|a, b| b.count.cmp(&a.count).then(a.name.cmp(&b.name)));
    Ok(list)
}

#[tauri::command]
pub fn tasks_get_by_tag(state: State<DbState>, tag: String) -> Result<Vec<Task>, String> {
    let conn = state.conn.lock().unwrap();
    let mut stmt = conn
        .prepare(&format!(
            "SELECT {TASK_COLS} FROM tasks WHERE parent_task_id IS NULL ORDER BY completed ASC, sort_order ASC"
        ))
        .map_err(|e| e.to_string())?;
    let rows = stmt
        .query_map([], row_to_task)
        .map_err(|e| e.to_string())?;
    let all: Vec<Task> = rows.collect::<Result<Vec<_>, _>>().map_err(|e| e.to_string())?;
    Ok(all
        .into_iter()
        .filter(|t| t.tags.iter().any(|x| x.eq_ignore_ascii_case(&tag)))
        .collect())
}

#[tauri::command]
pub fn tasks_get_by_custom_filter(
    state: State<DbState>,
    filter_json: String,
) -> Result<Vec<Task>, String> {
    let cfg: CustomFilterConfig =
        serde_json::from_str(&filter_json).map_err(|e| e.to_string())?;
    let conn = state.conn.lock().unwrap();
    let mut stmt = conn
        .prepare(&format!(
            "SELECT {TASK_COLS} FROM tasks WHERE completed = 0 AND parent_task_id IS NULL ORDER BY sort_order ASC"
        ))
        .map_err(|e| e.to_string())?;
    let rows = stmt
        .query_map([], row_to_task)
        .map_err(|e| e.to_string())?;
    let all: Vec<Task> = rows.collect::<Result<Vec<_>, _>>().map_err(|e| e.to_string())?;
    let today = today_str();
    let next7 = next7_str();

    Ok(all
        .into_iter()
        .filter(|t| {
            if let Some(p) = &cfg.priority {
                if p != "any" && &t.priority != p {
                    return false;
                }
            }
            if let Some(lid) = cfg.list_id {
                if t.list_id != Some(lid) {
                    return false;
                }
            }
            if let Some(tag) = &cfg.tag {
                if !tag.is_empty() && !t.tags.iter().any(|x| x.eq_ignore_ascii_case(tag)) {
                    return false;
                }
            }
            if let Some(dr) = &cfg.date_range {
                match dr.as_str() {
                    "today" => {
                        if t.due_date.as_deref() != Some(&today) {
                            return false;
                        }
                    }
                    "next7days" => {
                        let d = t.due_date.as_deref().unwrap_or("");
                        if d < today.as_str() || d > next7.as_str() {
                            return false;
                        }
                    }
                    "overdue" => {
                        let d = t.due_date.as_deref().unwrap_or("9999-12-31");
                        if d >= today.as_str() {
                            return false;
                        }
                    }
                    _ => {}
                }
            }
            true
        })
        .collect())
}

#[tauri::command]
pub fn tasks_get_scheduled(state: State<DbState>) -> Result<Vec<Task>, String> {
    let conn = state.conn.lock().unwrap();
    let mut stmt = conn
        .prepare(&format!(
            "SELECT {TASK_COLS} FROM tasks WHERE due_date IS NOT NULL AND parent_task_id IS NULL ORDER BY due_date ASC"
        ))
        .map_err(|e| e.to_string())?;
    let rows = stmt.query_map([], row_to_task).map_err(|e| e.to_string())?;
    rows.collect::<Result<Vec<_>, _>>().map_err(|e| e.to_string())
}

#[tauri::command]
pub fn tasks_get_all_for_stats(state: State<DbState>) -> Result<Vec<Task>, String> {
    let conn = state.conn.lock().unwrap();
    let mut stmt = conn
        .prepare(&format!("SELECT {TASK_COLS} FROM tasks WHERE parent_task_id IS NULL"))
        .map_err(|e| e.to_string())?;
    let rows = stmt.query_map([], row_to_task).map_err(|e| e.to_string())?;
    rows.collect::<Result<Vec<_>, _>>().map_err(|e| e.to_string())
}

#[tauri::command]
pub fn tasks_get_by_list(state: State<DbState>, list_id: i64) -> Result<Vec<Task>, String> {
    let conn = state.conn.lock().unwrap();
    let mut stmt = conn
        .prepare(&format!(
            "SELECT {TASK_COLS} FROM tasks WHERE list_id = ?1 AND parent_task_id IS NULL ORDER BY completed ASC, sort_order ASC, id DESC"
        ))
        .map_err(|e| e.to_string())?;
    let rows = stmt
        .query_map(params![list_id], row_to_task)
        .map_err(|e| e.to_string())?;
    rows.collect::<Result<Vec<_>, _>>().map_err(|e| e.to_string())
}

#[tauri::command]
pub fn tasks_get_by_smart_list(
    state: State<DbState>,
    smart_list_id: String,
) -> Result<Vec<Task>, String> {
    let conn = state.conn.lock().unwrap();
    let today = today_str();
    let tomorrow = tomorrow_str();
    let next7 = next7_str();

    let sql = match smart_list_id.as_str() {
        "inbox" => format!("SELECT {TASK_COLS} FROM tasks WHERE list_id IS NULL AND completed = 0 AND parent_task_id IS NULL ORDER BY sort_order ASC, id DESC"),
        "today" => format!("SELECT {TASK_COLS} FROM tasks WHERE due_date = '{today}' AND completed = 0 AND parent_task_id IS NULL ORDER BY sort_order ASC, id DESC"),
        "tomorrow" => format!("SELECT {TASK_COLS} FROM tasks WHERE due_date = '{tomorrow}' AND completed = 0 AND parent_task_id IS NULL ORDER BY sort_order ASC, id DESC"),
        "next7days" => format!("SELECT {TASK_COLS} FROM tasks WHERE due_date >= '{today}' AND due_date <= '{next7}' AND completed = 0 AND parent_task_id IS NULL ORDER BY due_date ASC, sort_order ASC"),
        "high-priority" => format!("SELECT {TASK_COLS} FROM tasks WHERE priority = 'high' AND completed = 0 AND parent_task_id IS NULL ORDER BY sort_order ASC, id DESC"),
        "incomplete" => format!("SELECT {TASK_COLS} FROM tasks WHERE due_date IS NOT NULL AND due_date < '{today}' AND completed = 0 AND wont_do = 0 AND parent_task_id IS NULL ORDER BY due_date DESC, sort_order ASC, id DESC"),
        "completed" => format!("SELECT {TASK_COLS} FROM tasks WHERE completed = 1 AND parent_task_id IS NULL ORDER BY completed_at DESC, id DESC"),
        _ => format!("SELECT {TASK_COLS} FROM tasks WHERE completed = 0 AND parent_task_id IS NULL ORDER BY sort_order ASC, id DESC"),
    };

    let mut stmt = conn.prepare(&sql).map_err(|e| e.to_string())?;
    let rows = stmt.query_map([], row_to_task).map_err(|e| e.to_string())?;
    rows.collect::<Result<Vec<_>, _>>().map_err(|e| e.to_string())
}

#[tauri::command]
pub fn tasks_get_subtasks(state: State<DbState>, parent_task_id: i64) -> Result<Vec<Task>, String> {
    let conn = state.conn.lock().unwrap();
    let mut stmt = conn
        .prepare(&format!(
            "SELECT {TASK_COLS} FROM tasks WHERE parent_task_id = ?1 ORDER BY completed ASC, sort_order ASC"
        ))
        .map_err(|e| e.to_string())?;
    let rows = stmt
        .query_map(params![parent_task_id], row_to_task)
        .map_err(|e| e.to_string())?;
    rows.collect::<Result<Vec<_>, _>>().map_err(|e| e.to_string())
}

#[tauri::command]
pub fn tasks_create(state: State<DbState>, input: CreateTaskInput) -> Result<Task, String> {
    let conn = state.conn.lock().unwrap();
    let now = now_iso();
    let tags_json = serde_json::to_string(&input.tags.unwrap_or_default()).unwrap_or("[]".into());
    let next_order: i64 = conn
        .query_row("SELECT COALESCE(MAX(sort_order), 0) + 1 FROM tasks", [], |r| r.get(0))
        .unwrap_or(1);

    conn.execute(
        "INSERT INTO tasks (title, description, list_id, parent_task_id, priority, due_date, start_date, due_time, duration_minutes, recurrence_rule, tags_json, sort_order, kanban_column, created_at, updated_at)
         VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12, 'todo', ?13, ?13)",
        params![
            input.title.trim(),
            input.description,
            input.list_id,
            input.parent_task_id,
            input.priority.unwrap_or_else(|| "none".into()),
            input.due_date,
            input.start_date,
            input.due_time,
            input.duration_minutes,
            input.recurrence_rule,
            tags_json,
            next_order,
            now
        ],
    )
    .map_err(|e| e.to_string())?;

    let id = conn.last_insert_rowid();
    query_task_by_id(&conn, id)
        .map_err(|e| e.to_string())?
        .ok_or_else(|| "Task not found after create".to_string())
}

#[tauri::command]
pub fn tasks_update(state: State<DbState>, input: UpdateTaskInput) -> Result<Task, String> {
    let conn = state.conn.lock().unwrap();
    let existing = query_task_by_id(&conn, input.id)
        .map_err(|e| e.to_string())?
        .ok_or_else(|| "Task not found".to_string())?;

    let now = now_iso();
    let title = input.title.unwrap_or(existing.title);
    let description = input.description.or(existing.description);
    let list_id = input.list_id.or(existing.list_id);
    let priority = input.priority.unwrap_or(existing.priority);
    let due_date = input.due_date.or(existing.due_date);
    let start_date = input.start_date.or(existing.start_date);
    let due_time = input.due_time.or(existing.due_time);
    let duration_minutes = input.duration_minutes.or(existing.duration_minutes);
    let completed = input.completed.unwrap_or(existing.completed);
    let wont_do = if completed {
        false
    } else {
        input.wont_do.unwrap_or(existing.wont_do)
    };
    let completed_at = if completed {
        existing.completed_at.or_else(|| Some(now.clone()))
    } else {
        None
    };
    let recurrence_rule = input.recurrence_rule.or(existing.recurrence_rule);
    let tags = input.tags.unwrap_or(existing.tags);
    let tags_json = serde_json::to_string(&tags).unwrap_or("[]".into());
    let kanban_column = input.kanban_column.unwrap_or(existing.kanban_column);

    conn.execute(
        "UPDATE tasks SET title=?1, description=?2, list_id=?3, priority=?4, due_date=?5, start_date=?6, due_time=?7, duration_minutes=?8, completed=?9, completed_at=?10, recurrence_rule=?11, tags_json=?12, kanban_column=?13, updated_at=?14, wont_do=?15 WHERE id=?16",
        params![
            title.trim(),
            description,
            list_id,
            priority,
            due_date,
            start_date,
            due_time,
            duration_minutes,
            if completed { 1 } else { 0 },
            completed_at,
            recurrence_rule,
            tags_json,
            kanban_column,
            now,
            if wont_do { 1 } else { 0 },
            input.id
        ],
    )
    .map_err(|e| e.to_string())?;

    query_task_by_id(&conn, input.id)
        .map_err(|e| e.to_string())?
        .ok_or_else(|| "Task not found".to_string())
}

#[tauri::command]
pub fn tasks_toggle_complete(state: State<DbState>, task_id: i64) -> Result<Task, String> {
    let conn = state.conn.lock().unwrap();
    let existing = query_task_by_id(&conn, task_id)
        .map_err(|e| e.to_string())?
        .ok_or_else(|| "Task not found".to_string())?;
    let next = !existing.completed;
    let now = now_iso();
    let completed_at = if next { Some(now.clone()) } else { None };
    let kanban = if next { "done" } else { "todo" };
    let wont_do = if next { 0 } else if existing.wont_do { 1 } else { 0 };
    conn.execute(
        "UPDATE tasks SET completed=?1, completed_at=?2, kanban_column=?3, updated_at=?4, wont_do=?5 WHERE id=?6",
        params![if next { 1 } else { 0 }, completed_at, kanban, now, wont_do, task_id],
    )
    .map_err(|e| e.to_string())?;
    query_task_by_id(&conn, task_id)
        .map_err(|e| e.to_string())?
        .ok_or_else(|| "Task not found".to_string())
}

#[tauri::command]
pub fn tasks_delete(state: State<DbState>, task_id: i64) -> Result<bool, String> {
    let conn = state.conn.lock().unwrap();
    conn.execute("DELETE FROM tasks WHERE id = ?1 OR parent_task_id = ?1", params![task_id])
        .map_err(|e| e.to_string())?;
    Ok(true)
}

#[tauri::command]
pub fn tasks_move(
    state: State<DbState>,
    task_id: i64,
    target_list_id: Option<i64>,
) -> Result<bool, String> {
    let conn = state.conn.lock().unwrap();
    conn.execute(
        "UPDATE tasks SET list_id = ?1, updated_at = ?2 WHERE id = ?3",
        params![target_list_id, now_iso(), task_id],
    )
    .map_err(|e| e.to_string())?;
    Ok(true)
}

#[tauri::command]
pub fn tasks_update_kanban_column(
    state: State<DbState>,
    task_id: i64,
    column: String,
) -> Result<bool, String> {
    let conn = state.conn.lock().unwrap();
    let now = now_iso();
    let completed = column == "done";
    let completed_at = if completed { Some(now.clone()) } else { None };
    conn.execute(
        "UPDATE tasks SET kanban_column = ?1, completed = ?2, completed_at = ?3, updated_at = ?4 WHERE id = ?5",
        params![column, if completed { 1 } else { 0 }, completed_at, now, task_id],
    )
    .map_err(|e| e.to_string())?;
    Ok(true)
}

// ── Lists & Folders ──────────────────────────────────────────────────────────

#[tauri::command]
pub fn lists_get_all(state: State<DbState>) -> Result<Vec<TaskList>, String> {
    let conn = state.conn.lock().unwrap();
    let mut stmt = conn
        .prepare(
            "SELECT id, name, color, icon, folder_id, view_type, sort_order, is_smart_list, smart_filter_json, created_at,
                    (SELECT COUNT(*) FROM tasks t WHERE t.list_id = lists.id AND t.completed = 0) AS cnt
             FROM lists WHERE is_smart_list = 0 ORDER BY sort_order ASC, id ASC",
        )
        .map_err(|e| e.to_string())?;
    let rows = stmt
        .query_map([], |r| {
            let is_smart: i64 = r.get(7)?;
            let cnt: i64 = r.get(10)?;
            Ok(TaskList {
                id: r.get(0)?,
                name: r.get(1)?,
                color: r.get(2)?,
                icon: r.get(3)?,
                folder_id: r.get(4)?,
                view_type: r.get(5)?,
                sort_order: r.get(6)?,
                is_smart_list: is_smart != 0,
                smart_filter_json: r.get(8)?,
                created_at: r.get(9)?,
                task_count: Some(cnt as usize),
            })
        })
        .map_err(|e| e.to_string())?;
    rows.collect::<Result<Vec<_>, _>>().map_err(|e| e.to_string())
}

#[tauri::command]
pub fn lists_get_smart_lists(state: State<DbState>) -> Result<Vec<TaskList>, String> {
    let conn = state.conn.lock().unwrap();
    let mut stmt = conn
        .prepare(
            "SELECT id, name, color, icon, folder_id, view_type, sort_order, is_smart_list, smart_filter_json, created_at
             FROM lists WHERE is_smart_list = 1 ORDER BY sort_order ASC, id ASC",
        )
        .map_err(|e| e.to_string())?;
    let rows = stmt
        .query_map([], |r| {
            let is_smart: i64 = r.get(7)?;
            Ok(TaskList {
                id: r.get(0)?,
                name: r.get(1)?,
                color: r.get(2)?,
                icon: r.get(3)?,
                folder_id: r.get(4)?,
                view_type: r.get(5)?,
                sort_order: r.get(6)?,
                is_smart_list: is_smart != 0,
                smart_filter_json: r.get(8)?,
                created_at: r.get(9)?,
                task_count: None,
            })
        })
        .map_err(|e| e.to_string())?;
    rows.collect::<Result<Vec<_>, _>>().map_err(|e| e.to_string())
}

#[tauri::command]
pub fn lists_create(
    state: State<DbState>,
    name: String,
    color: Option<String>,
    icon: Option<String>,
    folder_id: Option<i64>,
    view_type: Option<String>,
) -> Result<TaskList, String> {
    let conn = state.conn.lock().unwrap();
    let now = now_iso();
    let c = color.unwrap_or_else(|| "#4772FA".into());
    let ic = icon.unwrap_or_else(|| "list".into());
    let vt = view_type.unwrap_or_else(|| "list".into());
    conn.execute(
        "INSERT INTO lists (name, color, icon, folder_id, view_type, sort_order, is_smart_list, created_at)
         VALUES (?1, ?2, ?3, ?4, ?5, 0, 0, ?6)",
        params![name.trim(), c, ic, folder_id, vt, now],
    )
    .map_err(|e| e.to_string())?;
    let id = conn.last_insert_rowid();
    Ok(TaskList {
        id,
        name: name.trim().to_string(),
        color: c,
        icon: ic,
        folder_id,
        view_type: vt,
        sort_order: 0,
        is_smart_list: false,
        smart_filter_json: None,
        task_count: Some(0),
        created_at: now,
    })
}

#[tauri::command]
pub fn lists_create_smart_list(
    state: State<DbState>,
    name: String,
    color: Option<String>,
    filter_json: String,
) -> Result<TaskList, String> {
    let conn = state.conn.lock().unwrap();
    let now = now_iso();
    let c = color.unwrap_or_else(|| "#4772FA".into());
    conn.execute(
        "INSERT INTO lists (name, color, icon, view_type, sort_order, is_smart_list, smart_filter_json, created_at)
         VALUES (?1, ?2, 'filter', 'list', 0, 1, ?3, ?4)",
        params![name.trim(), c, filter_json, now],
    )
    .map_err(|e| e.to_string())?;
    let id = conn.last_insert_rowid();
    Ok(TaskList {
        id,
        name: name.trim().to_string(),
        color: c,
        icon: "filter".into(),
        folder_id: None,
        view_type: "list".into(),
        sort_order: 0,
        is_smart_list: true,
        smart_filter_json: Some(filter_json),
        task_count: None,
        created_at: now,
    })
}

#[tauri::command]
pub fn lists_update(
    state: State<DbState>,
    id: i64,
    name: Option<String>,
    color: Option<String>,
    view_type: Option<String>,
) -> Result<bool, String> {
    let conn = state.conn.lock().unwrap();
    if let Some(n) = name {
        conn.execute("UPDATE lists SET name = ?1 WHERE id = ?2", params![n, id])
            .map_err(|e| e.to_string())?;
    }
    if let Some(c) = color {
        conn.execute("UPDATE lists SET color = ?1 WHERE id = ?2", params![c, id])
            .map_err(|e| e.to_string())?;
    }
    if let Some(vt) = view_type {
        conn.execute("UPDATE lists SET view_type = ?1 WHERE id = ?2", params![vt, id])
            .map_err(|e| e.to_string())?;
    }
    Ok(true)
}

#[tauri::command]
pub fn lists_delete(state: State<DbState>, list_id: i64) -> Result<bool, String> {
    let conn = state.conn.lock().unwrap();
    conn.execute("DELETE FROM lists WHERE id = ?1", params![list_id])
        .map_err(|e| e.to_string())?;
    Ok(true)
}

#[tauri::command]
pub fn folders_get_all(state: State<DbState>) -> Result<Vec<Folder>, String> {
    let conn = state.conn.lock().unwrap();
    let mut stmt = conn
        .prepare("SELECT id, name, sort_order FROM folders ORDER BY sort_order ASC, id ASC")
        .map_err(|e| e.to_string())?;
    let rows = stmt
        .query_map([], |r| {
            Ok(Folder {
                id: r.get(0)?,
                name: r.get(1)?,
                sort_order: r.get(2)?,
            })
        })
        .map_err(|e| e.to_string())?;
    rows.collect::<Result<Vec<_>, _>>().map_err(|e| e.to_string())
}

#[tauri::command]
pub fn folders_create(state: State<DbState>, name: String) -> Result<Folder, String> {
    let conn = state.conn.lock().unwrap();
    conn.execute(
        "INSERT INTO folders (name, sort_order, created_at) VALUES (?1, 0, ?2)",
        params![name.trim(), now_iso()],
    )
    .map_err(|e| e.to_string())?;
    Ok(Folder {
        id: conn.last_insert_rowid(),
        name: name.trim().to_string(),
        sort_order: 0,
    })
}

#[tauri::command]
pub fn folders_delete(state: State<DbState>, folder_id: i64) -> Result<bool, String> {
    let conn = state.conn.lock().unwrap();
    conn.execute("DELETE FROM folders WHERE id = ?1", params![folder_id])
        .map_err(|e| e.to_string())?;
    Ok(true)
}

// ── Habits ───────────────────────────────────────────────────────────────────

#[tauri::command]
pub fn habits_get_all(state: State<DbState>) -> Result<Vec<HabitWithLogs>, String> {
    let conn = state.conn.lock().unwrap();
    let today = today_str();
    let mut stmt = conn
        .prepare("SELECT id, name, icon, color, frequency, custom_days_json, target_count, reminder_time, created_at FROM habits ORDER BY id ASC")
        .map_err(|e| e.to_string())?;

    let raw = stmt
        .query_map([], |r| {
            let days_json: String = r.get(5)?;
            let custom_days: Vec<i64> = serde_json::from_str(&days_json).unwrap_or_default();
            Ok((
                r.get::<_, i64>(0)?,
                r.get::<_, String>(1)?,
                r.get::<_, String>(2)?,
                r.get::<_, String>(3)?,
                r.get::<_, String>(4)?,
                custom_days,
                r.get::<_, i64>(6)?,
                r.get::<_, Option<String>>(7)?,
                r.get::<_, String>(8)?,
            ))
        })
        .map_err(|e| e.to_string())?
        .collect::<Result<Vec<_>, _>>()
        .map_err(|e| e.to_string())?;

    let mut out = Vec::new();
    for (id, name, icon, color, frequency, custom_days, target_count, reminder_time, created_at) in raw
    {
        let mut log_stmt = conn
            .prepare("SELECT id, habit_id, log_date, count, logged_at FROM habit_logs WHERE habit_id = ?1 ORDER BY log_date DESC LIMIT 90")
            .map_err(|e| e.to_string())?;
        let logs = log_stmt
            .query_map(params![id], |r| {
                Ok(HabitLog {
                    id: r.get(0)?,
                    habit_id: r.get(1)?,
                    log_date: r.get(2)?,
                    count: r.get(3)?,
                    logged_at: r.get(4)?,
                })
            })
            .map_err(|e| e.to_string())?
            .collect::<Result<Vec<_>, _>>()
            .map_err(|e| e.to_string())?;

        let today_count = logs
            .iter()
            .filter(|l| l.log_date == today)
            .map(|l| l.count)
            .sum();

        out.push(HabitWithLogs {
            id,
            name,
            icon,
            color,
            frequency,
            custom_days,
            target_count,
            reminder_time,
            created_at,
            today_count,
            logs,
        });
    }
    Ok(out)
}

#[tauri::command]
pub fn habits_create(
    state: State<DbState>,
    name: String,
    icon: Option<String>,
    color: Option<String>,
    frequency: Option<String>,
    target_count: Option<i64>,
) -> Result<HabitWithLogs, String> {
    let conn = state.conn.lock().unwrap();
    let now = now_iso();
    let ic = icon.unwrap_or_else(|| "flame".into());
    let col = color.unwrap_or_else(|| "#4772FA".into());
    let freq = frequency.unwrap_or_else(|| "daily".into());
    let target = target_count.unwrap_or(1);

    conn.execute(
        "INSERT INTO habits (name, icon, color, frequency, custom_days_json, target_count, created_at)
         VALUES (?1, ?2, ?3, ?4, '[]', ?5, ?6)",
        params![name.trim(), ic, col, freq, target, now],
    )
    .map_err(|e| e.to_string())?;

    let id = conn.last_insert_rowid();
    Ok(HabitWithLogs {
        id,
        name: name.trim().to_string(),
        icon: ic,
        color: col,
        frequency: freq,
        custom_days: Vec::new(),
        target_count: target,
        reminder_time: None,
        created_at: now,
        today_count: 0,
        logs: Vec::new(),
    })
}

#[tauri::command]
pub fn habits_toggle_check_in(
    state: State<DbState>,
    habit_id: i64,
    date_str: Option<String>,
) -> Result<i64, String> {
    let conn = state.conn.lock().unwrap();
    let day = date_str.unwrap_or_else(today_str);
    let existing: i64 = conn
        .query_row(
            "SELECT COUNT(*) FROM habit_logs WHERE habit_id = ?1 AND log_date = ?2",
            params![habit_id, day],
            |r| r.get(0),
        )
        .unwrap_or(0);
    if existing > 0 {
        conn.execute(
            "DELETE FROM habit_logs WHERE habit_id = ?1 AND log_date = ?2",
            params![habit_id, day],
        )
        .map_err(|e| e.to_string())?;
        Ok(0)
    } else {
        conn.execute(
            "INSERT INTO habit_logs (habit_id, log_date, count, logged_at) VALUES (?1, ?2, 1, ?3)",
            params![habit_id, day, now_iso()],
        )
        .map_err(|e| e.to_string())?;
        Ok(1)
    }
}

#[tauri::command]
pub fn habits_delete(state: State<DbState>, habit_id: i64) -> Result<bool, String> {
    let conn = state.conn.lock().unwrap();
    conn.execute("DELETE FROM habits WHERE id = ?1", params![habit_id])
        .map_err(|e| e.to_string())?;
    Ok(true)
}

// ── Pomodoro ─────────────────────────────────────────────────────────────────

#[tauri::command]
pub fn pomodoro_start_session(
    state: State<DbState>,
    task_id: Option<i64>,
    duration_minutes: i64,
) -> Result<PomodoroSession, String> {
    let conn = state.conn.lock().unwrap();
    let now = now_iso();
    conn.execute(
        "INSERT INTO pomodoro_sessions (task_id, duration_minutes, started_at, completed) VALUES (?1, ?2, ?3, 0)",
        params![task_id, duration_minutes, now],
    )
    .map_err(|e| e.to_string())?;
    let id = conn.last_insert_rowid();
    Ok(PomodoroSession {
        id,
        task_id,
        duration_minutes,
        started_at: now,
        ended_at: None,
        completed: false,
    })
}

#[tauri::command]
pub fn pomodoro_complete_session(
    state: State<DbState>,
    session_id: i64,
) -> Result<PomodoroSession, String> {
    let conn = state.conn.lock().unwrap();
    let now = now_iso();
    conn.execute(
        "UPDATE pomodoro_sessions SET completed = 1, ended_at = ?1 WHERE id = ?2",
        params![now, session_id],
    )
    .map_err(|e| e.to_string())?;

    conn.query_row(
        "SELECT id, task_id, duration_minutes, started_at, ended_at, completed FROM pomodoro_sessions WHERE id = ?1",
        params![session_id],
        |r| {
            let c: i64 = r.get(5)?;
            Ok(PomodoroSession {
                id: r.get(0)?,
                task_id: r.get(1)?,
                duration_minutes: r.get(2)?,
                started_at: r.get(3)?,
                ended_at: r.get(4)?,
                completed: c != 0,
            })
        },
    )
    .map_err(|e| e.to_string())
}

#[tauri::command]
pub fn pomodoro_get_sessions(
    state: State<DbState>,
    days: Option<i64>,
) -> Result<Vec<PomodoroSession>, String> {
    let conn = state.conn.lock().unwrap();
    let since = (Local::now().date_naive() - Duration::days(days.unwrap_or(30)))
        .format("%Y-%m-%d")
        .to_string();
    let mut stmt = conn
        .prepare("SELECT id, task_id, duration_minutes, started_at, ended_at, completed FROM pomodoro_sessions WHERE started_at >= ?1 ORDER BY id DESC")
        .map_err(|e| e.to_string())?;
    let rows = stmt
        .query_map(params![since], |r| {
            let c: i64 = r.get(5)?;
            Ok(PomodoroSession {
                id: r.get(0)?,
                task_id: r.get(1)?,
                duration_minutes: r.get(2)?,
                started_at: r.get(3)?,
                ended_at: r.get(4)?,
                completed: c != 0,
            })
        })
        .map_err(|e| e.to_string())?;
    rows.collect::<Result<Vec<_>, _>>().map_err(|e| e.to_string())
}

// ── Settings, Keys, Export, Updates ──────────────────────────────────────────

fn mask_key(k: &str) -> String {
    if k.len() <= 6 {
        "••••••".into()
    } else {
        format!("••••{}", &k[k.len() - 4..])
    }
}

fn read_setting(conn: &rusqlite::Connection, key: &str) -> Option<String> {
    conn.query_row("SELECT value FROM settings WHERE key = ?1", params![key], |r| {
        r.get(0)
    })
    .ok()
}

fn write_setting(conn: &rusqlite::Connection, key: &str, val: &str) {
    let _ = conn.execute(
        "INSERT INTO settings (key, value, updated_at) VALUES (?1, ?2, ?3)
         ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at",
        params![key, val, now_iso()],
    );
}

#[tauri::command]
pub fn settings_get_api_key_status(state: State<DbState>) -> Result<ApiKeyStatus, String> {
    let conn = state.conn.lock().unwrap();
    let get = |p: &str| read_setting(&conn, &format!("apikey:{p}")).map(|k| mask_key(&k));
    Ok(ApiKeyStatus {
        openai: get("openai"),
        claude: get("claude"),
        gemini: get("gemini"),
    })
}

#[tauri::command]
pub fn settings_set_api_key(
    state: State<DbState>,
    provider: String,
    api_key: String,
) -> Result<serde_json::Value, String> {
    let conn = state.conn.lock().unwrap();
    let key = format!("apikey:{provider}");
    let trimmed = api_key.trim();
    if trimmed.is_empty() {
        let _ = conn.execute("DELETE FROM settings WHERE key = ?1", params![key]);
        Ok(serde_json::json!({ "configured": false }))
    } else {
        write_setting(&conn, &key, trimmed);
        Ok(serde_json::json!({ "configured": true, "masked": mask_key(trimmed) }))
    }
}

#[tauri::command]
pub fn settings_get_preferences(state: State<DbState>) -> Result<UserPreferences, String> {
    let conn = state.conn.lock().unwrap();
    Ok(read_setting(&conn, "prefs:app")
        .and_then(|s| serde_json::from_str(&s).ok())
        .unwrap_or_default())
}

#[tauri::command]
pub fn settings_set_preferences(
    state: State<DbState>,
    patch: serde_json::Value,
) -> Result<UserPreferences, String> {
    let conn = state.conn.lock().unwrap();
    let current: UserPreferences = read_setting(&conn, "prefs:app")
        .and_then(|s| serde_json::from_str(&s).ok())
        .unwrap_or_default();
    let mut merged = serde_json::to_value(current).unwrap();
    if let (Some(obj), Some(p_obj)) = (merged.as_object_mut(), patch.as_object()) {
        for (k, v) in p_obj {
            obj.insert(k.clone(), v.clone());
        }
    }
    let next: UserPreferences = serde_json::from_value(merged).unwrap_or_default();
    write_setting(&conn, "prefs:app", &serde_json::to_string(&next).unwrap());
    Ok(next)
}

#[tauri::command]
pub fn settings_get_db_path(state: State<DbState>) -> String {
    state.path.display().to_string()
}

#[tauri::command]
pub fn settings_export_data(
    state: State<DbState>,
    format: String,
) -> Result<ExportResult, String> {
    let is_json = format == "json";
    let default_name = if is_json {
        format!("tickflow-backup-{}.json", today_str())
    } else {
        format!("tickflow-tasks-{}.csv", today_str())
    };

    let Some(path) = rfd::FileDialog::new()
        .set_file_name(&default_name)
        .save_file()
    else {
        return Ok(ExportResult {
            canceled: true,
            file_path: None,
            count: None,
        });
    };

    let conn = state.conn.lock().unwrap();
    let mut stmt = conn
        .prepare(&format!("SELECT {TASK_COLS} FROM tasks"))
        .map_err(|e| e.to_string())?;
    let all_tasks = stmt
        .query_map([], row_to_task)
        .map_err(|e| e.to_string())?
        .collect::<Result<Vec<_>, _>>()
        .map_err(|e| e.to_string())?;
    let count = all_tasks.len();

    if is_json {
        let payload = serde_json::json!({
            "app": "TickFlow",
            "version": env!("CARGO_PKG_VERSION"),
            "exportedAt": now_iso(),
            "data": { "tasks": all_tasks }
        });
        std::fs::write(&path, serde_json::to_string_pretty(&payload).unwrap())
            .map_err(|e| e.to_string())?;
    } else {
        let mut csv = String::from("ID,Title,Priority,Due Date,Due Time,Completed,Tags\r\n");
        for t in &all_tasks {
            csv.push_str(&format!(
                "{},\"{}\",{},{},{},{},\"{}\"\r\n",
                t.id,
                t.title.replace('"', "\"\""),
                t.priority,
                t.due_date.as_deref().unwrap_or(""),
                t.due_time.as_deref().unwrap_or(""),
                t.completed,
                t.tags.join("; ").replace('"', "\"\"")
            ));
        }
        std::fs::write(&path, csv).map_err(|e| e.to_string())?;
    }

    Ok(ExportResult {
        canceled: false,
        file_path: Some(path.display().to_string()),
        count: Some(count),
    })
}

#[tauri::command]
pub async fn settings_check_for_updates() -> Result<UpdateCheckResult, String> {
    let current = env!("CARGO_PKG_VERSION").to_string();
    let client = reqwest::Client::new();
    let res = client
        .get("https://api.github.com/repos/Srinjoy-uWu/TickFlow/releases/latest")
        .header("User-Agent", format!("TickFlow/{current}"))
        .send()
        .await;

    if let Ok(resp) = res {
        if let Ok(json) = resp.json::<serde_json::Value>().await {
            let tag = json["tag_name"].as_str().unwrap_or(&current);
            let latest = tag.trim_start_matches(['v', 'V']).to_string();
            let url = json["html_url"]
                .as_str()
                .unwrap_or("https://github.com/Srinjoy-uWu/TickFlow/releases")
                .to_string();
            return Ok(UpdateCheckResult {
                update_available: latest != current,
                current_version: current,
                latest_version: latest,
                release_url: url,
            });
        }
    }

    Ok(UpdateCheckResult {
        current_version: current.clone(),
        latest_version: current,
        update_available: false,
        release_url: "https://github.com/Srinjoy-uWu/TickFlow/releases".into(),
    })
}

// ── AI Planner ───────────────────────────────────────────────────────────────

#[tauri::command]
pub async fn ai_generate_schedule(
    state: State<'_, DbState>,
    prompt: String,
    provider: String,
    mode: String,
) -> Result<GeneratedSchedule, String> {
    let api_key = {
        let conn = state.conn.lock().unwrap();
        read_setting(&conn, &format!("apikey:{provider}"))
            .ok_or_else(|| format!("No API key configured for {provider}"))?
    };

    let sys = format!(
        "You are TickFlow AI Planner. Return ONLY valid JSON matching: {{\"date\":\"YYYY-MM-DD\",\"summary\":\"...\",\"time_blocks\":[{{\"title\":\"...\",\"start_time\":\"HH:MM\",\"end_time\":\"HH:MM\",\"category\":\"Deep Work\",\"priority\":\"high\",\"notes\":\"...\"}}],\"tips\":[\"...\"]}}. Mode: {mode}."
    );
    let raw = call_llm(
        &provider,
        &api_key,
        &sys,
        &[AIChatMessage {
            role: "user".into(),
            content: prompt,
        }],
    )
    .await?;

    let cleaned = extract_json_block(&raw);
    serde_json::from_str::<GeneratedSchedule>(&cleaned)
        .map_err(|e| format!("Failed to parse AI schedule JSON: {e}"))
}

#[tauri::command]
pub async fn ai_chat(
    state: State<'_, DbState>,
    messages: Vec<AIChatMessage>,
    provider: String,
) -> Result<String, String> {
    let api_key = {
        let conn = state.conn.lock().unwrap();
        read_setting(&conn, &format!("apikey:{provider}"))
            .ok_or_else(|| format!("No API key configured for {provider}"))?
    };
    call_llm(
        &provider,
        &api_key,
        "You are TickFlow AI, a concise, practical productivity assistant.",
        &messages,
    )
    .await
}

#[tauri::command]
pub fn ai_import_schedule(
    state: State<DbState>,
    default_date: String,
    blocks: Vec<TimeBlock>,
) -> Result<usize, String> {
    let conn = state.conn.lock().unwrap();
    let now = now_iso();
    let mut imported = 0usize;
    for b in blocks {
        conn.execute(
            "INSERT INTO tasks (title, description, priority, due_date, due_time, tags_json, sort_order, kanban_column, created_at, updated_at)
             VALUES (?1, ?2, ?3, ?4, ?5, '[\"ai-plan\"]', 0, 'todo', ?6, ?6)",
            params![
                b.title,
                b.notes,
                b.priority,
                default_date,
                b.start_time,
                now
            ],
        )
        .map_err(|e| e.to_string())?;
        imported += 1;
    }
    Ok(imported)
}

// ── Floating Widgets ─────────────────────────────────────────────────────────

#[tauri::command]
pub async fn widget_open_pomodoro(app: AppHandle) -> Result<(), String> {
    if let Some(win) = app.get_webview_window("widget-pomodoro") {
        if win.is_visible().unwrap_or(false) {
            let _ = win.hide();
        } else {
            let _ = win.show();
            let _ = win.set_focus();
        }
        return Ok(());
    }
    let _win = WebviewWindowBuilder::new(
        &app,
        "widget-pomodoro",
        WebviewUrl::App("index.html#/widget/pomodoro".into()),
    )
    .title("TickFlow Focus")
    .inner_size(296.0, 176.0)
    .position(80.0, 80.0)
    .resizable(false)
    .decorations(false)
    .transparent(true)
    .always_on_top(true)
    .focused(true)
    .build()
    .map_err(|e| e.to_string())?;

    Ok(())
}

#[tauri::command]
pub async fn widget_open_tasks(app: AppHandle) -> Result<(), String> {
    if let Some(win) = app.get_webview_window("widget-tasks") {
        if win.is_visible().unwrap_or(false) {
            let _ = win.hide();
        } else {
            let _ = win.show();
            let _ = win.set_focus();
        }
        return Ok(());
    }
    let _win = WebviewWindowBuilder::new(
        &app,
        "widget-tasks",
        WebviewUrl::App("index.html#/widget/tasks".into()),
    )
    .title("TickFlow Today")
    .inner_size(330.0, 440.0)
    .min_inner_size(260.0, 280.0)
    .position(120.0, 120.0)
    .decorations(false)
    .transparent(true)
    .always_on_top(true)
    .focused(true)
    .build()
    .map_err(|e| e.to_string())?;

    Ok(())
}

#[tauri::command]
pub fn widget_focus_main(app: AppHandle) {
    if let Some(win) = app.get_webview_window("main") {
        let _ = win.unminimize();
        let _ = win.show();
        let _ = win.set_focus();
    }
}

#[tauri::command]
pub fn widget_notify_tasks_changed(app: AppHandle) {
    let _ = app.emit("tasks-updated", ());
}

#[cfg(target_os = "windows")]
#[tauri::command]
pub fn widget_set_opacity(window: tauri::WebviewWindow, opacity: f64) -> Result<f64, String> {
    use std::ffi::c_void;
    const GWL_EXSTYLE: i32 = -20;
    const WS_EX_LAYERED: isize = 0x0008_0000;
    const LWA_ALPHA: u32 = 0x0000_0002;
    extern "system" {
        fn GetWindowLongPtrW(hwnd: *mut c_void, n_index: i32) -> isize;
        fn SetWindowLongPtrW(hwnd: *mut c_void, n_index: i32, dw_new_long: isize) -> isize;
        fn SetLayeredWindowAttributes(
            hwnd: *mut c_void,
            cr_key: u32,
            b_alpha: u8,
            dw_flags: u32,
        ) -> i32;
    }

    let clamped = opacity.clamp(0.35, 1.0);
    let alpha = (clamped * 255.0).round() as u8;
    let hwnd = window.hwnd().map_err(|e| e.to_string())?.0;
    unsafe {
        let ex = GetWindowLongPtrW(hwnd, GWL_EXSTYLE);
        if (ex & WS_EX_LAYERED) == 0 {
            SetWindowLongPtrW(hwnd, GWL_EXSTYLE, ex | WS_EX_LAYERED);
        }
        SetLayeredWindowAttributes(hwnd, 0, alpha, LWA_ALPHA);
    }
    Ok(clamped)
}

#[cfg(not(target_os = "windows"))]
#[tauri::command]
pub fn widget_set_opacity(_window: tauri::WebviewWindow, opacity: f64) -> Result<f64, String> {
    Ok(opacity.clamp(0.35, 1.0))
}
