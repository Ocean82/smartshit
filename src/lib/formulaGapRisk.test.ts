import { describe, expect, it } from 'vitest'
import { createEmptySheet, refToCell } from '@/engine/spreadsheet'
import { detectFormulaRangeGapRisk } from './formulaGapRisk'
import type { SheetData } from '@/types'

function sheetOf(cells: SheetData['cells']): SheetData {
  const sheet = createEmptySheet('S')
  sheet.cells = cells
  return sheet
}

function computedOf(sheet: SheetData, overrides: Record<string, string> = {}) {
  return (row: number, col: number): string => {
    const id = refToCell(row, col)
    if (id in overrides) return overrides[id]
    const value = sheet.cells[id]?.value
    return value == null ? '' : String(value)
  }
}

describe('detectFormulaRangeGapRisk', () => {
  it('parses absolute ($) anchors instead of skipping the range', () => {
    const sheet = sheetOf({
      A2: { value: 2 },
      A3: { value: 3 },
      A4: { value: 4 },
    })
    const risk = detectFormulaRangeGapRisk('=SUM($A$2:$A$3)', sheet, computedOf(sheet), 'C1')
    expect(risk).toContain('A4')
  })

  it('treats a year header above the range as a header, not a gap', () => {
    const sheet = sheetOf({
      A1: { value: 2024 },
      A2: { value: 1 },
      A3: { value: 2 },
      A4: { value: 3 },
    })
    expect(detectFormulaRangeGapRisk('=SUM(A2:A4)', sheet, computedOf(sheet), 'C1')).toBeNull()
  })

  it('still flags a year-sized number below the range', () => {
    const sheet = sheetOf({
      A1: { value: 1 },
      A2: { value: 2 },
      A3: { value: 3 },
      A4: { value: 2024 },
    })
    expect(detectFormulaRangeGapRisk('=SUM(A1:A3)', sheet, computedOf(sheet), 'C1')).toContain('A4')
  })

  it('does not flag a neighboring aggregate formula total as skipped data', () => {
    const sheet = sheetOf({
      A1: { value: 10 },
      A2: { value: 20 },
      A3: { value: 30 },
      A4: { value: null, formula: '=SUM(A1:A3)' },
    })
    const risk = detectFormulaRangeGapRisk(
      '=SUM(A1:A3)',
      sheet,
      computedOf(sheet, { A4: '60' }),
      'C1',
    )
    expect(risk).toBeNull()
  })

  it('does not flag a contiguous multi-area range that covers the neighbor', () => {
    const sheet = sheetOf({
      A1: { value: 1 },
      A2: { value: 2 },
      A3: { value: 3 },
      A4: { value: 4 },
      A5: { value: 5 },
      A6: { value: 6 },
    })
    expect(
      detectFormulaRangeGapRisk('=SUM(A1:A3,A4:A6)', sheet, computedOf(sheet), 'C1'),
    ).toBeNull()
  })

  it('does not flag a multi-area range spanning one empty row', () => {
    const sheet = sheetOf({
      A1: { value: 1 },
      A2: { value: 2 },
      A3: { value: 3 },
      A5: { value: 5 },
      A6: { value: 6 },
      A7: { value: 7 },
    })
    expect(
      detectFormulaRangeGapRisk('=SUM(A1:A3,A5:A7)', sheet, computedOf(sheet), 'C1'),
    ).toBeNull()
  })

  it('flags a numeric cell one empty row below the range', () => {
    const sheet = sheetOf({
      A1: { value: 1 },
      A2: { value: 2 },
      A3: { value: 3 },
      A5: { value: 50 },
    })
    const risk = detectFormulaRangeGapRisk('=SUM(A1:A3)', sheet, computedOf(sheet), 'C1')
    expect(risk).toContain('A5')
  })

  it('flags a numeric cell one empty column to the right of the range', () => {
    const sheet = sheetOf({
      A1: { value: 1 },
      B1: { value: 2 },
      C1: { value: 3 },
      E1: { value: 50 },
    })
    const risk = detectFormulaRangeGapRisk('=SUM(A1:C1)', sheet, computedOf(sheet), 'A3')
    expect(risk).toContain('E1')
  })
})
