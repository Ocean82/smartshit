/**
 * What a cell holds after the user types or pastes `raw`, the way Excel and
 * Google Sheets read it: `1,200`, `$5`, `12%`, `(30)` and `1/15/2024` become
 * numbers (with the matching display format), `TRUE` a boolean, and anything
 * else stays text. One parser serves typing and pasting, so the same text
 * never becomes two different values.
 *
 * Month/day order follows the browser's locale (`1/2/2024` is Jan 2 in en-US and 1 Feb in en-GB);
 * a date that is impossible in that order is read in the other (`15/1/2024` is always Jan 15).
 * Year-less forms such as `3/4` or `1-2` stay text (they are usually ratios or
 * scores). A leading apostrophe forces text.
 */
import { fullYear, toSerial } from './dateSerial'

export interface TypedValue {
  value: string | number | boolean | null
  /** Display format for the value, from the same list as the Format menu. Absent for plain values. */
  numberFormat?: string
}

const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec']
const CURRENCY_FORMAT: Record<string, { whole: string; fraction: string }> = {
  $: { whole: 'currency-int', fraction: 'currency' },
  '\u00A3': { whole: 'currency-gbp', fraction: 'currency-gbp' },
  '\u20AC': { whole: 'currency-eur', fraction: 'currency-eur' },
  '\u00A5': { whole: 'currency-jpy', fraction: 'currency-jpy' },
}

const PLAIN_NUMBER = /^[+-]?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?$/
/** Digits with optional thousands separators and decimals: `1,200` `1200.5` `.5`. */
const AMOUNT_RE = /^(?:\d{1,3}(?:,\d{3})+|\d+)?(?:\.\d+)?$/
const CURRENCY_RE = /^(\(|[-+])?\s*([$\u00A3\u20AC\u00A5])\s*([\d,.]+)(\))?$/
const THOUSANDS_RE = /^([-+]?)(\d{1,3}(?:,\d{3})+)(\.\d+)?$/
const PERCENT_RE = /^([-+]?)(\d+\.?\d*|\.\d+)\s*%$/
const PAREN_NEGATIVE_RE = /^\((\d+\.?\d*|\.\d+|\d{1,3}(?:,\d{3})+(?:\.\d+)?)\)$/
const SLASH_DATE_RE = /^(\d{1,2})\/(\d{1,2})\/(\d{4}|\d{2})$/
const YMD_SLASH_RE = /^(\d{4})[/.](\d{1,2})[/.](\d{1,2})$/
const ISO_DATE_RE = /^(\d{4})-(\d{1,2})-(\d{1,2})$/
const MONTH_FIRST_RE = /^([A-Za-z]{3,9})\.?\s+(\d{1,2})(?:st|nd|rd|th)?,?\s+(\d{4})$/
const DAY_FIRST_RE = /^(\d{1,2})[\s-]([A-Za-z]{3,9})\.?[\s-],?\s*(\d{4}|\d{2})$/
const TIME_RE = /^(\d{1,2}):(\d{2})(?::(\d{2}))?\s*([AaPp][Mm])?$/

const num = (s: string) => Number(s.replace(/,/g, ''))
/** Avoids 12.3/100 style float noise. */
const clean = (n: number) => Number(n.toPrecision(15))
const decimals = (s: string) => /\.\d/.test(s)

function monthNumber(name: string): number | null {
  const i = MONTHS.indexOf(name.slice(0, 3).toLowerCase())
  if (i < 0) return null
  // Accept "Jan", "January", "Sept"; reject other words that merely start the same.
  const full = ['january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december'][i]
  const lower = name.toLowerCase()
  return lower === full.slice(0, lower.length) || (i === 8 && lower === 'sept') ? i + 1 : null
}

export type DateOrder = 'mdy' | 'dmy'

let cachedOrder: DateOrder | null = null

