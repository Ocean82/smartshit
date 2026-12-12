import { describe, expect, it } from 'vitest'
import { findingsOf } from '../__tests__/helpers'

describe('external-workbook-link rule', () => {
  it('reports one finding per linked file and none from missing-sheet-reference', () => {
    const cells = {
      A1: { value: 1 },
      B1: { value: 310, formula: '=[Budget2025.xlsx]Sheet1!A1' },
      B2: { value: 5, formula: "=SUM('C:\\dir\\[Budget2025.xlsx]Sheet1'!A1:A3)+A1" },
      B3: { value: 7, formula: '=[Other.xlsx]Data!A1' },
    }
    const found = findingsOf(cells, 'external-workbook-link')
    expect(found).toHaveLength(2)
    const budget = found.find((f) => f.message.includes('Budget2025.xlsx'))!
    expect(budget.severity).toBe('medium')
    expect(budget.cells.map((c) => c.cellId)).toEqual(['B1', 'B2'])
    expect(findingsOf(cells, 'missing-sheet-reference')).toEqual([])
  })
  it('ignores local formulas and text inside quotes', () => {
    const cells = { A1: { value: 1 }, B1: { value: null, formula: '=A1+1' }, B2: { value: null, formula: '="[x.xlsx]S!A1"' } }
    expect(findingsOf(cells, 'external-workbook-link')).toEqual([])
  })
})

describe('saved-value-formula rule', () => {
  it('lists kept-value formulas in one finding', () => {
    const cells = {
      A1: { value: 1 },
      B1: { value: 99, formula: '=A1+1' },
      B2: { value: 98, formula: '=A1+2' },
      B3: { value: null, formula: '=A1+3' },
    }
    const found = findingsOf(cells, 'saved-value-formula')
    expect(found).toHaveLength(1)
    expect(found[0].severity).toBe('info')
    expect(found[0].cells.map((c) => c.cellId)).toEqual(['B1', 'B2'])
  })
  it('gives nothing for live, AI and external formulas', () => {
    const cells = {
      A1: { value: 1 },
      B1: { value: null, formula: '=A1+1' },
      B2: { value: 'x', formula: '=AI.ASK(A1)' },
      B3: { value: 5, formula: '=[Book2.xlsx]Sheet1!A1' },
    }
    expect(findingsOf(cells, 'saved-value-formula')).toEqual([])
  })
})
