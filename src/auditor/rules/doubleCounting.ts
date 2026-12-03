/**
 * Rule: Double Counting
 * Detects a SUM whose range contains another SUM that adds up some of the same
 * cells, as in `=SUM(A1:A4)` where A4 is `=SUM(A1:A3)`. Those cells are counted
 * twice. `range-gaps` catches a range that is too small; this catches one that
 * is too large.
 *
 * A SUM over subtotals that sum other, separate cells is normal and not flagged:
 * the inner and outer ranges must share cells. SUBTOTAL is ignored on purpose,
 * because it skips other SUBTOTALs. No automatic fix: whether to shrink the
 * range or drop the inner total depends on the intent.
 */
import type { AuditRule, AuditFinding, AuditContext, CellInfo } from '../types'
import { findingId, findFunctionCalls } from '../utils'
import { extractFormulaRefs, refContains, refIsOnSheet, type FormulaRef } from '@/lib/formulaRefs'

/** Most inner totals listed on one finding. */
const MAX_LISTED = 10

/** The same-sheet ranges written directly as arguments of SUM in `formula`. */
function sumRanges(formula: string, sheetName: string): FormulaRef[] {
  return findFunctionCalls(formula, ['SUM'])
    .flatMap((call) => call.args.flatMap((arg) => extractFormulaRefs(arg)))
    .filter((r) => r.isRange && refIsOnSheet(r, sheetName))
}

const overlaps = (a: FormulaRef, b: FormulaRef) =>
  a.startRow <= b.endRow && b.startRow <= a.endRow && a.startCol <= b.endCol && b.startCol <= a.endCol

export const doubleCountingRule: AuditRule = {
  id: 'double-counting',
  name: 'Double Counting',
  description: 'Detects a SUM range that contains another SUM adding up some of the same cells',
  defaultSeverity: 'high',
  run(ctx: AuditContext): AuditFinding[] {
    const findings: AuditFinding[] = []
    const sums = ctx.formulaCells
      .filter((c): c is CellInfo & { formula: string } => !!c.formula && /\bSUM\s*\(/i.test(c.formula))
      .map((cell) => ({ cell, ranges: sumRanges(cell.formula, ctx.sheetName) }))
      .filter((s) => s.ranges.length > 0)
    for (const outer of sums) {
      const inner = sums.filter(
        (other) =>
          other.cell !== outer.cell &&
          outer.ranges.some((o) =>
            refContains(o, other.cell.row, other.cell.col) &&
            other.ranges.some((i) => overlaps(o, i) && !refContains(i, outer.cell.row, outer.cell.col))),
      )
      if (inner.length === 0) continue
      const listed = inner.slice(0, MAX_LISTED).map((s) => s.cell)
      const names = listed.map((c) => c.cellId).join(', ') + (inner.length > listed.length ? ', …' : '')
      findings.push({
        id: findingId(),
        ruleId: 'double-counting',
        severity: 'high',
        title: `${outer.cell.cellId} may count cells twice`,
        message: `${outer.cell.cellId} sums a range that includes ${names}, and ${inner.length === 1 ? 'that total adds' : 'those totals add'} up some of the same cells, so they are counted twice. Formula: =${outer.cell.formula}`,
        cells: [outer.cell, ...listed].map((c) => ({ cellId: c.cellId, row: c.row, col: c.col })),
        suggestion: `Shorten the range in ${outer.cell.cellId} so it stops before ${listed[0].cellId}, or sum only the inner totals`,
        autoFixable: false,
      })
    }
    return findings
  },
}
