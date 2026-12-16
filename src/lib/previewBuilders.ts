import type { CellChange, SheetData } from '@/types'
import type { ActionStep } from '@/ai/nlp/types'
import { cellToRef, refToCell, letterToCol, tryCellToRef } from '@/engine/spreadsheet'
import { resolveDeleteRow } from '@/lib/deleteRowPreview'
import { getColumnDataRows, getNextDataRow, findSummaryRowIndexes } from '@/lib/sheetRows'
import { parseNumericDisplay } from '@/lib/conditionalFormat'
import { buildRecipePlan, isStyleRecipe, planToPreviewChanges } from '@/lib/styleRecipes'
import { detectFormulaRangeGapRisk } from '@/lib/formulaGapRisk'
import { expandRange, normalizeCondition, findMatchingCellIds } from '@/lib/formatCellsTool'
import { resolveColumnIndex } from '@/agent/toolHandlers/types'

/**
 * Build CellChange[] previews for proposed mutations (Phase 1 grid overlay).
 * Pattern inspired by temp AgentTools.stageWrite* — adapted to current types.
 */

export function previewSetRange(
  sheet: SheetData,
  startCell: string,
  values: unknown[][],
): CellChange[] {
  const start = cellToRef(startCell.toUpperCase())
  if (!start || !Array.isArray(values)) return []
  const changes: CellChange[] = []

  let total = 0
  for (const row of values) {
    if (Array.isArray(row)) total += row.length
  }

  outer: for (let r = 0; r < values.length; r++) {
    const row = values[r]
    if (!Array.isArray(row)) continue
    for (let c = 0; c < row.length; c++) {
      if (changes.length >= MAX_PREVIEW_CELLS) break outer
      const cellId = refToCell(start.row + r, start.col + c)
      const current = sheet.cells[cellId]
      const raw = row[c]
      const isFormula = typeof raw === 'string' && raw.startsWith('=')
      changes.push({
        cell: cellId,
        oldValue: current?.value ?? null,
        newValue: isFormula ? null : (raw as string | number | boolean | null),
        oldFormula: current?.formula,
        newFormula: isFormula ? String(raw) : undefined,
      })
    }
  }

  if (total > changes.length) {
    // Bounded like clear_sheet/macro previews: a huge range must not allocate a
    // CellChange per cell, but the reviewer still needs to know the diff is
    // truncated. Synthetic cell id so it never overwrites a real cell's overlay.
    changes.push({
      cell: '…',
      oldValue: null,
      newValue: null,
      description: `Preview limited to ${MAX_PREVIEW_CELLS} of ${total} cells`,
    })
  }
  return changes
}

export function previewModifyColumn(
  sheet: SheetData,
  column: string,
  operation: string,
  factor: number,
  getComputedValue: (row: number, col: number) => string,
): CellChange[] {
  if (!Number.isFinite(factor)) return []
  if (!['multiply', 'add', 'subtract', 'divide'].includes(operation)) return []
  // Apply rejects a divide-by-zero; a preview must not claim changes it can't make.
  if (operation === 'divide' && factor === 0) return []

  const colIdx = resolveColumnIndex(column, sheet, getComputedValue)
  if (colIdx == null || colIdx < 0) return []

  const changes: CellChange[] = []
  // Mirror handleModifyColumn exactly: summary rows and formula cells are
  // skipped (writing a static number over a SUM cell destroys the formula), and
  // values are read with parseNumericDisplay so a percent cell is 0.12, not 12.
  const summaryRows = findSummaryRowIndexes(sheet, getComputedValue)

  for (const cellId of Object.keys(sheet.cells)) {
    const ref = cellToRef(cellId)
    if (ref.col !== colIdx) continue
    const cell = sheet.cells[cellId]
    if (!cell) continue
    if (cell.formula) continue
    if (summaryRows.has(ref.row)) continue

    const computed = getComputedValue(ref.row, ref.col)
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
    const rounded = Math.round(newVal * 100) / 100
    changes.push({
      cell: cellId,
      oldValue: cell.value ?? null,
      newValue: rounded,
      oldFormula: cell.formula,
    })
  }
  return changes
}

