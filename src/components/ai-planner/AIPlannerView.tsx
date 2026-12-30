import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  Sparkles,
  KeyRound,
  CalendarPlus,
  Loader2,
  Check,
  MessageSquare,
  CalendarRange,
} from 'lucide-react'
import { toast } from 'sonner'
import { GlassSelect } from '@components/common/GlassSelect'
import { GlidingTabs } from '@components/common/GlidingTabs'
import { AssistantChatPanel } from '@components/ai-planner/AssistantChatPanel'
import type { GeneratedSchedule } from '@lib/aiSchemas'
import type { ApiKeyStatus, LLMProvider } from '@/types'

const PROVIDERS: { id: LLMProvider; label: string; hint: string }[] = [
  { id: 'openai', label: 'OpenAI',  hint: 'gpt-4o-mini' },
  { id: 'claude', label: 'Claude',  hint: 'claude-3-5-sonnet' },
  { id: 'gemini', label: 'Gemini',  hint: 'gemini-2.0-flash' },
]

const CATEGORY_COLORS: Record<string, string> = {
  'Deep Work': '#4772FA',
  Meeting:     '#7066EE',
  Break:       '#34C759',
  Admin:       '#8A8A8E',
  Exercise:    '#FF9500',
  Learning:    '#00C7BE',
}

/**
 * Unified AI Planner view: Schedule Generator (daily/weekly), AI Chat, and API Key Manager.
 */
