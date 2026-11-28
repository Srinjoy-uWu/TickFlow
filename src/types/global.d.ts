import type {
  Task,
  CreateTaskInput,
  UpdateTaskInput,
  SmartListId,
} from './types'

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

      tasks: {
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

      on: (channel: string, callback: (...args: unknown[]) => void) => void
      off: (channel: string, callback: (...args: unknown[]) => void) => void
    }
  }
}

export {}
