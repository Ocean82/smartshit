/**
 * The "try a sample file" workbook (public/sample-audit.xlsx, built by
 * scripts/gen-sample-workbook.mjs) must produce exactly the mistakes planted in it,
 * through the same import path a visitor's own file takes.
 */
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { importWorkbookFromFileWithMeta } from '@/io/xlsx'
import { refToCell } from '../utils'
import { runAudit } from '../index'

const bytes = readFileSync(new URL('../../../public/sample-audit.xlsx', import.meta.url))
const file = { name: 'sample-audit.xlsx', arrayBuffer: async () => bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) } as unknown as File

describe('sample audit workbook', () => {
  it('is flagged for each planted mistake, and for nothing else', async () => {
    const { workbook } = await importWorkbookFromFileWithMeta(file)
    const sheet = workbook.sheets[0]
    // No engine in this tier: the planted cells do not depend on computed values.
    const result = runAudit(sheet, (row, col) => {
      const c = sheet.cells[refToCell(row, col)]
      return c?.value == null ? '' : String(c.value)
    })
    const flagged = result.findings.map((f) => `${f.ruleId}:${f.cells.map((c) => c.cellId).join(',')}`).sort()
    expect(flagged).toEqual([
      'approximate-lookup:C13',
      'dates-as-text:B6',
      'numbers-as-text:H6',
      'overwritten-formula:F5',
      'percent-decimal-mix:G7',
      'range-gaps:C11,C9',
    ])
  })
})
