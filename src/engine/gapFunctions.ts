/**
 * Functions the bundled engine lacks or gets wrong, registered over it:
 * - AGGREGATE is missing (`#N/IMPL!`).
 * - TIME returns text ("14:30:00") instead of a day fraction, which breaks
 *   TEXT(TIME(...), ...) and arithmetic that expects a number.
 * TEXT is handled in `textFunction.ts`.
 */
import type { WorkbookApi } from '@ocean8219/formualizer'
import { registerTextFunction } from './textFunction'

const ERROR_RE = /^#(?:REF!|VALUE!|DIV\/0!|NAME\?|NULL!|N\/A|NUM!|SPILL!|CALC!|CIRC!)$/i

/** Thrown inside the helpers; sEngineError turns it into the error value the engine returns. */
class ExcelError extends Error {}
const fail = (code: string) => new ExcelError(code)

/** Run ody, returning an Excel error code (as the engine encodes errors: a string) instead of throwing. */
function asEngineError<T>(body: () => T): T | string {
  try {
    return body()
  } catch (e) {
    if (e instanceof ExcelError) return e.message
    throw e
  }
}

const SECONDS_PER_DAY = 86_400
const MAX_TIME_PART = 32_767

/** TIME(hour, minute, second) as a fraction of a day; hours past 23 wrap, as in Excel. */
export function excelTime(hour: unknown, minute: unknown, second: unknown): number {
  const parts = [hour, minute, second].map((p) => Math.trunc(Number(p ?? 0)))
  if (parts.some((p) => !Number.isFinite(p))) throw fail('#VALUE!')
  if (parts.some((p) => p < 0 || p > MAX_TIME_PART)) throw fail('#NUM!')
  const seconds = parts[0] * 3600 + parts[1] * 60 + parts[2]
  return Number(((seconds % SECONDS_PER_DAY) / SECONDS_PER_DAY).toPrecision(15))
}

/** Every cell value inside the arguments (ranges arrive as 2-D arrays), in order. */
function flatten(args: unknown[]): unknown[] {
  return args.flatMap((a) => (Array.isArray(a) ? flatten(a) : [a]))
}

const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0)
const mean = (xs: number[]) => sum(xs) / xs.length
const sortedAsc = (xs: number[]) => [...xs].sort((a, b) => a - b)

function variance(xs: number[], sample: boolean): number {
  const n = xs.length
  if (n < (sample ? 2 : 1)) throw fail('#DIV/0!')
  const m = mean(xs)
  return sum(xs.map((x) => (x - m) ** 2)) / (sample ? n - 1 : n)
}

/** PERCENTILE.INC / PERCENTILE.EXC over `xs`. */
function percentile(xs: number[], p: number, inclusive: boolean): number {
  const n = xs.length
  if (n === 0 || !Number.isFinite(p)) throw fail('#NUM!')
  const s = sortedAsc(xs)
  const pos = inclusive ? p * (n - 1) + 1 : p * (n + 1)
  if (pos < 1 || pos > n) throw fail('#NUM!')
  const lo = Math.floor(pos)
  const hi = Math.ceil(pos)
  return s[lo - 1] + (pos - lo) * (s[hi - 1] - s[lo - 1])
}

function mode(xs: number[]): number {
  const counts = new Map<number, number>()
  for (const x of xs) counts.set(x, (counts.get(x) ?? 0) + 1)
  let best: number | null = null
  let bestCount = 1
  for (const x of xs) {
    const c = counts.get(x) ?? 0
    if (c > bestCount) { best = x; bestCount = c }
  }
  if (best === null) throw fail('#N/A')
  return best
}

/** Options 2, 3, 6 and 7 skip error values; the rest let an error through. */
const IGNORES_ERRORS = new Set([2, 3, 6, 7])

/**
 * AGGREGATE(function_num, options, ref1, [ref2 ...]) and the array form
 * AGGREGATE(function_num, options, array, k) for 14 to 19.
 *
 * The error-skipping options work. Options that skip hidden rows or nested
 * SUBTOTAL/AGGREGATE cells behave like option 0 and 6 respectively: the engine does
 * not expose row visibility to a function.
 */
export function excelAggregate(fnNum: unknown, options: unknown, ...rest: unknown[]): number {
  const fn = Math.trunc(Number(fnNum))
  const opt = Math.trunc(Number(options))
  if (!Number.isInteger(fn) || fn < 1 || fn > 19) throw fail('#VALUE!')
  if (!Number.isInteger(opt) || opt < 0 || opt > 7) throw fail('#VALUE!')

  const takesK = fn >= 14
  const kArg = takesK ? rest[rest.length - 1] : undefined
  const data = flatten(takesK ? rest.slice(0, -1) : rest)
  if (takesK && (rest.length < 2 || kArg === undefined)) throw fail('#VALUE!')

  const skipErrors = IGNORES_ERRORS.has(opt)
  const kept: unknown[] = []
  for (const v of data) {
    if (typeof v === 'string' && ERROR_RE.test(v)) {
      if (skipErrors) continue
      throw fail(v.toUpperCase())
    }
    kept.push(v)
  }
  const nums = kept.filter((v): v is number => typeof v === 'number' && Number.isFinite(v))
  const k = Number(Array.isArray(kArg) ? flatten([kArg])[0] : kArg)

  switch (fn) {
    case 1: if (nums.length === 0) throw fail('#DIV/0!'); return mean(nums)
    case 2: return nums.length
    case 3: return kept.filter((v) => v !== null && v !== '').length
    case 4: return nums.length ? Math.max(...nums) : 0
    case 5: return nums.length ? Math.min(...nums) : 0
    case 6: return nums.reduce((a, b) => a * b, 1)
    case 7: return Math.sqrt(variance(nums, true))
    case 8: return Math.sqrt(variance(nums, false))
    case 9: return sum(nums)
    case 10: return variance(nums, true)
    case 11: return variance(nums, false)
    case 12: return percentile(nums, 0.5, true)
    case 13: return mode(nums)
    case 14: {
      const s = sortedAsc(nums)
      if (!Number.isInteger(k) || k < 1 || k > s.length) throw fail('#NUM!')
      return s[s.length - k]
    }
    case 15: {
      const s = sortedAsc(nums)
      if (!Number.isInteger(k) || k < 1 || k > s.length) throw fail('#NUM!')
      return s[k - 1]
    }
    case 16: return percentile(nums, k, true)
    case 17: if (!Number.isInteger(k) || k < 0 || k > 4) throw fail('#NUM!'); return percentile(nums, k / 4, true)
    case 18: return percentile(nums, k, false)
    default: if (!Number.isInteger(k) || k < 1 || k > 3) throw fail('#NUM!'); return percentile(nums, k / 4, false)
  }
}

/** Register every override on a new workbook: TEXT, TIME and AGGREGATE. */
export function registerEngineOverrides(wb: Pick<WorkbookApi, 'registerFunction'>): void {
  registerTextFunction(wb)
  // The unit-test stub of the engine has no registerFunction; the real one always does.
  wb.registerFunction?.('TIME', (h, m, s) => asEngineError(() => excelTime(h, m, s)), {
    minArgs: 3, maxArgs: 3, deterministic: true, allowOverrideBuiltin: true,
  })
  wb.registerFunction?.('AGGREGATE', (fn, options, ...rest) => asEngineError(() => excelAggregate(fn, options, ...rest)), {
    minArgs: 3, maxArgs: null, deterministic: true, allowOverrideBuiltin: true,
  })
}
