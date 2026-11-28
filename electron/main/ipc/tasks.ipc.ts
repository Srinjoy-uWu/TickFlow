import { ipcMain } from 'electron'
import { eq, and, isNull, lte, gte, desc, like, or } from 'drizzle-orm'
import { db } from '../db'
import { tasks } from '../db/schema'
import type {
  Task,
  CreateTaskInput,
  UpdateTaskInput,
  SmartListId,
  CustomFilterConfig,
  TagSummary,
} from '../../../src/types'
import { extractUniqueTagsWithCounts, matchesCustomFilter } from '../../../src/lib/filterUtils'

/**
 * Converts a raw database row into a Task object the renderer can consume.
 * Parses the JSON tags string back into a string array.
 */
function rowToTask(row: typeof tasks.$inferSelect): Task {
  return {
    id: row.id,
    title: row.title,
    description: row.description,
    listId: row.listId,
    parentTaskId: row.parentTaskId,
    priority: row.priority,
    dueDate: row.dueDate,
    startDate: row.startDate,
    dueTime: row.dueTime,
    durationMinutes: row.durationMinutes,
    completed: row.completed,
    completedAt: row.completedAt,
    recurrenceRule: row.recurrenceRule,
    tags: JSON.parse(row.tagsJson) as string[],
    sortOrder: row.sortOrder,
    kanbanColumn: row.kanbanColumn,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  }
}

/** Returns the current UTC datetime as an ISO 8601 string. */
function now(): string {
  return new Date().toISOString()
}

// ─────────────────────────────────────────────────────────────────────────────
// Register IPC handlers
// ─────────────────────────────────────────────────────────────────────────────