/** Preview a single apply_formula write (cell or column-target). */
export function previewApplyFormula(
  sheet: SheetData,
  params: Record<string, unknown>,
  getComputedValue: (row: number, col: number) => string,
): CellChange[] {
  const target = String((params.cell ?? params.column ?? '')).trim().toUpperCase()
  if (!target) return []

  let formula = String(params.formula ?? '=SUM')
  if (!formula.startsWith('=')) formula = `=${formula}`

  let cellId: string
  let fullFormula = formula

  if (/^[A-Z]{1,3}$/.test(target)) {
    const colIdx = letterToCol(target)
    const bounds = getColumnDataRows(sheet, colIdx, getComputedValue)
    if (!bounds) return []
    cellId = refToCell(getNextDataRow(bounds), colIdx)
    fullFormula = formula.includes('(')
      ? formula
      : `${formula}(${target}${bounds.firstRow + 1}:${target}${bounds.lastRow + 1})`
  } else if (/^[A-Z]{1,3}\d+$/.test(target)) {
    cellId = target
  } else {
    return []
  }

  const current = sheet.cells[cellId]
  return [{
    cell: cellId,
    oldValue: current?.value ?? null,
    newValue: null,
    oldFormula: current?.formula,
    newFormula: fullFormula,
  }]
}

/**
 * Preview a `clear_sheet`: every cell that actually holds content would be
 * emptied. Without this, `clear_sheet` could be proposed but never applied —
 * Apply demanded a preview that no builder produced.
 */
export function previewClearSheet(sheet: SheetData): CellChange[] {
  const MAX_PREVIEW_CELLS = 200
  const ids = Object.keys(sheet.cells).sort()
  const changes: CellChange[] = []
  for (const cellId of ids) {
    const cell = sheet.cells[cellId]
    if (!cell) continue
    const hasContent =
      (cell.value != null && cell.value !== '') ||
      Boolean(cell.formula) ||
      Boolean(cell.format) ||
      Boolean(cell.validation)
    if (!hasContent) continue
    changes.push({
      cell: cellId,
      oldValue: cell.value ?? null,
      newValue: null,
      oldFormula: cell.formula,
    })
    if (changes.length >= MAX_PREVIEW_CELLS) break
  }
  return changes
}

/** Layout tools that change sizing, not cell contents. */
const MACRO_LAYOUT_TOOLS = new Set(['auto_fit', 'set_column_width', 'set_row_height'])

/** Cap on per-cell preview entries — mirrors previewClearSheet's convention so
 *  a huge/sparse/column-spec range can't allocate a CellChange per cell. */
const MAX_PREVIEW_CELLS = 200

/** A value/formula-preserving CellChange for `cellId`: newValue === oldValue and
 *  newFormula === oldFormula, so the overlay renders the UNCHANGED content and
 *  the diff can never show a data write. */
function preserveChange(sheet: SheetData, cellId: string, description: string): CellChange {
  const current = sheet.cells[cellId]
  const value = current?.value ?? null
  return {
    cell: cellId,
    oldValue: value,
    newValue: value, // value preserved — display-only, never a data write
    oldFormula: current?.formula,
    newFormula: current?.formula, // formula preserved
    description,
  }
}

/** First populated cell id (value or formula), in A1 sort order, or null. */
function firstPopulatedCellId(sheet: SheetData): string | null {
  const ids = Object.keys(sheet.cells)
    .filter((id) => {
      const c = sheet.cells[id]
      return c && ((c.value != null && c.value !== '') || c.formula)
    })
    .sort()
  return ids[0] ?? null
}

/** Pick an anchor cell for a layout step so a layout-only plan still previews.
 *  Uses the step's target cell, range or column when present, else the first
 *  populated cell. */
