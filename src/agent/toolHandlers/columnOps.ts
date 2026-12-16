/**
 * Column-level tool handlers: modify_column, rename_header, apply_formula
 */
import type { SheetData } from '@/types'
import { refToCell, cellToRef, letterToCol } from '@/engine/spreadsheet'
import { findHeaderRow } from '@/lib/sheetSort'
import { getColumnDataRows, getNextDataRow, findSummaryRowIndexes } from '@/lib/sheetRows'
import { parseNumericDisplay } from '@/lib/conditionalFormat'
import { detectFormulaRangeGapRisk } from '@/lib/formulaGapRisk'
import type { ToolHandler, BulkUpdates } from './types'
import { applyBulk, formulaHasBalancedParens, requireColumn } from './types'
import type { ExecutionContext, ExecutionResult } from '../executor'

export const handleRenameHeader: ToolHandler = (params, ctx, sheet) => {
  const col = requireColumn(params.column, sheet, ctx, 'rename_header')
  if ('error' in col) return col.error

  const newName = String(params.newName ?? '').trim()
  if (!newName) {
    return { success: false, message: 'rename_header requires a "newName"', modified: 0 }
  }

  const headerRow = findHeaderRow(sheet)
  const cellId = refToCell(headerRow, col.index)
  ctx.pushHistory(`Rename column ${col.label}`)
  ctx.setCellValue(cellId, newName)
  return { success: true, message: `Renamed column ${col.label} to "${newName}"`, modified: 1 }
}

export const handleModifyColumn: ToolHandler = (params, ctx, sheet) => {
  const col = requireColumn(params.column, sheet, ctx, 'modify_column')
  if ('error' in col) return col.error

  const operation = String(params.operation ?? 'multiply')
  const factor = params.factor
  if (typeof factor !== 'number' || !Number.isFinite(factor)) {
    return { success: false, message: 'modify_column needs a numeric factor', modified: 0 }
  }
  if (!['multiply', 'add', 'subtract', 'divide'].includes(operation)) {
    return { success: false, message: `Unsupported operation "${operation}"`, modified: 0 }
  }
  if (operation === 'divide' && factor === 0) {
    return { success: false, message: 'Cannot divide by zero', modified: 0 }
  }

  ctx.pushHistory(`Modify column ${col.label}`)
  const updates: BulkUpdates = {}

  // Summary (total) rows and formula cells are skipped: writing a static
  // number over a SUM cell silently destroys the formula (and then the
  // "modified" total no longer tracks its inputs). Other read paths
  // (queryOps, goals) exclude summary rows the same way. Values are read
  // with parseNumericDisplay so a percent cell ("12%") is 0.12, not 12 —
  // the old parseFloat turned a doubled 12% cell into the value 24.
  const summaryRows = findSummaryRowIndexes(sheet, ctx.getComputedValue)

  for (const cellId of Object.keys(sheet.cells)) {
    const ref = cellToRef(cellId)
    if (ref.col !== col.index) continue
    if (summaryRows.has(ref.row)) continue
    if (sheet.cells[cellId]?.formula) continue
    const computed = ctx.getComputedValue(ref.row, ref.col)
    const num = parseNumericDisplay(computed)
    if (!Number.isFinite(num) || computed.trim() === '') continue

    let newVal: number
    switch (operation) {
      case 'multiply': newVal = num * factor; break
      case 'add': newVal = num + factor; break
      case 'subtract': newVal = num - factor; break
      case 'divide': newVal = num / factor; break
      default: newVal = num
    }
    updates[cellId] = { value: Math.round(newVal * 100) / 100 }
  }

  const count = applyBulk(ctx, updates)
  return { success: true, message: `Modified ${count} cells in column ${col.label}`, modified: count }
}

export const handleApplyFormula: ToolHandler = (params, ctx, sheet) => {
  // Accept legacy {column} param alongside canonical {cell}
  const target = String((params.cell ?? params.column ?? '')).trim().toUpperCase()
  if (!target) return { success: false, message: 'No target cell or column specified', modified: 0 }

  let formula = String(params.formula ?? '=SUM')
  if (!formula.startsWith('=')) formula = `=${formula}`
  if (!formulaHasBalancedParens(formula)) {
    return { success: false, message: `Formula "${formula}" has unbalanced parentheses`, modified: 0 }
  }

  // Bare column letter — place formula below last populated cell
  if (/^[A-Z]{1,3}$/.test(target)) {
    return applyFormulaToColumn(target, formula, sheet, ctx, params)
  }

  // Explicit cell reference
  if (/^[A-Z]{1,3}\d+$/.test(target)) {
    return applyFormulaToCell(target, formula, sheet, ctx, params)
  }

  return { success: false, message: `"${target}" is not a valid cell or column reference`, modified: 0 }
}

function confirmGapsRequested(params: Record<string, unknown>): boolean {
  return params.confirmGaps === true || params.confirmGaps === 'true' || params.force === true
}

function blockedForGap(gapRisk: string): ExecutionResult {
  return {
    success: false,
    message: `Formula not applied (range gap risk): ${gapRisk} Extend the range, or review it in a preview and apply from there.`,
    modified: 0,
  }
}

/** Apply a formula below the last data row in a column. */
function applyFormulaToColumn(
  colLetter: string,
  formula: string,
  sheet: SheetData,
  ctx: ExecutionContext,
  params: Record<string, unknown>,
): ExecutionResult {
  const colIdx = letterToCol(colLetter)

  // Use unified row bounds that exclude summary rows
  const bounds = getColumnDataRows(sheet, colIdx, ctx.getComputedValue)
  if (!bounds) {
    return { success: false, message: `Column ${colLetter} has no data to summarise`, modified: 0 }
  }

  const targetRow = getNextDataRow(bounds)
  const cellId = refToCell(targetRow, colIdx)
  const fullFormula = formula.includes('(')
    ? formula
    : `${formula}(${colLetter}${bounds.firstRow + 1}:${colLetter}${bounds.lastRow + 1})`

  const gapRisk = detectFormulaRangeGapRisk(fullFormula, sheet, ctx.getComputedValue, cellId)
  if (gapRisk && !confirmGapsRequested(params)) return blockedForGap(gapRisk)

  ctx.pushHistory('Apply formula')
  ctx.setCellValue(cellId, null, fullFormula)
  const warn = gapRisk ? ` Warning: ${gapRisk}` : ''
  return { success: true, message: `Added ${fullFormula} formula in ${cellId}.${warn}`, modified: 1 }
}

/** Apply a formula directly to a named cell. */
function applyFormulaToCell(
  cellRef: string,
  formula: string,
  sheet: SheetData,
  ctx: ExecutionContext,
  params: Record<string, unknown>,
): ExecutionResult {
  const gapRisk = detectFormulaRangeGapRisk(formula, sheet, ctx.getComputedValue, cellRef)
  if (gapRisk && !confirmGapsRequested(params)) return blockedForGap(gapRisk)

  ctx.pushHistory('Apply formula')
  ctx.setCellValue(cellRef, null, formula)
  const warn = gapRisk ? ` Warning: ${gapRisk}` : ''
  return { success: true, message: `Set formula in ${cellRef}.${warn}`, modified: 1 }
}
