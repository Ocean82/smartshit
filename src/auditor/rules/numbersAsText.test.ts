import { describe, expect, it } from 'vitest'
import { fill, findingsOf } from '../__tests__/helpers'
import { looksLikeNumber } from '../rules/numbersAsText'

const RULE = 'numbers-as-text'

describe('looksLikeNumber', () => {
  it.each(['12', '1,234.50', '$99', '-5', '(300)', '12%', ' 7 '])('accepts %s', (text) => {
    expect(looksLikeNumber(text)).toBe(true)
  })
  it.each(['abc', '', '02134', '12 apples', '1.2.3', '1234567890123', 'Q3'])('rejects %s', (text) => {
    expect(looksLikeNumber(text)).toBe(false)
  })
})

describe('looksLikeNumber where the decimal is a comma', () => {
  const de = { decimal: ',', dateOrder: 'dmy' } as const
  it.each(['1,5', '1.234,56', '5,50 \u20ac', '(30,5)', '12,5 %', '-0,25'])('accepts %s', (text) => {
    expect(looksLikeNumber(text, de)).toBe(true)
  })
  it.each(['15.01.2024', '15:45', '1,2,3', '02134', 'abc', '1 2', ''])('rejects %s', (text) => {
    expect(looksLikeNumber(text, de)).toBe(false)
  })
  it('still rejects 1,5 where the decimal is a dot', () => {
    expect(looksLikeNumber('1,5', { decimal: '.' })).toBe(false)
  })
})

describe('numbers-as-text rule', () => {
  it('flags text numbers in a mostly numeric column as one finding', () => {
    const cells = { ...fill('A', 1, 8, (r) => r * 10), A3: { value: '30' }, A6: { value: '$60' } }
    const found = findingsOf(cells, RULE)
    expect(found).toHaveLength(1)
    expect(found[0].cells.map((c) => c.cellId)).toEqual(['A3', 'A6'])
    expect(found[0].autoFixable).toBe(true)
  })
  it('offers a fix that converts each text number, in the column format', () => {
    const cells = { ...fill('A', 1, 8, (r) => r * 10), A3: { value: '1,200' }, A6: { value: '(60)' }, A7: { value: '12%' } }
    for (const id of ['A1', 'A2', 'A4', 'A5', 'A8']) (cells as Record<string, { value: unknown; format?: unknown }>)[id].format = { numberFormat: 'currency' }
    const [f] = findingsOf(cells, RULE)
    expect(f.fixActions).toEqual([
      { cellId: 'A3', value: 1200, numberFormat: 'currency', overwrite: true },
      { cellId: 'A6', value: -60, numberFormat: 'currency', overwrite: true },
      { cellId: 'A7', value: 0.12, numberFormat: 'percent-int', overwrite: true },
    ])
  })
  it('falls back to the format the text implies when the column has none', () => {
    const cells = { ...fill('A', 1, 8, (r) => r * 10), A3: { value: '$5' } }
    expect(findingsOf(cells, RULE)[0].fixActions).toEqual([{ cellId: 'A3', value: 5, numberFormat: 'currency-int', overwrite: true }])
  })

  it('ignores a text column and a header above numbers', () => {
    const labels = fill('A', 1, 6, (r) => `item ${r}`)
    expect(findingsOf(labels, RULE)).toEqual([])
    const withHeader = { A1: { value: 'Amount' }, ...fill('A', 2, 7, (r) => r) }
    expect(findingsOf(withHeader, RULE)).toEqual([])
  })

  it('leaves identifiers with leading zeros alone', () => {
    const cells = { ...fill('A', 1, 6, (r) => r), A3: { value: '02134' } }
    expect(findingsOf(cells, RULE)).toEqual([])
  })

  it('needs at least three real numbers to call a column numeric', () => {
    const cells = { A1: { value: 1 }, A2: { value: 2 }, A3: { value: '3' } }
    expect(findingsOf(cells, RULE)).toEqual([])
  })
})
