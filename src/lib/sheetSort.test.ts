import { describe, expect, it } from 'vitest'
import { computeSortedCellUpdates } from './sheetSort'
import type { SheetData } from '@/types'

function getComputed(sheet: SheetData) {
  return (row: number, col: number) => {
    const id = `${String.fromCharCode(65 + col)}${row + 1}`
    return String(sheet.cells[id]?.value ?? '')
  }
}

describe('computeSortedCellUpdates', () => {
  it('sorts ISO date text chronologically within a year (asc and desc)', () => {
    const mk = (): SheetData => ({
      id: 's1',
      name: 'T',
      cells: {
        A1: { value: 'Task' }, B1: { value: 'Due' },
        A2: { value: 'Late' }, B2: { value: '2026-12-02' },
        A3: { value: 'Early' }, B3: { value: '2026-03-01' },
        A4: { value: 'Mid' }, B4: { value: '2026-11-15' },
      },
      columnWidths: {},
      rowHeights: {},
      charts: [],
    })
    const asc = mk()
    const { writes: ascWrites } = computeSortedCellUpdates(asc, 1, 'asc', getComputed(asc))
    expect(ascWrites.A2?.value).toBe('Early')
    expect(ascWrites.A3?.value).toBe('Mid')
    expect(ascWrites.A4?.value).toBe('Late')

    const desc = mk()
    const { writes: descWrites } = computeSortedCellUpdates(desc, 1, 'desc', getComputed(desc))
    expect(descWrites.A2?.value).toBe('Late')
    expect(descWrites.A4?.value).toBe('Early')
  })

  it('sorts data rows by numeric column ascending', () => {
    const sheet: SheetData = {
      id: 's1',
      name: 'T',
      cells: {
        A1: { value: 'Name' },
        B1: { value: 'Amount' },
        A2: { value: 'Food' },
        B2: { value: 40 },
        A3: { value: 'Rent' },
        B3: { value: 100 },
        A4: { value: 'Gas' },
        B4: { value: 20 },
      },
      columnWidths: {},
      rowHeights: {},
      charts: [],
    }

    const { writes, deletes } = computeSortedCellUpdates(sheet, 1, 'asc', getComputed(sheet))
    expect(writes.A2?.value).toBe('Gas')
    expect(writes.B2?.value).toBe(20)
    expect(writes.A4?.value).toBe('Rent')
    expect(writes.B4?.value).toBe(100)
    expect(deletes).toEqual([])
  })

  it('keeps a totals row anchored while sorting detail rows', () => {
    const sheet: SheetData = {
      id: 's1',
      name: 'T',
      cells: {
        A1: { value: 'Name' }, B1: { value: 'Amount' },
        A2: { value: 'Food' }, B2: { value: 40 },
        A3: { value: 'Rent' }, B3: { value: 100 },
        A4: { value: 'Total Expenses' }, B4: { value: 140, formula: '=SUM(B2:B3)' },
      },
      columnWidths: {},
      rowHeights: {},
      charts: [],
    }

    const { writes } = computeSortedCellUpdates(sheet, 1, 'desc', getComputed(sheet))
    expect(writes.A2?.value).toBe('Rent')
    expect(writes.A3?.value).toBe('Food')
    expect(writes.A4).toBeUndefined()
    expect(sheet.cells.A4?.value).toBe('Total Expenses')
  })

  it('clears ghost cells from uneven columns and preserves format', () => {
    const sheet: SheetData = {
      id: 's1',
      name: 'T',
      cells: {
        A1: { value: 'Name' },
        B1: { value: 'Amount' },
        A2: { value: 'Wide', format: { bold: true, bgColor: '#fee' } },
        B2: { value: 10 },
        C2: { value: 'extra', validation: { type: 'list', values: ['a', 'b'] } },
        A3: { value: 'Narrow' },
        B3: { value: 5 },
      },
      columnWidths: {},
      rowHeights: {},
      charts: [],
    }

    const { writes, deletes } = computeSortedCellUpdates(sheet, 1, 'asc', getComputed(sheet))

    // Narrow (5) moves to row 2; Wide (10) to row 3 with C column
    expect(writes.A2?.value).toBe('Narrow')
    expect(writes.B2?.value).toBe(5)
    expect(writes.C2).toBeUndefined()
    expect(writes.A3?.value).toBe('Wide')
    expect(writes.A3?.format?.bold).toBe(true)
    expect(writes.A3?.format?.bgColor).toBe('#fee')
    expect(writes.C3?.value).toBe('extra')
    expect(writes.C3?.validation?.values).toEqual(['a', 'b'])

    // Old C2 must be deleted so it does not ghost after Wide leaves row 2
    expect(deletes).toContain('C2')
  })
})
