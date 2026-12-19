/**
 * Sheet sorting engine — supports single and multi-column sorting.
 *
 * Enhanced with multi-column sort inspired by Univer's sheets-sort service (Apache-2.0).
 * Adds: multi-column tiered sorting, merge-cell awareness, stable sort guarantee.
 */

import { cellToRef, refToCell } from '@/engine/spreadsheet'
import type { CellData, SheetData, SortRule } from '@/types'
import { findSummaryRowIndexes } from '@/lib/sheetRows'
import { parseMergeRange } from '@/lib/merge'

export function findLastDataRow(sheet: SheetData): number {
  let max = 0
  for (const cellId of Object.keys(sheet.cells)) {
    max = Math.max(max, cellToRef(cellId).row)
  }
  return max
}

export function findLastDataCol(sheet: SheetData): number {
  let max = 0
  for (const cellId of Object.keys(sheet.cells)) {
    max = Math.max(max, cellToRef(cellId).col)
  }
  return max
}

export function findHeaderRow(sheet: SheetData): number {
  for (let r = 0; r < 5; r++) {
    let count = 0
    for (const cellId of Object.keys(sheet.cells)) {
      if (cellToRef(cellId).row === r) count++
    }
    if (count >= 2) return r
  }
  return 0
}

export type SortDirection = 'asc' | 'desc'

export interface SortPatch {
  writes: Record<string, CellData>
  deletes: string[]
}

function cloneCell(cell: CellData): CellData {
  return {
    ...cell,
    format: cell.format
      ? {
          ...cell.format,
          borders: cell.format.borders ? { ...cell.format.borders } : undefined,
          conditionalRules: cell.format.conditionalRules
            ? cell.format.conditionalRules.map((r) => ({ ...r, style: { ...r.style } }))
            : undefined,
        }
      : undefined,
    validation: cell.validation ? { ...cell.validation, values: cell.validation.values ? [...cell.validation.values] : undefined } : undefined,
  }
}

const ISO_DATE_RE =
  /^\d{4}-\d{2}-\d{2}([T ]\d{2}:\d{2}(:\d{2}(\.\d+)?)?(Z|[+-]\d{2}:?\d{2})?)?$/

/** Excel serial day (1900 date system, including the Lotus 1-2-3 bug) to epoch ms. */
function excelSerialToEpochMs(serial: number): number {
  // For serials >= 60, Excel's phantom 1900-02-29 means the real day is one less.
  const adjusted = serial >= 60 ? serial - 1 : serial
  return Math.round((adjusted - 25568) * 86400000)
}

function isEpochMs(n: number): boolean {
  return Math.abs(n) >= 1e10
}

function isExcelSerial(n: number): boolean {
  return Number.isFinite(n) && Math.abs(n) < 1e7
}

/**
 * Extract a sort key from a cell display value.
 * Numbers sort numerically, strings sort locale-aware.
 */
function extractSortKey(computed: string): number | string {
  const raw = computed.trim()
  // ISO dates/timestamps sort chronologically by epoch ms. Without this branch
  // parseFloat collapses every same-year date to the year alone.
  if (ISO_DATE_RE.test(raw)) {
    const epoch = Date.parse(raw)
    if (!isNaN(epoch)) return epoch
  }
  const num = parseFloat(raw.replace(/[$€£¥,\s]/g, ''))
  return isNaN(num) ? raw.toLowerCase() : num
}

/**
 * Compare two sort keys with the given direction.
 * Numbers compare numerically, strings compare with localeCompare.
 */
function compareSortKeys(a: number | string, b: number | string, direction: SortDirection): number {
  if (typeof a === 'number' && typeof b === 'number') {
    let left = a
    let right = b
    // ISO dates return epoch ms; Excel serial dates return day counts. Normalize
    // to the same scale when one is epoch-ms and the other is a serial.
    if (isEpochMs(left) && isExcelSerial(right)) right = excelSerialToEpochMs(right)
    else if (isExcelSerial(left) && isEpochMs(right)) left = excelSerialToEpochMs(left)
    return direction === 'asc' ? left - right : right - left
  }
  const aStr = String(a)
  const bStr = String(b)
  return direction === 'asc' ? aStr.localeCompare(bStr) : bStr.localeCompare(aStr)
}

const A1_REF_RE = /(?<![A-Za-z])(\$?)([A-Za-z]{1,3})(\$?)(\d{1,7})/g

function adjustFormulaRefsForMovedRows(
  formula: string,
  deltaRow: number,
  movedOriginalRows: ReadonlySet<number>,
): string {
  return formula.replace(A1_REF_RE, (match, colAbs: string, colStr: string, rowAbs: string, rowStr: string) => {
    const rowIndex = parseInt(rowStr, 10) - 1
    if (rowAbs || !movedOriginalRows.has(rowIndex)) return match
    return `${colAbs}${colStr}${rowAbs}${String(rowIndex + 1 + deltaRow)}`
  })
}

