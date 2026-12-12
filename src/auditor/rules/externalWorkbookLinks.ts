/**
 * Rule: External Workbook Links
 * Flags formulas that read from another workbook (`[Budget2025.xlsx]Sheet1!A1`).
 * smartsh!t cannot open the linked file, so these formulas keep the value Excel last saved.
 * One finding per linked file, listing the cells.
 */
import type { AuditRule, AuditFinding, AuditContext, CellLocation } from '../types'
import { findingId } from '../utils'
import { externalWorkbookRefs } from '@/lib/formulaRefs'

export const externalWorkbookLinksRule: AuditRule = {
  id: 'external-workbook-link',
  name: 'External Workbook Links',
  description: 'Flags formulas that read from another workbook, which cannot be recalculated here',
  defaultSeverity: 'medium',
  run(ctx: AuditContext): AuditFinding[] {
    const byFile = new Map<string, CellLocation[]>()
    for (const cell of ctx.formulaCells) {
      if (!cell.formula) continue
      for (const file of externalWorkbookRefs(cell.formula)) {
        const list = byFile.get(file)
        const loc = { cellId: cell.cellId, row: cell.row, col: cell.col }
        if (list) list.push(loc)
        else byFile.set(file, [loc])
      }
    }
    return [...byFile].map(([file, cells]) => ({
      id: findingId(),
      ruleId: 'external-workbook-link',
      severity: 'medium' as const,
      title: `${cells.length} ${cells.length === 1 ? 'formula links' : 'formulas link'} to ${file}`,
      message: `${cells.map((c) => c.cellId).slice(0, 10).join(', ')}${cells.length > 10 ? `, and ${cells.length - 10} more` : ''} read from the workbook "${file}". smartsh!t cannot open that file, so these cells keep the value Excel last saved and will not update if the other workbook changes.`,
      cells,
      suggestion: 'Copy the other workbook\'s data into this one and point the formulas at it, or paste the values if they should stay fixed',
      autoFixable: false,
    }))
  },
}
