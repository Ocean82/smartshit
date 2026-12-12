/**
 * Import load-time measurement against the real engine. Skipped unless PERF_IMPORT=1, so CI and
 * `npm run test:realengine` are unaffected.
 * Run: $env:PERF_IMPORT='1'; npm run test:realengine -- importLoadTime
 */
import { beforeAll, describe, expect, it } from 'vitest'
import { appendFileSync } from 'node:fs'
import * as XLSX from 'xlsx'
import { initializeWasm } from '@ocean8219/formualizer'
import { SpreadsheetEngine } from '@/engine/spreadsheet'
import { importWorkbookFromFileWithMeta } from '@/io/xlsx'
import { RECONCILE_FORMULA_CAP } from '@/engine/importReconcile'

const enabled = process.env.PERF_IMPORT === '1'
const RUNS = 3

beforeAll(async () => {
  await initializeWasm()
})

/** Columns 0..inputCols-1 are numeric inputs; the rest are formulas of mixed kinds with consistent cached values. */
function buildBuffer(rows: number, cols: number, inputCols: number): { buffer: Uint8Array; formulas: number; cells: number } {
  const ws: XLSX.WorkSheet = {}
  const col = (c: number) => XLSX.utils.encode_col(c)
  const input = (r: number, c: number) => ((r * 7 + c * 3) % 50) + 1
  const colSums: number[] = Array(cols).fill(0)
  const dataRows = rows - 1 // last row holds the totals
  let formulas = 0
  let cells = 0
  for (let r = 0; r < dataRows; r++) {
    const n = r + 1
    const vals: number[] = []
    for (let c = 0; c < inputCols; c++) {
      vals.push(input(r, c))
      ws[`${col(c)}${n}`] = { t: 'n', v: vals[c] }
      cells++
    }
    const first = vals.reduce((s, v) => s + v, 0)
    const row: (number | string)[] = vals.slice()
    for (let c = inputCols; c < cols; c++) {
      let f: string
      let v: number | string
      switch ((c - inputCols) % 6) {
        case 0: f = `SUM(A${n}:${col(inputCols - 1)}${n})`; v = first; break
        case 1: f = `A${n}*B${n}+1`; v = vals[0] * vals[1] + 1; break
        case 2: f = `IF(A${n}>10,"hi","lo")`; v = vals[0] > 10 ? 'hi' : 'lo'; break
        case 3: f = `${col(inputCols)}${n}*2`; v = (row[inputCols] as number) * 2; break
        case 4: f = `C${n}-D${n}`; v = vals[2] - vals[3]; break
        default: f = `MAX(A${n}:E${n})`; v = Math.max(...vals.slice(0, 5)); break
      }
      row.push(v)
      ws[`${col(c)}${n}`] = typeof v === 'number' ? { t: 'n', v, f } : { t: 's', v, f }
      formulas++
      cells++
    }
    row.forEach((v, c) => { if (typeof v === 'number') colSums[c] += v })
  }
  for (let c = 0; c < cols; c++) {
    const f = `SUM(${col(c)}1:${col(c)}${dataRows})`
    ws[`${col(c)}${rows}`] = { t: 'n', v: colSums[c], f }
    formulas++
    cells++
  }
  ws['!ref'] = `A1:${col(cols - 1)}${rows}`
  const book = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(book, ws, 'Sheet1')
  return { buffer: XLSX.write(book, { type: 'buffer', bookType: 'xlsx' }) as Uint8Array, formulas, cells }
}

const median = (xs: number[]) => [...xs].sort((a, b) => a - b)[Math.floor(xs.length / 2)]
const ms = (n: number) => Math.round(n)

describe.skipIf(!enabled)('import load time (AFTER: parse, reconcile, loadWorkbook)', () => {
  for (const [label, rows, cols, inputCols] of [['500x20', 500, 20, 5], ['5000x200', 5000, 200, 20]] as const) {
    it(`${label}: parse, reconcileImportedFormulas and loadWorkbook`, async () => {
      const { buffer, formulas, cells } = buildBuffer(rows, cols, inputCols)
      const parse: number[] = []
      const reconcile: number[] = []
      const load: number[] = []
      let live = 0
      let tooLarge: number | undefined
      for (let i = 0; i < RUNS; i++) {
        const file = new File([buffer as BlobPart], `${label}.xlsx`)
        const t0 = performance.now()
        const { workbook } = await importWorkbookFromFileWithMeta(file)
        const t1 = performance.now()
        const engine = new SpreadsheetEngine()
        const t2 = performance.now()
        const result = engine.reconcileImportedFormulas(workbook)
        const t3 = performance.now()
        engine.loadWorkbook(result.workbook)
        const t4 = performance.now()
        parse.push(t1 - t0)
        reconcile.push(t3 - t2)
        load.push(t4 - t3)
        live = result.report.live
        tooLarge = result.report.tooLarge
      }
      const total = parse.map((p, i) => p + reconcile[i] + load[i])
      const line = (name: string, xs: number[]) => `  ${name.padEnd(9)} min=${ms(Math.min(...xs))} median=${ms(median(xs))} runs=${xs.map(ms)}\n`
      const report =
        `[perf AFTER] ${label} formulas=${formulas} live=${live} tooLarge=${tooLarge ?? 0} cells=${cells} bytes=${buffer.length}\n` +
        line('parse', parse) + line('reconcile', reconcile) + line('load', load) +
        `  total     min=${ms(Math.min(...total))} median=${ms(median(total))}\n`
      console.info(report)
      if (process.env.PERF_OUT) appendFileSync(process.env.PERF_OUT, report)
      if (formulas > RECONCILE_FORMULA_CAP) expect(tooLarge).toBe(formulas)
      else expect(live).toBe(formulas)
    }, 1_800_000)
  }
})