import { describe, expect, it } from 'vitest'
import { findingsOf } from '../__tests__/helpers'
import { findNumericLiterals } from '../utils'

const run = (formula: string, extra: Record<string, { value: number | string | null }> = {}) =>
  findingsOf({ A1: { value: 5 }, B17: { value: 3 }, ...extra, C1: { value: null, formula } }, 'hardcoded-constants')

describe('findNumericLiterals', () => {
  it('ignores references, ranges, sheet prefixes and string text', () => {
    const f = '=A1*$B$17+SUM($C$2:$C$40)+\'Q3 2024\'!D9+Sheet2!E3+LOG10(F4)+"x 99"'
    expect(findNumericLiterals(f)).toEqual([])
  })

  it('returns literals with their positions', () => {
    expect(findNumericLiterals('=A1*0.335+17')).toEqual([
      { text: '0.335', start: 4 },
      { text: '17', start: 10 },
    ])
  })

  it('reads leading-dot and exponent literals as one number', () => {
    expect(findNumericLiterals('=A1*.375+1E3').map((l) => l.text)).toEqual(['.375', '1E3'])
  })
})

describe('hardcoded-constants rule', () => {
  it('does not flag absolute references', () => {
    expect(run('=A1*$B$17')).toEqual([])
    expect(run('=SUM($C$2:$C$40)')).toEqual([])
    expect(run('=Sheet2!$B$17')).toEqual([])
  })

  it('still flags a real magic number and rewrites only the literal', () => {
    const [finding] = run('=A1*$B$17*0.335')
    expect(finding.title).toBe('Magic number 0.335 in C1')
    expect(finding.fixActions).toEqual([
      { cellId: 'D1', value: 0.335 },
      { cellId: 'C1', formula: '=A1*$B$17*D1' },
    ])
  })

  it('flags tax and markup rates that used to be allowlisted', () => {
    expect(run('=A1*1.2')).toHaveLength(1)
    expect(run('=A1*0.08')).toHaveLength(1)
  })

  it('keeps structural constants quiet', () => {
    expect(run('=A1/12+A1*100+A1/365')).toEqual([])
  })

  it('mentions every suspicious constant but fixes the first', () => {
    const [finding] = run('=A1*0.335+0.77')
    expect(finding.message).toContain('0.335')
    expect(finding.message).toContain('0.77')
    expect(finding.fixActions?.[1].formula).toBe('=A1*D1+0.77')
  })

  it('leaves quoted text that repeats the digits untouched', () => {
    const [finding] = run('=IF(A1>0,"0.335",A1*0.335)')
    expect(finding.fixActions?.[1].formula).toBe('=IF(A1>0,"0.335",A1*D1)')
  })
  it('reports a filled-down constant once and points every cell at one shared input', () => {
    const cells = { A1: { value: 1 }, A2: { value: 2 }, A3: { value: 3 }, B1: { value: null, formula: '=A1*0.08' }, B2: { value: null, formula: '=A2*0.08' }, B3: { value: null, formula: '=A3*0.08' } }
    const found = findingsOf(cells, 'hardcoded-constants')
    expect(found).toHaveLength(1)
    expect(found[0].title).toBe('Magic number 0.08 in 3 cells')
    expect(found[0].cells.map((c) => c.cellId)).toEqual(['B1', 'B2', 'B3'])
    expect(found[0].fixActions).toEqual([
      { cellId: 'C1', value: 0.08 },
      { cellId: 'B1', formula: '=A1*$C$1' },
      { cellId: 'B2', formula: '=A2*$C$1' },
      { cellId: 'B3', formula: '=A3*$C$1' },
    ])
  })
  it('keeps different constants in the same column as separate findings', () => {
    const cells = { A1: { value: 1 }, A2: { value: 2 }, B1: { value: null, formula: '=A1*0.08' }, B2: { value: null, formula: '=A2*0.09' } }
    expect(findingsOf(cells, 'hardcoded-constants')).toHaveLength(2)
  })
  it('groups a constant filled across a row the same way', () => {
    const cells = { A1: { value: 1 }, B1: { value: 2 }, C1: { value: 3 }, A2: { value: null, formula: '=A1*0.08' }, B2: { value: null, formula: '=B1*0.08' }, C2: { value: null, formula: '=C1*0.08' } }
    const found = findingsOf(cells, 'hardcoded-constants')
    expect(found).toHaveLength(1)
    expect(found[0].cells.map((c) => c.cellId)).toEqual(['A2', 'B2', 'C2'])
    expect(found[0].fixActions?.[0]).toEqual({ cellId: 'D2', value: 0.08 })
  })
  it('puts the shared input in a column that is empty beside the whole range, not on top of data', () => {
    // C1 is empty but C2:C3 hold data, so C1 would sit on a data column; D is clear for every row.
    const cells = {
      A1: { value: 1 }, A2: { value: 2 }, A3: { value: 3 },
      B1: { value: null, formula: '=A1*0.08' }, B2: { value: null, formula: '=A2*0.08' }, B3: { value: null, formula: '=A3*0.08' },
      C2: { value: 'note' }, C3: { value: 'note' },
    }
    const [f] = findingsOf(cells, 'hardcoded-constants')
    expect(f.fixActions?.[0]).toEqual({ cellId: 'D1', value: 0.08 })
    expect(f.fixActions?.[1]).toEqual({ cellId: 'B1', formula: '=A1*$D$1' })
  })
  it('does not merge separate tables that happen to share a formula', () => {
    // B1:B2 and B20 are not one filled range, so each gets its own input next to it.
    const cells = { A1: { value: 1 }, A2: { value: 2 }, B1: { value: null, formula: '=A1*0.08' }, B2: { value: null, formula: '=A2*0.08' }, A20: { value: 1 }, B20: { value: null, formula: '=A20*0.08' } }
    const found = findingsOf(cells, 'hardcoded-constants')
    expect(found.map((f) => f.cells.map((c) => c.cellId))).toEqual([['B1', 'B2'], ['B20']])
    expect(found[1].fixActions).toEqual([{ cellId: 'C20', value: 0.08 }, { cellId: 'B20', formula: '=A20*C20' }])
  })
  it('does not flag literal arguments of date and time functions', () => {
    for (const f of ['=DATE(2024,1,15)', '=EDATE(A1,18)', '=EOMONTH(A1, 24)', '=WORKDAY(A1,15)', '=TIME(14,30,15)', '=DATE(YEAR(A1)+1,1,15)']) {
      expect(run(f), f).toEqual([])
    }
  })
  it('still flags a magic number that sits next to a date function', () => {
    expect(run('=DATE(2024,1,15)+A1*0.335')).toHaveLength(1)
    expect(run('=DATE(2024,A1*1.08,1)')).toHaveLength(1)
    expect(run('=DATE(2024,1,15)*1.08')).toHaveLength(1)
  })
})

