import { describe, expect, it } from 'vitest'
import { excelText } from './textFunction'

describe('excelText', () => {
  it('formats dates and numbers with Excel pictures', () => {
    expect(excelText(45306, 'mmm d, yyyy')).toBe('Jan 15, 2024')
    expect(excelText(45306, 'dddd')).toBe('Monday')
    expect(excelText(0.256, '0.0%')).toBe('25.6%')
    expect(excelText(1234.5, '$#,##0.00')).toBe('$1,234.50')
  })
  it('treats blank as 0, numeric text as a number, and other text as itself', () => {
    expect(excelText(null, '0.00')).toBe('0.00')
    expect(excelText('1234.5', '#,##0')).toBe('1,235')
    expect(excelText('abc', '0.00')).toBe('abc')
    expect(excelText(true, '0')).toBe('TRUE')
  })
  it('formats a Date value by its serial number', () => {
    expect(excelText(new Date(Date.UTC(2024, 0, 15)), 'yyyy-mm-dd')).toBe('2024-01-15')
  })
  it('gives null for a picture Excel rejects', () => {
    expect(excelText(1, 'bogus"')).toBeNull()
  })
})