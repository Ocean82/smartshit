/**
 * The guide samples against the real formula engine: the numbers the pages quote are the ones
 * the engine computes. Run: npx vitest run --config vitest.integration.config.ts src/auditor/guideSamples.realengine.test.ts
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

async function load(name: string) {
  const bytes = readFileSync(new URL(`../../public/${name}`, import.meta.url))
  const file = { name, arrayBuffer: async () => bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) } as unknown as File
  const { workbook } = await importWorkbookFromFileWithMeta(file)
  const engine = new SpreadsheetEngine()
  engine.loadWorkbook(workbook)
  const sheet = workbook.sheets[0]
  const at = (row: number, col: number) => engine.getComputedValue(sheet.id, row, col)
  return { sheet, at, result: runAudit(sheet, at) }
}

describe('guide samples, real engine', () => {
  it('SUM sample: total shows 1685 where the lines add to 2195', async () => {
    const { at, result } = await load('sample-sum-not-adding-up.xlsx')
    expect(Number(at(8, 1))).toBe(1685)
    expect(1200 + 180 + 450 + 95 + 210 + 60).toBe(2195)
    expect(result.findings.map((f) => f.ruleId).sort()).toEqual(['numbers-as-text', 'range-gaps'])
  })

  it('VLOOKUP sample: code 1004 silently gets the 1003 price, so the line total is 40', async () => {
    const { at, result } = await load('sample-vlookup-wrong-value.xlsx')
    expect([1, 2, 3].map((r) => Number(at(r, 2)))).toEqual([4.5, 8, 2.75])
    expect([1, 2, 3].map((r) => Number(at(r, 3)))).toEqual([45, 40, 55])
    expect(result.findings.map((f) => f.ruleId)).toEqual(['approximate-lookup', 'approximate-lookup', 'approximate-lookup'])
  })
})