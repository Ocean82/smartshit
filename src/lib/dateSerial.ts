/** Excel serial-date helpers (1900 system), shared by CSV import and typed entry. */

const EXCEL_EPOCH_MS = Date.UTC(1899, 11, 30)

/** Excel serial for a calendar date, or null if the date does not exist (e.g. 2/30). */
export function toSerial(y: number, m: number, d: number): number | null {
  const ms = Date.UTC(y, m - 1, d)
  const back = new Date(ms)
  if (back.getUTCFullYear() !== y || back.getUTCMonth() !== m - 1 || back.getUTCDate() !== d) return null
  return (ms - EXCEL_EPOCH_MS) / 86_400_000
}

/** Two-digit years follow Excel: 00-29 are 2000s, 30-99 are 1900s. */
export function fullYear(y: string): number {
  const n = Number(y)
  return y.length === 4 ? n : n + (n < 30 ? 2000 : 1900)
}

/**
 * Excel serial for a JS Date, read in UTC. Keeps the time of day as a fraction.
 * The formula engine stores local wall-clock time in a Date's UTC fields (verified for
 * TODAY, DATE and NOW), so UTC is the right reading for its values.
 */
export function dateToSerial(date: Date): number {
  return Math.round(((date.getTime() - EXCEL_EPOCH_MS) / 86_400_000) * 1e9) / 1e9
}
