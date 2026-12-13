/**
 * Regression tests for the agent executor.
 * See docs/archive/agent-engine-code-review.md (C2, C3, H2, H3, L1).
 */

import { describe, it, expect } from 'vitest'
import { executeTool, type ExecutionContext } from './executor'
import { refToCell } from '@/engine/spreadsheet'
import type { SheetData } from '@/types'

interface Harness {
  ctx: ExecutionContext
  writes: Array<{ cell: string; value: unknown; formula?: string }>
  deletions: number[]
  insertions: number[]
  filters: unknown[]
  exports: string[]
  validations: Array<{ cell: string; validation: unknown }>
  bulkCalls: () => number
}

function harness(
  cells: SheetData['cells'] = {},
  opts: { computed?: Record<string, string>; sheets?: SheetData[] } = {},
): Harness {
  const sheet = {
    id: 's1',
    name: 'Sheet 1',
    cells,
    columnWidths: {},
    rowHeights: {},
    charts: [],
  } as SheetData

  const writes: Harness['writes'] = []
  const deletions: number[] = []
  const insertions: number[] = []
  const filters: unknown[] = []
  const exports: string[] = []
  const validations: Harness['validations'] = []
  let bulkCalls = 0

  const ctx = {
    getActiveSheet: () => sheet,
    getComputedValue: (row: number, col: number, sheetId?: string) => {
      const key = `${sheetId ?? sheet.id}:${refToCell(row, col)}`
      if (opts.computed && key in opts.computed) return opts.computed[key]
      const target = (opts.sheets ?? [sheet]).find((s) => s.id === (sheetId ?? sheet.id)) ?? sheet
      const value = target.cells[refToCell(row, col)]?.value
      return value == null ? '' : String(value)
    },
    setCellValue: (cell, value, formula) => writes.push({ cell, value, formula }),
    bulkSetCells: (updates) => {
      bulkCalls++
      for (const [cell, { value, formula }] of Object.entries(updates)) {
        writes.push({ cell, value, formula })
      }
    },
    setCellFormat: () => {},
    applySortPatch: () => {},
    setFilters: (f) => filters.push(f),
    deleteRow: (row) => deletions.push(row),
    insertRow: (row) => insertions.push(row),
    addSheet: () => {},
    renameSheet: () => ({ ok: true }),
    pushHistory: () => {},
    exportData: (format) => exports.push(format),
    setCellValidation: (cell, validation) => validations.push({ cell, validation }),
    getSheets: () => opts.sheets ?? [sheet],
  } as ExecutionContext

  return { ctx, writes, deletions, insertions, filters, exports, validations, bulkCalls: () => bulkCalls }
}

const run = (h: Harness, tool: string, params: Record<string, unknown>) =>
  executeTool({ tool, params, description: '' }, h.ctx)

describe('parameter validation', () => {
  it('returns a failure instead of throwing when params are missing', () => {
    const tools = [
      'set_cell', 'set_range', 'add_row', 'rename_header', 'modify_column',
      'sort_sheet', 'find_and_replace', 'find_max', 'find_min', 'rename_sheet',
    ]
    for (const tool of tools) {
      const h = harness()
      const result = run(h, tool, {})
      expect(result.success, `${tool} should fail cleanly`).toBe(false)
      expect(result.modified).toBe(0)
    }
  })

  it('rejects malformed cell references', () => {
    const h = harness()
    expect(run(h, 'set_cell', { cell: 'not-a-cell', value: '1' }).success).toBe(false)
  })

  it('accepts numeric and boolean values for set_cell', () => {
    const h = harness()
    expect(run(h, 'set_cell', { cell: 'A1', value: 42 }).success).toBe(true)
    expect(h.writes[0]).toMatchObject({ cell: 'A1', value: 42 })

    const h2 = harness()
    expect(run(h2, 'set_cell', { cell: 'A1', value: true }).success).toBe(true)
  })

  it('still stores formulas passed as strings', () => {
    const h = harness()
    run(h, 'set_cell', { cell: 'A1', value: '=SUM(B1:B2)' })
    expect(h.writes[0]).toMatchObject({ cell: 'A1', formula: '=SUM(B1:B2)' })
  })
})

