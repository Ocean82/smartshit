import { beforeEach, describe, expect, it } from 'vitest'
import { useStore } from './useStore'
import { createEmptyWorkbook } from '@/engine/spreadsheet'

const st = () => useStore.getState()

describe('filter on/off (Excel Data > Filter, Sheets Create/Remove filter)', () => {
  let first: string
  beforeEach(() => {
    const wb = createEmptyWorkbook('Filters')
    first = wb.sheets[0].id
    useStore.setState({ workbook: wb, activeSheetId: first, activeFilters: [], filterOn: false, filtersBySheet: {}, undoStack: [], redoStack: [] })
  })

  it('toggles on without hiding rows, and off clears every criterion', () => {
    st().toggleFilter()
    expect(st()).toMatchObject({ filterOn: true, activeFilters: [] })
    st().setFilters([{ column: 0, values: ['a'] }])
    st().toggleFilter()
    expect(st()).toMatchObject({ filterOn: false, activeFilters: [] })
  })

  it('applying criteria from anywhere turns the filter on; clearing them keeps it on', () => {
    st().setFilters([{ column: 1, condition: 'isNotEmpty' }])
    expect(st().filterOn).toBe(true)
    st().setFilters([])
    expect(st().filterOn).toBe(true)
  })

  it('keeps each sheet\'s filter separate when switching tabs', () => {
    st().setFilters([{ column: 0, values: ['a'] }])
    st().addSheet('Two') // adding a sheet switches to it
    expect(st()).toMatchObject({ filterOn: false, activeFilters: [] })
    st().setActiveSheet(first)
    expect(st()).toMatchObject({ filterOn: true, activeFilters: [{ column: 0, values: ['a'] }] })
  })

  it('also swaps when the sheet changes without setActiveSheet (duplicate, delete)', () => {
    st().toggleFilter()
    st().duplicateSheet(first) // switches to the copy
    expect(st().filterOn).toBe(false)
    const copy = st().activeSheetId
    st().setActiveSheet(first)
    expect(st().filterOn).toBe(true)
    st().deleteSheet(first) // falls back to the copy
    expect(st().activeSheetId).toBe(copy)
    expect(st().filterOn).toBe(false)
  })

  it('a different workbook starts with no filter', () => {
    st().setFilters([{ column: 0, values: ['a'] }])
    const other = createEmptyWorkbook('Other')
    useStore.setState({ workbook: other, activeSheetId: other.sheets[0].id, activeFilters: [], filterOn: false, filtersBySheet: {} })
    expect(st()).toMatchObject({ filterOn: false, activeFilters: [] })
  })
})