function layoutAnchorCell(sheet: SheetData, step: ActionStep): string | null {
  const cell = step.params?.cell
  if (typeof cell === 'string' && cell.trim()) {
    const id = cell.trim().toUpperCase()
    // A cell the map doesn't have yet is still the right anchor for a write.
    if (tryCellToRef(id)) return id
  }
  const range = step.params?.range
  if (typeof range === 'string' && range.trim()) {
    const ids = expandRange(range, sheet)
    if (ids && ids.length) return ids[0]
  }
  const column = step.params?.column
  if (typeof column === 'string' && column.trim()) {
    const ids = expandRange(column, sheet)
    if (ids && ids.length) return ids[0]
  }
  return firstPopulatedCellId(sheet)
}

/**
 * Preview an `execute_macro`: flatten every executable step into
 * value/formula-preserving CellChange[]. The makeover macro
 * (src/lib/sheetMakeover.ts) emits ONLY formatting/layout steps, so every
 * emitted change leaves BOTH value and formula untouched (newValue === oldValue,
 * newFormula === oldFormula) — the diff can never show a data write.
 *
 * - format_cells steps emit one preserving change per cell in the range.
 * - layout steps (auto_fit / set_column_width / set_row_height) emit one
 *   preserving anchor change so a layout-only plan still produces a non-empty
 *   preview (no executable step is applyable without being previewed).
 * - cells covered by overlapping ranges are emitted once (dedupe), and the
 *   total is bounded by MAX_PREVIEW_CELLS; when the cap is hit, a single
 *   value-preserving summary change notes the remaining count.
 * - a format_cells step carrying a `condition` (e.g. the makeover's
 *   negative-amount emphasis) previews ONLY the cells Apply would actually
 *   format: the condition is evaluated against each cell's computed value with
 *   the SAME predicate Apply uses (findMatchingCellIds), so the preview can't
 *   highlight positive/zero cells Apply leaves untouched. (finding #7)
 *
 * @param getComputedValue resolves a cell's displayed value for condition
 *   evaluation. Falls back to the stored cell value when omitted, so callers
 *   without an engine (tests) still match on raw values.
 */
export function previewExecuteMacro(
  sheet: SheetData,
  steps: ActionStep[],
  getComputedValue?: (row: number, col: number) => string,
): CellChange[] {
  const computed = getComputedValue
    ?? ((row, col) => String(sheet.cells[refToCell(row, col)]?.value ?? ''))
  const changes: CellChange[] = []
  const seen = new Set<string>()
  let capped = false

  const emit = (change: CellChange): boolean => {
    const key = change.cell.toUpperCase()
    if (seen.has(key)) return true // dedupe across overlapping ranges
    if (changes.length >= MAX_PREVIEW_CELLS) {
      capped = true
      return false
    }
    seen.add(key)
    changes.push(change)
    return true
  }

  const emitPreserve = (cellId: string, description: string): boolean =>
    emit(preserveChange(sheet, cellId, description))

  for (const step of steps) {
    // Execution containers are rejected before Apply (see executeMacroAction);
    // a script's mutations cannot be previewed statically and must be reviewed
    // through the standalone collect-only path instead.
    if (step.tool === 'execute_script' || step.tool === 'execute_macro') continue

    if (step.tool === 'format_cells') {
      const range = step.params?.range
      if (typeof range !== 'string' || !range.trim()) continue
      const cellIds = expandRange(range, sheet)
      if (!cellIds) continue
      // A conditional format (e.g. the makeover's negative-amount emphasis) only
      // formats cells whose computed value matches on Apply. Narrow the preview
      // to those same cells so it never overstates the change. (finding #7)
      const cond = normalizeCondition(step.params?.condition)
      const previewIds = cond ? findMatchingCellIds(sheet, cellIds, cond, computed) : cellIds
      for (const cellId of previewIds) {
        if (!emitPreserve(cellId, step.description)) break
      }
    } else if (MACRO_LAYOUT_TOOLS.has(step.tool)) {
      // Layout changes no cell contents; still emit a representative preserving
      // change so a layout-only plan is previewable and cannot apply unseen.
      const anchor = layoutAnchorCell(sheet, step)
      if (anchor) emitPreserve(anchor, step.description)
    } else {
      // A value/formula-writing step (set_cell, set_range, modify_column,
      // apply_formula, style_recipe, …): reuse the same per-tool builder the
      // standalone proposal uses, so the macro diff shows what Apply actually
      // writes instead of silently omitting it.
      const built = buildActionPreview(step.tool, step.params ?? {}, sheet, computed)
      if (built) {
        for (const change of built.changes) {
          if (!emit(change)) break
        }
      } else {
        // Step we cannot statically preview (e.g. filter, insert_row): emit a
        // representative preserving change so the macro still has a diff and
        // cannot apply with an empty preview. No cell data is written by it.
        const anchor = layoutAnchorCell(sheet, step) ?? firstPopulatedCellId(sheet)
        if (anchor) emitPreserve(anchor, step.description)
      }
    }
    if (capped) break
  }

  if (capped) {
    // One value-preserving summary row so the UI signals the preview was
    // bounded rather than silently dropping cells. No cell data is written.
    const anchor = firstPopulatedCellId(sheet)
    if (anchor) {
      const current = sheet.cells[anchor]
      const value = current?.value ?? null
      changes.push({
        cell: anchor,
        oldValue: value,
        newValue: value,
        oldFormula: current?.formula,
        newFormula: current?.formula,
        description: `Preview limited to ${MAX_PREVIEW_CELLS} cells; more cells will be changed`,
      })
    }
  }

  return changes
}