describe('find_and_replace', () => {
  it('treats regex metacharacters literally instead of throwing', () => {
    const h = harness({ A1: { value: 'total (net)' } })
    const result = run(h, 'find_and_replace', { find: '(', replace: '[' })
    expect(result.success).toBe(true)
    expect(h.writes[0]?.value).toBe('total [net)')
  })

  it('does not treat "." as a wildcard', () => {
    const h = harness({ A1: { value: '3.14' } })
    run(h, 'find_and_replace', { find: '.', replace: '_' })
    expect(h.writes[0]?.value).toBe('3_14')
  })

  it('handles "+" without error', () => {
    const h = harness({ A1: { value: 'a+b' } })
    const result = run(h, 'find_and_replace', { find: '+', replace: '-' })
    expect(result.success).toBe(true)
    expect(h.writes[0]?.value).toBe('a-b')
  })

  it('never overwrites a formula with its rendered value', () => {
    const h = harness({
      A1: { value: 100, formula: '=B1*2' },
      A2: { value: '100 units' },
    })
    const result = run(h, 'find_and_replace', { find: '100', replace: '200' })
    expect(h.writes.map((w) => w.cell)).toEqual(['A2'])
    expect(result.message).toContain('skipped 1 formula cell')
  })

  it('requires a find value', () => {
    const h = harness({ A1: { value: 'x' } })
    expect(run(h, 'find_and_replace', { find: '', replace: 'y' }).success).toBe(false)
  })
})

describe('multi-letter columns', () => {
  it('modify_column targets AA rather than A', () => {
    const h = harness({ A1: { value: 1 }, AA1: { value: 5 } })
    run(h, 'modify_column', { column: 'AA', operation: 'multiply', factor: 2 })
    expect(h.writes).toEqual([{ cell: 'AA1', value: 10, formula: undefined }])
  })

  it('find_max reads the requested column', () => {
    const h = harness({ AA1: { value: 5 }, AA2: { value: 9 } })
    const result = run(h, 'find_max', { column: 'AA' })
    expect(result.success).toBe(true)
    expect(result.message).toContain('column AA')
    expect(result.message).toContain('9')
    expect(result.message).not.toContain('[object Object]')
  })

  it('find_max excludes aggregate total rows', () => {
    const h = harness({
      A1: { value: 'Item' }, B1: { value: 'Amount' },
      A2: { value: 'Rent' }, B2: { value: 1500 },
      A3: { value: 'Food' }, B3: { value: 400 },
      A4: { value: 'Total Expenses' }, B4: { value: 1900, formula: '=SUM(B2:B3)' },
    })
    const result = run(h, 'find_max', { column: 'Amount' })
    expect(result.message).toContain('$1,500')
    expect(result.message).toContain('Rent')
    expect(result.message).not.toContain('$1,900')
  })

  it('resolves a column by header name', () => {
    const h = harness({
      A1: { value: 'Item' }, B1: { value: 'Amount' },
      A2: { value: 'rent' }, B2: { value: 100 },
    })
    const result = run(h, 'modify_column', { column: 'Amount', operation: 'add', factor: 5 })
    expect(result.success).toBe(true)
    expect(h.writes).toContainEqual({ cell: 'B2', value: 105, formula: undefined })
  })

  it('resolves a short header before interpreting it as a column letter', () => {
    const h = harness({
      A1: { value: 'Item' }, B1: { value: 'Tax' },
      A2: { value: 'rent' }, B2: { value: 10 },
    })
    const result = run(h, 'modify_column', { column: 'Tax', operation: 'add', factor: 5 })
    expect(result.success).toBe(true)
    expect(h.writes).toContainEqual({ cell: 'B2', value: 15, formula: undefined })
  })

  it('fails clearly when a column cannot be resolved', () => {
    const h = harness({ A1: { value: 'Item' } })
    expect(run(h, 'modify_column', { column: 'Nonexistent', operation: 'add', factor: 1 }).success).toBe(false)
  })

  it('refuses to divide by zero', () => {
    const h = harness({ A1: { value: 10 } })
    expect(run(h, 'modify_column', { column: 'A', operation: 'divide', factor: 0 }).success).toBe(false)
  })
})

