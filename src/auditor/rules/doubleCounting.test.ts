import { describe, expect, it } from 'vitest'
import { fill, findingsOf } from '../__tests__/helpers'

const RULE = 'double-counting'
const data = fill('A', 1, 3, (r) => r)

describe('double-counting rule', () => {
  it('flags a SUM that includes a subtotal of some of the same cells', () => {
    const cells = { ...data, A4: { value: null, formula: '=SUM(A1:A3)' }, A5: { value: null, formula: '=SUM(A1:A4)' } }
    const [f] = findingsOf(cells, RULE)
    expect(f.cells.map((c) => c.cellId)).toEqual(['A5', 'A4'])
    expect(f.autoFixable).toBe(false)
  })

  it('is quiet when the outer sum covers only separate subtotals', () => {
    const cells = {
      ...data, A4: { value: null, formula: '=SUM(A1:A3)' },
      ...fill('A', 6, 8, (r) => r), A9: { value: null, formula: '=SUM(A6:A8)' },
      A11: { value: null, formula: '=SUM(A4,A9)' },
    }
    expect(findingsOf(cells, RULE)).toEqual([])
  })

  it('flags a range-wide sum over a block that holds subtotals of its own cells', () => {
    const cells = {
      ...data, A4: { value: null, formula: '=SUM(A1:A3)' },
      ...fill('A', 5, 7, (r) => r), A8: { value: null, formula: '=SUM(A5:A7)' },
      A9: { value: null, formula: '=SUM(A1:A8)' },
    }
    expect(findingsOf(cells, RULE)[0].cells.map((c) => c.cellId)).toEqual(['A9', 'A4', 'A8'])
  })

  it('ignores SUBTOTAL, which skips other subtotals itself', () => {
    const cells = { ...data, A4: { value: null, formula: '=SUBTOTAL(9,A1:A3)' }, A5: { value: null, formula: '=SUBTOTAL(9,A1:A4)' } }
    expect(findingsOf(cells, RULE)).toEqual([])
  })

  it('does not flag row totals over a column of row totals', () => {
    const cells = {
      ...fill('B', 1, 3, (r) => r), ...fill('C', 1, 3, (r) => r),
      ...fill('D', 1, 3, (r) => `=SUM(B${r}:C${r})`),
      D4: { value: null, formula: '=SUM(D1:D3)' },
    }
    expect(findingsOf(cells, RULE)).toEqual([])
  })
})
