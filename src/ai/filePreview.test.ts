import { describe, expect, it } from 'vitest'
import * as XLSX from 'xlsx'
import { buildFilePreview } from './filePreview'

function fakeFile(name: string, buffer: ArrayBuffer): File {
  return { name, arrayBuffer: async () => buffer } as unknown as File
}

function xlsxBuffer(sheet: XLSX.WorkSheet): ArrayBuffer {
  const book = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(book, sheet, 'Sheet1')
  return XLSX.write(book, { type: 'array', bookType: 'xlsx' }) as ArrayBuffer
}

describe('buildFilePreview', () => {
  it('adds post-reconcile formula warnings and leaves the workbook values intact', async () => {
    const buffer = xlsxBuffer({
      '!ref': 'A1:B2',
      A1: { t: 's', v: 'Item' },
      B1: { t: 's', v: 'Date' },
      A2: { t: 's', v: 'Today' },
      B2: { t: 'n', v: 45000, f: 'TODAY()' },
    } as unknown as XLSX.WorkSheet)

    const preview = await buildFilePreview(fakeFile('volatile.xlsx', buffer), () => '')

    const warnings = preview.importWarnings?.join(' ') ?? ''
    expect(warnings).toContain('1 formula kept Excel')
    expect(warnings).toContain('volatile')
    // The preview context reads stored values, so the preview must not freeze live cells.
    expect(preview.workbook.sheets[0].cells.B2?.value).toBe(45000)
  })
})
