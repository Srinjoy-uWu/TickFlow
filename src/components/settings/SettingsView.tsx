import { useState, useEffect } from 'react'
import {
  Check,
  Download,
  FileSpreadsheet,
  FolderOpen,
  Moon,
  Sun,
  Bell,
  Volume2,
  Palette,
  LayoutGrid,
  Info,
  Monitor,
  Power,
  Keyboard,
  RefreshCw,
  ExternalLink,
  Snowflake,
} from 'lucide-react'
import { toast } from 'sonner'
import { useUIStore } from '@stores/ui.store'
import { ACCENT_PRESETS } from '@lib/exportUtils'
import { GlassSelect } from '@components/common/GlassSelect'
import { CloudSyncSection } from '@components/settings/CloudSyncSection'
import type { UpdateCheckResult } from '@lib/updateUtils'
import type { SmartListId, UserPreferences, ViewType } from '@/types'

const STARTUP_LIST_OPTIONS: { value: SmartListId; label: string }[] = [
  { value: 'today', label: 'Today' },
  { value: 'inbox', label: 'Inbox' },
  { value: 'next7days', label: 'Next 7 Days' },
  { value: 'all', label: 'All Tasks' },
]

const DEFAULT_VIEW_OPTIONS: { value: ViewType; label: string }[] = [
  { value: 'list', label: 'List' },
  { value: 'kanban', label: 'Kanban' },
  { value: 'timeline', label: 'Timeline' },
]

/**
 * Phase 5 Settings Panel — Appearance, Accent Themes, Defaults, Notifications & Backup.
 */
