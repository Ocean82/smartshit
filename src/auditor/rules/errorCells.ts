/**
 * Rule: Error Cells
 * Detects cells containing formula errors (#REF!, #VALUE!, #DIV/0!, etc.).
 *
 * One broken cell makes every formula that reads it show an error too. Only the
 * root errors are reported, each with a count of the cells it spoils, so one
 * #REF! is one finding and not fifty. Circular-reference cells are always roots.
 */

import type { AuditRule, AuditFinding, AuditContext, CellInfo } from '../types'
import { findingId, isErrorValue, getErrorType } from '../utils'
import { extractFormulaRefs, refContains, refIsOnSheet } from '@/lib/formulaRefs'

const ERROR_DESCRIPTIONS: Record<string, string> = {
  '#REF!': 'Broken cell reference — a referenced cell was deleted or moved',
  '#VALUE!': 'Wrong value type — a formula expected a number but got text (or similar)',
  '#DIV/0!': 'Division by zero — a formula divides by an empty cell or zero',
  '#NAME?': 'Unrecognized function or named range — check spelling',
  '#NULL!': 'Invalid range intersection — check for missing operators',
  '#N/A': 'Value not available — a lookup function could not find a match',
  '#NUM!': 'Invalid numeric value — a number is too large, too small, or invalid',
  '#CIRC!': 'Circular reference — the formula depends on its own result, directly or through other cells',
  '#SPILL!': 'Spill blocked — the formula returns several values but the cells they need are not empty',
  '#CALC!': 'Calculation failed — the engine could not evaluate this formula',
}

const ERROR_SUGGESTIONS: Record<string, (formula: string | null) => string> = {
  '#REF!': () => 'Update the formula to reference valid cells, or re-enter it',
  '#VALUE!': () => 'Check that all referenced cells contain the expected data types',
  '#DIV/0!': (f) => f ? `Guard the divisor, for example =IF(<divisor>=0, "", ${f}), after checking that a zero divisor is expected. Avoid IFERROR(..., 0): it also hides unrelated errors.` : 'Add a check for zero before dividing',
  '#NAME?': () => 'Check function spelling and ensure any named ranges exist',
  // IFNA, not IFERROR: it handles a lookup that found nothing and leaves real errors (#REF!, #VALUE!) visible.
  '#N/A': (f) => f ? `Check that the lookup value exists. If a missing match is expected, show a message with =IFNA(${f}, "Not found"); IFNA only catches #N/A, so other errors stay visible.` : 'Verify the lookup value exists in the source range',
  '#NULL!': () => 'Check for missing comma or colon between cell references',
  '#NUM!': () => 'Verify the numeric arguments are within valid ranges',
  '#CIRC!': () => 'Break the loop: change one cell in the chain so it no longer reads a cell that depends on it',
  '#SPILL!': () => 'Clear the cells below or beside the formula that block its results, or reduce the size of the result',
  '#CALC!': () => 'Check the formula arguments and ranges, then re-enter it',
}

/** Error cells that only show an error because they read another one, and how many each root spoils. */
function traceRoots(ctx: AuditContext, errorCells: CellInfo[]) {
  const reads = new Map<string, CellInfo[]>()
  for (const cell of errorCells) {
    // A circular reference is its own cause, whatever it reads.
    if (!cell.formula || getErrorType(cell.computedValue) === '#CIRC!') continue
    const refs = extractFormulaRefs(cell.formula).filter((r) => refIsOnSheet(r, ctx.sheetName))
    const upstream = errorCells.filter((e) => e !== cell && refs.some((r) => refContains(r, e.row, e.col)))
    if (upstream.length > 0) reads.set(cell.cellId, upstream)
  }
  const dependents = new Set<string>()
  const spoiled = new Map<string, number>()
  for (const cell of errorCells) {
    if (!reads.has(cell.cellId)) continue
    // Walk up to the cells that read no error: those are the causes.
    const roots = new Set<string>()
    const seen = new Set<string>([cell.cellId])
    const stack = [...reads.get(cell.cellId)!]
    while (stack.length) {
      const next = stack.pop()!
      if (seen.has(next.cellId)) continue
      seen.add(next.cellId)
      const further = reads.get(next.cellId)
      if (further) stack.push(...further)
      else roots.add(next.cellId)
    }
    if (roots.size === 0) continue // a loop of errors with no outside cause: keep it visible
    dependents.add(cell.cellId)
    for (const root of roots) spoiled.set(root, (spoiled.get(root) ?? 0) + 1)
  }
  return { dependents, spoiled }
}

/** Sentence appended to a root error's message when other cells show errors because of it. */
function spoilNote(count: number | undefined): string {
  return count ? ` ${count} other ${count === 1 ? 'cell shows' : 'cells show'} an error only because ${count === 1 ? 'it reads' : 'they read'} this one.` : ''
}
export const errorCellsRule: AuditRule = {
  id: 'error-cells',
  name: 'Formula Errors',
  description: 'Detects cells containing Excel error values',
  defaultSeverity: 'critical',

  run(ctx: AuditContext): AuditFinding[] {
    const findings: AuditFinding[] = []

    const errorCells = ctx.allCells.filter((c) => isErrorValue(c.computedValue))
    const { dependents, spoiled } = traceRoots(ctx, errorCells)
    for (const cell of errorCells) {
      if (dependents.has(cell.cellId)) continue // reported under its root


      const errorType = getErrorType(cell.computedValue) ?? '#ERROR!'
      const description = ERROR_DESCRIPTIONS[errorType] ?? 'Unknown error type'
      const getSuggestion = ERROR_SUGGESTIONS[errorType]
      const suggestion = getSuggestion ? getSuggestion(cell.formula) : 'Review and correct the formula'

      // Severity depends on error type — #REF! and cycles are critical; #N/A is often expected
      const errorSeverity: Record<string, 'critical' | 'high' | 'medium'> = {
        '#REF!': 'critical',
        '#DIV/0!': 'high',
        '#VALUE!': 'high',
        '#NULL!': 'high',
        '#NUM!': 'high',
        '#CIRC!': 'critical',
        '#SPILL!': 'high',
        '#CALC!': 'high',
        '#NAME?': 'medium',
        '#N/A': 'medium',
      }
      const severity = errorSeverity[errorType] ?? 'high'

      findings.push({
        id: findingId(),
        ruleId: 'error-cells',
        severity,
        title: `${errorType} in ${cell.cellId}`,
        message: `Cell ${cell.cellId} contains ${errorType}. ${description}.${cell.formula ? ` Formula: =${cell.formula}` : ''}${spoilNote(spoiled.get(cell.cellId))}`,
        cells: [{ cellId: cell.cellId, row: cell.row, col: cell.col }],
        suggestion,
        // IFERROR(x, 0) would hide every error type and show a plausible 0, so no automatic fix.
        autoFixable: false,
      })
    }

    return findings
  },
}
