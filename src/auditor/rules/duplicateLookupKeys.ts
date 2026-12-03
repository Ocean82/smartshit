/**
 * Rule: Duplicate Lookup Keys
 * Detects an exact-match lookup (VLOOKUP/HLOOKUP with FALSE, MATCH with 0,
 * XLOOKUP) over a key column or row that holds the same key more than once.
 * The lookup returns the first match and ignores the rest, with no error, so a
 * duplicated customer or product code quietly pulls the wrong row.
 *
 * Same-sheet ranges only. Keys compare without regard to case or surrounding
 * spaces, as the lookup functions do. Reported once per key range, however many
 * formulas use it. No automatic fix: which duplicate is right is the user's call.
 */
import type { AuditRule, AuditFinding, AuditContext, CellInfo } from '../types'
import { findingId, findFunctionCalls, refToCell } from '../utils'
import { extractFormulaRefs, refIsOnSheet, type FormulaRef } from '@/lib/formulaRefs'

/** Longest key range checked. */
const MAX_KEYS = 20_000
/** Most duplicated keys named in one message. */
const MAX_LISTED = 5

/** The range holding the keys for an exact-match call, or null when the call is not exact or has no plain range. */
function keyRange(name: string, args: string[], sheetName: string): FormulaRef | null {
  let source: string | undefined
  if (name === 'VLOOKUP' || name === 'HLOOKUP') {
    if (!['FALSE', '0'].includes(args[3]?.toUpperCase())) return null
    source = args[1]
  } else if (name === 'MATCH') {
    if (args[2] !== '0') return null
    source = args[1]
  } else {
    // XLOOKUP matches exactly unless the fifth argument says otherwise.
    if (args[4] !== undefined && args[4] !== '0') return null
    source = args[1]
  }
  if (!source) return null
  const refs = extractFormulaRefs(source)
  // A plain range argument, not a computed one such as OFFSET(...) or A1:A9&B1:B9.
  const only = refs.length === 1 && !/[(&]/.test(source) ? refs[0] : null
  if (!only || !only.isRange || !refIsOnSheet(only, sheetName)) return null
  if (name === 'VLOOKUP') return { ...only, endCol: only.startCol }
  if (name === 'HLOOKUP') return { ...only, endRow: only.startRow }
  return only
}

export const duplicateLookupKeysRule: AuditRule = {
  id: 'duplicate-lookup-keys',
  name: 'Duplicate Lookup Keys',
  description: 'Detects exact-match lookups over a key range that repeats a key',
  defaultSeverity: 'medium',
  run(ctx: AuditContext): AuditFinding[] {
    const findings: AuditFinding[] = []
    const seenRanges = new Set<string>()
    for (const cell of ctx.formulaCells) {
      if (!cell.formula) continue
      for (const call of findFunctionCalls(cell.formula, ['VLOOKUP', 'HLOOKUP', 'MATCH', 'XLOOKUP'])) {
        const range = keyRange(call.name, call.args, ctx.sheetName)
        if (!range) continue
        const rangeKey = `${range.startRow},${range.startCol},${range.endRow},${range.endCol}`
        if (seenRanges.has(rangeKey)) continue
        seenRanges.add(rangeKey)
        if ((range.endRow - range.startRow + 1) * (range.endCol - range.startCol + 1) > MAX_KEYS) continue

        const byKey = new Map<string, CellInfo[]>()
        for (let row = range.startRow; row <= range.endRow; row++) {
          for (let col = range.startCol; col <= range.endCol; col++) {
            const key = ctx.getCellAt(row, col)
            if (!key || key.type === 'formula' || key.rawValue === null || key.rawValue === '') continue
            const normal = String(key.rawValue).trim().toLowerCase()
            if (normal === '') continue
            byKey.set(normal, [...(byKey.get(normal) ?? []), key])
          }
        }
        const dupes = [...byKey.entries()].filter(([, keys]) => keys.length > 1)
        if (dupes.length === 0) continue

        const keyCells = dupes.flatMap(([, keys]) => keys)
        const named = dupes.slice(0, MAX_LISTED).map(([k, keys]) => `"${k}" (${keys.map((c) => c.cellId).join(', ')})`).join('; ')
        const where = `${refToCell(range.startRow, range.startCol)}:${refToCell(range.endRow, range.endCol)}`
        findings.push({
          id: findingId(),
          ruleId: 'duplicate-lookup-keys',
          severity: 'medium',
          title: `${dupes.length} duplicated lookup ${dupes.length === 1 ? 'key' : 'keys'} in ${where}`,
          message: `${cell.cellId} looks up keys in ${where}, which repeats ${named}${dupes.length > MAX_LISTED ? `, and ${dupes.length - MAX_LISTED} more` : ''}. An exact lookup returns the first match and ignores the others, with no error. Formula: =${cell.formula}`,
          cells: [cell, ...keyCells.slice(0, 50)].map((c) => ({ cellId: c.cellId, row: c.row, col: c.col })),
          suggestion: 'Make each key unique, or lookup on a column that is, so the lookup cannot pick the wrong row',
          autoFixable: false,
        })
      }
    }
    return findings
  },
}
