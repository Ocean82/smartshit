/**
 * Rule: Saved-Value Formulas
 * Lists formulas that kept the value Excel saved instead of recalculating (a formula cell that also
 * holds a value). They do not update when inputs change until the cell is edited. Formulas that run
 * live have no stored value. One finding per sheet so a large import does not flood the panel.
 * AI/ONNX formulas and external-workbook formulas are skipped (the latter have their own rule).
 */
import type { AuditRule, AuditFinding, AuditContext } from '../types'
import { findingId } from '../utils'
import { externalWorkbookRefs } from '@/lib/formulaRefs'

const AI_FORMULA_RE = /^=?(AI\.|ONNX\.)[A-Z0-9_-]+\(/i

export const savedValueFormulasRule: AuditRule = {
  id: 'saved-value-formula',
  name: 'Saved-Value Formulas',
  description: "Lists formulas that use Excel's saved value instead of recalculating",
  defaultSeverity: 'info',
  run(ctx: AuditContext): AuditFinding[] {
    const cells = ctx.formulaCells
      .filter((c) => c.formula != null && c.rawValue != null && !AI_FORMULA_RE.test(c.formula) && externalWorkbookRefs(c.formula).length === 0)
      .map((c) => ({ cellId: c.cellId, row: c.row, col: c.col }))
    if (cells.length === 0) return []
    return [{
      id: findingId(),
      ruleId: 'saved-value-formula',
      severity: 'info',
      title: `${cells.length} ${cells.length === 1 ? 'formula uses' : 'formulas use'} Excel's saved value`,
      message: `Excel's saved value is used for these formulas. They do not recalculate when inputs change until you edit the cell. Cells: ${cells.map((c) => c.cellId).slice(0, 10).join(', ')}${cells.length > 10 ? `, and ${cells.length - 10} more` : ''}.`,
      cells,
      suggestion: 'Edit a cell (or press F2 then Enter) to make its formula live',
      autoFixable: false,
    }]
  },
}