describe('apply_formula ranges', () => {
  it('includes the first row when the sheet has no header', () => {
    const h = harness({ B1: { value: 10 }, B2: { value: 20 }, B3: { value: 30 } })
    run(h, 'apply_formula', { cell: 'B', formula: '=SUM' })
    expect(h.writes[0]).toMatchObject({ cell: 'B4', formula: '=SUM(B1:B3)' })
  })

  it('skips the header row when one is present', () => {
    const h = harness({
      A1: { value: 'Item' }, B1: { value: 'Amount' },
      A2: { value: 'a' }, B2: { value: 10 },
      A3: { value: 'b' }, B3: { value: 20 },
    })
    run(h, 'apply_formula', { cell: 'B', formula: '=SUM' })
    expect(h.writes[0]).toMatchObject({ cell: 'B4', formula: '=SUM(B2:B3)' })
  })

  it('supports multi-letter target columns', () => {
    const h = harness({ AA1: { value: 1 }, AA2: { value: 2 } })
    run(h, 'apply_formula', { cell: 'AA', formula: '=SUM' })
    expect(h.writes[0]?.formula).toBe('=SUM(AA1:AA2)')
  })

  it('fails on an empty column', () => {
    const h = harness({ A1: { value: 1 } })
    expect(run(h, 'apply_formula', { cell: 'C', formula: '=SUM' }).success).toBe(false)
  })

  it('writes an explicit formula to a cell reference unchanged', () => {
    const h = harness({})
    run(h, 'apply_formula', { cell: 'D4', formula: '=AVERAGE(A1:A3)' })
    expect(h.writes[0]).toMatchObject({ cell: 'D4', formula: '=AVERAGE(A1:A3)' })
  })
})

describe('batched writes', () => {
  it('clear_sheet issues a single bulk update', () => {
    const cells: SheetData['cells'] = {}
    for (let row = 0; row < 200; row++) cells[refToCell(row, 0)] = { value: row }
    const h = harness(cells)

    const result = run(h, 'clear_sheet', {})
    expect(result.modified).toBe(200)
    expect(h.bulkCalls()).toBe(1)
  })

  it('add_row and set_range also batch', () => {
    const h = harness()
    run(h, 'add_row', { values: ['a', 1, '=A1'] })
    expect(h.bulkCalls()).toBe(1)

    const h2 = harness()
    run(h2, 'set_range', { startCell: 'A1', values: [[1, 2], [3, 4]] })
    expect(h2.bulkCalls()).toBe(1)
    expect(h2.writes).toHaveLength(4)
  })
})

describe('read-only local tools', () => {
  it('counts matching rows once even when searching the whole row', () => {
    const h = harness({
      A1: { value: 'Task' }, B1: { value: 'Status' }, C1: { value: 'Note' },
      A2: { value: 'Invoice' }, B2: { value: 'Overdue' }, C2: { value: 'overdue' },
      A3: { value: 'Report' }, B3: { value: 'Done' },
      A4: { value: 'Tax' }, B4: { value: 'Overdue' },
    })
    const result = run(h, 'count_rows', { operator: 'equals', value: 'overdue' })
    expect(result.success).toBe(true)
    expect(result.message).toContain('Found 2 matching rows')
    expect(result.modified).toBe(0)
  })

  it('counts numeric comparisons in a resolved column without counting totals', () => {
    const h = harness({
      A1: { value: 'Item' }, D1: { value: 'Amount' },
      A2: { value: 'A' }, D2: { value: 100 },
      A3: { value: 'B' }, D3: { value: 600 },
      A4: { value: 'C' }, D4: { value: 900 },
      A5: { value: 'Total' }, D5: { value: 1600 },
    })
    const result = run(h, 'count_rows', { column: 'Amount', operator: 'gt', value: 500 })
    expect(result.message).toContain('Found 2 matching rows in Amount')
  })

  it('delegates export to the existing application handler', () => {
    const h = harness()
    const result = run(h, 'export_data', { format: 'csv' })
    expect(result.success).toBe(true)
    expect(h.exports).toEqual(['csv'])
  })
})

