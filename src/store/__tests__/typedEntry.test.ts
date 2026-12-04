import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { useStore } from '@/store/useStore'
import { createEmptyWorkbook } from '@/engine/spreadsheet'
import { commitActiveEdit } from '@/components/grid/EditingController'
import { cellEditText } from '@/lib/parseTypedValue'
import { setUserLocale } from '@/lib/userLocale'
import { registerFunctionNames, clearFunctionNames } from '@/lib/functionNames'
import german from '@/data/functionNames/de.json'

const cell = (id: string) => useStore.getState().getActiveSheet().cells[id]
const type = (id: string, text: string) => {
  const s = useStore.getState()
  s.setEditingCell(id)
  s.setEditValue(text)
  commitActiveEdit()
}

afterEach(() => setUserLocale(null))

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

describe('a German user', () => {
  beforeEach(() => setUserLocale('de-DE'))

  it('types decimal commas and dotted dates', () => {
    type('A1', '1,5')
    type('A2', '1.234,56')
    type('A3', '15.01.2024')
    type('A4', '5,50 €')
    expect(cell('A1').value).toBe(1.5)
    expect(cell('A2')).toMatchObject({ value: 1234.56, format: { numberFormat: 'number' } })
    expect(cell('A3')).toMatchObject({ value: 45306, format: { numberFormat: 'date-short-eu' } })
    expect(cell('A4')).toMatchObject({ value: 5.5, format: { numberFormat: 'currency-eur' } })
  })

  it('sees the number the way they type it, so opening a cell and pressing Enter changes nothing', () => {
    for (const [id, value] of [['B1', 1.5], ['B2', 1.234], ['B3', 1234], ['B4', -0.25], ['B5', 1234.5], ['B6', 1e-7]] as const) {
      useStore.getState().setCellValue(id, value)
      const shown = cellEditText(cell(id))
      type(id, shown)
      expect(cell(id).value, `${id}: ${shown}`).toBe(value)
    }
    expect(cellEditText(cell('B2'))).toBe('1,234')
  })

  it('pastes numbers copied from a spreadsheet that uses a decimal comma', async () => {
    vi.stubGlobal('navigator', { clipboard: { readText: async () => '1,5\t1.234,5\t12,5 %' } })
    await useStore.getState().pasteFromClipboard()
    vi.unstubAllGlobals()
    expect(cell('A1').value).toBe(1.5)
    expect(cell('B1').value).toBe(1234.5)
    expect(cell('C1').value).toBe(0.125)
  })
})

describe('a German user writing formulas', () => {
  beforeEach(() => setUserLocale('de-DE'))

  it('can write either notation, and the formula is stored once, in English notation', () => {
    useStore.getState().setCellValue('A1', 10)
    useStore.getState().setCellValue('B1', 4)
    type('C1', '=A1*1,5')
    type('C2', '=ROUND(A1*1,5; 0)')
    type('C3', '=SUM(A1;B1;2,25)')
    type('C4', '=SUM(A1,B1)')
    type('C5', '=ROUND(A1*1.5, 0)')
    expect(cell('C1').formula).toBe('=A1*1.5')
    expect(cell('C2').formula).toBe('=ROUND(A1*1.5, 0)')
    expect(cell('C3').formula).toBe('=SUM(A1,B1,2.25)')
    expect(cell('C4').formula).toBe('=SUM(A1,B1)')
    expect(cell('C5').formula).toBe('=ROUND(A1*1.5, 0)')
  })

  it('sees a stored formula the way they write it, and reopening it changes nothing', () => {
    useStore.getState().setCellValue('A1', 10)
    type('C1', '=SUM(A1;2,5)')
    expect(cellEditText(cell('C1'))).toBe('=SUM(A1;2,5)')
    type('C1', cellEditText(cell('C1')))
    expect(cell('C1').formula).toBe('=SUM(A1,2.5)')
  })

  it('still gives a date format to a date formula with a day offset', () => {
    type('D2', '=TODAY()+30')
    expect(cell('D2').format?.numberFormat).toBe('date')
  })

  it('pastes a formula copied from a German spreadsheet as a real formula', async () => {
    vi.stubGlobal('navigator', { clipboard: { readText: async () => '=SUM(B1;2,5)\t=A1*1,5' } })
    await useStore.getState().pasteFromClipboard()
    vi.unstubAllGlobals()
    expect(cell('A1').formula).toBe('=SUM(B1,2.5)')
    expect(cell('B1').formula).toBe('=A1*1.5')
  })
})

describe('an English-locale user', () => {
  it('is not affected by semicolons or decimal commas in formulas', () => {
    type('A1', '=SUM(1,5)')
    expect(cell('A1').formula).toBe('=SUM(1,5)')
  })
})

describe('a German user writing German function names', () => {
  beforeEach(() => {
    setUserLocale('de-DE')
    registerFunctionNames('de', german)
  })
  afterEach(() => clearFunctionNames())

  it('stores the English name, shows the German one, and reopening changes nothing', () => {
    useStore.getState().setCellValue('A1', 10)
    type('B1', '=SUMME(A1;2,5)')
    type('B2', '=WENN(A1>5;"hoch";"tief")')
    type('B3', '=summe(A1,A1)')
    type('B4', '=SUM(A1,1.5)')
    expect(cell('B1').formula).toBe('=SUM(A1,2.5)')
    expect(cell('B2').formula).toBe('=IF(A1>5,"hoch","tief")')
    expect(cell('B3').formula).toBe('=SUM(A1,A1)')
    expect(cell('B4').formula).toBe('=SUM(A1,1.5)')
    expect(cellEditText(cell('B1'))).toBe('=SUMME(A1;2,5)')
    expect(cellEditText(cell('B2'))).toBe('=WENN(A1>5;"hoch";"tief")')
    type('B1', cellEditText(cell('B1')))
    expect(cell('B1').formula).toBe('=SUM(A1,2.5)')
  })

  it('gets a date format from =HEUTE()+30 as from =TODAY()+30', () => {
    type('C1', '=HEUTE()+30')
    expect(cell('C1').format?.numberFormat).toBe('date')
  })

  it('pastes a German formula as a real formula', async () => {
    vi.stubGlobal('navigator', { clipboard: { readText: async () => '=SUMME(B1;2,5)\t=WENN(A1;WAHR;FALSCH)' } })
    await useStore.getState().pasteFromClipboard()
    vi.unstubAllGlobals()
    expect(cell('A1').formula).toBe('=SUM(B1,2.5)')
    expect(cell('B1').formula).toBe('=IF(A1,TRUE,FALSE)')
  })
})