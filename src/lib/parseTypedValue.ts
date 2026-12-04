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
 *
 * In a locale that writes the decimal as a comma (de, fr, es, ...), `1,5` is 1.5, `1.234,56` and
 * `1 234,56` are 1234.56, a trailing currency sign (`5 €`) is read, and `15.01.2024` is a date.
 * Elsewhere those forms stay as before.
 */
import { fullYear, toSerial } from './dateSerial'
import { userLocale, decimalMarkOf } from './userLocale'
import { localizeFormula } from './formulaLocale'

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
const DOT_DATE_RE = /^(\d{1,2})\.(\d{1,2})\.(\d{4}|\d{2})$/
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

export interface ParseLocale {
  dateOrder: DateOrder
  decimal: '.' | ','
  /** Thousands separator, used only when the decimal is a comma. */
  group: string
}
/** A locale to read text in: a date order alone, or any of its parts (the rest come from the browser). */
export type LocaleArg = DateOrder | Partial<ParseLocale>

const separatorCache = new Map<string, { decimal: '.' | ','; group: string }>()

/** The decimal and thousands separators of the user's locale. Falls back to US. */
export function localeNumberSeparators(): { decimal: '.' | ','; group: string } {
  const locale = userLocale()
  const cached = separatorCache.get(locale)
  if (cached) return cached
  let found: { decimal: '.' | ','; group: string } = { decimal: '.', group: ',' }
  try {
    const parts = new Intl.NumberFormat(locale).formatToParts(1234567.5)
    if (parts.find((p) => p.type === 'decimal')?.value === ',') {
      found = { decimal: ',', group: parts.find((p) => p.type === 'group')?.value ?? '.' }
    }
  } catch {
    // Unknown locale: keep US separators.
  }
  separatorCache.set(locale, found)
  return found
}
function resolveLocale(arg?: LocaleArg): ParseLocale {
  const given: Partial<ParseLocale> = typeof arg === 'string' ? { dateOrder: arg } : (arg ?? {})
  const sep = localeNumberSeparators()
  const decimal = given.decimal ?? sep.decimal
  return {
    dateOrder: given.dateOrder ?? localeDateOrder(),
    decimal,
    group: given.group ?? (given.decimal ? (decimal === ',' ? '.' : ',') : sep.group),
  }
}