/** The day/month order of the user's locale, from the browser. Falls back to month first. */
export function localeDateOrder(): DateOrder {
  if (cachedOrder) return cachedOrder
  let order: DateOrder = 'mdy'
  try {
    const locale = typeof navigator !== 'undefined' && navigator.language ? navigator.language : 'en-US'
    const parts = new Intl.DateTimeFormat(locale).formatToParts(new Date(2000, 10, 25))
    const names = parts.map((p) => p.type)
    if (names.indexOf('day') < names.indexOf('month')) order = 'dmy'
  } catch {
    // Unknown locale: keep month first.
  }
  cachedOrder = order
  return order
}

/** The serial and format when `text` is a whole date, or null. `order` decides `1/2/2024`. */
export function parseDateText(text: string, order: DateOrder = localeDateOrder()): { serial: number; numberFormat: string } | null {
  const t = text.trim()
  let m = ISO_DATE_RE.exec(t)
  if (m) {
    const serial = toSerial(Number(m[1]), Number(m[2]), Number(m[3]))
    return serial === null ? null : { serial, numberFormat: 'date-iso' }
  }
  m = YMD_SLASH_RE.exec(t)
  if (m) {
    const serial = toSerial(Number(m[1]), Number(m[2]), Number(m[3]))
    return serial === null ? null : { serial, numberFormat: 'date-iso' }
  }
  m = SLASH_DATE_RE.exec(t)
  if (m) {
    const a = Number(m[1])
    const b = Number(m[2])
    const y = fullYear(m[3])
    const monthFirst = toSerial(y, a, b)
    const dayFirst = toSerial(y, b, a)
    const [first, second] = order === 'dmy' ? ([dayFirst, monthFirst] as const) : ([monthFirst, dayFirst] as const)
    const serial = first ?? second
    if (serial === null) return null
    const usedDayFirst = first !== null ? order === 'dmy' : order !== 'dmy'
    return { serial, numberFormat: usedDayFirst ? 'date-short-eu' : 'date' }
  }
  m = MONTH_FIRST_RE.exec(t)
  if (m) {
    const month = monthNumber(m[1])
    const serial = month === null ? null : toSerial(Number(m[3]), month, Number(m[2]))
    return serial === null ? null : { serial, numberFormat: 'date-long' }
  }
  m = DAY_FIRST_RE.exec(t)
  if (m) {
    const month = monthNumber(m[2])
    const serial = month === null ? null : toSerial(fullYear(m[3]), month, Number(m[1]))
    return serial === null ? null : { serial, numberFormat: 'date-long' }
  }
  return null
}

function parseTime(t: string): TypedValue | null {
  const m = TIME_RE.exec(t)
  if (!m) return null
  let hours = Number(m[1])
  const minutes = Number(m[2])
  const seconds = m[3] === undefined ? 0 : Number(m[3])
  const meridiem = m[4]?.toLowerCase()
  if (minutes > 59 || seconds > 59) return null
  if (meridiem) {
    if (hours < 1 || hours > 12) return null
    hours = (hours % 12) + (meridiem === 'pm' ? 12 : 0)
  } else if (hours > 23) return null
  const value = clean((hours * 3600 + minutes * 60 + seconds) / 86_400)
  const numberFormat = m[3] !== undefined ? 'time-seconds' : meridiem ? 'time' : 'time-24'
  return { value, numberFormat }
}