export function SettingsView() {
  const {
    theme,
    setTheme,
    accentColor,
    setAccentColor,
    defaultSmartList,
    setDefaultSmartList,
    defaultView,
    setDefaultView,
    notificationsEnabled,
    setNotificationsEnabled,
    soundEnabled,
    setSoundEnabled,
    minimizeToTray,
    setMinimizeToTray,
    launchOnStartup,
    setLaunchOnStartup,
    snowEnabled,
    setSnowEnabled,
  } = useUIStore()

  const [dbPath, setDbPath] = useState<string>('%APPDATA%\\TickFlow\\tickflow.db')
  const [exportingFormat, setExportingFormat] = useState<'json' | 'csv' | null>(null)
  const [checkingUpdate, setCheckingUpdate] = useState(false)
  const [updateResult, setUpdateResult] = useState<UpdateCheckResult | null>(null)

  useEffect(() => {
    window.api.settings
      .getDbPath()
      .then((p) => setDbPath(p))
      .catch(() => {})
  }, [])

  const persistPref = (patch: Partial<UserPreferences>) => {
    window.api.settings.setPreferences(patch).catch(() => {
      toast.error('Could not save preference to database')
    })
  }

  const handleAccentSelect = (hex: string) => {
    setAccentColor(hex)
    persistPref({ accentColor: hex })
  }

  const handleDefaultListChange = (value: SmartListId) => {
    setDefaultSmartList(value)
    persistPref({ defaultSmartList: value })
    toast.success('Default startup list updated')
  }

  const handleDefaultViewChange = (value: ViewType) => {
    setDefaultView(value)
    persistPref({ defaultView: value })
    toast.success('Default view updated')
  }

  const handleToggleNotifications = () => {
    const next = !notificationsEnabled
    setNotificationsEnabled(next)
    persistPref({ notificationsEnabled: next })
  }

  const handleToggleSound = () => {
    const next = !soundEnabled
    setSoundEnabled(next)
    persistPref({ soundEnabled: next })
  }

  const handleToggleMinimizeToTray = () => {
    const next = !minimizeToTray
    setMinimizeToTray(next)
    persistPref({ minimizeToTray: next })
  }

  const handleToggleLaunchOnStartup = () => {
    const next = !launchOnStartup
    setLaunchOnStartup(next)
    persistPref({ launchOnStartup: next })
  }

  const handleCheckUpdates = async () => {
    setCheckingUpdate(true)
    try {
      const result = await window.api.settings.checkForUpdates()
      setUpdateResult(result)
      if (result.updateAvailable) {
        toast.info(`TickFlow v${result.latestVersion} is available!`)
      } else {
        toast.success(`You're on the latest version (v${result.currentVersion})`)
      }
    } catch {
      toast.error('Unable to check for updates right now')
    } finally {
      setCheckingUpdate(false)
    }
  }

  const handleExport = async (format: 'json' | 'csv') => {
    setExportingFormat(format)
    try {
      const result = await window.api.settings.exportData(format)
      if (!result.canceled && result.filePath) {
        toast.success(
          `Exported ${result.count ?? 0} tasks to ${result.filePath.split(/[\\/]/).pop()}`
        )
      }
    } catch {
      toast.error(`Failed to export ${format.toUpperCase()} backup`)
    } finally {
      setExportingFormat(null)
    }
  }

  return (
    <div className="flex-1 overflow-y-auto px-6 pb-10 pt-2">
      <div className="max-w-2xl space-y-6">
        {/* ── Appearance & Accent Theme ───────────────────────────────────── */}
        <SettingsSection
          icon={<Palette size={15} className="text-[var(--color-primary)]" />}
          title="Appearance"
          description="Customize theme mode and accent color"
        >
          <div className="space-y-4">
            {/* Theme toggle */}
            <div>
              <label className="block text-[12px] font-medium text-[var(--color-text-secondary)] mb-2">
                Theme Mode
              </label>
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => setTheme('dark')}
                  className={`icon-touch flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl border text-[13px] font-medium transition-colors ${
                    theme === 'dark'
                      ? 'border-[var(--color-primary)] bg-[var(--color-primary-light)] text-[var(--color-primary)]'
                      : 'border-[var(--color-border)] bg-[var(--color-bg-app)] text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]'
                  }`}
                >
                  <Moon size={15} />
                  <span>Dark (Charcoal)</span>
                </button>

                <button
                  type="button"
                  onClick={() => setTheme('light')}
                  className={`icon-touch flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl border text-[13px] font-medium transition-colors ${
                    theme === 'light'
                      ? 'border-[var(--color-primary)] bg-[var(--color-primary-light)] text-[var(--color-primary)]'
                      : 'border-[var(--color-border)] bg-[var(--color-bg-app)] text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]'
                  }`}
                >
                  <Sun size={15} />
                  <span>Light</span>
                </button>
              </div>
            </div>

            {/* Accent swatches */}
            <div>
              <label className="block text-[12px] font-medium text-[var(--color-text-secondary)] mb-2">
                Accent Color
              </label>
              <div className="flex items-center gap-2.5 flex-wrap">
                {ACCENT_PRESETS.map((preset) => {
                  const isActive = accentColor.toLowerCase() === preset.hex.toLowerCase()
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      title={preset.name}
                      aria-label={`Select ${preset.name} accent`}
                      onClick={() => handleAccentSelect(preset.hex)}
                      className={`icon-touch relative w-8 h-8 rounded-full flex items-center justify-center border-2 transition-transform ${
                        isActive
                          ? 'border-[var(--color-text-primary)] scale-110'
                          : 'border-transparent hover:scale-105'
                      }`}
                      style={{ backgroundColor: preset.hex }}
                    >
                      {isActive && <Check size={14} strokeWidth={2.5} className="text-white" />}
                    </button>
                  )
                })}
              </div>
            </div>

            <div className="border-t border-[var(--color-border)] pt-3">
              <ToggleRow
                icon={<Snowflake size={14} />}
                label="Holiday Snow Effect"
                description="Gentle Christmas & New Year snow overlay across the workspace"
                enabled={snowEnabled}
                onToggle={() => setSnowEnabled(!snowEnabled)}
              />
            </div>
          </div>
        </SettingsSection>

        {/* ── General & Defaults ──────────────────────────────────────────── */}
        <SettingsSection
          icon={<LayoutGrid size={15} className="text-[var(--color-primary)]" />}
          title="General & Defaults"
          description="Choose what opens when you launch TickFlow"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-[12px] font-medium text-[var(--color-text-secondary)] mb-1.5">
                Default Startup List
              </label>
              <GlassSelect
                ariaLabel="Default Startup List"
                value={defaultSmartList}
                options={STARTUP_LIST_OPTIONS}
                onChange={(val) => handleDefaultListChange(val as SmartListId)}
                className="w-full"
              />
            </div>

            <div>
              <label className="block text-[12px] font-medium text-[var(--color-text-secondary)] mb-1.5">
                Default Task View
              </label>
              <GlassSelect
                ariaLabel="Default Task View"
                value={defaultView}
                options={DEFAULT_VIEW_OPTIONS}
                onChange={(val) => handleDefaultViewChange(val as ViewType)}
                className="w-full"
              />
            </div>
          </div>
        </SettingsSection>

        {/* ── Notifications & Sound ───────────────────────────────────────── */}
        <SettingsSection
          icon={<Bell size={15} className="text-[var(--color-primary)]" />}
          title="Notifications & Sound"
          description="Control desktop reminders and audio feedback"
        >
          <div className="space-y-3">
            <ToggleRow
              icon={<Bell size={14} />}
              label="Task & Habit Reminders"
              description="Show desktop notifications for due tasks and focus sessions"
              enabled={notificationsEnabled}
              onToggle={handleToggleNotifications}
            />
            <div className="border-t border-[var(--color-border)]" />
            <ToggleRow
              icon={<Volume2 size={14} />}
              label="Completion & Timer Sounds"
              description="Play subtle audio cues when completing tasks or finishing Pomodoro"
              enabled={soundEnabled}
              onToggle={handleToggleSound}
            />
          </div>
        </SettingsSection>

        {/* ── Data & Backup ───────────────────────────────────────────────── */}
        <SettingsSection
          icon={<FolderOpen size={15} className="text-[var(--color-primary)]" />}
          title="Data & Backup"
          description="Your tasks live locally on your PC — export anytime"
        >
          <div className="space-y-3.5">
            <div className="flex flex-wrap gap-2.5">
              <button
                type="button"
                disabled={exportingFormat !== null}
                onClick={() => handleExport('json')}
                className="icon-touch inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-[13.5px] font-semibold bg-[var(--color-primary)] text-white hover:bg-[var(--color-primary-hover)] disabled:opacity-50"
              >
                <Download size={15} />
                {exportingFormat === 'json' ? 'Exporting…' : 'Export JSON Backup'}
              </button>

              <button
                type="button"
                disabled={exportingFormat !== null}
                onClick={() => handleExport('csv')}
                className="icon-touch inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-[13px] font-medium border border-[var(--color-border)] bg-[var(--color-bg-app)] text-[var(--color-text-primary)] hover:bg-[var(--color-bg-hover)] disabled:opacity-50"
              >
                <FileSpreadsheet size={14} />
                {exportingFormat === 'csv' ? 'Exporting…' : 'Export Tasks CSV'}
              </button>
            </div>

            <div className="rounded-lg bg-[var(--color-bg-app)] border border-[var(--color-border)] px-3 py-2">
              <p className="text-[11px] font-medium text-[var(--color-text-secondary)]">
                Local SQLite Database
              </p>
              <p className="text-[12px] text-[var(--color-text-primary)] font-mono break-all mt-0.5 selectable">
                {dbPath}
              </p>
            </div>
          </div>
        </SettingsSection>

        {/* ── Optional Cloud Sync & Account ──────────────────────────────── */}
        <CloudSyncSection />

        {/* ── Window & System Tray ────────────────────────────────────────── */}
        <SettingsSection
          icon={<Monitor size={15} className="text-[var(--color-primary)]" />}
          title="Window & System Tray"
          description="Control background tray behavior and Windows startup"
        >
          <div className="space-y-3">
            <ToggleRow
              icon={<Monitor size={14} />}
              label="Minimize to System Tray on Close"
              description="Keep TickFlow running in the tray for instant global Quick-Add (Ctrl+Shift+N)"
              enabled={minimizeToTray}
              onToggle={handleToggleMinimizeToTray}
            />
            <div className="border-t border-[var(--color-border)]" />
            <ToggleRow
              icon={<Power size={14} />}
              label="Launch on Windows Startup"
              description="Automatically start TickFlow when you sign in to Windows"
              enabled={launchOnStartup}
              onToggle={handleToggleLaunchOnStartup}
            />
          </div>
        </SettingsSection>

        {/* ── Keyboard Shortcuts ──────────────────────────────────────────── */}
        <SettingsSection
          icon={<Keyboard size={15} className="text-[var(--color-primary)]" />}
          title="Keyboard Shortcuts"
          description="Navigate and capture tasks without leaving the keyboard"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[12px]">
            <ShortcutRow keys="Ctrl + N" action="Focus Quick-Add bar" />
            <ShortcutRow keys="Ctrl + Shift + N" action="Global Quick-Add modal" />
            <ShortcutRow keys="Ctrl + K  /  Ctrl + /" action="Search tasks" />
            <ShortcutRow keys="Ctrl + Shift + P" action="Open Pomodoro Focus" />
            <ShortcutRow keys="Ctrl + 1 – 4" action="Inbox / Today / Tomorrow / Next 7" />
            <ShortcutRow keys="Ctrl + ," action="Open Settings" />
          </div>
        </SettingsSection>

        {/* ── About & Updates ─────────────────────────────────────────────── */}
        <SettingsSection
          icon={<Info size={15} className="text-[var(--color-primary)]" />}
          title="About TickFlow"
          description="Local-first open-source productivity suite"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="text-[12.5px] text-[var(--color-text-secondary)]">
              <p className="text-[var(--color-text-primary)] font-medium">
                TickFlow v0.8.0 · MIT License
              </p>
              <p className="mt-0.5">All data stored offline in local SQLite</p>
            </div>

            <div className="flex items-center gap-2">
              {updateResult?.updateAvailable ? (
                <button
                  type="button"
                  onClick={() => window.api.settings.openExternal(updateResult.releaseUrl)}
                  className="icon-touch inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[12.5px] font-medium bg-[var(--color-primary)] text-white hover:bg-[var(--color-primary-hover)]"
                >
                  <ExternalLink size={13} />
                  Download v{updateResult.latestVersion}
                </button>
              ) : (
                <button
                  type="button"
                  disabled={checkingUpdate}
                  onClick={handleCheckUpdates}
                  className="icon-touch inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[12.5px] font-medium border border-[var(--color-border)] bg-[var(--color-bg-app)] text-[var(--color-text-primary)] hover:bg-[var(--color-bg-hover)] disabled:opacity-50"
                >
                  <RefreshCw size={13} className={checkingUpdate ? 'animate-spin' : ''} />
                  {checkingUpdate ? 'Checking…' : 'Check for Updates'}
                </button>
              )}
            </div>
          </div>
        </SettingsSection>
      </div>
    </div>
  )
}

