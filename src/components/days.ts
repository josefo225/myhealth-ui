/*
 * Days as the API writes them ("2026-12-20"). The arithmetic counts them in UTC, where every day has 24 hours:
 * the user's time zone only decides which day is today.
 */

const DAY_MS = 24 * 60 * 60 * 1000

/** Today on the user's device, the day the API asks for. */
export function today(): string {
  const now = new Date()
  return toDay(now.getFullYear(), now.getMonth() + 1, now.getDate())
}

/** The same day some months before, or the last day of that month if it is shorter. */
export function monthsBefore(day: string, months: number): string {
  const [year, month, date] = day.split('-').map(Number)
  const first = new Date(Date.UTC(year, month - 1 - months, 1))
  const lastDate = new Date(Date.UTC(year, month - months, 0)).getUTCDate()
  return toDay(first.getUTCFullYear(), first.getUTCMonth() + 1, Math.min(date, lastDate))
}

/** The days from a fixed day: the difference of two is the real distance between them. */
export function toDayNumber(day: string): number {
  return Date.parse(day) / DAY_MS
}

export function fromDayNumber(dayNumber: number): string {
  return new Date(dayNumber * DAY_MS).toISOString().slice(0, 10)
}

function toDay(year: number, month: number, date: number): string {
  return `${year}-${String(month).padStart(2, '0')}-${String(date).padStart(2, '0')}`
}
