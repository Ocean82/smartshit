import { describe, expect, it } from 'vitest'
import type { ExecutionContext } from '@/agent/executor'
import { applyTemplate } from './apply'
import type { TemplateSpec } from './types'

function makeRecorder() {
  const widths: Array<[number, number]> = []
  const freezes: Array<[number, number]> = []
  const ctx = {
    bulkSetCells: () => {},
    setCellFormat: () => {},
    setColumnWidth: (col: number, width: number) => widths.push([col, width]),
    setFreeze: (rows: number, cols: number) => freezes.push([rows, cols]),
  } as unknown as ExecutionContext
  return { ctx, widths, freezes }
}

const spec: TemplateSpec = {
  tool: 'create_test',
  label: 'test template',
  cells: { A1: { value: 'Title' } },
  formats: [],
  columnWidths: { A: 30, B: 15 },
  frozenRows: 3,
}

describe('applyTemplate layout fields', () => {
  it('converts character-unit columnWidths to pixels (wch * 7.5 + 5) and freezes rows', () => {
    const { ctx, widths, freezes } = makeRecorder()
    applyTemplate(spec, ctx)
    expect(widths).toEqual([
      [0, 230],
      [1, 117.5],
    ])
    expect(freezes).toEqual([[3, 0]])
  })

  it('calls neither setter when the spec omits the layout fields', () => {
    const { ctx, widths, freezes } = makeRecorder()
    const { columnWidths: _w, frozenRows: _f, ...bare } = spec
    applyTemplate(bare, ctx)
    expect(widths).toEqual([])
    expect(freezes).toEqual([])
  })
})
