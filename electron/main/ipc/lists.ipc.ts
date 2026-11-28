import { ipcMain } from 'electron'
import { eq, asc, and } from 'drizzle-orm'
import { db } from '../db'
import { lists, folders, tasks } from '../db/schema'
import type {
  TaskList,
  Folder,
  CreateListInput,
  CreateFolderInput,
  ViewType,
  CustomFilterConfig,
} from '../../../src/types'

function now(): string {
  return new Date().toISOString()
}

function rowToList(row: typeof lists.$inferSelect, taskCount = 0): TaskList {
  return {
    id: row.id,
    name: row.name,
    color: row.color,
    icon: row.icon,
    folderId: row.folderId,
    viewType: row.viewType,
    sortOrder: row.sortOrder,
    isSmartList: row.isSmartList,
    smartFilterJson: row.smartFilterJson,
    taskCount,
    createdAt: row.createdAt,
  }
}

export function registerListIpcHandlers() {
  /**
   * Fetch all user-created lists along with their active (incomplete) task count.
   */
  ipcMain.handle('lists:getAll', () => {
    const listRows = db
      .select()
      .from(lists)
      .where(eq(lists.isSmartList, false))
      .orderBy(asc(lists.sortOrder), asc(lists.id))
      .all()

    const incompleteTasks = db
      .select({ listId: tasks.listId })
      .from(tasks)
      .where(eq(tasks.completed, false))
      .all()

    const countsByList = new Map<number, number>()
    for (const row of incompleteTasks) {
      if (row.listId !== null) {
        countsByList.set(row.listId, (countsByList.get(row.listId) ?? 0) + 1)
      }
    }

    return listRows.map((row) => rowToList(row, countsByList.get(row.id) ?? 0))
  })

  ipcMain.handle('lists:getSmartLists', (): TaskList[] => {
    const rows = db
      .select()
      .from(lists)
      .where(eq(lists.isSmartList, true))
      .orderBy(asc(lists.sortOrder), asc(lists.id))
      .all()
    return rows.map((row) => rowToList(row, 0))
  })

  ipcMain.handle(
    'lists:createSmartList',
    (_event, input: { name: string; color?: string; filter: CustomFilterConfig }): TaskList => {
      const created = db
        .insert(lists)
        .values({
          name: input.name.trim(),
          color: input.color ?? '#7066EE',
          icon: 'filter',
          isSmartList: true,
          smartFilterJson: JSON.stringify(input.filter),
          createdAt: now(),
        })
        .returning()
        .get()

      return rowToList(created, 0)
    }
  )

  ipcMain.handle('lists:create', (_event, input: CreateListInput) => {
    const created = db
      .insert(lists)
      .values({
        name: input.name.trim(),
        color: input.color ?? '#4772FA',
        icon: input.icon ?? 'list',
        folderId: input.folderId ?? null,
        viewType: input.viewType ?? 'list',
        createdAt: now(),
      })
      .returning()
      .get()

    return rowToList(created, 0)
  })

  ipcMain.handle(
    'lists:update',
    (
      _event,
      input: { id: number; name?: string; color?: string; folderId?: number | null; viewType?: ViewType }
    ) => {
      const { id, ...fields } = input
      const updated = db
        .update(lists)
        .set({
          ...(fields.name !== undefined ? { name: fields.name.trim() } : {}),
          ...(fields.color !== undefined ? { color: fields.color } : {}),
          ...(fields.folderId !== undefined ? { folderId: fields.folderId } : {}),
          ...(fields.viewType !== undefined ? { viewType: fields.viewType } : {}),
        })
        .where(eq(lists.id, id))
        .returning()
        .get()

      return rowToList(updated, 0)
    }
  )

  ipcMain.handle('lists:delete', (_event, listId: number) => {
    // Move tasks from deleted list back to Inbox (listId = null) so no user data is lost
    db.update(tasks)
      .set({ listId: null, updatedAt: now() })
      .where(and(eq(tasks.listId, listId)))
      .run()

    db.delete(lists).where(eq(lists.id, listId)).run()
    return { success: true }
  })

  // ── Folders ─────────────────────────────────────────────────────────────────

  ipcMain.handle('folders:getAll', (): Folder[] => {
    const rows = db.select().from(folders).orderBy(asc(folders.sortOrder), asc(folders.id)).all()
    return rows.map((row) => ({
      id: row.id,
      name: row.name,
      sortOrder: row.sortOrder,
    }))
  })

  ipcMain.handle('folders:create', (_event, input: CreateFolderInput): Folder => {
    const created = db
      .insert(folders)
      .values({
        name: input.name.trim(),
        createdAt: now(),
      })
      .returning()
      .get()

    return {
      id: created.id,
      name: created.name,
      sortOrder: created.sortOrder,
    }
  })

  ipcMain.handle('folders:delete', (_event, folderId: number) => {
    db.update(lists).set({ folderId: null }).where(eq(lists.folderId, folderId)).run()
    db.delete(folders).where(eq(folders.id, folderId)).run()
    return { success: true }
  })
}
