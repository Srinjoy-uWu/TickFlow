import fs from 'node:fs'
import path from 'node:path'
import { app, dialog, ipcMain, safeStorage } from 'electron'
import { eq } from 'drizzle-orm'
import { db } from '../db'
import {
  folders,
  habitLogs,
  habits,
  pomodoroSessions,
  settings,
  lists,
  tasks,
} from '../db/schema'
import { tasksToCsv } from '../../../src/lib/exportUtils'
import type {
  ApiKeyStatus,
  ExportResult,
  LLMProvider,
  UserPreferences,
} from '../../../src/types'

const KEY_PREFIX = 'apikey:'
const PREFS_KEY = 'prefs:app'

const DEFAULT_PREFERENCES: UserPreferences = {
  accentColor: '#4772FA',
  defaultSmartList: 'today',
  defaultView: 'list',
  notificationsEnabled: true,
  soundEnabled: true,
}

function settingKeyFor(provider: LLMProvider): string {
  return `${KEY_PREFIX}${provider}`
}

function now(): string {
  return new Date().toISOString()
}

function encryptValue(plain: string): string {
  if (safeStorage.isEncryptionAvailable()) {
    return `enc:${safeStorage.encryptString(plain).toString('base64')}`
  }
  return `plain:${Buffer.from(plain, 'utf8').toString('base64')}`
}

function decryptValue(stored: string): string {
  if (stored.startsWith('enc:') && safeStorage.isEncryptionAvailable()) {
    const buf = Buffer.from(stored.slice(4), 'base64')
    return safeStorage.decryptString(buf)
  }
  if (stored.startsWith('plain:')) {
    return Buffer.from(stored.slice(6), 'base64').toString('utf8')
  }
  return stored
}

function maskKey(key: string): string {
  if (key.length <= 6) return '••••••'
  return `••••${key.slice(-4)}`
}

/**
 * Main-process-only helper to read a decrypted API key for LLM calls.
 */
export function getDecryptedApiKey(provider: LLMProvider): string | null {
  const row = db
    .select()
    .from(settings)
    .where(eq(settings.key, settingKeyFor(provider)))
    .get()

  if (!row) return null
  try {
    return decryptValue(row.value)
  } catch {
    return null
  }
}

export function registerSettingsIpcHandlers() {
  ipcMain.handle('settings:getApiKeyStatus', (): ApiKeyStatus => {
    const providers: LLMProvider[] = ['openai', 'claude', 'gemini']
    const status: ApiKeyStatus = { openai: null, claude: null, gemini: null }

    for (const p of providers) {
      const key = getDecryptedApiKey(p)
      status[p] = key ? maskKey(key) : null
    }
    return status
  })

  ipcMain.handle(
    'settings:setApiKey',
    (_event, provider: LLMProvider, apiKey: string) => {
      const trimmed = apiKey.trim()
      const keyName = settingKeyFor(provider)

      if (!trimmed) {
        db.delete(settings).where(eq(settings.key, keyName)).run()
        return { configured: false }
      }

      const encrypted = encryptValue(trimmed)
      const timestamp = now()

      const existing = db.select().from(settings).where(eq(settings.key, keyName)).get()
      if (existing) {
        db.update(settings)
          .set({ value: encrypted, updatedAt: timestamp })
          .where(eq(settings.key, keyName))
          .run()
      } else {
        db.insert(settings)
          .values({ key: keyName, value: encrypted, updatedAt: timestamp })
          .run()
      }

      return { configured: true, masked: maskKey(trimmed) }
    }
  )

  ipcMain.handle('settings:getPreferences', (): UserPreferences => {
    const row = db.select().from(settings).where(eq(settings.key, PREFS_KEY)).get()
    if (!row) return DEFAULT_PREFERENCES
    try {
      const parsed = JSON.parse(row.value) as Partial<UserPreferences>
      return { ...DEFAULT_PREFERENCES, ...parsed }
    } catch {
      return DEFAULT_PREFERENCES
    }
  })

  ipcMain.handle(
    'settings:setPreferences',
    (_event, patch: Partial<UserPreferences>): UserPreferences => {
      const row = db.select().from(settings).where(eq(settings.key, PREFS_KEY)).get()
      let current = DEFAULT_PREFERENCES
      if (row) {
        try {
          current = { ...DEFAULT_PREFERENCES, ...JSON.parse(row.value) }
        } catch {
          current = DEFAULT_PREFERENCES
        }
      }

      const next: UserPreferences = { ...current, ...patch }
      const serialized = JSON.stringify(next)
      const timestamp = now()

      if (row) {
        db.update(settings)
          .set({ value: serialized, updatedAt: timestamp })
          .where(eq(settings.key, PREFS_KEY))
          .run()
      } else {
        db.insert(settings)
          .values({ key: PREFS_KEY, value: serialized, updatedAt: timestamp })
          .run()
      }

      return next
    }
  )

  ipcMain.handle('settings:getDbPath', (): string => {
    return path.join(app.getPath('userData'), 'tickflow.db')
  })

  ipcMain.handle(
    'settings:exportData',
    async (_event, exportFormat: 'json' | 'csv'): Promise<ExportResult> => {
      const dateStamp = new Date().toISOString().slice(0, 10)
      const isJson = exportFormat === 'json'
      const defaultName = isJson
        ? `tickflow-backup-${dateStamp}.json`
        : `tickflow-tasks-${dateStamp}.csv`

      const { canceled, filePath } = await dialog.showSaveDialog({
        title: isJson ? 'Export Full JSON Backup' : 'Export Tasks as CSV',
        defaultPath: path.join(app.getPath('documents'), defaultName),
        filters: isJson
          ? [{ name: 'JSON Backup', extensions: ['json'] }]
          : [{ name: 'CSV Spreadsheet', extensions: ['csv'] }],
      })

      if (canceled || !filePath) {
        return { canceled: true }
      }

      const allTasks = db.select().from(tasks).all()

      if (isJson) {
        const payload = {
          app: 'TickFlow',
          version: app.getVersion(),
          exportedAt: now(),
          data: {
            tasks: allTasks,
            lists: db.select().from(lists).all(),
            folders: db.select().from(folders).all(),
            habits: db.select().from(habits).all(),
            habitLogs: db.select().from(habitLogs).all(),
            pomodoroSessions: db.select().from(pomodoroSessions).all(),
          },
        }
        fs.writeFileSync(filePath, JSON.stringify(payload, null, 2), 'utf8')
      } else {
        const csvContent = tasksToCsv(
          allTasks.map((t) => ({
            ...t,
            tags: t.tagsJson,
          }))
        )
        fs.writeFileSync(filePath, csvContent, 'utf8')
      }

      return { canceled: false, filePath, count: allTasks.length }
    }
  )
}
