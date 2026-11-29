export interface AccentPreset {
  id: string
  name: string
  hex: string
  hoverHex: string
  lightRgba: string
}

export const ACCENT_PRESETS: AccentPreset[] = [
  {
    id: 'blue',
    name: 'TickFlow Blue',
    hex: '#4772FA',
    hoverHex: '#3759C2',
    lightRgba: 'rgba(71, 114, 250, 0.14)',
  },
  {
    id: 'indigo',
    name: 'Indigo',
    hex: '#7066EE',
    hoverHex: '#5A50D6',
    lightRgba: 'rgba(112, 102, 238, 0.14)',
  },
  {
    id: 'emerald',
    name: 'Emerald',
    hex: '#34C759',
    hoverHex: '#28A745',
    lightRgba: 'rgba(52, 199, 89, 0.14)',
  },
  {
    id: 'amber',
    name: 'Amber',
    hex: '#FF9500',
    hoverHex: '#D97E00',
    lightRgba: 'rgba(255, 149, 0, 0.14)',
  },
  {
    id: 'rose',
    name: 'Rose',
    hex: '#FF3B30',
    hoverHex: '#D62E24',
    lightRgba: 'rgba(255, 59, 48, 0.14)',
  },
  {
    id: 'teal',
    name: 'Teal',
    hex: '#00C7BE',
    hoverHex: '#00A39B',
    lightRgba: 'rgba(0, 199, 190, 0.14)',
  },
]

export function getAccentPreset(hex: string): AccentPreset {
  return (
    ACCENT_PRESETS.find((p) => p.hex.toLowerCase() === hex.toLowerCase()) ??
    ACCENT_PRESETS[0]
  )
}

export function escapeCsvCell(value: unknown): string {
  const str = value === null || value === undefined ? '' : String(value)
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`
  }
  return str
}

export interface CsvTaskRow {
  id: number
  title: string
  description: string | null
  listId: number | null
  priority: string
  dueDate: string | null
  dueTime: string | null
  completed: boolean | number
  completedAt: string | null
  tags: string | string[]
  createdAt: string
}

export function tasksToCsv(rows: CsvTaskRow[]): string {
  const headers = [
    'ID',
    'Title',
    'Description',
    'List ID',
    'Priority',
    'Due Date',
    'Due Time',
    'Completed',
    'Completed At',
    'Tags',
    'Created At',
  ]

  const lines = [headers.join(',')]

  for (const row of rows) {
    let tagsText = ''
    if (Array.isArray(row.tags)) {
      tagsText = row.tags.join('; ')
    } else if (typeof row.tags === 'string') {
      try {
        const parsed = JSON.parse(row.tags)
        tagsText = Array.isArray(parsed) ? parsed.join('; ') : row.tags
      } catch {
        tagsText = row.tags
      }
    }

    const cells = [
      row.id,
      row.title,
      row.description ?? '',
      row.listId ?? '',
      row.priority,
      row.dueDate ?? '',
      row.dueTime ?? '',
      row.completed ? 'true' : 'false',
      row.completedAt ?? '',
      tagsText,
      row.createdAt,
    ].map(escapeCsvCell)

    lines.push(cells.join(','))
  }

  return lines.join('\r\n')
}
