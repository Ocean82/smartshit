/**
 * Miscellaneous tool handlers: filter, find_and_replace, export_data,
 * add_note, remove_note, set_checkbox, set_validation
 */
import type { FilterConfig, DataValidation, FilterConditionType } from '@/types'
import { refToCell, cellToRef } from '@/engine/spreadsheet'
import { escapeRegex } from '@/lib/formulaParse'
import { expandRange } from '@/lib/formatCellsTool'
import { getCellNotesService } from '@/lib/cellNotes'
import type { ToolHandler, BulkUpdates } from './types'
import { applyBulkTyped, requireCellRef, resolveColumnIndex } from './types'

/** Upper bound on dropdown options accepted from (untrusted) model output. */
const MAX_LIST_VALUES = 500

/** Conditions the filter UI understands (FilterConditionType in types/domain). */
const FILTER_CONDITIONS = new Set<string>([
  'equals', 'notEquals', 'contains', 'notContains', 'startsWith', 'endsWith',
  'gt', 'gte', 'lt', 'lte', 'between', 'notBetween', 'isEmpty', 'isNotEmpty', 'wildcard',
])

export const handleFilter: ToolHandler = (params, ctx, sheet) => {
  const rawColumn = String(params.column ?? '').trim()
  const colIdx = resolveColumnIndex(rawColumn, sheet, ctx.getComputedValue)
  if (colIdx == null) {
    return { success: false, message: `Could not find column "${rawColumn}"`, modified: 0 }
  }

  const rawCondition = String(params.condition ?? 'equals').trim()
  // Case-insensitive match against the canonical condition names, plus the
  // legacy aliases existing callers emit ('eq', 'not_empty').
  const lowered = rawCondition.toLowerCase()
  const canonical = [...FILTER_CONDITIONS].find((c) => c.toLowerCase() === lowered)
  const condition = lowered === 'not_empty' ? 'isNotEmpty'
    : lowered === 'eq' ? 'equals'
    : canonical
  if (!condition) {
    return {
      success: false,
      message: `Unsupported filter condition "${rawCondition}". Supported: ${[...FILTER_CONDITIONS].join(', ')}`,
      modified: 0,
    }
  }

  const needsValue = condition !== 'isEmpty' && condition !== 'isNotEmpty'
  const needsSecond = condition === 'between' || condition === 'notBetween'
  if (needsValue && (params.value === undefined || params.value === null || params.value === '')) {
    return { success: false, message: `filter condition "${condition}" requires a value`, modified: 0 }
  }
  if (needsSecond && (params.value2 === undefined || params.value2 === null || params.value2 === '')) {
    return { success: false, message: `filter condition "${condition}" requires a second value ("value2")`, modified: 0 }
  }

  // value2 was previously dropped, so "between 1 and 10" filtered with only
  // a lower bound and still reported success.
  const config: FilterConfig = { column: colIdx, condition: condition as FilterConditionType }
  if (needsValue) config.value = params.value as string | number
  if (needsSecond) config.value2 = params.value2 as string | number
  ctx.setFilters([config])
  return { success: true, message: `Filtered rows by column ${rawColumn.toUpperCase()} (${condition})`, modified: 0 }
}

export const handleFindAndReplace: ToolHandler = (params, ctx, sheet) => {
  const find = String(params.find ?? '')
  const replace = String(params.replace ?? '')
  if (!find) {
    return { success: false, message: 'find_and_replace requires a "find" value', modified: 0 }
  }

  const pattern = new RegExp(escapeRegex(find), 'gi')
  ctx.pushHistory(`Replace "${find}" → "${replace}"`)

  const updates: BulkUpdates = {}
  let skippedFormulas = 0

  for (const [cellId, cell] of Object.entries(sheet.cells)) {
    if (cell.formula) {
      if (cell.value != null && String(cell.value).toLowerCase().includes(find.toLowerCase())) {
        skippedFormulas++
      }
      continue
    }
    if (cell.value == null) continue
    const original = String(cell.value)
    pattern.lastIndex = 0
    const next = original.replace(pattern, () => replace)
    if (next !== original) updates[cellId] = { value: next }
  }

  const count = applyBulkTyped(ctx, sheet, updates)
  const note = skippedFormulas > 0
    ? ` (skipped ${skippedFormulas} formula cell${skippedFormulas === 1 ? '' : 's'})`
    : ''
  return { success: true, message: `Replaced in ${count} cell(s)${note}`, modified: count }
}

