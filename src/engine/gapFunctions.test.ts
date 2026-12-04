import { describe, expect, it } from 'vitest'
import { excelAggregate, excelTime } from './gapFunctions'

describe('excelTime', () => {
  it('returns a day fraction and wraps hours past 23', () => {
    expect(excelTime(12, 0, 0)).toBe(0.5)
    expect(excelTime(25, 0, 0)).toBeCloseTo(1 / 24, 12)
  })
  it('rejects negative or oversized parts', () => {
    expect(() => excelTime(-1, 0, 0)).toThrow('#NUM!')
    expect(() => excelTime(0, 0, 40000)).toThrow('#NUM!')
    expect(() => excelTime('x', 0, 0)).toThrow('#VALUE!')
  })
})

describe('excelAggregate', () => {
  const column = [[10], [20], [30], ['#DIV/0!'], ['text']]
  it('skips errors with options 2, 3, 6 and 7', () => {
    expect(excelAggregate(9, 6, column)).toBe(60)
    expect(excelAggregate(1, 6, column)).toBe(20)
    expect(excelAggregate(3, 6, column)).toBe(4)
  })
  it('lets an error through with the other options', () => {
    expect(() => excelAggregate(9, 0, column)).toThrow('#DIV/0!')
  })
  it('takes k for the array functions', () => {
    expect(excelAggregate(14, 6, column, 1)).toBe(30)
    expect(excelAggregate(15, 6, column, 1)).toBe(10)
    expect(excelAggregate(16, 6, [[1], [2], [3], [4], [5]], 0.5)).toBe(3)
  })
  it('rejects a bad function number, options or k', () => {
    expect(() => excelAggregate(99, 6, column)).toThrow('#VALUE!')
    expect(() => excelAggregate(9, 8, column)).toThrow('#VALUE!')
    expect(() => excelAggregate(14, 6, column, 9)).toThrow('#NUM!')
  })
})