export function parseTypedValue(raw: string, order?: DateOrder): TypedValue {
  if (raw === '') return { value: null }
  if (raw.startsWith("'")) return { value: raw.slice(1) }
  const t = raw.trim()
  if (t === '') return { value: raw }

  const lower = t.toLowerCase()
  if (lower === 'true') return { value: true }
  if (lower === 'false') return { value: false }
  if (PLAIN_NUMBER.test(t)) return { value: Number(t) }

  let m = THOUSANDS_RE.exec(t)
  if (m) {
    const value = (m[1] === '-' ? -1 : 1) * num(m[2] + (m[3] ?? ''))
    return { value, numberFormat: m[3] ? 'number' : 'number-int' }
  }

  m = CURRENCY_RE.exec(t)
  if (m) {
    const body = m[3]
    const balanced = (m[1] === '(') === (m[4] === ')')
    if (balanced && AMOUNT_RE.test(body) && /\d/.test(body)) {
      const negative = m[1] === '(' || m[1] === '-'
      const kind = CURRENCY_FORMAT[m[2]]
      return { value: (negative ? -1 : 1) * num(body), numberFormat: decimals(body) ? kind.fraction : kind.whole }
    }
  }

  m = PERCENT_RE.exec(t)
  if (m) {
    const value = clean((m[1] === '-' ? -1 : 1) * Number(m[2]) / 100)
    return { value, numberFormat: decimals(m[2]) ? 'percent' : 'percent-int' }
  }

  m = PAREN_NEGATIVE_RE.exec(t)
  if (m) return { value: -num(m[1]) }

  const date = parseDateText(t, order)
  if (date) return { value: date.serial, numberFormat: date.numberFormat }

  const time = parseTime(t)
  if (time) return time

  return { value: raw }
}

/**
 * What to store when `raw` is typed or pasted into a cell that already has
 * `existingFormat`. A cell formatted as Text keeps exactly what was typed, and
 * a cell that already has a number format keeps it (the format is not replaced).
 */
export function resolveTypedInput(raw: string, existingFormat?: string, order?: DateOrder): TypedValue {
  if (existingFormat === 'text') return { value: raw === '' ? null : raw }
  const typed = parseTypedValue(raw, order)
  return existingFormat ? { value: typed.value } : typed
}

const FORMULA_FORMATS: Record<string, string> = {
  TODAY: 'date', DATE: 'date', DATEVALUE: 'date', EDATE: 'date', EOMONTH: 'date', WORKDAY: 'date',
  NOW: 'datetime', TIME: 'time',
}
/** A single call to one of the functions above, optionally followed by `+ n` or `- n`; one level of nested parentheses. */
const FORMULA_FORMAT_RE = /^=\s*([A-Za-z]+)\((?:[^()]|\([^()]*\))*\)\s*(?:[+-]\s*\d+(?:\.\d+)?)?\s*$/

/**
 * The display format Excel gives a formula result on entry: `=TODAY()`, `=DATE(...)`
 * and `=TODAY()+30` show as dates, `=NOW()` as date and time. Anything else, such as
 * `=TODAY()-DATE(2024,1,1)` (a count of days), gets no format.
 */
export function inferFormulaFormat(formula: string): string | undefined {
  const m = FORMULA_FORMAT_RE.exec(formula.trim())
  return m ? FORMULA_FORMATS[m[1].toUpperCase()] : undefined
}

const REF_OFFSET_RE = /^=\s*(\$?[A-Za-z]{1,3}\$?\d{1,7})\s*(?:[+-]\s*\d+(?:\.\d+)?)?\s*$/

/**
 * `=A1`, `=A1+30` and `=A1-7` show in the format of the date or time in A1, as Excel does.
 * `formatOf` returns the number format of a cell by its A1 reference (without `$`).
 */
export function inheritFormulaFormat(formula: string, formatOf: (cellId: string) => string | undefined): string | undefined {
  const m = REF_OFFSET_RE.exec(formula.trim())
  if (!m) return undefined
  const format = formatOf(m[1].replace(/\$/g, '').toUpperCase())
  return format && /^(date|time)/.test(format) ? format : undefined
}

/**
 * A value the assistant (or a script) wrote. Numbers, booleans and null pass through. A string
 * is read as if typed, so ``"1,200"``, ``"12%"`` and ``"2024-01-15"`` become values with a format,
 * except digit strings that are identifiers: a leading zero (``"007"``, ``"02134"``) or 16 or more
 * digits (card numbers lose precision as numbers) stay text.
 */
export function resolveAiValue(value: unknown, existingFormat?: string, order?: DateOrder): TypedValue {
  if (typeof value !== 'string') return { value: (value ?? null) as TypedValue['value'] }
  if (/^[+-]?0\d+$/.test(value.trim()) || /^\d{16,}$/.test(value.trim())) return { value }
  return resolveTypedInput(value, existingFormat, order)
}