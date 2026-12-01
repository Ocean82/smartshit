import { beforeEach, describe, expect, it } from 'vitest'
import { useStore } from '@/store/useStore'
import { createEmptyWorkbook } from '@/engine/spreadsheet'
import { commitActiveEdit } from './EditingController'

function begin(cellId: string, text: string) {
  const s = useStore.getState()
  s.setEditingCell(cellId)
  s.setEditValue(text)
}

describe('commitActiveEdit validation', () => {
  beforeEach(() => {
    const wb = createEmptyWorkbook('Validation')
    wb.sheets[0].cells['A1'] = { value: 5, validation: { type: 'number', criteria: 'between', min: 1, max: 10 } }
    useStore.setState({
      workbook: wb,
      activeSheetId: wb.sheets[0].id,
      selection: { startRow: 0, startCol: 0, endRow: 0, endCol: 0 },
      undoStack: [],
      redoStack: [],
      editingCell: null,
      editValue: '',
    })
  })

  it('flags an invalid value and notifies subscribers', () => {
    let notified = 0
    const unsub = useStore.subscribe(() => { notified++ })
    begin('A1', '99')
    commitActiveEdit()
    unsub()
    const cell = useStore.getState().getActiveSheet().cells['A1']
    expect(cell.value).toBe(99)
    expect(cell.validationError).toBeTruthy()
    expect(notified).toBeGreaterThan(0)
  })

  it('clears the flag once the value is valid again', () => {
    begin('A1', '99')
    commitActiveEdit()
    begin('A1', '7')
    commitActiveEdit()
    const cell = useStore.getState().getActiveSheet().cells['A1']
    expect(cell.value).toBe(7)
    expect(cell.validationError).toBeUndefined()
  })

  it('produces a new cell object so memoised grid cells re-render', () => {
    const before = useStore.getState().getActiveSheet().cells['A1']
    begin('A1', '99')
    commitActiveEdit()
    expect(useStore.getState().getActiveSheet().cells['A1']).not.toBe(before)
  })

  it('does nothing when no edit is active', () => {
    expect(() => commitActiveEdit()).not.toThrow()
  })
})
