import { describe, expect, it } from 'vitest'
import { findingsOf } from '../__tests__/helpers'

const RULE = 'error-cells'
const withError = (formula: string, error: string) =>
  findingsOf({ A1: { value: 0 }, B1: { value: null, formula } }, RULE, (id) => (id === 'B1' ? error : ''))

describe('error-cells rule', () => {
  it.each([
    ['#REF!', 'critical'],
    ['#DIV/0!', 'high'],
    ['#CIRC!', 'critical'],
    ['#VALUE!', 'high'],
    ['#NUM!', 'high'],
    ['#SPILL!', 'high'],
    ['#CALC!', 'high'],
    ['#NAME?', 'medium'],
    ['#N/A', 'medium'],
  ])('rates %s as %s', (error, severity) => {
    const [f] = withError('=A1', error)
    expect(f.severity).toBe(severity)
  })

  it.each(['#CIRC!', '#SPILL!', '#CALC!'])('explains %s instead of calling it unknown', (error) => {
    const [f] = withError('=A1', error)
    expect(f.message).not.toContain('Unknown error type')
    expect(f.suggestion).not.toBe('Review and correct the formula')
  })

  it('suggests IFNA for #N/A, which catches a failed lookup but not other errors', () => {
    const [f] = withError('VLOOKUP(A1, D1:E9, 2, FALSE)', '#N/A')
    expect(f.suggestion).toContain('=IFNA(VLOOKUP(A1, D1:E9, 2, FALSE), "Not found")')
    expect(f.suggestion).not.toContain('IFERROR')
  })
  it('offers no automatic fix, since IFERROR(x, 0) would hide the error', () => {
    const [f] = withError('=1/A1', '#DIV/0!')
    expect(f.autoFixable).toBe(false)
    expect(f.fixActions).toBeUndefined()
  })
  it('reports the root error once and counts the cells it spoils', () => {
    const cells = { A1: { value: null, formula: '=Sheet9!A1' }, B1: { value: null, formula: '=A1*2' }, C1: { value: null, formula: '=SUM(A1:B1)' }, D1: { value: null, formula: '=C1+1' } }
    const found = findingsOf(cells, RULE, () => '#REF!')
    expect(found.map((f) => f.cells[0].cellId)).toEqual(['A1'])
    expect(found[0].message).toContain('3 other cells show an error')
  })
  it('keeps independent errors separate', () => {
    const cells = { A1: { value: null, formula: '=1/0' }, B1: { value: null, formula: '=NOPE()' } }
    expect(findingsOf(cells, RULE, (id) => (id === 'A1' ? '#DIV/0!' : '#NAME?'))).toHaveLength(2)
  })
  it('keeps every cell of a #CIRC! loop', () => {
    const cells = { A1: { value: null, formula: '=B1' }, B1: { value: null, formula: '=A1' } }
    expect(findingsOf(cells, RULE, () => '#CIRC!')).toHaveLength(2)
  })
  it('reports an error typed into a plain cell without a fix', () => {
    const [f] = findingsOf({ A1: { value: '#REF!' } }, RULE, () => '#REF!')
    expect(f.autoFixable).toBe(false)
  })
})
