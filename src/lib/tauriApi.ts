import { invoke } from '@tauri-apps/api/core'
import { listen, type UnlistenFn } from '@tauri-apps/api/event'
import { getCurrentWindow } from '@tauri-apps/api/window'

const listeners = new Map<string, Map<(...args: unknown[]) => void, UnlistenFn>>()

/**
 * Installs `window.api` backed by Tauri v2 `invoke()` + window/event APIs
 * so all React components run natively against the Rust backend.
 */
export function installTauriBridge() {
  if (typeof window === 'undefined' || window.api) return

  const currentWin = getCurrentWindow()

  const api: Window['api'] = {
    window: {
      minimise: () => {
        void currentWin.minimize()
      },
      maximise: () => {
        void currentWin.toggleMaximize()
      },
      close: () => {
        void currentWin.close().catch(() => currentWin.destroy())
      },
    },

    widgets: {
      openPomodoro: () => invoke('widget_open_pomodoro'),
      openTasks: () => invoke('widget_open_tasks'),
      closeCurrent: () => {
        void currentWin.close()
      },
      setAlwaysOnTop: async (pinned: boolean) => {
        await currentWin.setAlwaysOnTop(pinned)
        return pinned
      },
      setOpacity: (opacity: number) => invoke<number>('widget_set_opacity', { opacity }),
      focusMain: () => {
        void invoke('widget_focus_main')
      },
      notifyTasksChanged: () => {
        void invoke('widget_notify_tasks_changed')
      },
    },

    tasks: {
      getById: (taskId) => invoke('tasks_get_by_id', { taskId }),
      search: (query) => invoke('tasks_search', { query }),
      getSmartCounts: () => invoke('tasks_get_smart_counts'),
      getAllTags: () => invoke('tasks_get_all_tags'),
      getByTag: (tag) => invoke('tasks_get_by_tag', { tag }),
      getByCustomFilter: (filterJson) =>
        invoke('tasks_get_by_custom_filter', { filterJson }),
      getScheduled: () => invoke('tasks_get_scheduled'),
      getAllForStats: () => invoke('tasks_get_all_for_stats'),
      getByList: (listId) => invoke('tasks_get_by_list', { listId }),
      getBySmartList: (smartListId) =>
        invoke('tasks_get_by_smart_list', { smartListId }),
      getSubtasks: (parentTaskId) =>
        invoke('tasks_get_subtasks', { parentTaskId }),
      create: (input) => invoke('tasks_create', { input }),
      update: (input) => invoke('tasks_update', { input }),
      toggleComplete: (taskId) => invoke('tasks_toggle_complete', { taskId }),
      delete: async (taskId) => ({
        success: await invoke<boolean>('tasks_delete', { taskId }),
      }),
      move: async (taskId, targetListId) => ({
        success: await invoke<boolean>('tasks_move', { taskId, targetListId }),
      }),
      updateKanbanColumn: async (taskId, column) => ({
        success: await invoke<boolean>('tasks_update_kanban_column', {
          taskId,
          column,
        }),
      }),
    },

    lists: {
      getAll: () => invoke('lists_get_all'),
      getSmartLists: () => invoke('lists_get_smart_lists'),
      createSmartList: (input) =>
        invoke('lists_create_smart_list', {
          name: input.name,
          color: input.color,
          filterJson: JSON.stringify(input.filter),
        }),
      create: (input) => invoke('lists_create', input),
      update: (input) => invoke('lists_update', input),
      delete: async (listId) => ({
        success: await invoke<boolean>('lists_delete', { listId }),
      }),
    },

    folders: {
      getAll: () => invoke('folders_get_all'),
      create: (input) => invoke('folders_create', { name: input.name }),
      delete: async (folderId) => ({
        success: await invoke<boolean>('folders_delete', { folderId }),
      }),
    },

    habits: {
      getAll: () => invoke('habits_get_all'),
      create: (input) => invoke('habits_create', input),
      toggleCheckIn: async (habitId, dateStr) => ({
        count: await invoke<number>('habits_toggle_check_in', {
          habitId,
          dateStr,
        }),
      }),
      delete: async (habitId) => ({
        success: await invoke<boolean>('habits_delete', { habitId }),
      }),
    },

    pomodoro: {
      startSession: (input) =>
        invoke('pomodoro_start_session', {
          taskId: input.taskId ?? null,
          durationMinutes: input.durationMinutes,
        }),
      completeSession: (sessionId) =>
        invoke('pomodoro_complete_session', { sessionId }),
      getSessions: (days) => invoke('pomodoro_get_sessions', { days }),
    },

    settings: {
      getApiKeyStatus: () => invoke('settings_get_api_key_status'),
      setApiKey: (provider, apiKey) =>
        invoke('settings_set_api_key', { provider, apiKey }),
      getPreferences: () => invoke('settings_get_preferences'),
      setPreferences: (patch) => invoke('settings_set_preferences', { patch }),
      getDbPath: () => invoke('settings_get_db_path'),
      exportData: (format) => invoke('settings_export_data', { format }),
      checkForUpdates: () => invoke('settings_check_for_updates'),
      openExternal: async (url) => {
        window.open(url, '_blank', 'noopener,noreferrer')
      },
    },

    ai: {
      generateSchedule: (input) => invoke('ai_generate_schedule', input),
      chat: (input) => invoke('ai_chat', input),
      importSchedule: async (input) => ({
        importedCount: await invoke<number>('ai_import_schedule', input),
      }),
    },

    on: (channel, callback) => {
      void listen(channel, (event) => {
        callback(event.payload)
      }).then((unlisten) => {
        let map = listeners.get(channel)
        if (!map) {
          map = new Map()
          listeners.set(channel, map)
        }
        map.set(callback, unlisten)
      })
    },

    off: (channel, callback) => {
      const map = listeners.get(channel)
      const unlisten = map?.get(callback)
      if (unlisten) {
        unlisten()
        map?.delete(callback)
      }
    },
  }

  window.api = api
}
