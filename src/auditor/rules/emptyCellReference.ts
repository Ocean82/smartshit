/**
 * Rule: Empty Cell Reference
 * Detects a filled-down formula that reads an empty cell where its neighbours
 * read data. An empty cell counts as 0, so the result looks fine. The usual
 * causes are a missing `$` (`=B2*C1` filled down drifts off the rate in C1)
 * and a fill that ran one row past the data.
 *
 * Narrow on purpose: only columns of 3 or more formulas written the same way,
 * only single-cell references (blanks inside ranges are normal), and only when
 * some formulas in the group do read data. A lone reference to an empty cell is
 * usually an input waiting to be filled in. Formulas that test for blanks are skipped.
 * No automatic fix: the right repair depends on the intent.
 */
import type { AuditRule, AuditFinding, AuditContext, CellInfo } from '../types'
import { findingId, colToLetter, splitIntoBlocks, copyPattern } from '../utils'
import { extractFormulaRefs, refIsOnSheet, type FormulaRef } from '@/lib/formulaRefs'

const MIN_GROUP = 3
/** Most cells listed on one finding. */
const MAX_LISTED = 25
const BLANK_AWARE_RE = /\b(?:ISBLANK|ISNUMBER|ISTEXT|ISERROR|IFERROR|IFNA)\b|=\s*""|<>\s*""/i

const singleCellRefs = (cell: CellInfo, sheetName: string): FormulaRef[] =>
  extractFormulaRefs(cell.formula!).filter((r) => !r.isRange && refIsOnSheet(r, sheetName))

export const emptyCellReferenceRule: AuditRule = {
  id: 'empty-cell-reference',
  name: 'Empty Cell Reference',
  description: 'Detects filled-down formulas that read an empty cell where their neighbours read data',
  defaultSeverity: 'medium',
  run(ctx: AuditContext): AuditFinding[] {
    const findings: AuditFinding[] = []
    for (let col = 0; col <= ctx.maxCol; col++) {
      for (const block of splitIntoBlocks(ctx.getColumn(col), 'column')) {
        const groups = new Map<string, Array<{ cell: CellInfo; refs: FormulaRef[] }>>()
        for (const cell of block) {
          if (!cell.formula || BLANK_AWARE_RE.test(cell.formula)) continue
          const refs = singleCellRefs(cell, ctx.sheetName)
          if (refs.length === 0) continue
          // Same R1C1 pattern = the same formula filled down (ranges and other-sheet refs included).
          const key = copyPattern(cell.formula, cell.row, cell.col)
          const group = groups.get(key)
          if (group) group.push({ cell, refs })
          else groups.set(key, [{ cell, refs }])
        }
        for (const members of groups.values()) {
          if (members.length < MIN_GROUP) continue
          const flagged = new Map<string, { cell: CellInfo; read: string }>()
          for (let i = 0; i < members[0].refs.length; i++) {
            const isEmpty = (m: { refs: FormulaRef[] }) => ctx.getCellAt(m.refs[i].startRow, m.refs[i].startCol) === null
            const empty = members.filter(isEmpty)
            if (empty.length === 0 || empty.length === members.length) continue
            for (const m of empty) if (!flagged.has(m.cell.cellId)) flagged.set(m.cell.cellId, { cell: m.cell, read: m.refs[i].text.toUpperCase() })
          }
          if (flagged.size === 0) continue
          const list = [...flagged.values()].sort((a, b) => a.cell.row - b.cell.row)
          const first = list[0]
          findings.push({
            id: findingId(),
            ruleId: 'empty-cell-reference',
            severity: 'medium',
            title: list.length === 1 ? `${first.cell.cellId} reads an empty cell` : `${list.length} formulas in column ${colToLetter(col)} read an empty cell`,
            message: `${first.cell.cellId} reads ${first.read}, which is empty, while the other ${members.length - list.length} formulas in column ${colToLetter(col)} with the same pattern read data. An empty cell counts as 0, so the result may be wrong with no error. Formula: =${first.cell.formula}`,
            cells: list.slice(0, MAX_LISTED).map((m) => ({ cellId: m.cell.cellId, row: m.cell.row, col: m.cell.col })),
            suggestion: 'Check the references. If one cell should stay fixed as the formula is filled down, anchor it with $ (for example $C$1)',
            autoFixable: false,
          })
        }
      }
    }
    return findings
  },
}
