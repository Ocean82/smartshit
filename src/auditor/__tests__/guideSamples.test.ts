/**
 * The downloadable samples behind two landing guides (public/sample-sum-not-adding-up.xlsx and
 * public/sample-vlookup-wrong-value.xlsx, built by scripts/gen-sample-workbook.mjs) must exist,
 * open through the normal import path, produce the findings the guide pages describe, and be
 * linked from those pages. Computed values (1,685 and 8) are asserted in guideSamples.realengine.test.ts.
 */
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { importWorkbookFromFileWithMeta } from '@/io/xlsx'
import { refToCell } from '../utils'
import { runAudit } from '../index'

const GUIDES = [
  {
    file: 'sample-sum-not-adding-up.xlsx',
    page: 'excel-sum-not-adding-up',
    findings: ['numbers-as-text:B4', 'range-gaps:B9,B7'],
  },
  {
    file: 'sample-vlookup-wrong-value.xlsx',
    page: 'vlookup-returns-wrong-value',
    findings: ['approximate-lookup:C2', 'approximate-lookup:C3', 'approximate-lookup:C4'],
  },
]

describe.each(GUIDES)('guide sample $file', ({ file, page, findings }) => {
  const bytes = readFileSync(new URL(`../../../public/${file}`, import.meta.url))
  const upload = { name: file, arrayBuffer: async () => bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) } as unknown as File

  it('opens and is flagged for exactly the mistakes the page describes', async () => {
    const { workbook } = await importWorkbookFromFileWithMeta(upload)
    const sheet = workbook.sheets[0]
    const result = runAudit(sheet, (row, col) => {
      const c = sheet.cells[refToCell(row, col)]
      return c?.value == null ? '' : String(c.value)
    })
    const flagged = result.findings.map((f) => `${f.ruleId}:${f.cells.map((c) => c.cellId).join(',')}`).sort()
    expect(flagged).toEqual([...findings].sort())
  })

  it('is linked from its guide page (html and md) at a path the app serves', () => {
    const href = `/app/${file}`
    expect(readFileSync(new URL(`../../../landing/${page}.html`, import.meta.url), 'utf8')).toContain(`href="${href}"`)
    expect(readFileSync(new URL(`../../../landing/${page}.md`, import.meta.url), 'utf8')).toContain(`https://smartsht.com${href}`)
  })
})