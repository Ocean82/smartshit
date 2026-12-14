import { describe, expect, it } from 'vitest'
import { rowPassesFilters, buildFilteredRowIndex, sanitizeFilters } from './rowFilter'

describe('rowPassesFilters', () => {
  const get = (row: number, col: number) => {
    const grid: Record<string, string> = {
      '0-0': 'Category',
      '1-0': 'Food',
      '2-0': 'Rent',
      '3-0': 'Travel',
    }
    return grid[`${row}-${col}`] ?? ''
  }

  it('keeps header row', () => {
    expect(rowPassesFilters(0, [{ column: 0, condition: 'equals', value: 'Food' }], get, 0)).toBe(true)
  })

  it('filters equals', () => {
    expect(rowPassesFilters(1, [{ column: 0, condition: 'equals', value: 'Food' }], get, 0)).toBe(true)
    expect(rowPassesFilters(2, [{ column: 0, condition: 'equals', value: 'Food' }], get, 0)).toBe(false)
  })

  it('matches blank cells with empty equals', () => {
    const getBlank = (row: number, col: number) => {
      if (row === 0) return 'H'
      if (row === 1 && col === 0) return ''
      if (row === 2 && col === 0) return 'x'
      return ''
    }
    expect(rowPassesFilters(1, [{ column: 0, condition: 'equals', value: '' }], getBlank, 0)).toBe(true)
    expect(rowPassesFilters(2, [{ column: 0, condition: 'equals', value: '' }], getBlank, 0)).toBe(false)
  })

  it('ANDs filters across columns', () => {
    const getMulti = (row: number, col: number) => {
      const grid: Record<string, string> = {
        '1-0': 'Food',
        '1-1': '10',
        '2-0': 'Food',
        '2-1': '20',
        '3-0': 'Rent',
        '3-1': '10',
      }
      return grid[`${row}-${col}`] ?? ''
    }
    const filters = [
      { column: 0, condition: 'equals' as const, value: 'Food' },
      { column: 1, condition: 'equals' as const, value: '10' },
    ]
    expect(rowPassesFilters(1, filters, getMulti, 0)).toBe(true)
    expect(rowPassesFilters(2, filters, getMulti, 0)).toBe(false)
    expect(rowPassesFilters(3, filters, getMulti, 0)).toBe(false)
  })

  it('filters contains', () => {
    expect(rowPassesFilters(3, [{ column: 0, condition: 'contains', value: 'rav' }], get, 0)).toBe(true)
  })

  it('value-list allow-list matches case-insensitively', () => {
    expect(rowPassesFilters(1, [{ column: 0, values: ['food'] }], get, 0)).toBe(true)
    expect(rowPassesFilters(2, [{ column: 0, values: ['food'] }], get, 0)).toBe(false)
  })

  it('empty value-list matches nothing except optional blanks', () => {
    const getBlank = (row: number, col: number) => {
      if (row === 0) return 'H'
      if (row === 1) return ''
      return 'x'
    }
    expect(rowPassesFilters(1, [{ column: 0, values: [] }], getBlank, 0)).toBe(false)
    expect(rowPassesFilters(1, [{ column: 0, values: [], includeBlank: true }], getBlank, 0)).toBe(true)
    expect(rowPassesFilters(2, [{ column: 0, values: [], includeBlank: true }], getBlank, 0)).toBe(false)
  })
})

describe('buildFilteredRowIndex', () => {
  it('returns null when no filters', () => {
    expect(buildFilteredRowIndex(10, [], () => '')).toBeNull()
  })

  it('returns matching rows including header', () => {
    const get = (row: number) => ['H', 'a', 'b', 'a'][row] ?? ''
    const rows = buildFilteredRowIndex(4, [{ column: 0, condition: 'equals', value: 'a' }], (r) => get(r), 0)
    expect(rows).toEqual([0, 1, 3])
  })
})

describe('sanitizeFilters (saved or imported filter state)', () => {
  it('treats anything that is not a list as "filter off"', () => {
    expect(sanitizeFilters(undefined)).toBeUndefined()
    expect(sanitizeFilters(null)).toBeUndefined()
    expect(sanitizeFilters({ column: 0 })).toBeUndefined()
  })

  it('keeps an empty list: the filter is on with no criteria', () => {
    expect(sanitizeFilters([])).toEqual([])
  })

  it('keeps valid criteria unchanged', () => {
    const good = [
      { column: 0, values: ['a', 2], includeBlank: true },
      { column: 3, condition: 'between', value: 1, value2: 9, logic: 'or' },
    ]
    expect(sanitizeFilters(good)).toEqual(good)
  })

  it('drops entries a malformed file could use to break the grid', () => {
    const bad = [
      null,
      'x',
      { column: -1 },
      { column: 1.5 },
      { column: 'B' },
      { column: 99999 },
      { column: 2, values: 'not-a-list' },
      { column: 4, values: [1, { evil: true }, 'ok'], condition: 7, value: {}, includeBlank: 'yes', logic: 'xor', extra: 1 },
    ]
    expect(sanitizeFilters(bad)).toEqual([
      { column: 2 },
      { column: 4, values: [1, 'ok'] },
    ])
  })
})

describe('cellPassesFilter', () => {
  it('evaluates condition and values-list filters for a single displayed value', async () => {
    const { cellPassesFilter } = await import('./rowFilter')
    expect(cellPassesFilter('Paid', { column: 0, condition: 'equals', value: 'Paid' })).toBe(true)
    expect(cellPassesFilter('Unpaid', { column: 0, condition: 'equals', value: 'Paid' })).toBe(false)
    expect(cellPassesFilter('750', { column: 0, condition: 'gt', value: '500' })).toBe(true)
    expect(cellPassesFilter('250', { column: 0, condition: 'gt', value: '500' })).toBe(false)
    expect(cellPassesFilter('Paid', { column: 0, values: ['Paid'] })).toBe(true)
    expect(cellPassesFilter('', { column: 0, condition: 'isEmpty' })).toBe(true)
  })
})
