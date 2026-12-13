/**
 * Cell-level tool handlers: set_cell, set_range, add_row, delete_row
 */
import { refToCell, cellToRef } from '@/engine/spreadsheet'
import { findLastDataRow } from '@/lib/sheetSort'
import { resolveDeleteRow } from '@/lib/deleteRowPreview'
import type { ToolHandler, BulkUpdates } from './types'
import { applyBulkTyped, formulaHasBalancedParens, requireCellRef } from './types'
import { resolveAiValue } from '@/lib/parseTypedValue'

export const handleSetCell: ToolHandler = (params, ctx, sheet) => {
  const cell = requireCellRef(params.cell, 'set_cell')
  if ('error' in cell) return cell.error

  const raw = params.value
  const value = String(raw ?? '')
  // Validate before pushHistory so a rejected formula leaves no undo entry.
  if (value.startsWith('=') && !formulaHasBalancedParens(value)) {
    return { success: false, message: `Formula "${value}" has unbalanced parentheses`, modified: 0 }
  }
  ctx.pushHistory(`Set ${cell.ref}`)

  if (typeof raw === 'number' || typeof raw === 'boolean') {
    ctx.setCellValue(cell.ref, raw)
    return { success: true, message: `Set ${cell.ref} to "${raw}"`, modified: 1 }
  }

  if (value.startsWith('=')) {
    ctx.setCellValue(cell.ref, null, value)
  } else {
    // Read as typed: 1,200 and $5 become numbers, 2024-01-15 a date; 007 and plain text stay as they are.
    const typed = resolveAiValue(value, sheet.cells[cell.ref]?.format?.numberFormat)
    ctx.setCellValue(cell.ref, typed.value)
    if (typed.numberFormat) ctx.setCellFormat(cell.ref, { numberFormat: typed.numberFormat })
  }
  return { success: true, message: `Set ${cell.ref} to "${value}"`, modified: 1 }
}

export const handleSetRange: ToolHandler = (params, ctx, sheet) => {
  const start = requireCellRef(params.startCell, 'set_range')
  if ('error' in start) return start.error

  const values = params.values
  if (!Array.isArray(values)) {
    return { success: false, message: 'set_range requires a 2D "values" array', modified: 0 }
  }

  const ref = cellToRef(start.ref)

  const updates: BulkUpdates = {}
  for (let r = 0; r < values.length; r++) {
    const row = values[r]
    if (!Array.isArray(row)) continue
    for (let c = 0; c < row.length; c++) {
      const cellId = refToCell(ref.row + r, ref.col + c)
      const val = row[c]
      if (typeof val === 'string' && val.startsWith('=')) {
        updates[cellId] = { value: null, formula: val }
      } else {
        updates[cellId] = { value: (val ?? null) as string | number | boolean | null }
      }
    }
  }

  // Fail before pushing history: an empty/non-array payload used to report
  // success ("Filled 0 cells") and leave a no-op undo entry.
  if (Object.keys(updates).length === 0) {
    return { success: false, message: 'set_range values contained no rows to write', modified: 0 }
  }

  ctx.pushHistory('Set range')
  const count = applyBulkTyped(ctx, sheet, updates)
  return { success: true, message: `Filled ${count} cells`, modified: count }
}

export const handleAddRow: ToolHandler = (params, ctx, sheet) => {
  const values = params.values
  if (!Array.isArray(values) || values.length === 0) {
    return { success: false, message: 'add_row requires a non-empty "values" array', modified: 0 }
  }

  // Registry contract: afterRow is 0-indexed and means "insert AFTER this
  // row". The old handler wrote AT afterRow, overwriting that row's cells
  // instead of inserting. Insert first (shifting rows below down), then
  // write into the newly inserted row.
  const afterRow = params.afterRow
  if (
    afterRow !== undefined
    && !(typeof afterRow === 'number' && Number.isInteger(afterRow) && afterRow >= 0)
  ) {
    return { success: false, message: 'add_row "afterRow" must be a non-negative integer row index', modified: 0 }
  }
  ctx.pushHistory('Add row')
  let targetRow: number
  if (afterRow === undefined) {
    targetRow = findLastDataRow(sheet) + 1
  } else {
    ctx.insertRow(afterRow)
    targetRow = afterRow + 1
  }

  const updates: BulkUpdates = {}
  for (let c = 0; c < values.length; c++) {
    const cellId = refToCell(targetRow, c)
    const val = values[c]
    if (typeof val === 'string' && val.startsWith('=')) {
      updates[cellId] = { value: null, formula: val }
    } else {
      updates[cellId] = { value: (val ?? null) as string | number | boolean | null }
    }
  }

  const count = applyBulkTyped(ctx, sheet, updates)
  return { success: true, message: `Added row ${targetRow + 1} with ${count} values`, modified: count }
}

export const handleDeleteRow: ToolHandler = (params, ctx, sheet) => {
  const resolved = resolveDeleteRow(sheet, params, ctx.getComputedValue)
  if (!resolved) {
    if (typeof params.expectedRowSignature === 'string' && params.row != null) {
      const current = resolveDeleteRow(sheet, { row: params.row }, ctx.getComputedValue)
      if (current) {
        return {
          success: false,
          message: `Row ${params.row} changed after the preview. Nothing was deleted; please ask again to review the current row.`,
          modified: 0,
        }
      }
    }
    const target = params.row != null ? `row ${params.row}` : `a row containing "${String(params.match ?? '')}"`
    return { success: false, message: `Could not find ${target}`, modified: 0 }
  }

  ctx.pushHistory('Delete row')
  ctx.deleteRow(resolved.rowIndex)
  return { success: true, message: `Deleted row ${resolved.rowNumber}`, modified: 1 }
}