describe('delete row validation', () => {
  it('resolves a named row, skips the matching header, and deletes exact preview row', () => {
    const h = harness({
      A1: { value: 'Netflix' }, B1: { value: 'Amount' },
      A2: { value: 'Netflix' }, B2: { value: 15 },
    })
    const result = run(h, 'delete_row', { match: 'Netflix' })
    expect(result.success).toBe(true)
    expect(h.deletions).toEqual([1])
  })

  it('rejects a row outside the populated sheet', () => {
    const h = harness({ A1: { value: 'Header' }, A2: { value: 'Value' } })
    expect(run(h, 'delete_row', { row: 99 }).success).toBe(false)
    expect(h.deletions).toEqual([])
  })

  it('refuses a confirmed deletion when the previewed row has changed', () => {
    const cells: SheetData['cells'] = {
      A1: { value: 'Item' }, B1: { value: 'Amount' },
      A2: { value: 'Netflix' }, B2: { value: 15 },
    }
    const h = harness(cells)
    const signature = JSON.stringify(['Netflix', '15'])
    cells.B2.value = 25

    const result = run(h, 'delete_row', { row: 2, expectedRowSignature: signature })
    expect(result.success).toBe(false)
    expect(result.message).toMatch(/changed after the preview/i)
    expect(h.deletions).toEqual([])
  })
})

describe('multi-sort validation', () => {
  it('does not silently map an unknown sort column to column A', () => {
    const h = harness({ A1: { value: 'Item' }, A2: { value: 'Rent' } })
    const result = run(h, 'multi_sort', { rules: [{ column: 'Missing', direction: 'asc' }] })
    expect(result.success).toBe(false)
    expect(result.message).toMatch(/Could not resolve/i)
  })
})

describe('set_validation', () => {
  it('sets a list/dropdown validation on each cell in a range', () => {
    const h = harness()
    const result = run(h, 'set_validation', {
      range: 'B2:B4',
      type: 'list',
      values: ['High', 'Medium', 'Low'],
    })
    expect(result.success).toBe(true)
    expect(result.modified).toBe(3)
    expect(h.validations.map((v) => v.cell)).toEqual(['B2', 'B3', 'B4'])
    for (const v of h.validations) {
      expect(v.validation).toEqual({ type: 'list', values: ['High', 'Medium', 'Low'] })
    }
  })

  it('sets a numeric min/max validation on a single cell', () => {
    const h = harness()
    const result = run(h, 'set_validation', { range: 'C2', type: 'number', min: 0, max: 100 })
    expect(result.success).toBe(true)
    expect(result.modified).toBe(1)
    expect(h.validations).toEqual([{ cell: 'C2', validation: { type: 'number', min: 0, max: 100 } }])
  })

  it('clears validation (null) across a range with type "none"', () => {
    const h = harness()
    const result = run(h, 'set_validation', { range: 'D2:D3', type: 'none' })
    expect(result.success).toBe(true)
    expect(result.modified).toBe(2)
    expect(h.validations).toEqual([
      { cell: 'D2', validation: null },
      { cell: 'D3', validation: null },
    ])
  })

  it('rejects an unknown validation type', () => {
    const h = harness()
    const result = run(h, 'set_validation', { range: 'A1', type: 'evil' })
    expect(result.success).toBe(false)
    expect(result.modified).toBe(0)
    expect(h.validations).toHaveLength(0)
  })

  it('fails a list with no usable values and never attaches forged keys', () => {
    const h = harness()
    const empty = run(h, 'set_validation', { range: 'A1', type: 'list', values: [null, '', '  '] })
    expect(empty.success).toBe(false)
    expect(h.validations).toHaveLength(0)

    // Forged/extra keys survive sanitizeActionParams (blocklist) but must never
    // reach the built DataValidation.
    const h2 = harness()
    run(h2, 'set_validation', {
      range: 'A1',
      type: 'list',
      values: [1, 'Yes'],
      foo: true,
      criteria: 'injected',
      checkedValue: 'hacked',
    })
    expect(h2.validations[0].validation).toEqual({ type: 'list', values: ['1', 'Yes'] })
  })

  it('swaps numeric bounds when min > max', () => {
    const h = harness()
    run(h, 'set_validation', { range: 'C2', type: 'number', min: 5, max: 1 })
    expect(h.validations[0].validation).toEqual({ type: 'number', min: 1, max: 5 })
  })

  it('treats a valid range that expands to zero cells as a success no-op', () => {
    // An empty column "Z" has no populated cells to target.
    const h = harness({ A1: { value: 'x' } })
    const result = run(h, 'set_validation', { range: 'Z', type: 'list', values: ['a'] })
    expect(result.success).toBe(true)
    expect(result.modified).toBe(0)
    expect(h.validations).toHaveLength(0)
  })

  it('fails cleanly when range is missing', () => {
    const h = harness()
    const result = run(h, 'set_validation', { type: 'list', values: ['a'] })
    expect(result.success).toBe(false)
    expect(result.modified).toBe(0)
  })
})

