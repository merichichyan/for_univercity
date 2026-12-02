import type { ImportantDate } from '../types'
import { parseLocalDate, toYmd } from './format'

/** Next occurrence (today or later) of an important date. Null if a one-off date has passed. */
export function nextOccurrence(d: ImportantDate, from = new Date()): Date | null {
  const today = new Date(from.getFullYear(), from.getMonth(), from.getDate())
  const base = parseLocalDate(d.date)
  if (!d.recurring) return base >= today ? base : null
  const thisYear = new Date(today.getFullYear(), base.getMonth(), base.getDate())
  if (thisYear >= today) return thisYear
  return new Date(today.getFullYear() + 1, base.getMonth(), base.getDate())
}

export function daysUntil(date: Date, from = new Date()) {
  const a = new Date(from.getFullYear(), from.getMonth(), from.getDate()).getTime()
  const b = new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime()
  return Math.round((b - a) / 86_400_000)
}

export function occursOn(d: ImportantDate, day: Date) {
  const base = parseLocalDate(d.date)
  if (d.recurring) return base.getMonth() === day.getMonth() && base.getDate() === day.getDate()
  return toYmd(base) === toYmd(day)
}

export interface UpcomingEvent {
  date: ImportantDate
  on: Date
  inDays: number
  isReminderDue: boolean
}

export function upcoming(dates: ImportantDate[], withinDays = 365, from = new Date()): UpcomingEvent[] {
  return dates
    .map((d) => {
      const on = nextOccurrence(d, from)
      if (!on) return null
      const inDays = daysUntil(on, from)
      return { date: d, on, inDays, isReminderDue: inDays <= d.remindDaysBefore }
    })
    .filter((x): x is UpcomingEvent => !!x && x.inDays <= withinDays)
    .sort((a, b) => a.inDays - b.inDays)
}

export function relativeDays(n: number) {
  if (n === 0) return 'Today'
  if (n === 1) return 'Tomorrow'
  if (n < 7) return `In ${n} days`
  if (n < 14) return 'Next week'
  if (n < 60) return `In ${Math.round(n / 7)} weeks`
  return `In ${Math.round(n / 30)} months`
}

/** Build an .ics file for the user's dates (works today, unlike a live Google sync). */
export function buildIcs(dates: ImportantDate[]) {
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Gift Detective//Gift Calendar//EN', 'CALSCALE:GREGORIAN']
  const stamp = new Date().toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z'
  for (const d of dates) {
    const ymd = d.date.replace(/-/g, '')
    lines.push(
      'BEGIN:VEVENT',
      `UID:${d.id}@giftdetective`,
      `DTSTAMP:${stamp}`,
      `DTSTART;VALUE=DATE:${ymd}`,
      `SUMMARY:${escapeIcs(d.title)}`,
      ...(d.recurring ? ['RRULE:FREQ=YEARLY'] : []),
      ...(d.notes ? [`DESCRIPTION:${escapeIcs(d.notes)}`] : []),
      'BEGIN:VALARM',
      `TRIGGER:-P${Math.max(0, d.remindDaysBefore)}D`,
      'ACTION:DISPLAY',
      `DESCRIPTION:${escapeIcs(d.title)} is coming up`,
      'END:VALARM',
      'END:VEVENT',
    )
  }
  lines.push('END:VCALENDAR')
  return lines.join('\r\n')
}

function escapeIcs(s: string) {
  return s.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\n/g, '\\n')
}
