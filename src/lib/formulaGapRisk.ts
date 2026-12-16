/**
 * Range-gap risk detection for AI-written aggregate formulas.
 *
 * Flags the auditor's classic "SUM skips a cell" bug before it is written: an
 * aggregate range that stops short of a nearby numeric value. Mirrors the
 * auditor's range-gaps rule: year headers and adjacent totals are not data,
 * contiguous multi-area ranges cover each other, and data one empty row/column
 * beyond the range counts as a gap.
 */
import type { SheetData } from '@/types'
import { cellToRef, refToCell } from '@/engine/spreadsheet'
import { extractRangeRefs } from '@/auditor/utils'

const AGGREGATE_PATTERN = /\b(SUM|AVERAGE|COUNT|COUNTA|MIN|MAX|SUBTOTAL)\b/i

type ComputedValueGetter = (row: number, col: number) => string
type Side = 'above' | 'below' | 'left' | 'right'

function parseNumericCell(
  sheet: SheetData,
  cellId: string,
  row: number,
  col: number,
  getComputedValue: ComputedValueGetter,
): number | null {
  const cell = sheet.cells[cellId]
  if (!cell && !getComputedValue(row, col)) return null
  const raw = cell?.value
  if (typeof raw === 'number' && Number.isFinite(raw)) return raw
  const computed = getComputedValue(row, col).replace(/[$,]/g, '')
  const num = parseFloat(computed)
  return Number.isFinite(num) && computed.trim() !== '' ? num : null
}

/** A whole number that reads as a year above or left of the range: a header, not data. */
function isYearHeader(sheet: SheetData, row: number, col: number, side: Side): boolean {
  if (side !== 'above' && side !== 'left') return false
  const raw = sheet.cells[refToCell(row, col)]?.value
  return typeof raw === 'number' && Number.isInteger(raw) && raw >= 1900 && raw <= 2100
}

/** Neighboring aggregate formulas are totals, not items the range should include. */
function isAggregateCell(sheet: SheetData, row: number, col: number): boolean {
  const formula = sheet.cells[refToCell(row, col)]?.formula
  return !!formula && AGGREGATE_PATTERN.test(formula)
}

/**
 * Returns a user-facing warning when an aggregate range in `formula` excludes a
 * nearby numeric cell, or null when no gap is found. The cell the formula will
 * be written to is never treated as a skipped neighbor.
 */
export function detectFormulaRangeGapRisk(
  formula: string,
  sheet: SheetData,
  getComputedValue: ComputedValueGetter,
  formulaCellId?: string,
): string | null {
  if (!AGGREGATE_PATTERN.test(formula)) return null
  const ranges = extractRangeRefs(formula.replace(/^=/, ''))
  if (ranges.length === 0) return null

  const bounds = ranges.map(({ start, end }) => {
    const a = cellToRef(start)
    const b = cellToRef(end)
    return {
      minRow: Math.min(a.row, b.row),
      maxRow: Math.max(a.row, b.row),
      minCol: Math.min(a.col, b.col),
      maxCol: Math.max(a.col, b.col),
    }
  })

  /** A neighbor already inside another area of the same formula is included, not skipped. */
  const inAnyRange = (row: number, col: number) =>
    bounds.some((b) => row >= b.minRow && row <= b.maxRow && col >= b.minCol && col <= b.maxCol)

  const checkNeighbor = (
    range: string,
    row: number,
    col: number,
    side: Side,
    distance: 1 | 2,
  ): string | null => {
    if (row < 0 || col < 0) return null
    const neighborId = refToCell(row, col)
    if (neighborId === formulaCellId) return null
    if (inAnyRange(row, col)) return null
    if (isYearHeader(sheet, row, col, side)) return null
    if (isAggregateCell(sheet, row, col)) return null
    const num = parseNumericCell(sheet, neighborId, row, col, getComputedValue)
    if (num == null) return null
    if (distance === 1) {
      return `Range ${range} leaves out the neighboring value in ${neighborId} (${num}).`
    }
    const line = side === 'above' || side === 'below' ? 'row' : 'column'
    return `Range ${range} leaves out the neighboring value in ${neighborId} (${num}) one empty ${line} away.`
  }

  const isEmpty = (row: number, col: number): boolean => {
    if (row < 0 || col < 0) return false
    const cellId = refToCell(row, col)
    if (cellId === formulaCellId) return false
    const cell = sheet.cells[cellId]
    if (cell?.formula) return false
    if (cell?.value != null && cell.value !== '') return false
    return getComputedValue(row, col).trim() === ''
  }

  for (let i = 0; i < ranges.length; i++) {
    const { range } = ranges[i]
    const { minRow, maxRow, minCol, maxCol } = bounds[i]
    const sides: Array<{ side: Side; r1: number; c1: number; r2: number; c2: number }> = []
    if (minCol === maxCol) {
      sides.push(
        { side: 'above', r1: minRow - 1, c1: minCol, r2: minRow - 2, c2: minCol },
        { side: 'below', r1: maxRow + 1, c1: minCol, r2: maxRow + 2, c2: minCol },
      )
    }
    if (minRow === maxRow) {
      sides.push(
        { side: 'left', r1: minRow, c1: minCol - 1, r2: minRow, c2: minCol - 2 },
        { side: 'right', r1: minRow, c1: maxCol + 1, r2: minRow, c2: maxCol + 2 },
      )
    }
    for (const { side, r1, c1, r2, c2 } of sides) {
      const near = checkNeighbor(range, r1, c1, side, 1)
      if (near) return near
      if (!isEmpty(r1, c1)) continue
      const far = checkNeighbor(range, r2, c2, side, 2)
      if (far) return far
    }
  }
  return null
}
