/**
 * Formulas typed in a comma-decimal notation evaluate to the same result as the English ones.
 * Run: npx vitest run --config vitest.integration.config.ts src/engine/formulaLocale.realengine.test.ts
 */
import { describe, it, expect, beforeAll } from 'vitest'
import { initializeWasm } from '@ocean8219/formualizer'
import { SpreadsheetEngine } from './spreadsheet'
import { canonicalizeFormula } from '@/lib/formulaLocale'

beforeAll(async () => {
  await initializeWasm()
})

function evaluate(typed: string, locale: string): string {
  const engine = new SpreadsheetEngine()
  engine.loadWorkbook({
    id: 'w', name: 'w', activeSheetId: 's', createdAt: 0, updatedAt: 0,
    sheets: [{
      id: 's', name: 'Sheet1', columnWidths: {}, rowHeights: {}, charts: [],
      cells: { A1: { value: 10 }, B1: { value: 4 }, C1: { value: null, formula: canonicalizeFormula(typed, locale) } },
    }],
  })
  return engine.getComputedValue('s', 0, 2)
}

describe('formulas in the user notation, evaluated by the engine', () => {
  it.each([
    ['=SUM(A1;2,5)', '12.5'],
    ['=A1*1,5', '15'],
    ['=ROUND(A1/3;2)', '3.33'],
    ['=IF(A1>9,5;"big, really";"small")', 'big, really'],
    ['=SUM(A1,B1)', '14'],
    ['=ROUND(A1*1.25, 1)', '12.5'],
    ['=SUMIF(A1:B1;">5")', '10'],
    ['=TEXT(A1*1,5;"0.00")', '15.00'],
  ])('%s', (typed, expected) => {
    expect(evaluate(typed, 'de-DE')).toBe(expected)
  })
})