function ShortcutRow({ keys, action }: { keys: string; action: string }) {
  return (
    <div className="flex items-center justify-between gap-2 rounded-lg bg-[var(--color-bg-app)] border border-[var(--color-border)] px-2.5 py-1.5">
      <span className="text-[var(--color-text-secondary)] truncate">{action}</span>
      <kbd className="shrink-0 px-1.5 py-0.5 rounded bg-[var(--color-bg-surface)] border border-[var(--color-border)] text-[11px] font-mono text-[var(--color-text-primary)]">
        {keys}
      </kbd>
    </div>
  )
}

interface SettingsSectionProps {
  icon: React.ReactNode
  title: string
  description: string
  children: React.ReactNode
}

function SettingsSection({ icon, title, description, children }: SettingsSectionProps) {
  return (
    <section className="rounded-xl border border-[var(--color-border)] bg-[var(--color-bg-sidebar)] p-4">
      <div className="flex items-center gap-2 mb-0.5">
        {icon}
        <h2 className="text-[14px] font-semibold text-[var(--color-text-primary)]">{title}</h2>
      </div>
      <p className="text-[12px] text-[var(--color-text-secondary)] mb-3.5">{description}</p>
      {children}
    </section>
  )
}

interface ToggleRowProps {
  icon: React.ReactNode
  label: string
  description: string
  enabled: boolean
  onToggle: () => void
}