export function registerTaskIpcHandlers() {
  /**
   * Fetch a single task by ID (used by the right-hand detail inspector).
   */
  ipcMain.handle('tasks:getById', (_event, taskId: number) => {
    const row = db.select().from(tasks).where(eq(tasks.id, taskId)).get()
    return row ? rowToTask(row) : null
  })

  /**
   * Search incomplete and completed top-level tasks by title or description.
   */
  ipcMain.handle('tasks:search', (_event, query: string) => {
    const trimmed = query.trim()
    if (!trimmed) return []

    const pattern = `%${trimmed}%`
    const rows = db
      .select()
      .from(tasks)
      .where(
        and(
          isNull(tasks.parentTaskId),
          or(like(tasks.title, pattern), like(tasks.description, pattern))
        )
      )
      .orderBy(desc(tasks.updatedAt))
      .all()

    return rows.map(rowToTask)
  })

  /**
   * Compute badge counts for built-in Smart Lists in a single query.
   */
  ipcMain.handle('tasks:getSmartCounts', () => {
    const today = new Date()
    const todayStr = today.toISOString().split('T')[0]

    const tomorrow = new Date(today)
    tomorrow.setDate(tomorrow.getDate() + 1)
    const tomorrowStr = tomorrow.toISOString().split('T')[0]

    const in7Days = new Date(today)
    in7Days.setDate(in7Days.getDate() + 7)
    const in7DaysStr = in7Days.toISOString().split('T')[0]

    const active = db
      .select({
        listId: tasks.listId,
        dueDate: tasks.dueDate,
        priority: tasks.priority,
      })
      .from(tasks)
      .where(and(eq(tasks.completed, false), isNull(tasks.parentTaskId)))
      .all()

    return {
      inbox: active.filter((t) => t.listId === null).length,
      today: active.filter((t) => t.dueDate === todayStr).length,
      tomorrow: active.filter((t) => t.dueDate === tomorrowStr).length,
      next7days: active.filter(
        (t) => t.dueDate !== null && t.dueDate >= todayStr && t.dueDate <= in7DaysStr
      ).length,
      all: active.length,
      'high-priority': active.filter((t) => t.priority === 'high').length,
    }
  })

  /**
   * Return all unique tags with their active task counts.
   */
  ipcMain.handle('tasks:getAllTags', (): TagSummary[] => {
    const rows = db
      .select()
      .from(tasks)
      .where(and(eq(tasks.completed, false), isNull(tasks.parentTaskId)))
      .all()
    return extractUniqueTagsWithCounts(rows.map(rowToTask))
  })

  /**
   * Fetch all tasks containing a specific tag.
   */
  ipcMain.handle('tasks:getByTag', (_event, tag: string): Task[] => {
    const target = tag.trim().toLowerCase()
    const rows = db.select().from(tasks).where(isNull(tasks.parentTaskId)).all()
    return rows
      .map(rowToTask)
      .filter((t) => t.tags.some((existing) => existing.toLowerCase() === target))
  })

  /**
   * Fetch tasks matching a saved custom smart filter JSON.
   */
  ipcMain.handle('tasks:getByCustomFilter', (_event, filterJson: string): Task[] => {
    const filter = JSON.parse(filterJson) as CustomFilterConfig
    const rows = db.select().from(tasks).where(isNull(tasks.parentTaskId)).all()
    return rows.map(rowToTask).filter((t) => matchesCustomFilter(t, filter))
  })

  /**
   * Fetch all top-level tasks that have a dueDate or startDate (for Calendar & Timeline views).
   */
  ipcMain.handle('tasks:getScheduled', (): Task[] => {
    const rows = db.select().from(tasks).where(isNull(tasks.parentTaskId)).all()
    return rows.map(rowToTask).filter((t) => t.dueDate !== null || t.startDate !== null)
  })

  /**
   * Fetch all top-level tasks (used by the Statistics dashboard).
   */
  ipcMain.handle('tasks:getAllForStats', (): Task[] => {
    const rows = db.select().from(tasks).where(isNull(tasks.parentTaskId)).all()
    return rows.map(rowToTask)
  })

  /**
   * Fetch tasks for a regular list by its numeric ID.
   */
  ipcMain.handle('tasks:getByList', (_event, listId: number) => {
    const rows = db
      .select()
      .from(tasks)
      .where(and(eq(tasks.listId, listId), isNull(tasks.parentTaskId)))
      .all()

    return rows.map(rowToTask)
  })

  /**
   * Fetch tasks for a built-in smart list (Today, Tomorrow, Next 7 Days, etc.).
   * Smart lists are computed on the fly — no DB row needed.
   */
  ipcMain.handle('tasks:getBySmartList', (_event, smartListId: SmartListId) => {
    const today = new Date()
    const todayStr = today.toISOString().split('T')[0]

    const tomorrow = new Date(today)
    tomorrow.setDate(tomorrow.getDate() + 1)
    const tomorrowStr = tomorrow.toISOString().split('T')[0]

    const in7Days = new Date(today)
    in7Days.setDate(in7Days.getDate() + 7)
    const in7DaysStr = in7Days.toISOString().split('T')[0]

    switch (smartListId) {
      case 'inbox': {
        const rows = db
          .select()
          .from(tasks)
          .where(and(isNull(tasks.listId), eq(tasks.completed, false)))
          .all()
        return rows.map(rowToTask)
      }

      case 'today': {
        const rows = db
          .select()
          .from(tasks)
          .where(and(eq(tasks.dueDate, todayStr), eq(tasks.completed, false)))
          .all()
        return rows.map(rowToTask)
      }

      case 'tomorrow': {
        const rows = db
          .select()
          .from(tasks)
          .where(and(eq(tasks.dueDate, tomorrowStr), eq(tasks.completed, false)))
          .all()
        return rows.map(rowToTask)
      }

      case 'next7days': {
        const rows = db
          .select()
          .from(tasks)
          .where(
            and(
              gte(tasks.dueDate, todayStr),
              lte(tasks.dueDate, in7DaysStr),
              eq(tasks.completed, false)
            )
          )
          .all()
        return rows.map(rowToTask)
      }

      case 'high-priority': {
        const rows = db
          .select()
          .from(tasks)
          .where(and(eq(tasks.priority, 'high'), eq(tasks.completed, false)))
          .all()
        return rows.map(rowToTask)
      }

      case 'completed': {
        const rows = db
          .select()
          .from(tasks)
          .where(eq(tasks.completed, true))
          .orderBy(desc(tasks.completedAt))
          .all()
        return rows.map(rowToTask)
      }

      case 'all': {
        const rows = db
          .select()
          .from(tasks)
          .where(eq(tasks.completed, false))
          .all()
        return rows.map(rowToTask)
      }

      default:
        return []
    }
  })

  /**
   * Fetch direct subtasks of a given parent task.
   */
  ipcMain.handle('tasks:getSubtasks', (_event, parentTaskId: number) => {
    const rows = db
      .select()
      .from(tasks)
      .where(eq(tasks.parentTaskId, parentTaskId))
      .all()

    return rows.map(rowToTask)
  })

  /**
   * Create a new task.
   */
  ipcMain.handle('tasks:create', (_event, input: CreateTaskInput) => {
    const timestamp = now()

    const result = db
      .insert(tasks)
      .values({
        title: input.title,
        description: input.description ?? null,
        listId: input.listId ?? null,
        parentTaskId: input.parentTaskId ?? null,
        priority: input.priority ?? 'none',
        dueDate: input.dueDate ?? null,
        startDate: input.startDate ?? null,
        dueTime: input.dueTime ?? null,
        durationMinutes: input.durationMinutes ?? null,
        recurrenceRule: input.recurrenceRule ?? null,
        tagsJson: JSON.stringify(input.tags ?? []),
        createdAt: timestamp,
        updatedAt: timestamp,
      })
      .returning()
      .get()

    return rowToTask(result)
  })

  /**
   * Update specific fields of an existing task.
   */
  ipcMain.handle('tasks:update', (_event, input: UpdateTaskInput) => {
    const { id, tags, ...rest } = input

    const updated = db
      .update(tasks)
      .set({
        ...rest,
        ...(tags !== undefined ? { tagsJson: JSON.stringify(tags) } : {}),
        updatedAt: now(),
      })
      .where(eq(tasks.id, id))
      .returning()
      .get()

    return rowToTask(updated)
  })

  /**
   * Toggle a task's completion state.
   * When completing a recurring task, generates the next occurrence.
   */
  ipcMain.handle('tasks:toggleComplete', (_event, taskId: number) => {
    const existing = db.select().from(tasks).where(eq(tasks.id, taskId)).get()

    if (!existing) {
      throw new Error(`Task ${taskId} not found`)
    }

    const willBeCompleted = !existing.completed
    const timestamp = now()

    const updated = db
      .update(tasks)
      .set({
        completed: willBeCompleted,
        completedAt: willBeCompleted ? timestamp : null,
        updatedAt: timestamp,
      })
      .where(eq(tasks.id, taskId))
      .returning()
      .get()

    // If the task is recurring and was just completed, create the next occurrence.
    // Recurrence logic is handled separately to keep this handler lean.
    if (willBeCompleted && existing.recurrenceRule) {
      createNextRecurrence(existing)
    }

    return rowToTask(updated)
  })

  /**
   * Permanently delete a task and all its subtasks (cascade handled by DB).
   */
  ipcMain.handle('tasks:delete', (_event, taskId: number) => {
    // Delete subtasks first (self-reference doesn't have DB-level cascade)
    db.delete(tasks).where(eq(tasks.parentTaskId, taskId)).run()
    db.delete(tasks).where(eq(tasks.id, taskId)).run()
    return { success: true }
  })

  /**
   * Move a task to a different list.
   */
  ipcMain.handle('tasks:move', (_event, taskId: number, targetListId: number | null) => {
    db
      .update(tasks)
      .set({ listId: targetListId, updatedAt: now() })
      .where(eq(tasks.id, taskId))
      .run()
    return { success: true }
  })

  /**
   * Update the kanban column for a task (used by drag-and-drop).
   */
  ipcMain.handle('tasks:updateKanbanColumn', (_event, taskId: number, column: string) => {
    db
      .update(tasks)
      .set({ kanbanColumn: column, updatedAt: now() })
      .where(eq(tasks.id, taskId))
      .run()
    return { success: true }
  })
}

