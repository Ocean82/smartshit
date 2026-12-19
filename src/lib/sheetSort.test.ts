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

  it('sorts ISO timestamps with fractional seconds and timezone offsets', () => {
    const mk = (): SheetData => ({
      id: 's1',
      name: 'T',
      cells: {
        A1: { value: 'Event' }, B1: { value: 'At' },
        A2: { value: 'Z' }, B2: { value: '2026-03-01T10:00:00.500Z' },
        A3: { value: 'A' }, B3: { value: '2026-03-01T10:00:00.100Z' },
        A4: { value: 'M' }, B4: { value: '2026-03-01T10:00:00.250+00:00' },
      },
      columnWidths: {},
      rowHeights: {},
      charts: [],
    })
    const { writes } = computeSortedCellUpdates(mk(), 1, 'asc', getComputed(mk()))
    expect(writes.A2?.value).toBe('A')
    expect(writes.A3?.value).toBe('M')
    expect(writes.A4?.value).toBe('Z')
  })

  it('sorts mixed ISO text dates and Excel serial dates chronologically', () => {
    const mk = (): SheetData => ({
      id: 's1',
      name: 'T',
      // 2026-03-01 serial = 46082; 2026-12-02 serial = 46358
      cells: {
        A1: { value: 'Date' },
        A2: { value: 46358 },           // 2026-12-02 (serial)
        A3: { value: '2026-03-01' },    // ISO text
        A4: { value: 46116 },           // 2026-04-04 (serial)
      },
      columnWidths: {},
      rowHeights: {},
      charts: [],
    })
    const { writes } = computeSortedCellUpdates(mk(), 0, 'asc', getComputed(mk()))
    expect(writes.A2?.value).toBe('2026-03-01')
    expect(writes.A3?.value).toBe(46116)
    expect(writes.A4?.value).toBe(46358)
  })

  it('adjusts relative formula references when moving rows during sort', () => {
    const sheet: SheetData = {
      id: 's1',
      name: 'T',
      cells: {
        A1: { value: 'Item' }, B1: { value: 'Miles' }, C1: { value: 'Deduction' },
        A2: { value: 'B' }, B2: { value: 10 }, C2: { value: null, formula: '=B2*0.67' },
        A3: { value: 'A' }, B3: { value: 20 }, C3: { value: null, formula: '=B3*0.67' },
      },
      columnWidths: {},
      rowHeights: {},
      charts: [],
    }
    const { writes } = computeSortedCellUpdates(sheet, 0, 'asc', getComputed(sheet))
    expect(writes.A2?.value).toBe('A')
    expect(writes.C2?.formula).toBe('=B2*0.67')
    expect(writes.A3?.value).toBe('B')
    expect(writes.C3?.formula).toBe('=B3*0.67')
  })

  it('keeps section-header rows anchored and sorts only within each section', () => {
    const sheet: SheetData = {
      id: 's1',
      name: 'T',
      cells: {
        A1: { value: 'Time' }, B1: { value: 'Activity' }, C1: { value: 'Cost' },
        A2: { value: 'Day 1' },
        A3: { value: '15:00' }, B3: { value: 'Tour' }, C3: { value: 0 },
        A4: { value: '09:00' }, B4: { value: 'Arrive' }, C4: { value: 180 },
        A5: { value: 'Day 1 subtotal' }, C5: { value: 180, formula: '=SUM(C3:C4)' },
        A6: { value: 'Day 2' },
        A7: { value: '19:00' }, B7: { value: 'Dinner' }, C7: { value: 70 },
        A8: { value: '10:00' }, B8: { value: 'Museum' }, C8: { value: 45 },
        A9: { value: 'Day 2 subtotal' }, C9: { value: 115, formula: '=SUM(C7:C8)' },
      },
      columnWidths: {},
      rowHeights: {},
      charts: [],
    }
    const { writes } = computeSortedCellUpdates(sheet, 0, 'asc', getComputed(sheet))
    // Section headers and subtotals stay anchored.
    expect(writes.A2).toBeUndefined()
    expect(writes.A5).toBeUndefined()
    expect(writes.A6).toBeUndefined()
    expect(writes.A9).toBeUndefined()
    // Rows within day 1 sorted by time.
    expect(writes.A3?.value).toBe('09:00')
    expect(writes.B3?.value).toBe('Arrive')
    expect(writes.A4?.value).toBe('15:00')
    // Rows within day 2 sorted by time.
    expect(writes.A7?.value).toBe('10:00')
    expect(writes.A8?.value).toBe('19:00')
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