function ToggleRow({ icon, label, description, enabled, onToggle }: ToggleRowProps) {
  return (
    <div className="flex items-center justify-between gap-4">
      <div className="flex items-start gap-2.5 min-w-0">
        <span className="mt-0.5 text-[var(--color-text-secondary)] shrink-0">{icon}</span>
        <div>
          <p className="text-[13px] font-medium text-[var(--color-text-primary)]">{label}</p>
          <p className="text-[11.5px] text-[var(--color-text-secondary)]">{description}</p>
        </div>
      </div>

      <button
        type="button"
        role="switch"
        aria-checked={enabled}
        aria-label={label}
        onClick={onToggle}
        className={`group/toggle relative w-11 h-6 rounded-full shrink-0 transition-all duration-350 ease-[cubic-bezier(0.34,1.56,0.64,1)] active:scale-95 ${
          enabled ? 'bg-[var(--color-primary)]' : 'bg-[var(--color-border)]'
        }`}
      >
        <span
          className={`absolute top-1 left-1 h-4 rounded-full bg-white shadow-sm transition-all duration-350 ease-[cubic-bezier(0.34,1.56,0.64,1)] group-active/toggle:w-5 ${
            enabled
              ? 'w-4 translate-x-5 group-active/toggle:translate-x-4'
              : 'w-4 translate-x-0'
          }`}
        />
      </button>
    </div>
  )
}
