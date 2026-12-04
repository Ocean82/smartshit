import { beforeEach, describe, expect, it, vi } from 'vitest'
import { useStore } from '@/store/useStore'
import { createEmptyWorkbook } from '@/engine/spreadsheet'
import { commitActiveEdit } from '@/components/grid/EditingController'

const cell = (id: string) => useStore.getState().getActiveSheet().cells[id]
const type = (id: string, text: string) => {
  const s = useStore.getState()
  s.setEditingCell(id)
  s.setEditValue(text)
  commitActiveEdit()
}

beforeEach(() => {
  const wb = createEmptyWorkbook('Entry')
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

describe('typing into a cell', () => {
  it('turns amounts, percents and dates into values with a format', () => {
    type('A1', '1,200')
    type('A2', '$5')
    type('A3', '12%')
    type('A4', '1/15/2024')
    expect(cell('A1')).toMatchObject({ value: 1200, format: { numberFormat: 'number-int' } })
    expect(cell('A2')).toMatchObject({ value: 5, format: { numberFormat: 'currency-int' } })
    expect(cell('A3')).toMatchObject({ value: 0.12, format: { numberFormat: 'percent-int' } })
    expect(cell('A4')).toMatchObject({ value: 45306, format: { numberFormat: 'date' } })
  })

  it('stores a boolean, and keeps JavaScript-only number syntax as text', () => {
    type('B1', 'true')
    type('B2', '0x1F')
    type('B3', '   ')
    expect(cell('B1').value).toBe(true)
    expect(cell('B2').value).toBe('0x1F')
    expect(cell('B3').value).toBe('   ')
  })

  it('keeps the format the user already chose', () => {
    useStore.getState().setCellFormat('C1', { numberFormat: 'currency-eur' })
    type('C1', '$5')
    expect(cell('C1')).toMatchObject({ value: 5, format: { numberFormat: 'currency-eur' } })
  })

  it('keeps typed text as typed in a cell formatted as Text', () => {
    useStore.getState().setCellFormat('D1', { numberFormat: 'text' })
    useStore.getState().setCellFormat('D2', { numberFormat: 'text' })
    type('D1', '007')
    type('D2', '1/15/2024')
    expect(cell('D1').value).toBe('007')
    expect(cell('D2').value).toBe('1/15/2024')
  })
})

describe('typing a date formula', () => {
  it('shows =TODAY()+30 as a date unless the cell already has a format', () => {
    type('G1', '=TODAY()+30')
    expect(cell('G1').format?.numberFormat).toBe('date')
    useStore.getState().setCellFormat('G2', { numberFormat: 'date-iso' })
    type('G2', '=TODAY()')
    expect(cell('G2').format?.numberFormat).toBe('date-iso')
    useStore.getState().setCellFormat('H1', { numberFormat: 'date-iso' })
    type('H2', '=H1+7')
    expect(cell('H2').format?.numberFormat).toBe('date-iso')
    type('G3', '=TODAY()-DATE(2024,1,1)')
    expect(cell('G3').format?.numberFormat).toBeUndefined()
  })
})

describe('pasting text from outside', () => {
  it('reads pasted text the same way as typing', async () => {
    vi.stubGlobal('navigator', { clipboard: { readText: async () => '1,200\t$5\t12%\t1/15/2024\tTRUE\thello' } })
    await useStore.getState().pasteFromClipboard()
    vi.unstubAllGlobals()
    expect(cell('A1')).toMatchObject({ value: 1200, format: { numberFormat: 'number-int' } })
    expect(cell('B1')).toMatchObject({ value: 5, format: { numberFormat: 'currency-int' } })
    expect(cell('C1')).toMatchObject({ value: 0.12, format: { numberFormat: 'percent-int' } })
    expect(cell('D1')).toMatchObject({ value: 45306, format: { numberFormat: 'date' } })
    expect(cell('E1').value).toBe(true)
    expect(cell('F1').value).toBe('hello')
  })
})