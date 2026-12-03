/**
 * Known formula-engine divergences surfaced at import time.
 *
 * SmartSht evaluates formulas with `@ocean8219/formualizer`, which has open
 * upstream issues for a handful of common Excel patterns (see
 * `docs/formualizer-gaps.md`). Imported files keep Excel's pre-computed values,
 * but once the workbook recalculates, these formulas can produce a different
 * result than Excel did.
 *
 * Date arithmetic (#312) is not listed: the engine still returns a Date type there, but the grid now converts it to Excel's serial number, so no formula shows a wrong result.
 *
 * Every rule here was verified against the bundled engine in
 * `src/engine/knownGaps.realengine.test.ts`. Two upstream issues in the doc
 * (#319 MATCH-blank coercion and #285 COUNTBLANK sparse ranges) do **not**
 * reproduce on 0.9.3, so they are regression guards in that test instead of
 * warnings here — a warning about working formulas would only train users to
 * ignore the card.
 *
 * Deliberately conservative: these matchers only flag patterns that are
 * statically unambiguous. A missed warning is better than crying wolf.
 */

import type { SheetData } from '@/types'

export type KnownEngineIssueRule = 'approx-lookup' | 'wildcard-escape'

export interface KnownEngineIssue {
  rule: KnownEngineIssueRule
  /** Upstream formualizer issue URL. */
  upstreamIssue: string
  title: string
  message: string
  /** Cell ids (A1 notation) whose formula triggered the match. */
  cells: string[]
}

const UPSTREAM = 'https://github.com/psu3d0/formualizer/issues'

const CRITERIA_FUNCTIONS = new Set(['COUNTIF', 'SUMIF', 'COUNTIFS', 'SUMIFS', 'AVERAGEIF', 'AVERAGEIFS'])

interface Call {
  name: string
  args: string[]
  /** Index of the first character of the function name. */
  start: number
  /** Index of the closing parenthesis. */
  end: number
}

/** Split a function-call argument list on top-level commas, ignoring quoted text. */
function splitArgs(text: string): string[] {
  const out: string[] = []
  let depth = 0
  let inQuote = false
  let current = ''
  for (const ch of text) {
    if (ch === '"') inQuote = !inQuote
    if (!inQuote) {
      if (ch === '(') depth++
      else if (ch === ')') depth = Math.max(0, depth - 1)
      else if (ch === ',' && depth === 0) {
        out.push(current.trim())
        current = ''
        continue
      }
    }
    current += ch
  }
  out.push(current.trim())
  return out
}

/**
 * Find every call to one of `names`, with balanced argument extraction.
 * A plain regex cannot do this: argument lists may contain nested calls or
 * commas inside string literals.
 */
function findCalls(formula: string, names: ReadonlySet<string>): Call[] {
  const calls: Call[] = []
  const upper = formula.toUpperCase()

  for (let i = 0; i < formula.length; i++) {
    if (!/[A-Za-z_]/.test(formula[i])) continue

    const nameStart = i
    let nameEnd = i
    while (nameEnd < formula.length && /[A-Za-z0-9_.]/.test(formula[nameEnd])) nameEnd++
    const name = upper.slice(nameStart, nameEnd)
    i = nameEnd - 1
    if (!names.has(name)) continue

    let open = nameEnd
    while (open < formula.length && /\s/.test(formula[open])) open++
    if (formula[open] !== '(') continue

    let depth = 0
    let inQuote = false
    let close = -1
    for (let p = open; p < formula.length; p++) {
      const ch = formula[p]
      if (ch === '"') inQuote = !inQuote
      if (inQuote) continue
      if (ch === '(') depth++
      else if (ch === ')') {
        depth--
        if (depth === 0) {
          close = p
          break
        }
      }
    }
    if (close === -1) continue

    calls.push({ name, args: splitArgs(formula.slice(open + 1, close)), start: nameStart, end: close })
  }

  return calls
}

/** Replace quoted string literals with empty quotes so operators inside text are ignored. */
function isTrueOrMissing(arg: string | undefined): boolean {
  if (arg === undefined || arg === '') return true
  const normalized = arg.toUpperCase()
  return normalized === 'TRUE' || normalized === '1'
}

const DETECTORS: Array<{
  rule: KnownEngineIssueRule
  upstreamIssue: string
  title: string
  message: string
  matches: (formula: string) => boolean
}> = [
  {
    rule: 'approx-lookup',
    upstreamIssue: `${UPSTREAM}/283`,
    title: 'Approximate-mode lookup',
    message:
      'Approximate VLOOKUP/HLOOKUP/MATCH assumes sorted data and can return #N/A or a wrong row on unsorted data. Pass FALSE (or 0) as the last argument for an exact match.',
    matches: (formula) => {
      const calls = findCalls(formula, new Set(['VLOOKUP', 'HLOOKUP', 'MATCH']))
      return calls.some((call) =>
        call.name === 'MATCH' ? isTrueOrMissing(call.args[2]) : isTrueOrMissing(call.args[3]),
      )
    },
  },
  {
    rule: 'wildcard-escape',
    upstreamIssue: `${UPSTREAM}/295`,
    title: 'Wildcard escapes in criteria',
    message:
      'Criteria containing ~, _ or % do not match Excel: ~ escapes are dropped and _ / % are treated as SQL-style wildcards. Excel’s * and ? wildcards do work.',
    matches: (formula) =>
      findCalls(formula, CRITERIA_FUNCTIONS).some((call) =>
        call.args.some((arg) => /^".*[~_%].*"$/.test(arg)),
      ),
  },
]

/** Detect formulas in a sheet that use a pattern with a known engine divergence. */
export function detectKnownEngineIssues(sheet: SheetData): KnownEngineIssue[] {
  const byRule = new Map<KnownEngineIssueRule, KnownEngineIssue>()

  for (const [cellId, cell] of Object.entries(sheet.cells)) {
    if (!cell.formula) continue
    const formula = cell.formula
    for (const detector of DETECTORS) {
      if (!detector.matches(formula)) continue
      const existing = byRule.get(detector.rule)
      if (existing) {
        existing.cells.push(cellId)
      } else {
        byRule.set(detector.rule, {
          rule: detector.rule,
          upstreamIssue: detector.upstreamIssue,
          title: detector.title,
          message: detector.message,
          cells: [cellId],
        })
      }
    }
  }

  return [...byRule.values()]
}