describe('unknown tools', () => {
  it('reports rather than throws', () => {
    const h = harness()
    const result = run(h, 'no_such_tool', {})
    expect(result.success).toBe(false)
    expect(result.message).toContain('Unknown tool')
  })
})

// ─── Audit fixes (docs/agent-audit-2026-12-13.md) ───────────────────────────

describe('audit fixes: cell/column handlers', () => {
  it('add_row with afterRow inserts instead of overwriting that row', () => {
    const h = harness({ A1: { value: 'h' }, A2: { value: 'r2' }, A3: { value: 'r3' } })
    const result = run(h, 'add_row', { values: ['NEW'], afterRow: 1 })
    expect(result.success).toBe(true)
    expect(h.insertions).toEqual([1])
    // Written into the inserted row (sheet row 3), not over existing A2.
    expect(h.writes).toEqual([{ cell: 'A3', value: 'NEW', formula: undefined }])
    expect(result.message).toContain('row 3')
  })

  it('add_row rejects a non-integer or negative afterRow', () => {
    const h = harness({ A1: { value: 'h' } })
    expect(run(h, 'add_row', { values: ['x'], afterRow: -1 }).success).toBe(false)
    expect(run(h, 'add_row', { values: ['x'], afterRow: 1.5 }).success).toBe(false)
    expect(h.writes).toEqual([])
    expect(h.insertions).toEqual([])
  })

  it('set_range with no writable rows fails instead of reporting Filled 0', () => {
    const h = harness({ A1: { value: 'h' } })
    const result = run(h, 'set_range', { startCell: 'A1', values: [] })
    expect(result.success).toBe(false)
    expect(result.message).toMatch(/no rows/i)
  })

  it('modify_column skips formula + summary cells and reads percents as fractions', () => {
    const h = harness({
      A1: { value: 'Item' }, B1: { value: 'Rate' },
      A2: { value: 'x' }, B2: { value: 0.12, format: { numberFormat: 'percent' } },
      A3: { value: 'y' }, B3: { value: 50 },
      A4: { value: 'Total' }, B4: { value: null, formula: '=SUM(B2:B3)' },
    }, { computed: { 's1:B2': '12%', 's1:B3': '50', 's1:B4': '62' } })
    const result = run(h, 'modify_column', { column: 'B', operation: 'multiply', factor: 2 })
    expect(result.success).toBe(true)
    // 12% doubled is the value 0.24 (percent format renders 24%), not 24.
    expect(h.writes).toContainEqual({ cell: 'B2', value: 0.24, formula: undefined })
    expect(h.writes).toContainEqual({ cell: 'B3', value: 100, formula: undefined })
    // The SUM total cell is never overwritten with a static number.
    expect(h.writes.map((w) => w.cell)).not.toContain('B4')
    expect(result.modified).toBe(2)
  })

  it('sort_sheet accepts uppercase DESC', () => {
    const h = harness({ A1: { value: 'Amt' }, A2: { value: 2 }, A3: { value: 1 } })
    const result = run(h, 'sort_sheet', { column: 'A', direction: 'DESC' })
    expect(result.success).toBe(true)
    expect(result.message).toContain('(desc)')
  })
})

describe('audit fixes: filter / checkbox / validation params', () => {
  it('filter passes value2 through for between', () => {
    const h = harness({ A1: { value: 'Amt' }, A2: { value: 5 } })
    const result = run(h, 'filter', { column: 'A', condition: 'between', value: '1', value2: '10' })
    expect(result.success).toBe(true)
    expect(h.filters).toEqual([[{ column: 0, condition: 'between', value: '1', value2: '10' }]])
  })

  it('filter rejects unknown conditions and missing bounds instead of succeeding silently', () => {
    const h = harness({ A1: { value: 'Amt' }, A2: { value: 5 } })
    expect(run(h, 'filter', { column: 'A', condition: 'greaterThan', value: '1' }).success).toBe(false)
    expect(run(h, 'filter', { column: 'A', condition: 'between', value: '1' }).success).toBe(false)
    expect(h.filters).toEqual([])
  })

  it('set_checkbox validates refs and accepts reversed ranges', () => {
    const h = harness({ A1: { value: 'h' } })
    expect(run(h, 'set_checkbox', { cell: 'banana' }).success).toBe(false)
    expect(h.writes).toEqual([])
    const reversed = run(h, 'set_checkbox', { cell: 'C3:C2', checked: true })
    expect(reversed.success).toBe(true)
    expect(reversed.modified).toBe(2)
    expect(h.writes.map((w) => w.cell)).toEqual(['C2', 'C3'])
  })
})

