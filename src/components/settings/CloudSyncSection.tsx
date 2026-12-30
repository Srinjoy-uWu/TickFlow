import { useState, useEffect } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { Cloud, CloudOff, LogIn, LogOut, RefreshCw, ShieldCheck, UserPlus } from 'lucide-react'
import { toast } from 'sonner'
import {
  createCloudClient,
  getCloudConfig,
  normalizeAccountEmail,
  saveCloudConfig,
  syncLocalSnapshotToCloud,
} from '@lib/cloudSync'
import { useAuthStore } from '@stores/auth.store'

const SUPABASE_SCHEMA_SQL = `create table if not exists tickflow_backups (
  user_id uuid primary key references auth.users(id) on delete cascade,
  payload jsonb not null,
  updated_at timestamptz not null default now()
);
alter table tickflow_backups enable row level security;
create policy "Users manage own backup" on tickflow_backups
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);`

/**
 * Optional Free-Tier Cloud Sync & Auth card (offline SQLite remains primary).
 */
export function CloudSyncSection() {
  const queryClient = useQueryClient()
  const { user, lastSyncedAt, isSyncing, setUser, setLastSyncedAt, setSyncing, refreshUser } =
    useAuthStore()

  const initialCfg = getCloudConfig()
  const [cloudUrl, setCloudUrl] = useState(initialCfg.url)
  const [cloudKey, setCloudKey] = useState(initialCfg.anonKey)
  const [showSetup, setShowSetup] = useState(!initialCfg.url || !initialCfg.anonKey)
  const [authMode, setAuthMode] = useState<'signin' | 'signup'>('signin')
  const [identifier, setIdentifier] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    void refreshUser()
  }, [refreshUser])

  const handleSaveConfig = () => {
    saveCloudConfig({ url: cloudUrl, anonKey: cloudKey })
    toast.success('Cloud sync endpoint saved')
    setShowSetup(false)
    void refreshUser()
  }

  const handlePasswordAuth = async (e: React.FormEvent) => {
    e.preventDefault()
    const client = createCloudClient()
    if (!client) {
      setShowSetup(true)
      toast.error('Enter your free Supabase URL & Anon Key first')
      return
    }
    const email = normalizeAccountEmail(identifier)
    if (!email || password.length < 6) {
      toast.error('Enter a username/email and password (6+ chars)')
      return
    }

    setBusy(true)
    try {
      const res =
        authMode === 'signup'
          ? await client.auth.signUp({ email, password })
          : await client.auth.signInWithPassword({ email, password })

      if (res.error) throw res.error
      setUser(res.data.user ?? null)
      toast.success(authMode === 'signup' ? 'Account created & signed in' : 'Signed in')
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Authentication failed')
    } finally {
      setBusy(false)
    }
  }

  const handleGoogleSignIn = async () => {
    const client = createCloudClient()
    if (!client) {
      setShowSetup(true)
      toast.error('Enter your free Supabase URL & Anon Key first')
      return
    }
    setBusy(true)
    try {
      const { error } = await client.auth.signInWithOAuth({ provider: 'google' })
      if (error) throw error
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Google sign-in failed')
    } finally {
      setBusy(false)
    }
  }

  const handleSyncNow = async () => {
    setSyncing(true)
    try {
      const res = await syncLocalSnapshotToCloud()
      setLastSyncedAt(res.syncedAt)
      queryClient.invalidateQueries({ queryKey: ['tasks'] })
      queryClient.invalidateQueries({ queryKey: ['lists'] })
      toast.success(
        res.pulledTasks > 0
          ? `Synced! Merged ${res.pulledTasks} task(s) from cloud.`
          : 'Synced cleanly with cloud.'
      )
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Sync failed')
    } finally {
      setSyncing(false)
    }
  }

  const handleSignOut = async () => {
    const client = createCloudClient()
    if (client) await client.auth.signOut()
    setUser(null)
    toast.success('Signed out (offline mode active)')
  }

  return (
    <section className="rounded-xl border border-[var(--color-border)] bg-[var(--color-bg-sidebar)] p-4 space-y-3.5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 mb-0.5">
            {user ? (
              <Cloud size={15} className="text-[var(--color-primary)]" />
            ) : (
              <CloudOff size={15} className="text-[var(--color-text-secondary)]" />
            )}
            <h2 className="text-[14px] font-semibold text-[var(--color-text-primary)]">
              Account & Cloud Sync (Optional)
            </h2>
          </div>
          <p className="text-[12px] text-[var(--color-text-secondary)]">
            Offline SQLite is always primary. Sign in optionally to sync tasks across devices for free.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowSetup((v) => !v)}
          className="px-2.5 py-1 rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-input)] text-[11.5px] font-medium text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]"
        >
          {showSetup ? 'Hide Setup' : 'Sync Setup'}
        </button>
      </div>

      {showSetup && (
        <div className="p-3 rounded-xl border border-[var(--color-border)] bg-[var(--color-bg-input)] space-y-2.5">
          <p className="text-[11.5px] text-[var(--color-text-secondary)]">
            Connect any free-tier Supabase project (500 MB free, no credit card):
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <input
              type="text"
              value={cloudUrl}
              onChange={(e) => setCloudUrl(e.target.value)}
              placeholder="https://your-project.supabase.co"
              className="px-2.5 py-1.5 rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-surface)] text-[12px] text-[var(--color-text-primary)]"
            />
            <input
              type="password"
              value={cloudKey}
              onChange={(e) => setCloudKey(e.target.value)}
              placeholder="Supabase anon public key"
              className="px-2.5 py-1.5 rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-surface)] text-[12px] text-[var(--color-text-primary)]"
            />
          </div>
          <details className="text-[11px] text-[var(--color-text-secondary)]">
            <summary className="cursor-pointer hover:text-[var(--color-text-primary)]">
              SQL to create free sync table
            </summary>
            <pre className="mt-1.5 p-2 rounded-lg bg-[var(--color-bg-popover)] border border-[var(--color-border)] overflow-x-auto text-[10.5px] selectable">
              {SUPABASE_SCHEMA_SQL}
            </pre>
          </details>
          <button
            type="button"
            onClick={handleSaveConfig}
            className="px-3 py-1.5 rounded-lg bg-[var(--color-primary)] text-white text-[12px] font-medium"
          >
            Save Sync Config
          </button>
        </div>
      )}

      {user ? (
        <div className="flex flex-wrap items-center justify-between gap-3 p-3 rounded-xl border border-[var(--color-border)] bg-[var(--color-bg-input)]">
          <div className="flex items-center gap-2.5 min-w-0">
            <ShieldCheck size={16} className="text-[var(--color-success)] shrink-0" />
            <div className="min-w-0">
              <p className="text-[13px] font-medium text-[var(--color-text-primary)] truncate">
                {user.email?.replace('@tickflow.local', '')}
              </p>
              <p className="text-[11px] text-[var(--color-text-secondary)]">
                {lastSyncedAt
                  ? `Last synced: ${new Date(lastSyncedAt).toLocaleString()}`
                  : 'Connected · Ready to sync'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={isSyncing}
              onClick={handleSyncNow}
              className="icon-touch inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[var(--color-primary)] text-white text-[12px] font-medium disabled:opacity-50"
            >
              <RefreshCw size={13} className={isSyncing ? 'animate-spin' : ''} />
              {isSyncing ? 'Syncing...' : 'Sync Now'}
            </button>
            <button
              type="button"
              onClick={handleSignOut}
              className="icon-touch inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-surface)] text-[12px] font-medium text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]"
            >
              <LogOut size={13} />
              Sign Out
            </button>
          </div>
        </div>
      ) : (
        <form onSubmit={handlePasswordAuth} className="space-y-2.5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <input
              type="text"
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              placeholder="Username or email"
              className="px-3 py-1.5 rounded-xl border border-[var(--color-border)] bg-[var(--color-bg-input)] text-[12.5px] text-[var(--color-text-primary)]"
            />
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Password (6+ characters)"
              className="px-3 py-1.5 rounded-xl border border-[var(--color-border)] bg-[var(--color-bg-input)] text-[12.5px] text-[var(--color-text-primary)]"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="submit"
              disabled={busy}
              className="icon-touch inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-[var(--color-primary)] text-white text-[12.5px] font-medium disabled:opacity-50"
            >
              {authMode === 'signup' ? <UserPlus size={13} /> : <LogIn size={13} />}
              {authMode === 'signup' ? 'Create Account' : 'Sign In'}
            </button>

            <button
              type="button"
              onClick={() => setAuthMode((m) => (m === 'signin' ? 'signup' : 'signin'))}
              className="px-2.5 py-1.5 rounded-xl text-[12px] text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]"
            >
              {authMode === 'signin' ? 'Need an account? Sign Up' : 'Have an account? Sign In'}
            </button>

            <button
              type="button"
              disabled={busy}
              onClick={handleGoogleSignIn}
              className="ml-auto icon-touch px-3 py-1.5 rounded-xl border border-[var(--color-border)] bg-[var(--color-bg-input)] text-[12px] font-medium text-[var(--color-text-primary)] hover:bg-[var(--color-bg-hover)]"
            >
              Continue with Google
            </button>
          </div>
        </form>
      )}
    </section>
  )
}
