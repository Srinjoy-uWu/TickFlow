import { ipcMain, safeStorage } from 'electron'
import { eq } from 'drizzle-orm'
import { db } from '../db'
import { settings } from '../db/schema'
import type { ApiKeyStatus, LLMProvider } from '../../../src/types'

const KEY_PREFIX = 'apikey:'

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
}