export const handleExportData: ToolHandler = (params, ctx, _sheet) => {
  const format = String(params.format ?? '').toLowerCase()
  if (!['csv', 'xlsx', 'json'].includes(format)) {
    return { success: false, message: 'Export format must be CSV, XLSX, or JSON', modified: 0 }
  }
  if (!ctx.exportData) {
    return { success: false, message: 'Export is not available in this context', modified: 0 }
  }
  ctx.exportData(format as 'csv' | 'xlsx' | 'json')
  return { success: true, message: `Started the ${format.toUpperCase()} download`, modified: 0 }
}

export const handleAddNote: ToolHandler = (params, _ctx, sheet) => {
  const cell = String(params.cell ?? '').toUpperCase()
  const text = String(params.text ?? '')
  if (!cell || !text) return { success: false, message: 'add_note requires cell and text', modified: 0 }
  getCellNotesService().setNote(sheet.id, cell, text)
  return { success: true, message: `Added note to ${cell}`, modified: 0 }
}

export const handleRemoveNote: ToolHandler = (params, _ctx, sheet) => {
  const cell = String(params.cell ?? '').toUpperCase()
  if (!cell) return { success: false, message: 'remove_note requires cell', modified: 0 }
  getCellNotesService().removeNote(sheet.id, cell)
  return { success: true, message: `Removed note from ${cell}`, modified: 0 }
}

export const handleSetCheckbox: ToolHandler = (params, ctx, _sheet) => {
  const cellParam = String(params.cell ?? '').toUpperCase()
  const checked = params.checked === true
  if (!cellParam) return { success: false, message: 'set_checkbox requires cell', modified: 0 }

  const checkboxValidation = { type: 'checkbox' as const, checkedValue: 'TRUE', uncheckedValue: 'FALSE' }

  // Handle ranges like "C2:C10" (endpoints in either order). Cell refs are
  // validated first — the old code wrote a garbage ref ("banana") straight
  // into the store and reported success.
  const rangeMatch = /^([A-Z]+)(\d+):([A-Z]+)(\d+)$/.exec(cellParam)
  let count = 0

  if (rangeMatch) {
    const a = requireCellRef(`${rangeMatch[1]}${rangeMatch[2]}`, 'set_checkbox')
    if ('error' in a) return a.error
    const b = requireCellRef(`${rangeMatch[3]}${rangeMatch[4]}`, 'set_checkbox')
    if ('error' in b) return b.error
    const ra = cellToRef(a.ref)
    const rb = cellToRef(b.ref)
    ctx.pushHistory('Set checkbox')
    for (let r = Math.min(ra.row, rb.row); r <= Math.max(ra.row, rb.row); r++) {
      for (let c = Math.min(ra.col, rb.col); c <= Math.max(ra.col, rb.col); c++) {
        const id = refToCell(r, c)
        ctx.setCellValue(id, checked ? 'TRUE' : 'FALSE')
        ctx.setCellValidation?.(id, checkboxValidation)
        count++
      }
    }
  } else {
    const single = requireCellRef(cellParam, 'set_checkbox')
    if ('error' in single) return single.error
    ctx.pushHistory('Set checkbox')
    ctx.setCellValue(single.ref, checked ? 'TRUE' : 'FALSE')
    ctx.setCellValidation?.(single.ref, checkboxValidation)
    count = 1
  }

  return { success: true, message: `Set ${count} checkbox cell(s)`, modified: count }
}

/**
 * Build a sanitized DataValidation from untrusted model params, or a sentinel
 * describing why the request is invalid / a clear request.
 *
 * Model output is untrusted: only fields defined on the DataValidation
 * interface are ever attached, unknown types are rejected, and numeric bounds
 * are normalized (min ≤ max). `sanitizeActionParams` is a blocklist that lets
 * forged extra keys through, so this handler is the real gate.
 */
