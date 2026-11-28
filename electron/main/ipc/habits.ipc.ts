import { ipcMain } from 'electron'
import { eq, and, asc, gte } from 'drizzle-orm'
import { format, subDays } from 'date-fns'
import { db } from '../db'
import { habits, habitLogs } from '../db/schema'
import type { CreateHabitInput, HabitLog, HabitWithLogs } from '../../../src/types'

function now(): string {
  return new Date().toISOString()
}

export function registerHabitIpcHandlers() {
  /**
   * Fetch all habits with their logs from the last 45 days and today's check-in count.
   */
  ipcMain.handle('habits:getAll', (): HabitWithLogs[] => {
    const habitRows = db.select().from(habits).orderBy(asc(habits.id)).all()
    const todayStr = format(new Date(), 'yyyy-MM-dd')
    const cutoffStr = format(subDays(new Date(), 45), 'yyyy-MM-dd')

    const recentLogs = db
      .select()
      .from(habitLogs)
      .where(gte(habitLogs.logDate, cutoffStr))
      .all()

    const logsByHabit = new Map<number, HabitLog[]>()
    for (const log of recentLogs) {
      const existing = logsByHabit.get(log.habitId) ?? []
      existing.push({
        id: log.id,
        habitId: log.habitId,
        logDate: log.logDate,
        count: log.count,
        loggedAt: log.loggedAt,
      })
      logsByHabit.set(log.habitId, existing)
    }

    return habitRows.map((row) => {
      const logs = logsByHabit.get(row.id) ?? []
      const todayLog = logs.find((l) => l.logDate === todayStr)
      return {
        id: row.id,
        name: row.name,
        icon: row.icon,
        color: row.color,
        frequency: row.frequency,
        customDays: JSON.parse(row.customDaysJson) as number[],
        targetCount: row.targetCount,
        reminderTime: row.reminderTime,
        createdAt: row.createdAt,
        todayCount: todayLog?.count ?? 0,
        logs,
      }
    })
  })

  ipcMain.handle('habits:create', (_event, input: CreateHabitInput) => {
    const created = db
      .insert(habits)
      .values({
        name: input.name.trim(),
        icon: input.icon ?? '⭐',
        color: input.color ?? '#4772FA',
        frequency: input.frequency ?? 'daily',
        customDaysJson: JSON.stringify(input.customDays ?? []),
        targetCount: Math.max(1, input.targetCount ?? 1),
        reminderTime: input.reminderTime ?? null,
        createdAt: now(),
      })
      .returning()
      .get()

    return {
      ...created,
      customDays: JSON.parse(created.customDaysJson) as number[],
      todayCount: 0,
      logs: [],
    }
  })

  /**
   * Increments check-in count for a habit on the given date (defaults to today).
   * If already at or above targetCount, resets back to 0 so users can toggle off easily.
   */
  ipcMain.handle('habits:toggleCheckIn', (_event, habitId: number, dateStr?: string) => {
    const habit = db.select().from(habits).where(eq(habits.id, habitId)).get()
    if (!habit) throw new Error(`Habit ${habitId} not found`)

    const logDate = dateStr ?? format(new Date(), 'yyyy-MM-dd')
    const existing = db
      .select()
      .from(habitLogs)
      .where(and(eq(habitLogs.habitId, habitId), eq(habitLogs.logDate, logDate)))
      .get()

    if (!existing) {
      db.insert(habitLogs)
        .values({
          habitId,
          logDate,
          count: 1,
          loggedAt: now(),
        })
        .run()
      return { count: 1 }
    }

    const nextCount = existing.count >= habit.targetCount ? 0 : existing.count + 1
    if (nextCount === 0) {
      db.delete(habitLogs).where(eq(habitLogs.id, existing.id)).run()
    } else {
      db.update(habitLogs)
        .set({ count: nextCount, loggedAt: now() })
        .where(eq(habitLogs.id, existing.id))
        .run()
    }

    return { count: nextCount }
  })

  ipcMain.handle('habits:delete', (_event, habitId: number) => {
    db.delete(habits).where(eq(habits.id, habitId)).run()
    return { success: true }
  })
}
