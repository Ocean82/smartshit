/**
 * Rule: Dates Stored As Text
 * Detects text such as "1/15/2024" or "Jan 15, 2024" sitting in a column of
 * real dates (cells holding a date serial with a date format). Sorting,
 * filtering, date arithmetic and charts treat the text as a label, so the row
 * lands in the wrong place or is skipped with no error.
 *
 * Mirrors `numbers-as-text`: reported once per block of cells, listing every
 * text date in it. The fix converts each to a date serial in the column's own date format,
 * as a previewed write that replaces the text.
 */
import type { AuditRule, AuditFinding, AuditContext, CellInfo, FixWrite } from '../types'
import { findingId, colToLetter, splitIntoBlocks, mostCommon } from '../utils'
import { parseDateText } from '@/lib/parseTypedValue'

/** Real dates a block needs before it counts as a date column. */
const MIN_REAL_DATES = 3
/** Most cells listed on one finding. */
const MAX_LISTED = 50

export const datesAsTextRule: AuditRule = {
  id: 'dates-as-text',
  name: 'Dates Stored As Text',
  description: 'Detects dates typed as text in a column of dates',
  defaultSeverity: 'medium',
  run(ctx: AuditContext): AuditFinding[] {
    const findings: AuditFinding[] = []
    for (let col = 0; col <= ctx.maxCol; col++) {
      for (const block of splitIntoBlocks(ctx.getColumn(col), 'column')) {
        const real = block.filter((c) => c.type === 'number' && c.numberFormat?.startsWith('date')).length
        if (real < MIN_REAL_DATES) continue
        const texty: CellInfo[] = block
          .filter((c) => c.type === 'string' && typeof c.rawValue === 'string' && parseDateText(c.rawValue) !== null)
          .sort((a, b) => a.row - b.row)
        if (texty.length === 0 || texty.length > real) continue
        const columnFormat = mostCommon(
          block.filter((c) => c.type === 'number' && c.numberFormat?.startsWith('date')).map((c) => c.numberFormat!),
        )
        const fixActions: FixWrite[] = []
        for (const cell of texty) {
          const date = parseDateText(cell.rawValue as string)
          if (date) fixActions.push({ cellId: cell.cellId, value: date.serial, numberFormat: columnFormat ?? date.numberFormat, overwrite: true })
        }
        const listed = texty.slice(0, MAX_LISTED)
        const names = listed.map((c) => c.cellId).join(', ')
        findings.push({
          id: findingId(),
          ruleId: 'dates-as-text',
          severity: 'medium',
          title: `${texty.length} date${texty.length > 1 ? 's' : ''} stored as text in column ${colToLetter(col)}`,
          message: `${names}${texty.length > listed.length ? ', …' : ''} ${texty.length > 1 ? 'hold' : 'holds'} text that looks like a date, in a column of ${real} real dates. Sorting, filters, date formulas and charts treat text as a label, so these rows can sort to the wrong place or be skipped.`,
          cells: listed.map((c) => ({ cellId: c.cellId, row: c.row, col: c.col })),
          suggestion: 'Convert them to dates (Preview fix), or retype each value as a date',
          autoFixable: fixActions.length > 0,
          fixActions: fixActions.length > 0 ? fixActions : undefined,
        })
      }
    }
    return findings
  },
}