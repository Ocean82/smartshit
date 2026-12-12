import { describe, it, expect } from 'vitest'
import { valuesMatch, describeImportReport, reconcileImportedFormulas, type ImportReconcileReport, type ReconcileEngine } from './importReconcile'
import { createEmptyWorkbook } from '@/engine/spreadsheet'

const report = (over: Omit<Partial<ImportReconcileReport>, 'kept'> & { kept?: Partial<ImportReconcileReport['kept']> } = {}): ImportReconcileReport => ({
  live: 0,
  externalFiles: [],
  ...over,
  kept: { external: 0, volatile: 0, error: 0, unsupported: 0, mismatch: 0, ...over.kept },
})

describe('valuesMatch', () => {
  it('accepts floating-point noise', () => {
    expect(valuesMatch(0.3, 0.1 + 0.2)).toBe(true)
    expect(valuesMatch(0, 0.1 + 0.2 - 0.3)).toBe(true)
  })
  it('rejects a one-cent difference on a large total', () => {
    expect(valuesMatch(1e8, 1e8 + 0.01)).toBe(false)
    expect(valuesMatch(100, 100.01)).toBe(false)
  })
  it('compares a Date result as an Excel serial', () => {
    expect(valuesMatch(45306, new Date(Date.UTC(2024, 0, 15)))).toBe(true)
    expect(valuesMatch(45307, new Date(Date.UTC(2024, 0, 15)))).toBe(false)
  })
  it('keeps booleans strict', () => {
    expect(valuesMatch(true, true)).toBe(true)
    expect(valuesMatch(true, 1)).toBe(false)
    expect(valuesMatch(1, true)).toBe(false)
  })
  it('treats empty string and null as equal', () => {
    expect(valuesMatch('', null)).toBe(true)
    expect(valuesMatch('', '')).toBe(true)
    expect(valuesMatch('', 'x')).toBe(false)
  })
  it('compares strings exactly and case-sensitively, never against numbers', () => {
    expect(valuesMatch('Big', 'big')).toBe(false)
    expect(valuesMatch('abc', 'abc')).toBe(true)
    expect(valuesMatch('5', 5)).toBe(false)
    expect(valuesMatch(5, '5')).toBe(false)
  })
  it('rejects an engine error object', () => {
    expect(valuesMatch(5, { type: 'Error', value: '#NAME?' })).toBe(false)
  })
})

describe('describeImportReport', () => {
  it('says nothing when there are no formulas', () => {
    expect(describeImportReport(report())).toEqual([])
  })
  it('summarises live-only imports', () => {
    expect(describeImportReport(report({ live: 8 }))).toEqual([
      '8 formulas are live and recalculate when you change an input.',
    ])
  })
  it('lists kept reasons, omits zero counts and points to the Auditor', () => {
    const [note] = describeImportReport(report({ live: 3, kept: { unsupported: 1, mismatch: 2 } }))
    expect(note).toBe(
      "3 formulas are live and recalculate when you change an input. 3 formulas kept Excel's saved value (1 unsupported function, 2 different result); they will not recalculate until you edit them. Open the Auditor to see which cells.",
    )
  })
  it('names at most 3 linked workbooks then counts the rest', () => {
    const notes = describeImportReport(report({ kept: { external: 5 }, externalFiles: ['a.xlsx', 'b.xlsx', 'c.xlsx', 'd.xlsx', 'e.xlsx'] }))
    expect(notes).toEqual([
      "5 formulas link to other workbooks (a.xlsx, b.xlsx, c.xlsx and 2 more). smartsh!t cannot read those files, so they keep Excel's last saved value.",
    ])
  })
})

describe('describeImportReport above the formula cap', () => {
  it('only says the file was too large to check', () => {
    expect(describeImportReport(report({ tooLarge: 60000 }))).toEqual([
      "60000 formulas kept Excel's saved values because the file is large; edit a cell to make it live.",
    ])
  })
})

describe('reconcileImportedFormulas and AI formulas', () => {
  it('leaves AI formula cells untouched and never sends them to the engine', () => {
    const workbook = createEmptyWorkbook('ai')
    const sheet = workbook.sheets[0]
    sheet.cells.A1 = { value: 'Positive', formula: '=AI.SENTIMENT("great product")' }
    const before = structuredClone(sheet.cells.A1)
    const evaluated: unknown[] = []
    const engine: ReconcileEngine = {
      loadWorkbook: () => {},
      evaluateCells: (cells) => { evaluated.push(...cells); return cells.map(() => null) },
      setCellValue: () => {},
      isAIFormula: (f) => /^=\s*AI\./i.test(f),
    }

    const { workbook: out, report } = reconcileImportedFormulas(engine, workbook)

    expect(out.sheets[0].cells.A1).toEqual(before)
    expect(evaluated).toEqual([])
    expect(report.live).toBe(0)
    expect(Object.values(report.kept).every((n) => n === 0)).toBe(true)
  })
})
