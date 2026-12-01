import { beforeEach, describe, expect, it } from 'vitest'
import { useStore } from '@/store/useStore'
import { createEmptyWorkbook } from '@/engine/spreadsheet'
import { buildMergeIndex } from './merge'
import { pointRefText, tryPointArrow } from './formulaPoint'

describe('pointRefText', () => {
  const cell = (row: number, col: number) => ({ kind: 'cell' as const, row, col })

  it('builds cells, ranges, column and row bands', () => {
    expect(pointRefText(cell(0, 0), cell(0, 0))).toBe('A1')
    expect(pointRefText(cell(2, 2), cell(0, 0))).toBe('A1:C3')
    expect(pointRefText({ kind: 'col', col: 3 }, { kind: 'col', col: 1 })).toBe('B:D')
    expect(pointRefText({ kind: 'row', row: 2 }, { kind: 'row', row: 2 })).toBe('3:3')
  })

  it('keeps the anchor kind when a drag leaves the headers', () => {
    expect(pointRefText({ kind: 'col', col: 1 }, cell(40, 3))).toBe('B:D')
    expect(pointRefText({ kind: 'row', row: 0 }, cell(4, 9))).toBe('1:5')
  })

  it('points a merged cell at its top-left and widens ranges that cut merges', () => {
    const merges = buildMergeIndex(['B2:C3'])
    expect(pointRefText(cell(2, 2), cell(2, 2), merges)).toBe('B2')
    expect(pointRefText(cell(0, 0), cell(1, 1), merges)).toBe('A1:C3')
    expect(pointRefText(cell(0, 0), cell(0, 1), merges)).toBe('A1:B1') // not touching the merge
  })
})

/** Minimal stand-in for the editor <input>: the session only reads/writes the caret. */
function fakeField() {
  return {
    selectionStart: 0,
    selectionEnd: 0,
    setSelectionRange(a: number, b: number) { this.selectionStart = a; this.selectionEnd = b },
  }
}

describe('tryPointArrow', () => {
  const bounds = { rows: 100, cols: 26 }
  let field: ReturnType<typeof fakeField>
  const arrow = (key: string, shift = false) => tryPointArrow(key, shift, field as unknown as HTMLInputElement, bounds)
  const value = () => useStore.getState().editValue
  const type = (text: string) => {
    useStore.getState().setEditValue(text)
    field.setSelectionRange(text.length, text.length)
  }

  beforeEach(() => {
    const wb = createEmptyWorkbook('Point')
    useStore.setState({ workbook: wb, activeSheetId: wb.sheets[0].id, editingCell: 'C3', editValue: '' })
    field = fakeField()
  })

  it('first arrow points next to the edited cell, later arrows move it', () => {
    type('=SUM(')
    expect(arrow('ArrowUp')).toBe(true)
    expect(value()).toBe('=SUM(C2')
    expect(arrow('ArrowLeft')).toBe(true)
    expect(value()).toBe('=SUM(B2')
  })

  it('Shift+arrow extends from the anchor', () => {
    type('=')
    arrow('ArrowDown')
    arrow('ArrowDown', true)
    arrow('ArrowRight', true)
    expect(value()).toBe('=C4:D5')
  })

  it('leaves arrows to the caret when no reference fits', () => {
    type('=A1')
    expect(arrow('ArrowLeft')).toBe(false)
    expect(value()).toBe('=A1')
  })

  it('starts a fresh reference once the user types after a pointed one', () => {
    type('=')
    arrow('ArrowUp') // =C2
    type(value() + '+')
    arrow('ArrowUp')
    expect(value()).toBe('=C2+C2')
  })

  it('does not re-point text that was edited in place', () => {
    type('=')
    arrow('ArrowUp') // =C2, live session over "C2"
    type('=X9') // same length and caret, different text
    expect(arrow('ArrowUp')).toBe(false)
    expect(value()).toBe('=X9')
  })

  it('clamps at the sheet edge', () => {
    useStore.setState({ editingCell: 'A1' })
    type('=')
    arrow('ArrowUp')
    expect(value()).toBe('=A1')
    arrow('ArrowLeft')
    expect(value()).toBe('=A1')
  })
})
