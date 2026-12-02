import { describe, expect, it } from 'vitest'
import { fill, findingsOf } from '../__tests__/helpers'

const RULE = 'empty-cell-reference'

describe('empty-cell-reference rule', () => {
  it('flags a rate reference that drifts off its cell when filled down', () => {
    // =B2*C1 filled down: only row 2 reads the rate in C1.
    const cells = { C1: { value: 0.08 }, ...fill('B', 2, 6, (r) => r * 10), ...fill('D', 2, 6, (r) => `=B${r}*C${r - 1}`) }
    const [f] = findingsOf(cells, RULE)
    expect(f.cells.map((c) => c.cellId)).toEqual(['D3', 'D4', 'D5', 'D6'])
    expect(f.autoFixable).toBe(false)
  })

  it('flags a fill that ran one row past the data', () => {
    const cells = { ...fill('A', 2, 6, (r) => r), ...fill('B', 2, 7, (r) => `=A${r}*2`) }
    const [f] = findingsOf(cells, RULE)
    expect(f.cells.map((c) => c.cellId)).toEqual(['B7'])
  })

  it('is quiet when the reference is anchored', () => {
    const cells = { C1: { value: 0.08 }, ...fill('B', 2, 6, (r) => r * 10), ...fill('D', 2, 6, (r) => `=B${r}*$C$1`) }
    expect(findingsOf(cells, RULE)).toEqual([])
  })

  it('ignores a group where every formula reads an empty cell (an input still to fill in)', () => {
    expect(findingsOf(fill('B', 2, 6, (r) => `=A${r}*2`), RULE)).toEqual([])
  })

  it('ignores ranges, which are allowed to contain blanks', () => {
    const cells = { ...fill('A', 2, 5, (r) => r), ...fill('B', 2, 7, (r) => `=SUM(A${r}:A${r + 1})`) }
    expect(findingsOf(cells, RULE)).toEqual([])
  })

  it('skips formulas that test for blanks on purpose', () => {
    const cells = { ...fill('A', 2, 6, (r) => r), ...fill('B', 2, 7, (r) => `=IF(ISBLANK(A${r}),"",A${r}*2)`) }
    expect(findingsOf(cells, RULE)).toEqual([])
  })

  it('still sees the drift when the formula also contains a range', () => {
    // A relative range changes text on every row; the rows must still count as one filled formula.
    const cells = {
      C1: { value: 0.08 },
      ...fill('B', 2, 6, (r) => r * 10),
      ...fill('E', 2, 6, () => 1),
      ...fill('F', 2, 6, () => 1),
      ...fill('D', 2, 6, (r) => `=B${r}*C${r - 1}+SUM(E${r}:F${r})`),
    }
    const [f] = findingsOf(cells, RULE)
    expect(f?.cells.map((c) => c.cellId)).toEqual(['D3', 'D4', 'D5', 'D6'])
  })

  it('still sees the drift when another reference points at a different sheet', () => {
    const cells = { C1: { value: 0.08 }, ...fill('B', 2, 6, (r) => r * 10), ...fill('D', 2, 6, (r) => `=B${r}*C${r - 1}+Data!A${r}`) }
    const [f] = findingsOf(cells, RULE)
    expect(f?.cells.map((c) => c.cellId)).toEqual(['D3', 'D4', 'D5', 'D6'])
  })

  it('needs three formulas written the same way', () => {
    const cells = { ...fill('A', 2, 2, (r) => r), ...fill('B', 2, 3, (r) => `=A${r}*2`) }
    expect(findingsOf(cells, RULE)).toEqual([])
  })
})
