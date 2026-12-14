import { describe, expect, it } from 'vitest'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { ReadOnlyGrid } from './ReadOnlyGrid'
import type { SheetData } from '@/types'

function sheet(cells: SheetData['cells'], extra: Partial<SheetData> = {}): SheetData {
  return {
    id: 's1', name: 'S', cells, columnWidths: {}, rowHeights: {}, charts: [], ...extra,
  } as SheetData
}

describe('ReadOnlyGrid', () => {
  it('caps rendering for a far-corner cell instead of building the full bounding rectangle', () => {
    const html = renderToStaticMarkup(createElement(ReadOnlyGrid, {
      sheet: sheet({ A1: { value: 'top' }, A20000: { value: 'far' } }),
    }))
    const rowCount = (html.match(/<tr/g) ?? []).length
    expect(rowCount).toBeLessThan(600)
    expect(html).toContain('Showing first 500 of 20000 rows')
    expect(html).toContain('top')
  })

  it('skips hidden rows and columns like the main grid', () => {
    const html = renderToStaticMarkup(createElement(ReadOnlyGrid, {
      sheet: sheet(
        {
          A1: { value: 'a1' }, B1: { value: 'b1' },
          A2: { value: 'HIDDENROW' }, B2: { value: 'b2' },
          A3: { value: 'a3' }, B3: { value: 'HIDDENCOL' },
        },
        { hiddenRows: { 1: true }, hiddenCols: { 1: true } },
      ),
    }))
    expect(html).not.toContain('HIDDENROW')
    expect(html).not.toContain('HIDDENCOL')
    expect(html).toContain('a3')
    // Row headers keep actual sheet row numbers (3, not renumbered 2).
    expect(html).toContain('>3</td>')
  })
})
