import { describe, expect, it } from 'vitest'
import { fill, findingsOf } from '../__tests__/helpers'

const RULE = 'duplicate-lookup-keys'
const keys = (...v: string[]) => Object.fromEntries(v.map((k, i) => [`A${i + 1}`, { value: k }]))
const withValues = (cells: Record<string, { value: string | number | null }>) => ({
  ...cells,
  ...Object.fromEntries(Object.keys(cells).map((id) => [`B${id.slice(1)}`, { value: 1 }])),
})

describe('duplicate-lookup-keys rule', () => {
  it('flags an exact VLOOKUP over a key column that repeats a key', () => {
    const cells = { ...withValues(keys('a', 'b', 'a')), D1: { value: null, formula: '=VLOOKUP("a",A1:B3,2,FALSE)' } }
    const [f] = findingsOf(cells, RULE)
    expect(f.title).toBe('1 duplicated lookup key in A1:A3')
    expect(f.cells.map((c) => c.cellId)).toEqual(['D1', 'A1', 'A3'])
    expect(f.autoFixable).toBe(false)
  })

  it('treats keys as the same ignoring case and spaces', () => {
    const cells = { ...withValues(keys('Acme', ' acme ', 'Beta')), D1: { value: null, formula: '=VLOOKUP("x",A1:B3,2,0)' } }
    expect(findingsOf(cells, RULE)).toHaveLength(1)
  })

  it('checks MATCH with 0, XLOOKUP, and HLOOKUP across a key row', () => {
    const col = keys('a', 'a', 'b')
    expect(findingsOf({ ...col, D1: { value: null, formula: '=MATCH("a",A1:A3,0)' } }, RULE)).toHaveLength(1)
    expect(findingsOf({ ...col, B1: { value: 1 }, B2: { value: 2 }, B3: { value: 3 }, D1: { value: null, formula: '=XLOOKUP("a",A1:A3,B1:B3)' } }, RULE)).toHaveLength(1)
    const row = { A1: { value: 'k' }, B1: { value: 'k' }, A2: { value: 1 }, B2: { value: 2 }, D1: { value: null, formula: '=HLOOKUP("k",A1:B2,2,FALSE)' } }
    expect(findingsOf(row, RULE)).toHaveLength(1)
  })

  it('ignores approximate lookups and unique keys', () => {
    const dup = withValues(keys('a', 'a', 'b'))
    expect(findingsOf({ ...dup, D1: { value: null, formula: '=VLOOKUP("a",A1:B3,2,TRUE)' } }, RULE)).toEqual([])
    expect(findingsOf({ ...dup, D1: { value: null, formula: '=MATCH("a",A1:A3,1)' } }, RULE)).toEqual([])
    expect(findingsOf({ ...withValues(keys('a', 'b', 'c')), D1: { value: null, formula: '=VLOOKUP("a",A1:B3,2,FALSE)' } }, RULE)).toEqual([])
  })

  it('looks only at the first column of a VLOOKUP table', () => {
    const cells = { A1: { value: 'a' }, A2: { value: 'b' }, B1: { value: 'x' }, B2: { value: 'x' }, D1: { value: null, formula: '=VLOOKUP("a",A1:B2,2,FALSE)' } }
    expect(findingsOf(cells, RULE)).toEqual([])
  })

  it('reports a shared key range once, however many formulas use it', () => {
    const cells = { ...withValues(keys('a', 'a')), ...fill('D', 1, 4, (r) => `=VLOOKUP(C${r},$A$1:$B$2,2,FALSE)`) }
    expect(findingsOf(cells, RULE)).toHaveLength(1)
  })

  it('skips blank keys and computed ranges', () => {
    const blanks = { A1: { value: 'a' }, A3: { value: 'b' }, D1: { value: null, formula: '=MATCH("a",A1:A5,0)' } }
    expect(findingsOf(blanks, RULE)).toEqual([])
    const computed = { ...keys('a', 'a'), D1: { value: null, formula: '=MATCH("a",OFFSET(A1,0,0,2,1),0)' } }
    expect(findingsOf(computed, RULE)).toEqual([])
  })
})