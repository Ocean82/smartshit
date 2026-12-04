import { describe, expect, it } from 'vitest'
import { findingsOf } from '../__tests__/helpers'

const RULE = 'dates-as-text'
/** A column of real dates (serials with a date format) from row 1. */
const dates = (n: number) =>
  Object.fromEntries(Array.from({ length: n }, (_, i) => [`A${i + 1}`, { value: 45306 + i, format: { numberFormat: 'date' } }]))

describe('dates-as-text rule', () => {
  it('flags date text inside a column of real dates', () => {
    const cells = { ...dates(4), A5: { value: '1/20/2024' }, A6: { value: 'Jan 21, 2024' } }
    const [f] = findingsOf(cells, RULE)
    expect(f.cells.map((c) => c.cellId)).toEqual(['A5', 'A6'])
    expect(f.title).toBe('2 dates stored as text in column A')
    expect(f.autoFixable).toBe(true)
  })

  it('offers a fix that converts each text date to a serial in the column format', () => {
    const cells = { ...dates(4), A5: { value: '1/20/2024' }, A6: { value: 'Jan 21, 2024' }, A7: { value: '2024-01-22' } }
    for (let r = 1; r <= 4; r++) (cells as Record<string, { value: unknown; format?: unknown }>)['A' + r].format = { numberFormat: 'date-iso' }
    const [f] = findingsOf(cells, RULE)
    expect(f.fixActions).toEqual([
      { cellId: 'A5', value: 45311, numberFormat: 'date-iso', overwrite: true },
      { cellId: 'A6', value: 45312, numberFormat: 'date-iso', overwrite: true },
      { cellId: 'A7', value: 45313, numberFormat: 'date-iso', overwrite: true },
    ])
  })

  it('ignores a column of plain text dates (nothing to compare with)', () => {
    const cells = { A1: { value: '1/1/2024' }, A2: { value: '1/2/2024' }, A3: { value: '1/3/2024' }, A4: { value: '1/4/2024' } }
    expect(findingsOf(cells, RULE)).toEqual([])
  })

  it('ignores ordinary labels, impossible dates and a header', () => {
    const cells = { ...dates(4), A5: { value: 'n/a' }, A6: { value: '2/30/2024' }, B1: { value: 'Date' } }
    expect(findingsOf(cells, RULE)).toEqual([])
  })

  it('needs three real dates, and more real dates than text ones', () => {
    expect(findingsOf({ ...dates(2), A3: { value: '1/20/2024' } }, RULE)).toEqual([])
    expect(findingsOf({ ...dates(3), A4: { value: '1/1/2024' }, A5: { value: '1/2/2024' }, A6: { value: '1/3/2024' }, A7: { value: '1/4/2024' } }, RULE)).toEqual([])
  })

  it('does not treat a number with another format as a date', () => {
    const cells = { A1: { value: 45306 }, A2: { value: 45307 }, A3: { value: 45308 }, A4: { value: '1/20/2024' } }
    expect(findingsOf(cells, RULE)).toEqual([])
  })
})