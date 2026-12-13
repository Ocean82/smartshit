/**
 * Values the assistant writes are read as if typed: the same text never lands as text through
 * the assistant and as a number when typed or pasted.
 */
import { describe, expect, it } from 'vitest'
import { executeTool, type ExecutionContext } from './executor'
import type { SheetData } from '@/types'

function harness(cells: SheetData['cells'] = {}) {
  const sheet = { id: 's1', name: 'Sheet 1', cells, columnWidths: {}, rowHeights: {}, charts: [] } as SheetData
  const values: Record<string, unknown> = {}
  const formats: Record<string, string | undefined> = {}
  const write = (cell: string, value: unknown) => { values[cell] = value }
  const ctx: Partial<ExecutionContext> = {
    getActiveSheet: () => sheet,
    getComputedValue: () => '',
    setCellValue: (cell, value) => write(cell, value),
    bulkSetCells: (updates) => { for (const [cell, u] of Object.entries(updates)) write(cell, u.value) },
    setCellFormat: (cell, format) => { formats[cell] = format.numberFormat },
    pushHistory: () => {},
    insertRow: () => {},
    getSheets: () => [],
  }
  const run = (tool: string, params: Record<string, unknown>) => executeTool({ tool, params, description: '' }, ctx as ExecutionContext)
  return { run, values, formats }
}

const serial = (y: number, m: number, d: number) => (Date.UTC(y, m - 1, d) - Date.UTC(1899, 11, 30)) / 86_400_000

describe('set_cell', () => {
  it('reads amounts, percents and dates as typing does', () => {
    const h = harness()
    h.run('set_cell', { cell: 'A1', value: '1,200' })
    h.run('set_cell', { cell: 'A2', value: '$5' })
    h.run('set_cell', { cell: 'A3', value: '12%' })
    h.run('set_cell', { cell: 'A4', value: '2024-01-15' })
    expect(h.values).toMatchObject({ A1: 1200, A2: 5, A3: 0.12, A4: serial(2024, 1, 15) })
    expect(h.formats).toMatchObject({ A1: 'number-int', A2: 'currency-int', A3: 'percent-int', A4: 'date-iso' })
  })

  it('no longer turns a date or a version string into a stray number', () => {
    const h = harness()
    h.run('set_cell', { cell: 'A1', value: '1.2.3' })
    h.run('set_cell', { cell: 'A2', value: '3-4' })
    expect(h.values).toMatchObject({ A1: '1.2.3', A2: '3-4' })
  })

  it('keeps identifiers and ordinary text as text, and a format the cell already has', () => {
    const h = harness({ B1: { value: null, format: { numberFormat: 'currency-eur' } } })
    h.run('set_cell', { cell: 'A1', value: '007' })
    h.run('set_cell', { cell: 'A2', value: 'Revenue' })
    h.run('set_cell', { cell: 'B1', value: '$5' })
    expect(h.values).toMatchObject({ A1: '007', A2: 'Revenue', B1: 5 })
    expect(h.formats.B1).toBeUndefined()
  })
})

describe('set_range and add_row', () => {
  it('read string values as typed and set their formats', () => {
    const h = harness()
    h.run('set_range', { startCell: 'A1', values: [['Name', '1,200'], ['x', '12%']] })
    // afterRow is 0-indexed "insert AFTER this row" (toolRegistry contract):
    // insertRow(10) opens index 11, so the values land in sheet row 12 (B12).
    // The old handler wrote AT afterRow (B11), overwriting that row.
    h.run('add_row', { afterRow: 10, values: ['y', '$5'] })
    expect(h.values).toMatchObject({ A1: 'Name', B1: 1200, A2: 'x', B2: 0.12, B12: 5 })
    expect(h.formats).toMatchObject({ B1: 'number-int', B2: 'percent-int', B12: 'currency-int' })
  })

  it('leaves numbers, booleans and formulas alone', () => {
    const h = harness()
    h.run('set_range', { startCell: 'A1', values: [[7, true, '=A1*2']] })
    expect(h.values).toMatchObject({ A1: 7, B1: true, C1: null })
  })
})

describe('find_and_replace', () => {
  it('reads the replaced text as typed, but keeps identifiers as text', () => {
    const h = harness({ A1: { value: 'n1200' }, A2: { value: 'x007' } })
    h.run('find_and_replace', { find: 'n', replace: '' })
    h.run('find_and_replace', { find: 'x', replace: '' })
    expect(h.values).toMatchObject({ A1: 1200, A2: '007' })
  })
})