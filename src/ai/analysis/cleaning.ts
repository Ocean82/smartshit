import type { SheetData } from '@/types'
import { cellToRef, refToCell } from '@/engine/spreadsheet'
import type { ToolResult } from '@/ai/types'

export interface CleaningPreview {
  trimmedCells: number
  duplicateRows: number[]
  normalizedHeaders: Array<{ cell: string; oldValue: string; newValue: string }>
  changes: Array<{ cell: string; oldValue: string | number | null; newValue: string | number | null }>
}

export interface CleaningApplyResult {
  cellUpdates: Record<string, { value: string | number | boolean | null; formula?: string }>
  rowsToDelete: number[]
}

function rowSignature(sheet: SheetData, row: number, maxCol: number): string {
  const parts: string[] = []
  for (let c = 0; c <= maxCol; c++) {
    const cell = sheet.cells[refToCell(row, c)]
    // Formula cells store value:null with the formula text alongside, so a
    // value-only signature calls rows that differ ONLY by formula duplicates
    // (=SUM(C2:C3) vs =SUM(C3:C9)) — and Apply then deletes real data. The
    // formula is part of the row's identity. Parts are compared after
    // trimming but case-sensitively: deletion is destructive, so "Alice" and
    // "alice" are not silently treated as the same row. JSON encoding avoids
    // separator collisions (["a|b","c"] vs ["a","b|c"]).
    if (cell?.formula) parts.push(`f:${cell.formula}`)
    else parts.push(String(cell?.value ?? '').trim())
  }
  return JSON.stringify(parts)
}

function signatureIsEmpty(signature: string): boolean {
  const parts = JSON.parse(signature) as string[]
  return parts.every((p) => p === '')
}

export function previewCleaning(sheet: SheetData): CleaningPreview {
  let maxRow = 0
  let maxCol = 0
  for (const cellId of Object.keys(sheet.cells)) {
    const { row, col } = cellToRef(cellId)
    maxRow = Math.max(maxRow, row)
    maxCol = Math.max(maxCol, col)
  }

  // One change per cell, keyed by cellId: a header cell needing both a trim
  // and an internal-whitespace collapse used to appear TWICE in `changes`
  // (double-counted in the preview and the Apply change estimate), even
  // though the final applied value was the fully-normalized one.
  const changesByCell = new Map<string, CleaningPreview['changes'][number]>()
  const normalizedHeaders: CleaningPreview['normalizedHeaders'] = []
  let trimmedCells = 0

  for (const [cellId, cell] of Object.entries(sheet.cells)) {
    // Never rewrite a formula cell's stored value as a cleaning change:
    // bulkSetCells assigns formula from the update, so a value-only update
    // on a formula cell would wipe its formula.
    if (cell.formula) continue
    if (typeof cell.value === 'string') {
      const trimmed = cell.value.trim()
      if (trimmed !== cell.value) {
        trimmedCells++
        changesByCell.set(cellId, { cell: cellId, oldValue: cell.value, newValue: trimmed })
      }
    }
  }

  for (let c = 0; c <= maxCol; c++) {
    const cellId = refToCell(0, c)
    const cell = sheet.cells[cellId]
    if (cell?.formula) continue
    if (typeof cell?.value === 'string') {
      const normalized = cell.value.trim().replace(/\s+/g, ' ')
      if (normalized !== cell.value) {
        normalizedHeaders.push({ cell: cellId, oldValue: String(cell.value), newValue: normalized })
        // Overwrites any trim-only change for this cell (Map keeps position).
        changesByCell.set(cellId, { cell: cellId, oldValue: cell.value, newValue: normalized })
      }
    }
  }

  const seen = new Map<string, number>()
  const duplicateRows: number[] = []
  for (let r = 1; r <= maxRow; r++) {
    const sig = rowSignature(sheet, r, maxCol)
    if (signatureIsEmpty(sig)) continue
    if (seen.has(sig)) duplicateRows.push(r)
    else seen.set(sig, r)
  }

  return { trimmedCells, duplicateRows, normalizedHeaders, changes: [...changesByCell.values()] }
}

export function applyCleaningChanges(
  sheet: SheetData,
  preview: CleaningPreview,
): CleaningApplyResult {
  const updates: CleaningApplyResult['cellUpdates'] = {}
  for (const change of preview.changes) {
    // Preserve any existing formula: previewCleaning never emits changes for
    // formula cells today, but a value-only update through bulkSetCells
    // would otherwise clear `formula` on the cell.
    const formula = sheet.cells[change.cell]?.formula
    updates[change.cell] = formula
      ? { value: change.newValue, formula }
      : { value: change.newValue }
  }
  return {
    cellUpdates: updates,
    rowsToDelete: [...preview.duplicateRows].sort((a, b) => b - a),
  }
}

export function runCleaningSkill(sheet: SheetData): ToolResult {
  const preview = previewCleaning(sheet)

  const message = [
    `Found ${preview.trimmedCells} cells with extra whitespace.`,
    preview.duplicateRows.length > 0
      ? `${preview.duplicateRows.length} duplicate rows will be removed on Apply (rows ${preview.duplicateRows.slice(0, 5).map((r) => r + 1).join(', ')}).`
      : 'No duplicate rows found.',
    preview.normalizedHeaders.length > 0
      ? `Normalized ${preview.normalizedHeaders.length} header cells.`
      : '',
  ].filter(Boolean).join(' ')

  const hasChanges = preview.changes.length > 0 || preview.duplicateRows.length > 0
  if (!hasChanges) {
    return {
      success: true,
      message: `${message} Your data is already clean, so there is nothing to apply.`,
      data: preview,
      toolUsed: 'cleaning',
      suggestions: ['Check for missing values', 'Analyze my data for patterns'],
    }
  }

  return {
    success: true,
    message,
    data: preview,
    toolUsed: 'cleaning',
    suggestions: ['Review the preview, then click Apply to clean the sheet.'],
    actions: [{
      tool: 'clean_sheet_data',
      params: {
        preview,
        previewChanges: preview.changes.slice(0, 5).map((c) => ({
          cell: c.cell,
          oldValue: c.oldValue,
          newValue: c.newValue,
        })),
      },
      description: 'Clean whitespace, normalize headers, and remove duplicates',
    }],
  }
}
