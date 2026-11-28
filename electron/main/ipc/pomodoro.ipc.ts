import { ipcMain } from 'electron'
import { desc, eq, gte } from 'drizzle-orm'
import { subDays } from 'date-fns'
import { db } from '../db'
import { pomodoroSessions } from '../db/schema'
import type { PomodoroSession } from '../../../src/types'

function now(): string {
  return new Date().toISOString()
}

export function registerPomodoroIpcHandlers() {
  ipcMain.handle(
    'pomodoro:startSession',
    (_event, input: { taskId?: number | null; durationMinutes: number }): PomodoroSession => {
      const created = db
        .insert(pomodoroSessions)
        .values({
          taskId: input.taskId ?? null,
          durationMinutes: input.durationMinutes,
          startedAt: now(),
          endedAt: null,
          completed: false,
        })
        .returning()
        .get()

      return created
    }
  )

  ipcMain.handle('pomodoro:completeSession', (_event, sessionId: number): PomodoroSession => {
    const updated = db
      .update(pomodoroSessions)
      .set({ completed: true, endedAt: now() })
      .where(eq(pomodoroSessions.id, sessionId))
      .returning()
      .get()

    return updated
  })

  ipcMain.handle('pomodoro:getSessions', (_event, days = 30): PomodoroSession[] => {
    const cutoff = subDays(new Date(), days).toISOString()
    return db
      .select()
      .from(pomodoroSessions)
      .where(gte(pomodoroSessions.startedAt, cutoff))
      .orderBy(desc(pomodoroSessions.startedAt))
      .all()
  })
}
