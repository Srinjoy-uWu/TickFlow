import { useMemo, useRef, useEffect } from 'react'
import {
  AssistantRuntimeProvider,
  ComposerPrimitive,
  MessagePrimitive,
  ThreadPrimitive,
  useLocalRuntime,
  type ChatModelAdapter,
} from '@assistant-ui/react'
import { Send, Sparkles } from 'lucide-react'
import { toast } from 'sonner'
import type { AIChatMessage, LLMProvider } from '@/types'

interface AssistantChatPanelProps {
  provider: LLMProvider
}

function extractText(parts: readonly { type: string; text?: string }[]): string {
  return parts
    .filter((p) => p.type === 'text' && typeof p.text === 'string')
    .map((p) => p.text ?? '')
    .join('\n')
}

/**
 * AI Chat powered by @assistant-ui/react, backed by TickFlow's Rust `ai_chat`
 * command so API keys stay local in SQLite.
 */
export function AssistantChatPanel({ provider }: AssistantChatPanelProps) {
  const providerRef = useRef<LLMProvider>(provider)
  useEffect(() => {
    providerRef.current = provider
  }, [provider])

  const adapter = useMemo<ChatModelAdapter>(
    () => ({
      async run({ messages }) {
        const mapped: AIChatMessage[] = messages
          .filter((m) => m.role === 'user' || m.role === 'assistant')
          .map((m) => ({
            role: m.role as 'user' | 'assistant',
            content: extractText(m.content as readonly { type: string; text?: string }[]),
          }))
          .filter((m) => m.content.trim().length > 0)

        try {
          const reply = await window.api.ai.chat({
            messages: mapped,
            provider: providerRef.current,
          })
          return {
            content: [{ type: 'text' as const, text: reply }],
          }
        } catch (err) {
          const msg = err instanceof Error ? err.message : 'AI request failed'
          toast.error(msg)
          return {
            content: [{ type: 'text' as const, text: `Error: ${msg}` }],
          }
        }
      },
    }),
    []
  )

  const runtime = useLocalRuntime(adapter)

  return (
    <AssistantRuntimeProvider runtime={runtime}>
      <ThreadPrimitive.Root className="flex flex-col h-[520px] rounded-2xl bg-[var(--color-bg-input)] border border-[var(--color-border)] overflow-hidden">
        <ThreadPrimitive.Viewport className="flex-1 overflow-y-auto p-4 space-y-3 fluid-scroll">
          <ThreadPrimitive.Empty>
            <div className="h-full min-h-[380px] flex flex-col items-center justify-center text-center text-[var(--color-text-secondary)]">
              <Sparkles size={26} className="text-[var(--color-accent)] mb-2" />
              <p className="text-[14px] text-[var(--color-text-primary)] font-medium">
                Ask TickFlow AI anything about your tasks or schedule
              </p>
              <p className="text-[12px] mt-1 max-w-sm">
                Powered by assistant-ui. Your pending tasks and habits are shared automatically for context.
              </p>
            </div>
          </ThreadPrimitive.Empty>

          <ThreadPrimitive.Messages
            components={{
              UserMessage: AssistantUserMessage,
              AssistantMessage: AssistantBotMessage,
            }}
          />
        </ThreadPrimitive.Viewport>

        <ComposerPrimitive.Root className="flex items-center gap-2 p-3 border-t border-[var(--color-border)] bg-[var(--color-bg-surface)]">
          <ComposerPrimitive.Input
            placeholder="Ask for a breakdown, prioritization, or study plan..."
            className="flex-1 bg-transparent text-[13.5px] text-[var(--color-text-primary)] placeholder:text-[var(--color-text-secondary)] outline-none resize-none max-h-28"
          />
          <ComposerPrimitive.Send className="icon-touch p-2 rounded-xl bg-[var(--color-primary)] text-white disabled:opacity-45 transition-opacity">
            <Send size={15} />
          </ComposerPrimitive.Send>
        </ComposerPrimitive.Root>
      </ThreadPrimitive.Root>
    </AssistantRuntimeProvider>
  )
}

function AssistantUserMessage() {
  return (
    <MessagePrimitive.Root className="flex justify-end">
      <div className="max-w-[85%] rounded-2xl px-3.5 py-2.5 text-[13.5px] whitespace-pre-wrap bg-[var(--color-primary)] text-white shadow-sm">
        <MessagePrimitive.Parts />
      </div>
    </MessagePrimitive.Root>
  )
}

function AssistantBotMessage() {
  return (
    <MessagePrimitive.Root className="flex justify-start">
      <div className="max-w-[85%] rounded-2xl px-3.5 py-2.5 text-[13.5px] whitespace-pre-wrap bg-[var(--color-bg-popover)] border border-[var(--color-border)] text-[var(--color-text-primary)] shadow-sm">
        <MessagePrimitive.Parts />
      </div>
    </MessagePrimitive.Root>
  )
}
