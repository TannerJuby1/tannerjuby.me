// Pure logic for the resume page: how periods and entry lines read.
import type { ResumeEntry } from '../notion/types.ts'

const months = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December'
]

// "2023-08-01" -> "August 2023". The string is split, never parsed as a Date,
// so no time zone can move the month.
function monthYear(date: string | undefined): string {
  const match = /^(\d{4})-(\d{2})/.exec(date ?? '')
  const month = match ? months[Number(match[2]) - 1] : undefined

  return match && month ? `${month} ${match[1]}` : ''
}

export function formatPeriod(
  start: string | undefined,
  end: string | undefined
): string {
  const from = monthYear(start)
  const to = monthYear(end)

  if (from) {
    return `${from} – ${to || 'Present'}`
  }

  return to
}

// "Company | Location | Period (Role note)", as the old page wrote it.
export function entryMeta(entry: ResumeEntry): string {
  const line = [
    entry.company,
    entry.location,
    formatPeriod(entry.start, entry.end)
  ]
    .filter(Boolean)
    .join(' | ')

  return entry.roleNote ? `${line} (${entry.roleNote})` : line
}

export function splitEntries(entries: ResumeEntry[]) {
  const byOrder = [...entries].sort((a, b) => a.order - b.order)

  return {
    work: byOrder.filter((entry) => entry.kind === 'Work'),
    education: byOrder.filter((entry) => entry.kind === 'Education')
  }
}
