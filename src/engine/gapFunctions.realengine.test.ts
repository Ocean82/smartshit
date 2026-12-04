/**
 * AGGREGATE and TIME against the real engine, which lacks AGGREGATE and returns TIME as text.
 * Run: npx vitest run --config vitest.integration.config.ts src/engine/gapFunctions.realengine.test.ts
 */
import { describe, it, expect, beforeAll } from 'vitest'
import { initializeWasm } from '@ocean8219/formualizer'
import { SpreadsheetEngine } from './spreadsheet'

beforeAll(async () => {
  await initializeWasm()
})

/** Column A holds 10..50 and a #DIV/0! in A6; evaluates `formula` in B1. */
function evaluate(formula: string): string {
  const engine = new SpreadsheetEngine()
  engine.loadWorkbook({
    id: 'w', name: 'w', activeSheetId: 's', createdAt: 0, updatedAt: 0,
    sheets: [{
      id: 's', name: 'Sheet1', columnWidths: {}, rowHeights: {}, charts: [],
      cells: {
        A1: { value: 10 }, A2: { value: 20 }, A3: { value: 30 }, A4: { value: 40 }, A5: { value: 50 },
        A6: { value: null, formula: '=1/0' }, A7: { value: 'text' },
        B1: { value: null, formula },
      },
    }],
  })
  return engine.getComputedValue('s', 0, 1)
}

describe('AGGREGATE', () => {
  it.each([
    ['=AGGREGATE(9,6,A1:A5)', '150'],
    ['=AGGREGATE(9,6,A1:A6)', '150'], // option 6 ignores the error
    ['=AGGREGATE(1,6,A1:A6)', '30'],
    ['=AGGREGATE(2,6,A1:A7)', '5'],
    ['=AGGREGATE(3,6,A1:A7)', '6'],
    ['=AGGREGATE(4,6,A1:A6)', '50'],
    ['=AGGREGATE(5,6,A1:A6)', '10'],
    ['=AGGREGATE(6,6,A1:A2)', '200'],
    ['=AGGREGATE(12,6,A1:A6)', '30'],
    ['=AGGREGATE(14,6,A1:A6,2)', '40'],
    ['=AGGREGATE(15,6,A1:A6,2)', '20'],
    ['=AGGREGATE(16,6,A1:A5,0.5)', '30'],
    ['=AGGREGATE(17,6,A1:A5,1)', '20'],
    ['=ROUND(AGGREGATE(7,6,A1:A5),4)', '15.8114'],
    ['=ROUND(AGGREGATE(8,6,A1:A5),4)', '14.1421'],
    ['=AGGREGATE(10,6,A1:A5)', '250'],
    ['=AGGREGATE(11,6,A1:A5)', '200'],
    ['=AGGREGATE(9,6,A1:A3,A4:A5)', '150'],
  ])('%s', (formula, expected) => {
    expect(evaluate(formula)).toBe(expected)
  })

  it('passes an error through when the options do not ignore errors', () => {
    expect(evaluate('=AGGREGATE(9,0,A1:A6)')).toBe('#DIV/0!')
    expect(evaluate('=AGGREGATE(9,4,A1:A6)')).toBe('#DIV/0!')
  })

  it('limit: a custom function cannot return a real error value', () => {
    // The engine has no API for it, so the code is shown as text and IFERROR does not catch it.
    // AGGREGATE with an error-skipping option (the usual use) never reaches this path.
    expect(evaluate('=ISERROR(AGGREGATE(9,0,A1:A6))')).toBe('false')
  })

  it('rejects a bad function number or options value', () => {
    expect(evaluate('=AGGREGATE(99,6,A1:A5)')).toMatch(/^#/)
    expect(evaluate('=AGGREGATE(9,9,A1:A5)')).toMatch(/^#/)
  })
})

describe('TIME', () => {
  it('returns a day fraction, as Excel does', () => {
    expect(Number(evaluate('=TIME(14,30,0)'))).toBeCloseTo(14.5 / 24, 10)
    expect(Number(evaluate('=TIME(12,0,0)*24'))).toBe(12)
    expect(Number(evaluate('=TIME(25,0,0)'))).toBeCloseTo(1 / 24, 10)
    expect(Number(evaluate('=TIME(0,0,32767)'))).toBeCloseTo(32767 / 86400, 10)
  })

  it('works with HOUR, MINUTE and TEXT', () => {
    expect(evaluate('=HOUR(TIME(14,30,15))')).toBe('14')
    expect(evaluate('=MINUTE(TIME(14,30,15))')).toBe('30')
    expect(evaluate('=TEXT(TIME(14,30,0),"h:mm AM/PM")')).toBe('2:30 PM')
  })

  it('rejects negative parts', () => {
    expect(evaluate('=TIME(-1,0,0)')).toMatch(/^#/)
  })
})
