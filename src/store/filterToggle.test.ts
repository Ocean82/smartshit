import { beforeEach, describe, expect, it } from 'vitest'
import { useStore } from './useStore'
import { createEmptyWorkbook } from '@/engine/spreadsheet'

const st = () => useStore.getState()

describe('filter on/off (Excel Data > Filter, Sheets Create/Remove filter)', () => {
  let first: string
  beforeEach(() => {
    const wb = createEmptyWorkbook('Filters')
    first = wb.sheets[0].id
    useStore.setState({ workbook: wb, activeSheetId: first, activeFilters: [], filterOn: false, undoStack: [], redoStack: [] })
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

  it('a duplicated sheet copies the filter (as in Excel and Sheets), then each changes on its own', () => {
    st().setFilters([{ column: 0, values: ['a'] }])
    st().duplicateSheet(first) // switches to the copy without setActiveSheet
    const copy = st().activeSheetId
    expect(copy).not.toBe(first)
    expect(st()).toMatchObject({ filterOn: true, activeFilters: [{ column: 0, values: ['a'] }] })
    st().toggleFilter() // remove the copy's filter only
    st().setActiveSheet(first)
    expect(st().filterOn).toBe(true)
    st().deleteSheet(first) // falls back to the copy
    expect(st().activeSheetId).toBe(copy)
    expect(st().filterOn).toBe(false)
  })

  it('a different workbook starts with its own filter state', () => {
    st().setFilters([{ column: 0, values: ['a'] }])
    const other = createEmptyWorkbook('Other')
    useStore.setState({ workbook: other, activeSheetId: other.sheets[0].id })
    expect(st()).toMatchObject({ filterOn: false, activeFilters: [] })
  })
})

describe('filters are saved with the workbook (like Excel\'s per-sheet AutoFilter)', () => {
  const sheetFilters = () => st().getActiveSheet().filters

  beforeEach(() => {
    const wb = createEmptyWorkbook('Saved')
    useStore.setState({ workbook: wb, activeSheetId: wb.sheets[0].id, activeFilters: [], filterOn: false, undoStack: [], redoStack: [] })
  })

  it('writes the filter onto the sheet: on with no criteria, criteria, then off', () => {
    st().toggleFilter()
    expect(sheetFilters()).toEqual([])
    st().setFilters([{ column: 2, condition: 'isNotEmpty' }])
    expect(sheetFilters()).toEqual([{ column: 2, condition: 'isNotEmpty' }])
    st().toggleFilter()
    expect(sheetFilters()).toBeUndefined()
  })

  it('reopening a saved workbook brings its filter back', () => {
    const saved = createEmptyWorkbook('Reopened')
    saved.sheets[0].filters = [{ column: 1, values: ['x'] }]
    useStore.setState({ workbook: saved, activeSheetId: saved.sheets[0].id })
    expect(st()).toMatchObject({ filterOn: true, activeFilters: [{ column: 1, values: ['x'] }] })
  })

  it('ignores malformed saved criteria instead of breaking the grid', () => {
    const saved = createEmptyWorkbook('Tampered')
    saved.sheets[0].filters = [{ column: -4 }, { column: 0, values: 'oops' }] as never
    useStore.setState({ workbook: saved, activeSheetId: saved.sheets[0].id })
    expect(st()).toMatchObject({ filterOn: true, activeFilters: [{ column: 0 }] })
  })

  it('a filter change is saved but is not a data change (no stale audit or AI proposal)', () => {
    useStore.setState({ workbook: { ...st().workbook, updatedAt: 0 } })
    const revision = st().workbookRevision
    st().toggleFilter()
    expect(st().workbook.updatedAt).toBeGreaterThan(0) // drives the cloud save
    st().setFilters([{ column: 0, values: ['a'] }])
    expect(st().workbookRevision).toBe(revision)
    st().setCellValue('A1', 5)
    expect(st().workbookRevision).toBe(revision + 1)
  })
})
