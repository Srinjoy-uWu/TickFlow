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
        getById: (taskId: number) => Promise<Task | null>
        search: (query: string) => Promise<Task[]>
        getSmartCounts: () => Promise<Record<string, number>>
        getAllTags: () => Promise<TagSummary[]>
        getByTag: (tag: string) => Promise<Task[]>
        getByCustomFilter: (filterJson: string) => Promise<Task[]>
        getScheduled: () => Promise<Task[]>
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

      lists: {
        getAll: () => Promise<TaskList[]>
        getSmartLists: () => Promise<TaskList[]>
        createSmartList: (input: {
          name: string
          color?: string
          filter: CustomFilterConfig
        }) => Promise<TaskList>
        create: (input: CreateListInput) => Promise<TaskList>
        update: (input: {
          id: number
          name?: string
          color?: string
          folderId?: number | null
          viewType?: ViewType
        }) => Promise<TaskList>
        delete: (listId: number) => Promise<{ success: boolean }>
      }

      folders: {
        getAll: () => Promise<Folder[]>
        create: (input: CreateFolderInput) => Promise<Folder>
        delete: (folderId: number) => Promise<{ success: boolean }>
      }

      on: (channel: string, callback: (...args: unknown[]) => void) => void
      off: (channel: string, callback: (...args: unknown[]) => void) => void
    }
  }
}

export {}
