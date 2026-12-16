/**
 * Import hardening tests.
 *
 * `xlsx@0.18.5` is pinned with an unpatched prototype-pollution advisory
 * (GHSA-4r6h-8v6p-xvw6). Until the dependency is migrated off npm, the import
 * path sanitises parser output — these tests assert that guard holds.
 */

import { describe, it, expect, afterEach } from 'vitest'
import { readFileSync } from 'node:fs'
import * as XLSX from 'xlsx'
import { importWorkbookFromFileWithMeta, buildXlsxWorkbook } from './xlsx'
import { createEmptyWorkbook } from '@/engine/spreadsheet'
import { setUserLocale } from '@/lib/userLocale'
import { registerFunctionNames, clearFunctionNames } from '@/lib/functionNames'

/** Minimal File shim: the importer only needs `name` and `arrayBuffer()`. */
function fakeFile(name: string, buffer: ArrayBuffer): File {
  return {
    name,
    arrayBuffer: async () => buffer,
  } as unknown as File
}

function xlsxBuffer(rows: (string | number | null)[][], sheetName = 'Sheet1'): ArrayBuffer {
  const book = XLSX.utils.book_new()
  const ws = XLSX.utils.aoa_to_sheet(rows)
  XLSX.utils.book_append_sheet(book, ws, sheetName)
  const out = XLSX.write(book, { type: 'array', bookType: 'xlsx' }) as ArrayBuffer
  return out
}

afterEach(() => {
  // Ensure no test leaked a polluted prototype into the rest of the suite
  delete (Object.prototype as Record<string, unknown>).polluted
  clearFunctionNames()
  setUserLocale(null)
})