function isSectionHeaderRow(sheet: SheetData, row: number, lastCol: number): boolean {
  let nonEmpty = 0
  let hasText = false
  let firstNonEmptyCol = -1
  for (let c = 0; c <= lastCol; c++) {
    const cell = sheet.cells[refToCell(row, c)]
    if (!cell) continue
    const hasFormula = typeof cell.formula === 'string' && cell.formula.trim() !== ''
    const hasValue = cell.value !== null && cell.value !== undefined && String(cell.value).trim() !== ''
    if (!hasFormula && !hasValue) continue
    if (firstNonEmptyCol === -1) firstNonEmptyCol = c
    nonEmpty++
    if (hasFormula) return false
    if (typeof cell.value === 'number') return false
    if (typeof cell.value === 'string' && cell.value.trim() !== '') hasText = true
  }
  // A sparse label-only row (e.g. "Day 1 — Fri, Dec 18") acts as a group header.
  // Require a single text cell in a multi-column sheet so normal 1-2 column data
  // rows are not misclassified.
  return hasText && nonEmpty === 1 && firstNonEmptyCol === 0 && lastCol >= 2
}

/**
 * Single-column sort (backward compatible).
 */
export function computeSortedCellUpdates(
  sheet: SheetData,
  columnIndex: number,
  direction: SortDirection,
  getComputedValue: (row: number, col: number) => string,
): SortPatch {
  return computeMultiSortedCellUpdates(sheet, [{ column: columnIndex, direction }], getComputedValue)
}

/**
 * Multi-column sort: applies sort rules in priority order.
 * First rule is the primary sort, subsequent rules break ties.
 *
 * Inspired by Univer's SheetsSortService — adds tiered comparison and stable sort.
 */
export function computeMultiSortedCellUpdates(
  sheet: SheetData,
  rules: SortRule[],
  getComputedValue: (row: number, col: number) => string,
): SortPatch {
  if (rules.length === 0) return { writes: {}, deletes: [] }

  const headerRow = findHeaderRow(sheet)
  const lastRow = findLastDataRow(sheet)
  const lastCol = findLastDataCol(sheet)
  const summaryRows = findSummaryRowIndexes(sheet, getComputedValue)
  const oldIds: string[] = []

  interface RowData {
    originalRow: number
    sortKeys: (number | string)[]
    cells: Record<string, CellData>
  }

  const writes: Record<string, CellData> = {}

  // Sort contiguous data segments independently. Section headers and summary rows
  // are anchors; they stay in place and prevent rows from crossing group boundaries.
  let segmentRowIndexes: number[] = []
  let segmentRows: RowData[] = []

  const flushSegment = () => {
    if (segmentRows.length === 0) return
    segmentRows.sort((a, b) => {
      for (let i = 0; i < rules.length; i++) {
        const cmp = compareSortKeys(a.sortKeys[i], b.sortKeys[i], rules[i].direction)
        if (cmp !== 0) return cmp
      }
      // Stable: preserve original order for identical keys
      return a.originalRow - b.originalRow
    })

    const movedOriginalRows = new Set(segmentRows.map((r) => r.originalRow))
    for (let i = 0; i < segmentRows.length; i++) {
      const targetRow = segmentRowIndexes[i]
      const rowDelta = targetRow - segmentRows[i].originalRow
      for (const [cellId, cell] of Object.entries(segmentRows[i].cells)) {
        const ref = cellToRef(cellId)
        const newCellId = refToCell(targetRow, ref.col)
        const next = cloneCell(cell)
        if (rowDelta !== 0 && typeof next.formula === 'string' && next.formula.trim() !== '') {
          next.formula = adjustFormulaRefsForMovedRows(next.formula, rowDelta, movedOriginalRows)
        }
        writes[newCellId] = next
      }
    }
    segmentRowIndexes = []
    segmentRows = []
  }

  for (let r = headerRow + 1; r <= lastRow; r++) {
    if (summaryRows.has(r) || isSectionHeaderRow(sheet, r, lastCol)) {
      flushSegment()
      continue
    }
    segmentRowIndexes.push(r)
    const sortKeys = rules.map((rule) => extractSortKey(getComputedValue(r, rule.column)))

    const rowCells: Record<string, CellData> = {}
    for (const [cellId, cell] of Object.entries(sheet.cells)) {
      const ref = cellToRef(cellId)
      if (ref.row === r) {
        oldIds.push(cellId)
        rowCells[cellId] = cloneCell(cell)
      }
    }

    segmentRows.push({ originalRow: r, sortKeys, cells: rowCells })
  }
  flushSegment()

  const writeKeys = new Set(Object.keys(writes))
  const deletes = oldIds.filter((id) => !writeKeys.has(id))

  return { writes, deletes }
}

// ─── Validation Helpers (inspired by Univer's sort service) ─────────────────

/**
 * Check if a sort range contains merged cells that would be broken by sorting.
 * Returns true if it's safe to sort.
 */
export function isSortSafe(sheet: SheetData, startRow: number, endRow: number): boolean {
  if (!sheet.mergedCells?.length) return true

  for (const mergeId of sheet.mergedCells) {
    const range = parseMergeRange(mergeId)
    if (!range) continue
    // Any merge intersecting the sort row span is treated as unsafe: sorting
    // would reshape the merged region in ways Excel refuses to do.
    if (range.startRow <= endRow && range.endRow >= startRow) {
      return false
    }
  }
  return true
}

/**
 * Check if the sort range contains any non-empty data.
 */
export function hasSortableData(
  sheet: SheetData,
  columnIndex: number,
  getComputedValue: (row: number, col: number) => string,
): boolean {
  const headerRow = findHeaderRow(sheet)
  const lastRow = findLastDataRow(sheet)
  for (let r = headerRow + 1; r <= lastRow; r++) {
    const val = getComputedValue(r, columnIndex)
    if (val.trim() !== '') return true
  }
  return false
}
