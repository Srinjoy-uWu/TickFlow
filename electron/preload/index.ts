import { contextBridge, ipcRenderer } from 'electron'
import type {
  Task,
  CreateTaskInput,
  UpdateTaskInput,
  SmartListId,
} from '../../src/types'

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

  // ── Tasks ──────────────────────────────────────────────────────────────────
  tasks: {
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

  // ── Events from main → renderer ────────────────────────────────────────────
  on: (channel: string, callback: (...args: unknown[]) => void) => {
    const allowedChannels = ['open-quick-add']
    if (allowedChannels.includes(channel)) {
      ipcRenderer.on(channel, (_event, ...args) => callback(...args))
    }
  },

  off: (channel: string, callback: (...args: unknown[]) => void) => {
    ipcRenderer.removeListener(channel, callback)
  },
})