describe('audit fixes: query + join + preference dispatch', () => {
  it('find_max/find_min format negative currency with the sign first', () => {
    const h = harness({
      A1: { value: 'Item' }, B1: { value: 'Amount' },
      A2: { value: 'x' }, B2: { value: -10 },
      A3: { value: 'y' }, B3: { value: -50 },
    })
    expect(run(h, 'find_max', { column: 'B' }).message).toContain('-$10')
    expect(run(h, 'find_min', { column: 'B' }).message).toContain('-$50')
  })

  it('formula_analyzer explains the formula, not just echoes it', () => {
    const h = harness({
      A1: { value: 'Item' }, B1: { value: 'Amt' }, C1: { value: 'Calc' },
      C2: { value: null, formula: '=SUM(B2:B5)' },
    })
    const result = run(h, 'formula_analyzer', { cell: 'C2' })
    expect(result.success).toBe(true)
    expect(result.message).toContain('Formula in C2: =SUM(B2:B5)')
    expect(result.message.toLowerCase()).toContain('sum')
    expect(result.message).not.toBe('Formula in C2: =SUM(B2:B5)')
  })

  it('multi_sheet_join validates columnsToCopy before writing anything', () => {
    const target = {
      id: 's1', name: 'Sheet 1', columnWidths: {}, rowHeights: {}, charts: [],
      cells: { A1: { value: 'ID' }, A2: { value: 'k1' } },
    } as SheetData
    const source = {
      id: 's2', name: 'Src', columnWidths: {}, rowHeights: {}, charts: [],
      cells: { A1: { value: 'ID' }, B1: { value: 'Price' }, A2: { value: 'k1' }, B2: { value: 9 } },
    } as SheetData
    const h = harness(target.cells, { sheets: [target, source] })
    // Rebuild ctx sheet binding: harness sheet is its own object; point the
    // active sheet at the target by using target cells (same shape/ids).
    const bad = run(h, 'multi_sheet_join', { sourceSheet: 'Src', sourceKey: 'A', targetKey: 'A', columnsToCopy: ['ZZZ'] })
    expect(bad.success).toBe(false)
    expect(bad.message).toMatch(/not found/i)
    expect(h.writes).toEqual([])

    const notArray = run(h, 'multi_sheet_join', { sourceSheet: 'Src', sourceKey: 'A', targetKey: 'A', columnsToCopy: 'B' })
    expect(notArray.success).toBe(false)
    expect(h.writes).toEqual([])

    const ok = run(h, 'multi_sheet_join', { sourceSheet: 'Src', sourceKey: 'A', targetKey: 'A', columnsToCopy: ['B'] })
    expect(ok.success).toBe(true)
    expect(h.writes).toContainEqual({ cell: 'B1', value: 'Src B', formula: undefined })
    expect(h.writes).toContainEqual({ cell: 'B2', value: '9', formula: undefined })
  })

  it('rejects unbalanced-paren formulas in apply_formula and set_cell', () => {
    const h = harness({ B1: { value: 'Amt' }, B2: { value: 10 }, B3: { value: 20 } })
    expect(run(h, 'apply_formula', { cell: 'B4', formula: '=SUM(B2:B3' }).success).toBe(false)
    expect(run(h, 'set_cell', { cell: 'B4', value: '=SUM(' }).success).toBe(false)
    expect(h.writes).toEqual([])
    // Parens inside string literals do not count.
    const ok = run(h, 'set_cell', { cell: 'B4', value: '=IF(B2=")",1,2)' })
    expect(ok.success).toBe(true)
  })

  it('save_preference fails honestly instead of leaking Unknown tool', () => {
    const h = harness()
    const result = run(h, 'save_preference', { preference: 'I like blue headers' })
    expect(result.success).toBe(false)
    expect(result.message).toMatch(/not available yet/i)
    expect(result.message).not.toContain('Unknown tool')
  })
})