/** Attach preview.changes onto an action when the tool supports it. */
export function buildActionPreview(
  tool: string,
  params: Record<string, unknown>,
  sheet: SheetData,
  getComputedValue: (row: number, col: number) => string,
): { changes: CellChange[]; warnings?: string[] } | undefined {
  if (tool === 'set_range' && Array.isArray(params.values) && typeof params.startCell === 'string') {
    const changes = previewSetRange(sheet, params.startCell, params.values as unknown[][])
    return changes.length ? { changes } : undefined
  }
  if (tool === 'clear_sheet') {
    // Always return an object (even for an empty sheet) so the high-impact
    // preview gate is satisfied by a *locally built* preview rather than by
    // whatever the model happened to send.
    return { changes: previewClearSheet(sheet) }
  }
  if (tool === 'modify_column' && typeof params.column === 'string') {
    const changes = previewModifyColumn(
      sheet,
      params.column,
      String(params.operation ?? 'multiply'),
      Number(params.factor),
      getComputedValue,
    )
    return changes.length ? { changes } : undefined
  }
  if (tool === 'apply_formula') {
    const changes = previewApplyFormula(sheet, params, getComputedValue)
    if (!changes.length) return undefined
    const [change] = changes
    const gapRisk = change.newFormula
      ? detectFormulaRangeGapRisk(change.newFormula, sheet, getComputedValue, change.cell)
      : null
    return gapRisk ? { changes, warnings: [gapRisk] } : { changes }
  }
  if (tool === 'style_recipe' && isStyleRecipe(params.recipe)) {
    const theme = typeof params.theme === 'string' ? params.theme : 'blue'
    const plan = buildRecipePlan(params.recipe, sheet, getComputedValue, theme)
    if (!plan) return undefined
    const changes = planToPreviewChanges(plan, sheet)
    return changes.length ? { changes } : undefined
  }
  if (tool === 'delete_row') {
    const resolved = resolveDeleteRow(sheet, params, getComputedValue)
    return resolved?.changes.length ? { changes: resolved.changes } : undefined
  }
  if (tool === 'execute_macro' && Array.isArray(params.steps)) {
    const changes = previewExecuteMacro(sheet, params.steps as ActionStep[], getComputedValue)
    return changes.length ? { changes } : undefined
  }
  // `clean_sheet_data` is the one tool whose deterministic skill attaches its
  // own preview rows in params. Anything else carrying `previewChanges` is
  // treated as untrusted and ignored — model-authored previews must never
  // satisfy the review gate (see shared/actionParams.ts).
  if (tool === 'clean_sheet_data' && Array.isArray(params.previewChanges) && params.previewChanges.length > 0) {
    return { changes: params.previewChanges as CellChange[] }
  }
  return undefined
}