/**
 * Creates the next occurrence of a recurring task after it has been completed.
 * Currently handles basic FREQ=DAILY, FREQ=WEEKLY, FREQ=MONTHLY patterns.
 * Full iCal RRULE support will be added in a later phase.
 */
function createNextRecurrence(completedTask: typeof tasks.$inferSelect) {
  if (!completedTask.dueDate || !completedTask.recurrenceRule) return

  const baseDate = new Date(completedTask.dueDate)
  const rule = completedTask.recurrenceRule.toUpperCase()
  const nextDate = new Date(baseDate)

  if (rule.includes('FREQ=DAILY')) {
    nextDate.setDate(nextDate.getDate() + 1)
  } else if (rule.includes('FREQ=WEEKLY')) {
    nextDate.setDate(nextDate.getDate() + 7)
  } else if (rule.includes('FREQ=MONTHLY')) {
    nextDate.setMonth(nextDate.getMonth() + 1)
  } else {
    // Unsupported pattern — skip recurrence creation
    return
  }

  const nextDateStr = nextDate.toISOString().split('T')[0]
  const timestamp = now()

  db.insert(tasks).values({
    title: completedTask.title,
    description: completedTask.description,
    listId: completedTask.listId,
    parentTaskId: null,
    priority: completedTask.priority,
    dueDate: nextDateStr,
    startDate: null,
    dueTime: completedTask.dueTime,
    durationMinutes: completedTask.durationMinutes,
    recurrenceRule: completedTask.recurrenceRule,
    tagsJson: completedTask.tagsJson,
    kanbanColumn: 'todo',
    sortOrder: completedTask.sortOrder,
    createdAt: timestamp,
    updatedAt: timestamp,
  }).run()
}