export function AIPlannerView() {
  const queryClient = useQueryClient()
  const [tab, setTab] = useState<'schedule' | 'chat'>('schedule')
  const [provider, setProvider] = useState<LLMProvider>('openai')
  const [showKeys, setShowKeys] = useState(false)

  // Schedule generator state
  const [mode, setMode] = useState<'daily' | 'weekly'>('daily')
  const [prompt, setPrompt] = useState('')
  const [schedule, setSchedule] = useState<GeneratedSchedule | null>(null)

  // API key input state
  const [keyDraft, setKeyDraft] = useState('')

  const { data: keyStatus } = useQuery<ApiKeyStatus>({
    queryKey: ['settings', 'api-keys'],
    queryFn: () => window.api.settings.getApiKeyStatus(),
  })

  const isCurrentKeyConfigured = Boolean(keyStatus?.[provider])

  const saveKey = useMutation({
    mutationFn: () => window.api.settings.setApiKey(provider, keyDraft),
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ['settings', 'api-keys'] })
      setKeyDraft('')
      setShowKeys(false)
      toast.success(
        res.configured
          ? `${provider.toUpperCase()} API key saved securely`
          : `${provider.toUpperCase()} API key removed`
      )
    },
    onError: (err: Error) => toast.error(err.message),
  })

  const generateSchedule = useMutation({
    mutationFn: () =>
      window.api.ai.generateSchedule({
        prompt: prompt.trim() || 'Plan my pending tasks and habits into a realistic schedule.',
        provider,
        mode,
      }),
    onSuccess: (data) => {
      setSchedule(data)
      toast.success(`Generated ${data.time_blocks.length} time blocks`)
    },
    onError: (err: Error) => toast.error(err.message),
  })

  const importSchedule = useMutation({
    mutationFn: () => {
      if (!schedule) throw new Error('No schedule to import')
      return window.api.ai.importSchedule({
        defaultDate: schedule.date,
        blocks: schedule.time_blocks,
      })
    },
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ['tasks'] })
      queryClient.invalidateQueries({ queryKey: ['lists'] })
      toast.success(`Imported ${res.importedCount} tasks into your calendar`)
    },
    onError: (err: Error) => toast.error(err.message),
  })

  return (
    <div className="flex-1 overflow-y-auto px-6 py-4 space-y-4">
      {/* Top toolbar: Mode tabs + Provider + API Keys */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <GlidingTabs
          value={tab}
          onChange={(val) => setTab(val as 'schedule' | 'chat')}
          options={[
            {
              value: 'schedule',
              label: 'Schedule Planner',
              icon: <CalendarRange size={14} />,
            },
            {
              value: 'chat',
              label: 'AI Chat',
              icon: <MessageSquare size={14} />,
            },
          ]}
        />

        <div className="flex items-center gap-2">
          <GlassSelect
            ariaLabel="LLM Provider"
            value={provider}
            options={PROVIDERS.map((p) => ({
              value: p.id,
              label: `${p.label} (${p.hint}) ${keyStatus?.[p.id] ? '✓' : ''}`,
            }))}
            onChange={(val) => setProvider(val as LLMProvider)}
          />

          <button
            onClick={() => setShowKeys((v) => !v)}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[12.5px] font-medium border transition-colors ${
              isCurrentKeyConfigured
                ? 'border-[var(--color-border)] bg-[var(--color-bg-app)] text-[var(--color-text-primary)] hover:border-[var(--color-primary)]'
                : 'border-[var(--color-primary)] bg-[var(--color-primary-light)] text-[var(--color-primary)]'
            }`}
          >
            <KeyRound size={13} />
            {isCurrentKeyConfigured ? `Key ${keyStatus?.[provider]}` : 'Add API Key'}
          </button>
        </div>
      </div>

      {/* Collapsible API Key drawer */}
      {showKeys && (
        <form
          onSubmit={(e) => {
            e.preventDefault()
            saveKey.mutate()
          }}
          className="animate-fade-scale p-4 rounded-xl bg-[var(--color-bg-app)] border border-[var(--color-border)] space-y-2.5"
        >
          <div className="flex items-center justify-between">
            <span className="text-[13px] font-medium text-[var(--color-text-primary)]">
              {PROVIDERS.find((p) => p.id === provider)?.label} API Key
            </span>
            <span className="text-[11px] text-[var(--color-text-secondary)]">
              Encrypted locally via Windows DPAPI · Never leaves your PC except to {provider}
            </span>
          </div>
          <div className="flex gap-2">
            <input
              type="password"
              value={keyDraft}
              onChange={(e) => setKeyDraft(e.target.value)}
              placeholder={
                isCurrentKeyConfigured
                  ? 'Enter a new key to replace, or leave blank to remove'
                  : `Paste your ${provider} API key...`
              }
              className="flex-1 px-3 py-1.5 rounded-lg bg-[var(--color-bg-surface)] border border-[var(--color-border)] text-[13px] text-[var(--color-text-primary)] outline-none focus:border-[var(--color-primary)]"
            />
            <button
              type="submit"
              disabled={saveKey.isPending}
              className="px-4 py-1.5 rounded-lg text-[13px] font-medium bg-[var(--color-primary)] text-white hover:bg-[var(--color-primary-hover)]"
            >
              {keyDraft.trim() ? 'Save Key' : 'Clear Key'}
            </button>
          </div>
        </form>
      )}

      {/* Tab 1: Schedule Generator */}
      {tab === 'schedule' && (
        <div className="space-y-4">
          <div className="p-4 rounded-xl bg-[var(--color-bg-app)] border border-[var(--color-border)] space-y-3">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setMode('daily')}
                  className={`px-2.5 py-1 rounded-md text-[12px] font-medium ${
                    mode === 'daily'
                      ? 'bg-[var(--color-primary-light)] text-[var(--color-primary)]'
                      : 'text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]'
                  }`}
                >
                  Today&apos;s Plan
                </button>
                <button
                  type="button"
                  onClick={() => setMode('weekly')}
                  className={`px-2.5 py-1 rounded-md text-[12px] font-medium ${
                    mode === 'weekly'
                      ? 'bg-[var(--color-primary-light)] text-[var(--color-primary)]'
                      : 'text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]'
                  }`}
                >
                  7-Day Plan
                </button>
              </div>

              <div className="flex items-center gap-1.5 flex-wrap">
                {[
                  'Focus on high-priority tasks first',
                  'Balance study, breaks & workout',
                  'Deep work morning, admin afternoon',
                ].map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setPrompt(preset)}
                    className="px-2 py-0.5 rounded-full text-[11px] border border-[var(--color-border)] text-[var(--color-text-secondary)] hover:text-[var(--color-primary)] hover:border-[var(--color-primary)] transition-colors"
                  >
                    {preset}
                  </button>
                ))}
              </div>
            </div>

            <textarea
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              rows={3}
              placeholder="Paste your goals, deadlines, energy levels, or constraints... (TickFlow automatically includes your pending tasks & habits)"
              className="w-full px-3 py-2 rounded-lg bg-[var(--color-bg-surface)] border border-[var(--color-border)] text-[13.5px] text-[var(--color-text-primary)] placeholder:text-[var(--color-text-secondary)] outline-none focus:border-[var(--color-primary)] resize-none"
            />

            <div className="flex justify-end">
              <button
                onClick={() => generateSchedule.mutate()}
                disabled={generateSchedule.isPending}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-[13px] font-semibold bg-[var(--color-primary)] text-white hover:bg-[var(--color-primary-hover)] disabled:opacity-60 transition-colors"
              >
                {generateSchedule.isPending ? (
                  <Loader2 size={15} className="animate-spin" />
                ) : (
                  <Sparkles size={15} />
                )}
                {generateSchedule.isPending ? 'Generating...' : 'Generate Schedule'}
              </button>
            </div>
          </div>

          {schedule && (
            <div className="animate-fade-scale p-4 rounded-xl bg-[var(--color-bg-app)] border border-[var(--color-border)] space-y-3">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <div>
                  <h2 className="text-[15px] font-semibold text-[var(--color-text-primary)]">
                    Proposed Schedule · {schedule.date}
                  </h2>
                  <p className="text-[12.5px] text-[var(--color-text-secondary)] mt-0.5">
                    {schedule.summary}
                  </p>
                </div>

                <button
                  onClick={() => importSchedule.mutate()}
                  disabled={importSchedule.isPending || importSchedule.isSuccess}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-[12.5px] font-medium bg-[#34C759] text-white hover:opacity-90 disabled:opacity-60"
                >
                  {importSchedule.isSuccess ? <Check size={14} /> : <CalendarPlus size={14} />}
                  {importSchedule.isSuccess ? 'Imported' : 'Import All to Calendar'}
                </button>
              </div>

              <div className="space-y-1.5">
                {schedule.time_blocks.map((block, idx) => (
                  <div
                    key={`${block.title}-${idx}`}
                    className="flex items-center gap-3 px-3 py-2 rounded-lg bg-[var(--color-bg-surface)] border border-[var(--color-border)]"
                  >
                    <span className="text-[12px] font-mono text-[var(--color-text-secondary)] shrink-0">
                      {block.date ? `${block.date} · ` : ''}
                      {block.start_time}–{block.end_time}
                    </span>
                    <span
                      className="w-2 h-2 rounded-full shrink-0"
                      style={{ backgroundColor: CATEGORY_COLORS[block.category] ?? '#4772FA' }}
                    />
                    <span className="flex-1 text-[13.5px] text-[var(--color-text-primary)] truncate">
                      {block.title}
                    </span>
                    <span className="text-[11px] px-2 py-0.5 rounded-full bg-[var(--color-primary-light)] text-[var(--color-primary)]">
                      {block.category}
                    </span>
                  </div>
                ))}
              </div>

              {schedule.tips.length > 0 && (
                <div className="pt-2 border-t border-[var(--color-border)]">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--color-text-secondary)] mb-1">
                    Tips
                  </p>
                  <ul className="space-y-0.5 text-[12.5px] text-[var(--color-text-secondary)] list-disc list-inside">
                    {schedule.tips.map((tip, i) => (
                      <li key={i}>{tip}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Tab 2: AI Chat (assistant-ui) */}
      {tab === 'chat' && <AssistantChatPanel provider={provider} />}
    </div>
  )
}
