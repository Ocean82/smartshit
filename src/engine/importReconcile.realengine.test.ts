import { describe, it, expect, beforeAll } from 'vitest'
import { readFileSync } from 'node:fs'
import { initializeWasm } from '@ocean8219/formualizer'
import { SpreadsheetEngine } from '@/engine/spreadsheet'
import { importWorkbookFromFileWithMeta } from '@/io/xlsx'
import { describeImportReport } from './importReconcile'
import type { WorkbookData } from '@/types'
import { runAudit } from '@/auditor'
import { refToCell } from '@/engine/spreadsheet'

beforeAll(async () => {
  await initializeWasm()
})

async function importFixture(rel: string): Promise<WorkbookData> {
  const bytes = readFileSync(new URL(`../io/fixtures/${rel}`, import.meta.url))
  const buffer = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer
  const file = { name: rel.split('/').pop(), arrayBuffer: async () => buffer } as unknown as File
  return (await importWorkbookFromFileWithMeta(file)).workbook
}

function deepFreeze<T>(o: T): T {
  if (o && typeof o === 'object' && !Object.isFrozen(o)) {
    Object.freeze(o)
    for (const v of Object.values(o)) deepFreeze(v)
  }
  return o
}

const sheetOf = (wb: WorkbookData, name = 'Sheet1') => wb.sheets.find((s) => s.name === name)!

