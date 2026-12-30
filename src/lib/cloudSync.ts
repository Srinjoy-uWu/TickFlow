import { createClient, type SupabaseClient, type User } from '@supabase/supabase-js'

const CLOUD_URL_KEY = 'tickflow:cloud-url'
const CLOUD_KEY_KEY = 'tickflow:cloud-anon-key'
const LAST_SYNC_KEY = 'tickflow:last-sync'

export interface CloudConfig {
  url: string
  anonKey: string
}

export function getCloudConfig(): CloudConfig {
  const envUrl = (import.meta as unknown as { env?: Record<string, string> }).env?.VITE_SUPABASE_URL ?? ''
  const envKey = (import.meta as unknown as { env?: Record<string, string> }).env?.VITE_SUPABASE_ANON_KEY ?? ''
  try {
    return {
      url: localStorage.getItem(CLOUD_URL_KEY) || envUrl,
      anonKey: localStorage.getItem(CLOUD_KEY_KEY) || envKey,
    }
  } catch {
    return { url: envUrl, anonKey: envKey }
  }
}

export function saveCloudConfig(config: CloudConfig) {
  try {
    localStorage.setItem(CLOUD_URL_KEY, config.url.trim())
    localStorage.setItem(CLOUD_KEY_KEY, config.anonKey.trim())
  } catch {
    // Ignore storage errors
  }
}

export function getLastSyncTime(): string | null {
  try {
    return localStorage.getItem(LAST_SYNC_KEY)
  } catch {
    return null
  }
}

export function setLastSyncTime(iso: string) {
  try {
    localStorage.setItem(LAST_SYNC_KEY, iso)
  } catch {
    // Ignore storage errors
  }
}

export function createCloudClient(): SupabaseClient | null {
  const { url, anonKey } = getCloudConfig()
  if (!url || !anonKey) return null
  return createClient(url, anonKey, {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
    },
  })
}

/**
 * Supports either an email address or a simple username (mapped to @tickflow.local).
 */
export function normalizeAccountEmail(identifier: string): string {
  const trimmed = identifier.trim().toLowerCase()
  if (!trimmed) return ''
  return trimmed.includes('@') ? trimmed : `${trimmed}@tickflow.local`
}

export async function getCurrentCloudUser(): Promise<User | null> {
  const client = createCloudClient()
  if (!client) return null
  const { data } = await client.auth.getUser()
  return data.user ?? null
}

export async function syncLocalSnapshotToCloud(): Promise<{
  pushed: boolean
  pulledTasks: number
  syncedAt: string
}> {
  const client = createCloudClient()
  if (!client) {
    throw new Error('Add your free Supabase URL & Anon Key first.')
  }

  const { data: userData, error: userErr } = await client.auth.getUser()
  if (userErr || !userData.user) {
    throw new Error('Sign in to sync across devices.')
  }

  const userId = userData.user.id
  const exported = await window.api.settings.exportData('json')
  const localPayload = JSON.parse(exported.content) as {
    tasks?: Array<{ title: string; description?: string; priority?: string; dueDate?: string; completed?: boolean; tags?: string[] }>
    lists?: Array<{ name: string; color?: string }>
  }

  // Pull existing remote backup to merge any missing tasks from other devices
  let pulledTasks = 0
  const { data: remoteRow } = await client
    .from('tickflow_backups')
    .select('payload, updated_at')
    .eq('user_id', userId)
    .maybeSingle()

  if (remoteRow?.payload && Array.isArray(remoteRow.payload.tasks)) {
    const localTitles = new Set((localPayload.tasks ?? []).map((t) => t.title.toLowerCase()))
    for (const remoteTask of remoteRow.payload.tasks as Array<{
      title: string
      description?: string
      priority?: 'none' | 'low' | 'medium' | 'high'
      dueDate?: string
      tags?: string[]
    }>) {
      if (remoteTask.title && !localTitles.has(remoteTask.title.toLowerCase())) {
        await window.api.tasks.create({
          title: remoteTask.title,
          description: remoteTask.description,
          priority: remoteTask.priority ?? 'none',
          dueDate: remoteTask.dueDate,
          tags: remoteTask.tags ?? [],
        })
        pulledTasks++
      }
    }
  }

  // Re-export merged snapshot and push to cloud
  const mergedExport = await window.api.settings.exportData('json')
  const mergedPayload = JSON.parse(mergedExport.content)
  const syncedAt = new Date().toISOString()

  const { error: upsertErr } = await client.from('tickflow_backups').upsert(
    {
      user_id: userId,
      payload: mergedPayload,
      updated_at: syncedAt,
    },
    { onConflict: 'user_id' }
  )

  if (upsertErr) {
    throw new Error(upsertErr.message)
  }

  setLastSyncTime(syncedAt)
  return { pushed: true, pulledTasks, syncedAt }
}