describe('workbook import', () => {
  it('opens on the first visible tab with data, not a hidden or empty first tab', async () => {
    const book = XLSX.utils.book_new()
    XLSX.utils.book_append_sheet(book, XLSX.utils.aoa_to_sheet([]), 'Setup')
    XLSX.utils.book_append_sheet(book, XLSX.utils.aoa_to_sheet([]), 'Cover')
    XLSX.utils.book_append_sheet(book, XLSX.utils.aoa_to_sheet([['Item', 'Amount'], ['Rent', 1200]]), 'Budget')
    book.Workbook = { Sheets: [{ name: 'Setup', Hidden: 1 }, { name: 'Cover', Hidden: 0 }, { name: 'Budget', Hidden: 0 }] }
    const buffer = XLSX.write(book, { type: 'array', bookType: 'xlsx' }) as ArrayBuffer

    const { workbook } = await importWorkbookFromFileWithMeta(fakeFile('old.xlsx', buffer))

    expect(workbook.sheets.map((s) => s.name)).toEqual(['Setup', 'Cover', 'Budget'])
    expect(workbook.sheets.find((s) => s.id === workbook.activeSheetId)?.name).toBe('Budget')
  })

  it('imports a normal sheet', async () => {
    const buffer = xlsxBuffer([
      ['Item', 'Amount'],
      ['Rent', 1200],
    ])
    const { workbook } = await importWorkbookFromFileWithMeta(fakeFile('budget.xlsx', buffer))

    expect(workbook.sheets).toHaveLength(1)
    expect(workbook.sheets[0].cells.A1?.value).toBe('Item')
    expect(workbook.sheets[0].cells.B2?.value).toBe(1200)
  })

  it('does not pollute Object.prototype via a crafted sheet name', async () => {
    const buffer = xlsxBuffer([['a']], 'Sheet1')
    const book = XLSX.read(buffer, { type: 'array' })

    // Simulate a malicious parse result carrying a __proto__ sheet entry
    Object.defineProperty(book.Sheets, '__proto__', {
      value: { polluted: 'yes' },
      enumerable: true,
      configurable: true,
      writable: true,
    })
    book.SheetNames.push('__proto__')

    const rewritten = XLSX.write(book, { type: 'array', bookType: 'xlsx' }) as ArrayBuffer
    await importWorkbookFromFileWithMeta(fakeFile('evil.xlsx', rewritten))

    expect(({} as Record<string, unknown>).polluted).toBeUndefined()
    expect(Object.prototype).not.toHaveProperty('polluted')
  })

  it('applies row and column import limits with warnings', async () => {
    const rows = Array.from({ length: 20 }, (_, i) => [`row${i}`, i])
    const buffer = xlsxBuffer(rows)
    const { workbook, meta } = await importWorkbookFromFileWithMeta(fakeFile('big.xlsx', buffer))

    expect(workbook.sheets[0]).toBeDefined()
    expect(meta.appliedMaxRows).toBeGreaterThan(0)
    expect(Array.isArray(meta.warnings)).toBe(true)
  })

  it('keeps Excel cached values on formulas without the old not-live warning', async () => {
    const book = XLSX.utils.book_new()
    const ws = XLSX.utils.aoa_to_sheet([
      ['Item', 'Amount'],
      ['Rent', 100],
      ['Food', 50],
      ['Total', 150],
    ])
    // Attach a formula + cached Excel value the way SheetJS stores them
    ws['B4'] = { t: 'n', v: 150, f: 'SUM(B2:B3)' }
    XLSX.utils.book_append_sheet(book, ws, 'Sheet1')
    const buffer = XLSX.write(book, { type: 'array', bookType: 'xlsx' }) as ArrayBuffer

    const { workbook, meta } = await importWorkbookFromFileWithMeta(fakeFile('formulas.xlsx', buffer))
    expect(workbook.sheets[0].cells.B4?.formula).toMatch(/SUM/i)
    expect(workbook.sheets[0].cells.B4?.value).toBe(150)
    expect(meta.warnings.some((w) => /live-recalculate|saved values/i.test(w))).toBe(false)
  })

  it('names the linked workbook in external-link formulas', async () => {
    const bytes = readFileSync(new URL('./fixtures/external-link.xlsx', import.meta.url))
    const file = fakeFile('external-link.xlsx', bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer)
    const { workbook } = await importWorkbookFromFileWithMeta(file)
    const cells = workbook.sheets[0].cells
    expect(cells.C1).toEqual({ value: 100, formula: '=[Budget2025.xlsx]Sheet1!A1' })
    expect(cells.C2?.formula).toBe('=SUM([Budget2025.xlsx]Sheet1!A1:A3)+B1')
  })

  it('warns when array/spill followers are flattened to static values', async () => {
    const book = XLSX.utils.book_new()
    const ws = {
      '!ref': 'A1:B2',
      A1: { t: 'n', v: 1, f: 'SUM(B1:B2)', F: 'A1:A2' },
      A2: { t: 'n', v: 2, F: 'A1:A2' },
      B1: { t: 'n', v: 3 },
      B2: { t: 'n', v: 4 },
    } as unknown as XLSX.WorkSheet
    XLSX.utils.book_append_sheet(book, ws, 'Sheet1')
    const buffer = XLSX.write(book, { type: 'array', bookType: 'xlsx' }) as ArrayBuffer

    const { workbook, meta } = await importWorkbookFromFileWithMeta(fakeFile('array.xlsx', buffer))

    expect(workbook.sheets[0].cells.A1).toEqual({ value: 1, formula: '=SUM(B1:B2)' })
    expect(workbook.sheets[0].cells.A2).toEqual({ value: 2 })
    expect(meta.warnings).toContain(
      '1 cell from 1 array/spill formula was imported as a static value; only the top-left cell keeps the formula, so editing it will not update the rest.',
    )
  })

  it('stores the error text for a cached error formula', async () => {
    const bytes = readFileSync(new URL('./fixtures/cached-mismatch.xlsx', import.meta.url))
    const file = fakeFile('cached-mismatch.xlsx', bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer)
    const { workbook } = await importWorkbookFromFileWithMeta(file)
    expect(workbook.sheets[0].cells.D1).toEqual({ value: '#DIV/0!', formula: '=1/0' })
  })

  it('canonicalizes a localized XLSX formula without touching canonical ones', async () => {
    registerFunctionNames('de', { SUM: 'SUMME' })
    setUserLocale('de-DE')
    const book = XLSX.utils.book_new()
    const ws = {
      '!ref': 'A1:C1',
      A1: { t: 'n', v: 1 },
      B1: { t: 'n', v: 5 },
      C1: { t: 'n', v: 6, f: 'SUMME(A1;B1)' },
    } as unknown as XLSX.WorkSheet
    XLSX.utils.book_append_sheet(book, ws, 'Sheet1')
    const buffer = XLSX.write(book, { type: 'array', bookType: 'xlsx' }) as ArrayBuffer

    const { workbook } = await importWorkbookFromFileWithMeta(fakeFile('localized.xlsx', buffer))

    expect(workbook.sheets[0].cells.C1).toEqual({ value: 6, formula: '=SUM(A1,B1)' })
  })

  it('leaves a canonical formula with a comma-separated argument list alone in a comma locale', async () => {
    registerFunctionNames('de', { SUM: 'SUMME' })
    setUserLocale('de-DE')
    const book = XLSX.utils.book_new()
    const ws = {
      '!ref': 'A1:C1',
      A1: { t: 'n', v: 1 },
      B1: { t: 'n', v: 5 },
      C1: { t: 'n', v: 6, f: 'SUM(A1,B1)' },
    } as unknown as XLSX.WorkSheet
    XLSX.utils.book_append_sheet(book, ws, 'Sheet1')
    const buffer = XLSX.write(book, { type: 'array', bookType: 'xlsx' }) as ArrayBuffer

    const { workbook } = await importWorkbookFromFileWithMeta(fakeFile('canonical.xlsx', buffer))

    expect(workbook.sheets[0].cells.C1?.formula).toBe('=SUM(A1,B1)')
  })

  it('canonicalizes a localized CSV formula and drops the formula text cached as its value', async () => {
    registerFunctionNames('de', { SUM: 'SUMME' })
    setUserLocale('de-DE')
    const csv = '1,2\n=SUMME(A1;B1),3\n'
    const buffer = new TextEncoder().encode(csv).buffer as ArrayBuffer

    const { workbook } = await importWorkbookFromFileWithMeta(fakeFile('localized.csv', buffer))

    expect(workbook.sheets[0].cells.A2).toEqual({ value: null, formula: '=SUM(A1,B1)' })
  })

  it('does not warn about styles on a plain unstyled workbook', async () => {
    // Plain SheetJS write yields no rawCell.s — that is not "dropped styles".
    const buffer = xlsxBuffer([
      ['A', 'B', 'C'],
      [1, 2, 3],
      [4, 5, 6],
      [7, 8, 9],
      [10, 11, 12],
    ])
    const { meta } = await importWorkbookFromFileWithMeta(fakeFile('plain.xlsx', buffer))
    expect(meta.warnings.some((w) => /styles/i.test(w))).toBe(false)
  })

  it('preserves merged cell regions as canonical range refs', async () => {
    const book = XLSX.utils.book_new()
    const ws = XLSX.utils.aoa_to_sheet([['Header', 'B', 'C'], [1, 2, 3]])
    // Merge A1:C1 (a header spanning three columns) and B2:C2.
    ws['!merges'] = [
      { s: { r: 0, c: 0 }, e: { r: 0, c: 2 } },
      { s: { r: 1, c: 1 }, e: { r: 1, c: 2 } },
    ]
    XLSX.utils.book_append_sheet(book, ws, 'Sheet1')
    const buffer = XLSX.write(book, { type: 'array', bookType: 'xlsx' }) as ArrayBuffer

    const { workbook } = await importWorkbookFromFileWithMeta(fakeFile('merged.xlsx', buffer))
    const sheet = workbook.sheets[0]

    expect(sheet.mergedCells).toEqual(['A1:C1', 'B2:C2'])
  })

  it('exports a turned-on filter as an Excel AutoFilter over the data range, and only then', async () => {
    const wb = createEmptyWorkbook('Filter Export')
    const sheet = wb.sheets[0]
    sheet.cells['A1'] = { value: 'Fruit' }
    sheet.cells['B1'] = { value: 'Qty' }
    sheet.cells['A2'] = { value: 'apple' }
    sheet.cells['B3'] = { value: 2 }
    sheet.filters = [{ column: 0, values: ['apple'] }]
    const book = buildXlsxWorkbook(wb)
    expect(book.Sheets[book.SheetNames[0]]['!autofilter']).toEqual({ ref: 'A1:B3' })
    delete sheet.filters
    expect(buildXlsxWorkbook(wb).Sheets[book.SheetNames[0]]['!autofilter']).toBeUndefined()
  })
  it('imports an Excel AutoFilter as a turned-on filter (criteria are not read by the parser)', async () => {
    const book = XLSX.utils.book_new()
    const ws = XLSX.utils.aoa_to_sheet([['Fruit', 'Qty'], ['apple', 1], ['pear', 2]])
    ws['!autofilter'] = { ref: 'A1:B3' }
    XLSX.utils.book_append_sheet(book, ws, 'Filtered')
    XLSX.utils.book_append_sheet(book, XLSX.utils.aoa_to_sheet([['x']]), 'Plain')
    const buffer = XLSX.write(book, { type: 'array', bookType: 'xlsx' }) as ArrayBuffer
    const { workbook } = await importWorkbookFromFileWithMeta(fakeFile('autofilter.xlsx', buffer))
    expect(workbook.sheets[0].filters).toEqual([])
    expect(workbook.sheets[1].filters).toBeUndefined()
  })
  it('export write→read round-trips merged ranges', async () => {
    const wb = createEmptyWorkbook('Export Merge')
    const sheet = wb.sheets[0]
    sheet.cells['A1'] = { value: 'Head' }
    sheet.cells['B2'] = { value: 7 }
    sheet.mergedCells = ['A1:C1', 'E5:F6']

    const book = buildXlsxWorkbook(wb)
    const buffer = XLSX.write(book, { type: 'array', bookType: 'xlsx' }) as ArrayBuffer
    const { workbook } = await importWorkbookFromFileWithMeta(fakeFile('roundtrip.xlsx', buffer))
    const imported = workbook.sheets[0]

    expect(imported.mergedCells).toEqual(['A1:C1', 'E5:F6'])
  })

  it('export writes real formulas and number formats that survive import -> export -> re-import', async () => {
    const first = await importWorkbookFromFileWithMeta(
      fakeFile('f.xlsx', (() => {
        const book = XLSX.utils.book_new()
        const ws = XLSX.utils.aoa_to_sheet([[1, 2], [3, 4]])
        ws['C1'] = { t: 'n', v: 3, f: 'A1+B1', z: '0.0%' }
        ws['C2'] = { t: 'n', v: 7, f: 'SUM(A2:B2)' }
        ws['!ref'] = 'A1:C2'
        XLSX.utils.book_append_sheet(book, ws, 'Sheet1')
        return XLSX.write(book, { type: 'array', bookType: 'xlsx' }) as ArrayBuffer
      })()),
    )
    first.workbook.sheets[0].cells.D1 = { value: 1234.5, format: { numberFormat: 'currency' } }

    const book = buildXlsxWorkbook(first.workbook)
    const ws = book.Sheets['Sheet1']
    expect(ws['C1'].f).toBe('A1+B1')
    expect(ws['C1'].t).not.toBe('s')
    expect(ws['D1'].z).toBe('$#,##0.00')

    const buffer = XLSX.write(book, { type: 'array', bookType: 'xlsx' }) as ArrayBuffer
    const { workbook } = await importWorkbookFromFileWithMeta(fakeFile('f2.xlsx', buffer))
    const cells = workbook.sheets[0].cells
    expect(cells.C1?.formula).toBe('=A1+B1')
    expect(cells.C1?.format?.numberFormat).toBe('percent')
    expect(cells.C2?.formula).toBe('=SUM(A2:B2)')
    expect(cells.C2?.value).toBe(7)
    expect(cells.D1?.format?.numberFormat).toBe('currency')
  })

  it('imports hidden rows and columns from !rows / !cols', async () => {
    const book = XLSX.utils.book_new()
    const ws = XLSX.utils.aoa_to_sheet([['A', 'B', 'C'], [1, 2, 3], [4, 5, 6]])
    ws['!cols'] = [{ wpx: 80 }, { hidden: true, wpx: 60 }, { wpx: 90 }]
    ws['!rows'] = [{ hpx: 20 }, { hidden: true, hpx: 24 }]
    XLSX.utils.book_append_sheet(book, ws, 'Sheet1')
    const buffer = XLSX.write(book, { type: 'array', bookType: 'xlsx' }) as ArrayBuffer

    const { workbook } = await importWorkbookFromFileWithMeta(fakeFile('hidden.xlsx', buffer))
    expect(workbook.sheets[0].hiddenCols).toEqual({ 1: true })
    expect(workbook.sheets[0].hiddenRows).toEqual({ 1: true })
  })

  it('export write→read round-trips hidden rows and columns', async () => {
    const wb = createEmptyWorkbook('Hide Roundtrip')
    const sheet = wb.sheets[0]
    sheet.cells['A1'] = { value: 'x' }
    sheet.hiddenRows = { 2: true, 5: true }
    sheet.hiddenCols = { 1: true }
    sheet.rowHeights = { 2: 40 }
    sheet.columnWidths = { 1: 120 }

    const book = buildXlsxWorkbook(wb)
    const buffer = XLSX.write(book, { type: 'array', bookType: 'xlsx' }) as ArrayBuffer
    const { workbook } = await importWorkbookFromFileWithMeta(fakeFile('hide-rt.xlsx', buffer))
    const imported = workbook.sheets[0]

    expect(imported.hiddenRows).toEqual({ 2: true, 5: true })
    expect(imported.hiddenCols).toEqual({ 1: true })
  })
})
