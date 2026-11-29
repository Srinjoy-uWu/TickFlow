import { ipcMain } from 'electron'
import { eq, isNull } from 'drizzle-orm'
import { format } from 'date-fns'
import { db } from '../db'
import { habits, lists, tasks } from '../db/schema'
import { getDecryptedApiKey } from './settings.ipc'
import {
  calculateDurationMinutes,
  parseAIJsonResponse,
  type GeneratedSchedule,
  type TimeBlock,
} from '../../../src/lib/aiSchemas'
import type { AIChatMessage, LLMProvider } from '../../../src/types'

function buildContextSnapshot(): string {
  const todayStr = format(new Date(), 'yyyy-MM-dd')
  const pendingTasks = db
    .select({
      title: tasks.title,
      priority: tasks.priority,
      dueDate: tasks.dueDate,
      dueTime: tasks.dueTime,
    })
    .from(tasks)
    .where(eq(tasks.completed, false))
    .all()
    .slice(0, 25)

  const habitRows = db
    .select({ name: habits.name, frequency: habits.frequency })
    .from(habits)
    .all()
    .slice(0, 15)

  return [
    `Current date: ${todayStr}`,
    `Pending tasks (${pendingTasks.length}): ${
      pendingTasks.length > 0
        ? pendingTasks
            .map(
              (t) =>
                `- ${t.title} [priority:${t.priority}${t.dueDate ? `, due:${t.dueDate}` : ''}${t.dueTime ? ` ${t.dueTime}` : ''}]`
            )
            .join('\n')
        : 'None'
    }`,
    `Habits (${habitRows.length}): ${
      habitRows.length > 0 ? habitRows.map((h) => `${h.name} (${h.frequency})`).join(', ') : 'None'
    }`,
  ].join('\n\n')
}

async function callLLM(
  provider: LLMProvider,
  apiKey: string,
  systemPrompt: string,
  messages: AIChatMessage[],
  jsonMode: boolean
): Promise<string> {
  if (provider === 'openai') {
    const res = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: 'gpt-4o-mini',
        messages: [{ role: 'system', content: systemPrompt }, ...messages],
        ...(jsonMode ? { response_format: { type: 'json_object' } } : {}),
        temperature: 0.4,
      }),
    })

    if (!res.ok) {
      const errText = await res.text()
      throw new Error(`OpenAI error (${res.status}): ${errText}`)
    }
    const data = (await res.json()) as {
      choices: Array<{ message: { content: string } }>
    }
    return data.choices[0]?.message?.content ?? ''
  }

  if (provider === 'claude') {
    const res = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': apiKey,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify({
        model: 'claude-3-5-sonnet-latest',
        max_tokens: 4096,
        system: systemPrompt,
        messages: messages.map((m) => ({ role: m.role, content: m.content })),
      }),
    })

    if (!res.ok) {
      const errText = await res.text()
      throw new Error(`Claude error (${res.status}): ${errText}`)
    }
    const data = (await res.json()) as {
      content: Array<{ type: string; text?: string }>
    }
    return data.content.find((c) => c.type === 'text')?.text ?? ''
  }

  // Gemini
  const contents = messages.map((m) => ({
    role: m.role === 'assistant' ? 'model' : 'user',
    parts: [{ text: m.content }],
  }))

  const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${encodeURIComponent(apiKey)}`
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: systemPrompt }] },
      contents,
      generationConfig: {
        ...(jsonMode ? { responseMimeType: 'application/json' } : {}),
        temperature: 0.4,
      },
    }),
  })

  if (!res.ok) {
    const errText = await res.text()
    throw new Error(`Gemini error (${res.status}): ${errText}`)
  }
  const data = (await res.json()) as {
    candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>
  }
  return data.candidates?.[0]?.content?.parts?.[0]?.text ?? ''
}

export function registerAIIpcHandlers() {
  ipcMain.handle(
    'ai:generateSchedule',
    async (
      _event,
      input: { prompt: string; provider: LLMProvider; mode: 'daily' | 'weekly' }
    ): Promise<GeneratedSchedule> => {
      const apiKey = getDecryptedApiKey(input.provider)
      if (!apiKey) {
        throw new Error(`No API key configured for ${input.provider}. Add your key in AI Settings first.`)
      }

      const context = buildContextSnapshot()
      const todayStr = format(new Date(), 'yyyy-MM-dd')

      const systemPrompt = [
        'You are TickFlow AI, an expert productivity and time-blocking planner.',
        'Return ONLY valid JSON matching this exact structure (no markdown, no prose):',
        JSON.stringify({
          date: todayStr,
          summary: 'Short 1-2 sentence overview of the plan',
          time_blocks: [
            {
              title: 'Task title',
              date: todayStr,
              start_time: '09:00',
              end_time: '10:30',
              category: 'Deep Work | Meeting | Break | Admin | Exercise | Learning',
              priority: 'high | medium | low | none',
              notes: 'Optional short note',
              list_name: 'Optional list name',
            },
          ],
          tips: ['Short actionable tip'],
        }),
        input.mode === 'weekly'
          ? 'Spread tasks across the upcoming 5-7 days using YYYY-MM-DD in each block date field.'
          : `Schedule realistic non-overlapping time blocks for ${todayStr} including short breaks.`,
        context,
      ].join('\n\n')

      const raw = await callLLM(
        input.provider,
        apiKey,
        systemPrompt,
        [{ role: 'user', content: input.prompt }],
        true
      )

      return parseAIJsonResponse(raw)
    }
  )

  ipcMain.handle(
    'ai:chat',
    async (
      _event,
      input: { messages: AIChatMessage[]; provider: LLMProvider }
    ): Promise<string> => {
      const apiKey = getDecryptedApiKey(input.provider)
      if (!apiKey) {
        throw new Error(`No API key configured for ${input.provider}. Add your key in AI Settings first.`)
      }

      const context = buildContextSnapshot()
      const systemPrompt = [
        'You are TickFlow AI, a concise, practical personal productivity assistant.',
        'Help the user break down goals, prioritize tasks, and plan their day.',
        'Keep answers crisp and actionable.',
        context,
      ].join('\n\n')

      return callLLM(input.provider, apiKey, systemPrompt, input.messages, false)
    }
  )

  ipcMain.handle(
    'ai:importSchedule',
    (
      _event,
      input: { defaultDate: string; blocks: TimeBlock[] }
    ): { importedCount: number } => {
      const allLists = db.select().from(lists).where(isNull(lists.smartFilterJson)).all()
      const timestamp = new Date().toISOString()
      let count = 0

      for (const block of input.blocks) {
        const matchedList = block.list_name
          ? allLists.find((l) => l.name.toLowerCase() === block.list_name?.toLowerCase())
          : undefined

        db.insert(tasks)
          .values({
            title: block.title,
            description: block.notes ?? `[${block.category}] Scheduled by TickFlow AI`,
            listId: matchedList?.id ?? null,
            priority: block.priority,
            dueDate: block.date ?? input.defaultDate,
            dueTime: block.start_time,
            durationMinutes: calculateDurationMinutes(block.start_time, block.end_time),
            tagsJson: JSON.stringify([block.category.toLowerCase().replace(/\s+/g, '-')]),
            createdAt: timestamp,
            updatedAt: timestamp,
          })
          .run()

        count += 1
      }

      return { importedCount: count }
    }
  )
}
