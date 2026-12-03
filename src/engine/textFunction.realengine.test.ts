/**
 * TEXT() against the real engine: date and number pictures follow Excel.
 * Run: npx vitest run --config vitest.integration.config.ts src/engine/textFunction.realengine.test.ts
 */
import { describe, it, expect, beforeAll } from 'vitest'
import { initializeWasm } from '@ocean8219/formualizer'
import { SpreadsheetEngine } from './spreadsheet'

beforeAll(async () => {
  await initializeWasm()
})

function evaluate(formula: string): string {
  const engine = new SpreadsheetEngine()
  engine.loadWorkbook({
    id: 'w', name: 'w', activeSheetId: 's', createdAt: 0, updatedAt: 0,
    sheets: [{ id: 's', name: 'Sheet1', cells: { A1: { value: null, formula } }, columnWidths: {}, rowHeights: {}, charts: [] }],
  })
  return engine.getComputedValue('s', 0, 0)
}

describe('TEXT picture strings', () => {
  it.each([
    ['=TEXT(DATE(2024,1,15),"mmm d, yyyy")', 'Jan 15, 2024'],
    ['=TEXT(DATE(2024,1,15),"mmmm d, yyyy")', 'January 15, 2024'],
    ['=TEXT(DATE(2024,1,15),"m/d/yyyy")', '1/15/2024'],
    ['=TEXT(DATE(2024,1,15),"dddd")', 'Monday'],
    ['=TEXT(DATE(2024,1,15),"ddd")', 'Mon'],
    ['=TEXT(DATE(2024,1,15),"yy")', '24'],
    ['=TEXT(DATE(2024,1,15),"yyyy-mm-dd")', '2024-01-15'],
    ['=TEXT(45306.6,"h:mm AM/PM")', '2:24 PM'],
    ['=TEXT(45306.6,"hh:mm:ss")', '14:24:00'],
    ['=TEXT(TODAY()+1,"yyyy")', String(new Date().getFullYear() + (new Date().getMonth() === 11 && new Date().getDate() === 31 ? 1 : 0))],
  ])('%s', (formula, expected) => {
    expect(evaluate(formula)).toBe(expected)
  })

  it.each([
    ['=TEXT(1234.5,"$#,##0.00")', '$1,234.50'],
    ['=TEXT(0.256,"0.0%")', '25.6%'],
    ['=TEXT(0.256,"0%")', '26%'],
    ['=TEXT(-5,"#,##0.00;(#,##0.00)")', '(5.00)'],
    ['=TEXT(3,"""Q""0")', 'Q3'],
    ['=TEXT(7,"000")', '007'],
    ['=TEXT("abc","0.00")', 'abc'],
    ['=TEXT("1234.5","#,##0")', '1,235'],
  ])('%s', (formula, expected) => {
    expect(evaluate(formula)).toBe(expected)
  })

  it('returns an error for a picture Excel would reject, and still takes cell references', () => {
    expect(evaluate('=TEXT(1,"bogus""")')).toMatch(/^#/)
    expect(evaluate('=TEXT(A1,"0")')).not.toBe('')
  })
})