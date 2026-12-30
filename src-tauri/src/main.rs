#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

mod ai;
mod commands;
mod db;

use db::DbState;
use tauri::{
    menu::{Menu, MenuItem},
    tray::TrayIconBuilder,
    Emitter, Manager,
};
use tauri_plugin_global_shortcut::{Code, GlobalShortcutExt, Modifiers, Shortcut};

fn main() {
    let db_state = DbState::open_default().expect("Failed to open local SQLite database");

    tauri::Builder::default()
        .manage(db_state)
        .plugin(tauri_plugin_global_shortcut::Builder::new().build())
        .setup(|app| {
            // System Tray
            let open_i = MenuItem::with_id(app, "open", "Open TickFlow", true, None::<&str>)?;
            let quick_i = MenuItem::with_id(app, "quick_add", "Quick Add Task", true, None::<&str>)?;
            let pomo_i = MenuItem::with_id(app, "pomo_widget", "Pomodoro Mini Widget", true, None::<&str>)?;
            let tasks_i = MenuItem::with_id(app, "tasks_widget", "Desktop Tasks Widget", true, None::<&str>)?;
            let quit_i = MenuItem::with_id(app, "quit", "Quit TickFlow", true, None::<&str>)?;

            let menu = Menu::with_items(app, &[&open_i, &quick_i, &pomo_i, &tasks_i, &quit_i])?;

            if let Some(icon) = app.default_window_icon().cloned() {
                let _tray = TrayIconBuilder::new()
                    .icon(icon)
                    .tooltip("TickFlow")
                    .menu(&menu)
                    .on_menu_event(|app, event| match event.id.as_ref() {
                        "open" => {
                            if let Some(w) = app.get_webview_window("main") {
                                let _ = w.show();
                                let _ = w.set_focus();
                            }
                        }
                        "quick_add" => {
                            if let Some(w) = app.get_webview_window("main") {
                                let _ = w.show();
                                let _ = w.set_focus();
                                let _ = app.emit("open-quick-add", ());
                            }
                        }
                        "pomo_widget" => {
                            let handle = app.clone();
                            tauri::async_runtime::spawn(async move {
                                let _ = commands::widget_open_pomodoro(handle).await;
                            });
                        }
                        "tasks_widget" => {
                            let handle = app.clone();
                            tauri::async_runtime::spawn(async move {
                                let _ = commands::widget_open_tasks(handle).await;
                            });
                        }
                        "quit" => {
                            app.exit(0);
                        }
                        _ => {}
                    })
                    .build(app)?;
            }

            // Global shortcut: Ctrl+Shift+N
            let shortcut = Shortcut::new(Some(Modifiers::CONTROL | Modifiers::SHIFT), Code::KeyN);
            let handle = app.handle().clone();
            let _ = app.global_shortcut().on_shortcut(shortcut, move |_app, _sc, _ev| {
                if let Some(w) = handle.get_webview_window("main") {
                    let _ = w.show();
                    let _ = w.set_focus();
                }
                let _ = handle.emit("open-quick-add", ());
            });

            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            commands::tasks_get_by_id,
            commands::tasks_search,
            commands::tasks_get_smart_counts,
            commands::tasks_get_all_tags,
            commands::tasks_get_by_tag,
            commands::tasks_get_by_custom_filter,
            commands::tasks_get_scheduled,
            commands::tasks_get_all_for_stats,
            commands::tasks_get_by_list,
            commands::tasks_get_by_smart_list,
            commands::tasks_get_subtasks,
            commands::tasks_create,
            commands::tasks_update,
            commands::tasks_toggle_complete,
            commands::tasks_delete,
            commands::tasks_move,
            commands::tasks_update_kanban_column,
            commands::lists_get_all,
            commands::lists_get_smart_lists,
            commands::lists_create,
            commands::lists_create_smart_list,
            commands::lists_update,
            commands::lists_delete,
            commands::folders_get_all,
            commands::folders_create,
            commands::folders_delete,
            commands::habits_get_all,
            commands::habits_create,
            commands::habits_toggle_check_in,
            commands::habits_delete,
            commands::pomodoro_start_session,
            commands::pomodoro_complete_session,
            commands::pomodoro_get_sessions,
            commands::settings_get_api_key_status,
            commands::settings_set_api_key,
            commands::settings_get_preferences,
            commands::settings_set_preferences,
            commands::settings_get_db_path,
            commands::settings_export_data,
            commands::settings_check_for_updates,
            commands::ai_generate_schedule,
            commands::ai_chat,
            commands::ai_import_schedule,
            commands::widget_open_pomodoro,
            commands::widget_open_tasks,
            commands::widget_focus_main,
            commands::widget_notify_tasks_changed,
            commands::widget_set_opacity,
        ])
        .run(tauri::generate_context!())
        .expect("error while running TickFlow");
}
