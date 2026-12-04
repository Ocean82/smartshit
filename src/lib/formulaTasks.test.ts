import { describe, it, expect } from 'vitest'
import { FORMULA_TASKS, searchTasks, fillExample } from './formulaTasks'
import { CORE_FUNCTIONS, EXTENDED_FUNCTIONS } from '@/engine/functionCatalog'

describe('formulaTasks', () => {
  it('every task points at a function in the catalog', () => {
    const known = new Set([...CORE_FUNCTIONS, ...EXTENDED_FUNCTIONS].map((f) => f.name))
    for (const t of FORMULA_TASKS) expect(known.has(t.fn), t.fn).toBe(true)
  })

  it('finds tasks by plain wording', () => {
    expect(searchTasks('remove duplicates')[0].task.fn).toBe('UNIQUE')
    expect(searchTasks('count blank')[0].task.fn).toBe('COUNTBLANK')
    expect(searchTasks('loan payment')[0].task.fn).toBe('PMT')
  })

  it('requires every word to match and returns nothing for empty input', () => {
    expect(searchTasks('')).toEqual([])
    expect(searchTasks('zzzz unique')).toEqual([])
  })

  it('fills {range} from a multi-cell selection, else a sample', () => {
    expect(fillExample('=SUM({range})', 'B2:B9')).toBe('=SUM(B2:B9)')
    expect(fillExample('=SUM({range})', 'B2')).toBe('=SUM(A2:A100)')
  })
})