/** Every separator a comma-decimal locale may put between thousands (dot, spaces, apostrophes). */
const GROUP_CHARS = String.raw`[.\s\u00a0\u202f'\u2019]`
const GROUPED_INT_RE = new RegExp(String.raw`^\d{1,3}(?:${GROUP_CHARS}\d{3})+$`)
const NUMBER_CORE_RE = new RegExp(String.raw`\d(?:[\d.,\s\u00a0\u202f'\u2019]*\d)?`)
const SUFFIX_CURRENCY_RE = /^([-+(]?)\s*(\d[\d.,\s\u00a0\u202f'\u2019]*)\s*([$\u00A3\u20AC\u00A5])(\)?)$/

/** One run of digits in a comma-decimal locale, in US form (`1.234,5` is `1,234.5`), or unchanged when it is not a number. */
function usFormOfCore(core: string): string {
  const [intPart, frac, ...extra] = core.split(',')
  if (extra.length > 0 || (frac !== undefined && !/^\d+$/.test(frac))) return core
  let whole: string
  if (/^\d+$/.test(intPart)) whole = intPart
  else if (GROUPED_INT_RE.test(intPart) && new Set(intPart.replace(/\d/g, '')).size === 1) whole = intPart.replace(new RegExp(GROUP_CHARS, 'g'), ',')
  else return core
  return frac === undefined ? whole : `${whole}.${frac}`
}

/**
 * The text with its number written the US way, for locales whose decimal is a comma;
 * unchanged for every other locale. A trailing currency sign moves in front (`5 €` is `€5`).
 */
function usNumberText(t: string, locale: ParseLocale): string {
  if (locale.decimal !== ',') return t
  const suffix = SUFFIX_CURRENCY_RE.exec(t)
  const text = suffix ? `${suffix[1]}${suffix[3]}${suffix[2].trim()}${suffix[4]}` : t
  return text.replace(NUMBER_CORE_RE, usFormOfCore)
}
const orderCache = new Map<string, DateOrder>()

/** The day/month order of the user's locale. Falls back to month first. */
export function localeDateOrder(): DateOrder {
  const locale = userLocale()
  const cached = orderCache.get(locale)
  if (cached) return cached
  let order: DateOrder = 'mdy'
  try {
    const names = new Intl.DateTimeFormat(locale).formatToParts(new Date(2000, 10, 25)).map((p) => p.type)
    if (names.indexOf('day') < names.indexOf('month')) order = 'dmy'
  } catch {
    // Unknown locale: keep month first.
  }
  orderCache.set(locale, order)
  return order
}
/** The serial and format when `text` is a whole date, or null. The locale's order decides `1/2/2024`. */
export function parseDateText(text: string, localeArg?: LocaleArg): { serial: number; numberFormat: string } | null {
  const locale = resolveLocale(localeArg)
  const order = locale.dateOrder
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
  // Dots separate day, month and year where the decimal is a comma (15.01.2024); elsewhere 1.2.24 is not a date.
  m = SLASH_DATE_RE.exec(t) ?? (locale.decimal === ',' ? DOT_DATE_RE.exec(t) : null)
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

export function parseTypedValue(raw: string, localeArg?: LocaleArg): TypedValue {
  const locale = resolveLocale(localeArg)
  if (raw === '') return { value: null }
  if (raw.startsWith("'")) return { value: raw.slice(1) }
  const t = raw.trim()
  if (t === '') return { value: raw }

  const lower = t.toLowerCase()
  if (lower === 'true') return { value: true }
  if (lower === 'false') return { value: false }
  // Numbers are read from `n` (the text with its number in US form); dates and times from `t`.
  const n = usNumberText(t, locale)
  if (PLAIN_NUMBER.test(n)) return { value: Number(n) }

  let m = THOUSANDS_RE.exec(n)
  if (m) {
    const value = (m[1] === '-' ? -1 : 1) * num(m[2] + (m[3] ?? ''))
    return { value, numberFormat: m[3] ? 'number' : 'number-int' }
  }

  m = CURRENCY_RE.exec(n)
  if (m) {
    const body = m[3]
    const balanced = (m[1] === '(') === (m[4] === ')')
    if (balanced && AMOUNT_RE.test(body) && /\d/.test(body)) {
      const negative = m[1] === '(' || m[1] === '-'
      const kind = CURRENCY_FORMAT[m[2]]
      return { value: (negative ? -1 : 1) * num(body), numberFormat: decimals(body) ? kind.fraction : kind.whole }
    }
  }

  m = PERCENT_RE.exec(n)
  if (m) {
    const value = clean((m[1] === '-' ? -1 : 1) * Number(m[2]) / 100)
    return { value, numberFormat: decimals(m[2]) ? 'percent' : 'percent-int' }
  }

  m = PAREN_NEGATIVE_RE.exec(n)
  if (m) return { value: -num(m[1]) }

  const date = parseDateText(t, locale)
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
export function resolveTypedInput(raw: string, existingFormat?: string, locale?: LocaleArg): TypedValue {
  if (existingFormat === 'text') return { value: raw === '' ? null : raw }
  const typed = parseTypedValue(raw, locale)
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
export function resolveAiValue(value: unknown, existingFormat?: string, locale?: LocaleArg): TypedValue {
  if (typeof value !== 'string') return { value: (value ?? null) as TypedValue['value'] }
  if (/^[+-]?0\d+$/.test(value.trim()) || /^\d{16,}$/.test(value.trim())) return { value }
  return resolveTypedInput(value, existingFormat, locale)
}

/** A number as it appears in an edit box: the locale's decimal mark, no grouping, so retyping it reads back the same. */
export function numberEditText(value: number, locale: string = userLocale()): string {
  const text = String(value)
  return decimalMarkOf(locale) === ',' ? text.replace('.', ',') : text
}

/** What the editor and formula bar show for a cell: its formula as the user writes it, else its value (numbers in the locale's form). */
export function cellEditText(cell: { formula?: string | null; value?: string | number | boolean | null } | undefined): string {
  if (cell?.formula) return localizeFormula(cell.formula)
  const value = cell?.value
  if (typeof value === 'number') return numberEditText(value)
  return String(value ?? '')
}