function buildValidation(
  params: Record<string, unknown>,
): { kind: 'clear' } | { kind: 'set'; validation: DataValidation } | { kind: 'error'; message: string } {
  const rawType = String(params.type ?? '').trim().toLowerCase()
  const type = rawType === 'clear' ? 'none' : rawType

  if (type === 'none') return { kind: 'clear' }

  if (type === 'list') {
    const raw = Array.isArray(params.values) ? params.values : []
    const values = raw
      .filter((v) => v !== null && v !== undefined)
      .map((v) => String(v))
      .filter((v) => v.trim() !== '')
      .slice(0, MAX_LIST_VALUES)
    if (values.length === 0) {
      return { kind: 'error', message: 'set_validation with type "list" requires a non-empty "values" array' }
    }
    const validation: DataValidation = { type: 'list', values }
    attachMessage(validation, params.message)
    return { kind: 'set', validation }
  }

  if (type === 'number' || type === 'text') {
    const validation: DataValidation = { type }
    let { min, max } = readBounds(params)
    if (min !== undefined && max !== undefined && min > max) {
      ;[min, max] = [max, min]
    }
    if (min !== undefined) validation.min = min
    if (max !== undefined) validation.max = max
    if (type === 'text') {
      const contains = typeof params.containsText === 'string' ? params.containsText : ''
      if (contains) validation.containsText = contains
    }
    attachMessage(validation, params.message)
    return { kind: 'set', validation }
  }

  if (type === 'date') {
    const validation: DataValidation = { type: 'date' }
    if (typeof params.dateMin === 'string' && params.dateMin.trim() !== '') validation.dateMin = params.dateMin
    if (typeof params.dateMax === 'string' && params.dateMax.trim() !== '') validation.dateMax = params.dateMax
    attachMessage(validation, params.message)
    return { kind: 'set', validation }
  }

  return { kind: 'error', message: `set_validation does not support type "${rawType}"` }
}

/** Read finite numeric min/max, ignoring non-numbers. */
function readBounds(params: Record<string, unknown>): { min?: number; max?: number } {
  const out: { min?: number; max?: number } = {}
  if (typeof params.min === 'number' && Number.isFinite(params.min)) out.min = params.min
  if (typeof params.max === 'number' && Number.isFinite(params.max)) out.max = params.max
  return out
}

/** Attach a non-empty string error message, never any other key. */
function attachMessage(validation: DataValidation, raw: unknown): void {
  if (typeof raw === 'string' && raw.trim() !== '') validation.message = raw
}

export const handleSetValidation: ToolHandler = (params, ctx, sheet) => {
  const range = String(params.range ?? '').trim()
  if (!range) {
    return { success: false, message: 'set_validation requires a "range"', modified: 0 }
  }

  const built = buildValidation(params)
  if (built.kind === 'error') {
    return { success: false, message: built.message, modified: 0 }
  }

  const cells = expandRange(range, sheet)
  if (cells == null) {
    return { success: false, message: `Could not parse range "${range}"`, modified: 0 }
  }

  ctx.pushHistory(built.kind === 'clear' ? 'Clear validation' : 'Set validation')

  let count = 0
  for (const cellId of cells) {
    ctx.setCellValidation?.(cellId, built.kind === 'clear' ? null : built.validation)
    count++
  }

  const verb = built.kind === 'clear' ? 'Cleared validation on' : 'Set validation on'
  return { success: true, message: `${verb} ${count} cell(s)`, modified: count }
}

/**
 * save_preference is in the shared registry (hidden, mutate) and therefore in
 * the server parse allowlist, but no preference storage exists yet — the only
 * emitter was the deprecated brain.ts "remember that..." handler. Registering
 * an explicit handler turns the executor's internal "Unknown tool" leak into
 * an honest user-facing failure. Real persistence (store hook + prompt
 * injection) is an open item in docs/agent-audit-2026-12-13.md.
 */
export const handleSavePreference: ToolHandler = (params) => {
  const preference = String(params.preference ?? '').trim()
  if (!preference) {
    return { success: false, message: 'save_preference requires a "preference"', modified: 0 }
  }
  return {
    success: false,
    message: 'Saving preferences is not available yet — I have not saved anything.',
    modified: 0,
  }
}
