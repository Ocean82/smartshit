/**
 * The sample workbook against the real formula engine: same findings, and the health score
 * quoted on the landing pages ("N / 100" example) is the one the auditor really gives.
 * Run: npx vitest run --config vitest.integration.config.ts src/auditor/sampleWorkbook.realengine.test.ts
 */
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { initializeWasm } from '@ocean8219/formualizer'
import { SpreadsheetEngine } from '@/engine/spreadsheet'
import { importWorkbookFromFileWithMeta } from '@/io/xlsx'
import { runAudit } from './index'

beforeAll(async () => {
  await initializeWasm()
})

const bytes = readFileSync(new URL('../../public/sample-audit.xlsx', import.meta.url))
const file = { name: 'sample-audit.xlsx', arrayBuffer: async () => bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) } as unknown as File

describe('sample audit workbook, real engine', () => {
  it('flags the six planted mistakes and scores 60 / 100', async () => {
    const { workbook } = await importWorkbookFromFileWithMeta(file)
    const engine = new SpreadsheetEngine()
    engine.loadWorkbook(workbook)
    const sheet = workbook.sheets[0]
    const result = runAudit(sheet, (row, col) => engine.getComputedValue(sheet.id, row, col))
    expect(result.findings.map((f) => f.ruleId).sort()).toEqual([
      'approximate-lookup', 'dates-as-text', 'numbers-as-text', 'overwritten-formula', 'percent-decimal-mix', 'range-gaps',
    ])
    expect(result.score).toBe(60)
  })
})
