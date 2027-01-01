const DATE = /^(\d{4})-(\d{2})-(\d{2})$/

/**
 * A day from the API ("2026-12-20") as the user reads it: dd/mm/yy ("20/12/26"), in every browser. It is
 * rearranged as text, because `new Date()` could shift the day. Anything else is shown as it came.
 */
export function formatDate(date: string): string {
  const match = DATE.exec(date)
  return match ? `${match[3]}/${match[2]}/${match[1].slice(2)}` : date
}
