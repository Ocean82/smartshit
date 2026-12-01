import { beforeEach, describe, expect, it } from 'vitest'
import { useStore } from '@/store/useStore'
import { createEmptySheet, createEmptyWorkbook } from '@/engine/spreadsheet'
import { cancelActiveEdit, commitActiveEdit } from './EditingController'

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

describe('editing across sheets (formula pointing)', () => {
  let home: string
  let other: string
  beforeEach(() => {
    const wb = createEmptyWorkbook('Cross')
    const second = createEmptySheet('Data 2')
    second.cells['A1'] = { value: 5 }
    wb.sheets.push(second)
    home = wb.sheets[0].id
    other = second.id
    useStore.setState({ workbook: wb, activeSheetId: home, editingCell: null, editingSheetId: null, editValue: '', undoStack: [], redoStack: [] })
  })

  it('records the sheet an edit starts on and keeps it while another sheet is shown', () => {
    begin('B1', '=')
    expect(useStore.getState().editingSheetId).toBe(home)
    useStore.getState().setActiveSheet(other, { keepEdit: true })
    useStore.getState().setEditingCell('B1') // re-setting the same cell keeps the original sheet
    expect(useStore.getState()).toMatchObject({ activeSheetId: other, editingCell: 'B1', editingSheetId: home })
  })

  it('a plain sheet switch still ends the edit', () => {
    begin('B1', '=1')
    useStore.getState().setActiveSheet(other)
    expect(useStore.getState()).toMatchObject({ editingCell: null, editingSheetId: null })
  })

  it('commit goes back and writes the formula to the edited sheet', () => {
    begin('B1', "='Data 2'!A1")
    useStore.getState().setActiveSheet(other, { keepEdit: true })
    commitActiveEdit()
    const st = useStore.getState()
    expect(st.activeSheetId).toBe(home)
    expect(st.workbook.sheets.find((s) => s.id === home)!.cells['B1']?.formula).toBe("='Data 2'!A1")
    expect(st.workbook.sheets.find((s) => s.id === other)!.cells['B1']).toBeUndefined()
    expect(st).toMatchObject({ editingCell: null, editingSheetId: null })
  })

  it('cancel goes back without writing', () => {
    begin('B1', "='Data 2'!A1")
    useStore.getState().setActiveSheet(other, { keepEdit: true })
    cancelActiveEdit()
    const st = useStore.getState()
    expect(st.activeSheetId).toBe(home)
    expect(st.workbook.sheets.find((s) => s.id === home)!.cells['B1']).toBeUndefined()
    expect(st.editingCell).toBeNull()
  })
})