describe('reconcileImportedFormulas (real engine)', () => {
  it('(a) matched formulas go live and recalculate after an input change', async () => {
    const wb = await importFixture('live-matching.xlsx')
    const eng = new SpreadsheetEngine()
    const { workbook, report } = eng.reconcileImportedFormulas(deepFreeze(wb))
    expect(report.live).toBe(8)
    expect(describeImportReport(report)).toEqual(['8 formulas are live and recalculate when you change an input.'])
    expect(report.kept).toEqual({ external: 0, volatile: 0, error: 0, unsupported: 0, mismatch: 0 })
    const s = sheetOf(workbook)
    for (const id of ['C1', 'C2', 'C3', 'D1', 'E1', 'F1', 'G1', 'H1']) {
      expect(s.cells[id].value, id).toBeNull()
      expect(s.cells[id].formula, id).toBeTruthy()
    }
    eng.loadWorkbook(workbook)
    expect(eng.getCellValue(s.id, 2, 2)).toBe(55)
    eng.setCellValue(s.id, 0, 0, 20)
    expect(eng.getCellValue(s.id, 2, 2)).toBe(95)
  })

  it('(b) a different result and a saved error keep Excel value', async () => {
    const wb = await importFixture('cached-mismatch.xlsx')
    const { workbook, report } = new SpreadsheetEngine().reconcileImportedFormulas(wb)
    expect(report.kept.mismatch).toBe(1)
    expect(report.kept.error).toBe(1)
    expect(report.live).toBe(1)
    const s = sheetOf(workbook)
    expect(s.cells.C1.value).toBe(999)
    expect(s.cells.C1.formula).toBe('=A1+B1')
    expect(s.cells.D1.value).toBe('#DIV/0!')
    expect(s.cells.E1.value).toBeNull()
  })

  it('(b) an unsupported function keeps Excel value', async () => {
    const wb = await importFixture('unsupported-function.xlsx')
    const { workbook, report } = new SpreadsheetEngine().reconcileImportedFormulas(wb)
    expect(report.kept.unsupported).toBe(1)
    expect(report.live).toBe(1)
    expect(sheetOf(workbook).cells.B1.value).toBe('a%20b')
    expect(sheetOf(workbook).cells.C1.value).toBeNull()
  })

  it('(b) volatile formulas keep Excel value', async () => {
    const wb = await importFixture('volatile.xlsx')
    const { workbook, report } = new SpreadsheetEngine().reconcileImportedFormulas(wb)
    expect(report.kept.volatile).toBe(3)
    expect(report.live).toBe(0)
    expect(sheetOf(workbook).cells.D1.value).toBe(9)
  })

  it('(b) a volatile formula with no cached value goes live instead of being reported as kept', () => {
    const wb = {
      id: 'w', name: 'w', activeSheetId: 's', createdAt: 0, updatedAt: 0,
      sheets: [{ id: 's', name: 'Sheet1', cells: { A1: { value: null, formula: '=TODAY()' } }, columnWidths: {}, rowHeights: {}, charts: [] }],
    } as unknown as WorkbookData
    const eng = new SpreadsheetEngine()
    const { workbook, report } = eng.reconcileImportedFormulas(wb)
    expect(report.live).toBe(1)
    expect(report.kept.volatile).toBe(0)
    expect(sheetOf(workbook).cells.A1.value).toBeNull()
    eng.loadWorkbook(workbook)
    expect(eng.getCellValue('s', 0, 0)).toBeInstanceOf(Date)
  })

  it('(b) names the unsupported cell and function', () => {
    const wb = {
      id: 'w', name: 'w', activeSheetId: 's', createdAt: 0, updatedAt: 0,
      sheets: [{ id: 's', name: 'Sheet1', cells: { A1: { value: 5, formula: '=MADEUP(1)' } }, columnWidths: {}, rowHeights: {}, charts: [] }],
    } as unknown as WorkbookData
    const { report } = new SpreadsheetEngine().reconcileImportedFormulas(wb)
    expect(report.kept.unsupported).toBe(1)
    expect(report.unsupportedCells).toEqual([
      { sheetName: 'Sheet1', cellId: 'A1', functions: ['MADEUP'] },
    ])
    expect(describeImportReport(report).join(' ')).toContain('Sheet1!A1 (MADEUP)')
  })

  it('(c) external-workbook formulas are kept and counted with the file name', async () => {
    const wb = await importFixture('external-link.xlsx')
    const { workbook, report } = new SpreadsheetEngine().reconcileImportedFormulas(wb)
    expect(report.kept.external).toBe(2)
    expect(report.externalFiles).toEqual(['Budget2025.xlsx'])
    expect(sheetOf(workbook).cells.C2.value).toBe(310)
    expect(describeImportReport(report).join(' ')).toContain('2 formulas link to other workbooks (Budget2025.xlsx)')
  })

  it('(c) runAudit reports the external link and no missing sheet', async () => {
    const wb = await importFixture('external-link.xlsx')
    const { workbook } = new SpreadsheetEngine().reconcileImportedFormulas(wb)
    const sheet = sheetOf(workbook)
    const result = runAudit(sheet, (r, c) => String(sheet.cells[refToCell(r, c)]?.value ?? ''), [], {}, { workbook })
    const ext = result.findings.filter((f) => f.ruleId === 'external-workbook-link')
    expect(ext).toHaveLength(1)
    expect(ext[0].message).toContain('Budget2025.xlsx')
    expect(result.findings.some((f) => f.ruleId === 'missing-sheet-reference')).toBe(false)
  })
  it('does not mutate its input', async () => {
    const wb = deepFreeze(await importFixture('cached-mismatch.xlsx'))
    const before = JSON.stringify(wb)
    const { workbook } = new SpreadsheetEngine().reconcileImportedFormulas(wb)
    expect(JSON.stringify(wb)).toBe(before)
    expect(workbook).not.toBe(wb)
  })

  it('judges a dependent on its own formula once its wrong upstream is kept', () => {
    const cells = {
      A1: { value: 2 },
      B1: { value: 99, formula: '=A1+1' },
      C1: { value: 198, formula: '=B1*2' },
    }
    const wb = { id: 'w', name: 'w', sheets: [{ id: 's', name: 'Sheet1', cells, columnWidths: {}, rowHeights: {}, charts: [] }], activeSheetId: 's', createdAt: 0, updatedAt: 0 } as unknown as WorkbookData
    const { workbook, report } = new SpreadsheetEngine().reconcileImportedFormulas(wb)
    expect(report.kept.mismatch).toBe(1)
    expect(report.live).toBe(1)
    expect(workbook.sheets[0].cells.B1.value).toBe(99)
    expect(workbook.sheets[0].cells.C1.value).toBeNull()
  })

  it('reconciles at the formula cap and keeps every saved value above it', async () => {
    const wb = await importFixture('live-matching.xlsx') // 8 non-AI formulas
    const at = new SpreadsheetEngine().reconcileImportedFormulas(wb, 8)
    expect(at.report.tooLarge).toBeUndefined()
    expect(at.report.live).toBe(8)
    expect(sheetOf(at.workbook).cells.C3.value).toBeNull()
    const over = new SpreadsheetEngine().reconcileImportedFormulas(wb, 7)
    expect(over.workbook).toBe(wb)
    expect(over.report.tooLarge).toBe(8)
    expect(over.report.live).toBe(0)
    expect(sheetOf(over.workbook).cells.C3.value).toBe(55)
    expect(describeImportReport(over.report)).toEqual([
      "8 formulas kept Excel's saved values because the file is large; edit a cell to make it live.",
    ])
  })

  it('inherited-budget.xlsx imports with every formula live', async () => {
    const wb = await importFixture('third-party/inherited-budget.xlsx')
    const eng = new SpreadsheetEngine()
    const { workbook, report } = eng.reconcileImportedFormulas(wb)
    expect(report.kept).toEqual({ external: 0, volatile: 0, error: 0, unsupported: 0, mismatch: 0 })
    const s = sheetOf(workbook, 'Budget')
    const formulas = Object.values(s.cells).filter((c) => c.formula)
    expect(formulas.length).toBeGreaterThan(20)
    expect(report.live).toBeGreaterThanOrEqual(formulas.length)
    expect(formulas.every((c) => c.value === null)).toBe(true)
    eng.loadWorkbook(workbook)
    // Hand-checked: E2 = 1200+1320+1450, B4 = 1200+800, B6 = SUM(B4:B5)+B5 = (2000+150)+150.
    expect(eng.getCellValue(s.id, 1, 4)).toBe(3970)
    expect(eng.getCellValue(s.id, 3, 1)).toBe(2000)
    expect(eng.getCellValue(s.id, 5, 1)).toBe(2300)
  })
})
