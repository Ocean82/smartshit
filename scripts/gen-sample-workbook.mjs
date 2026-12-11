#!/usr/bin/env node
/**
 * Builds public/sample-audit.xlsx: a small sales sheet with mistakes planted on
 * purpose, each one an existing auditor rule (src/auditor/rules/). The test
 * src/auditor/__tests__/sampleWorkbook.test.ts opens the checked-in file and
 * asserts the auditor flags exactly these cells, so the sample cannot drift.
 *
 * To plant a different set (for a guide's own sample), add a spec to SAMPLES:
 * rows of plain values, `{ f: '=SUM(A1:A3)' }` formulas, or `{ date: 'YYYY-MM-DD' }`
 * real dates (use a plain string for a date stored as text).
 *
 * Run: node scripts/gen-sample-workbook.mjs
 */
import * as XLSX from 'xlsx'
import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')

const f = (formula) => ({ f: formula })
const d = (iso) => ({ date: iso })

const SALES_ROWS = [
  ['Rep', 'Close date', 'Units', 'Plan', 'Unit price', 'Revenue', 'Discount rate', 'Commission paid', null, 'Min units', 'Bonus rate'],
  ['Ana', d('2024-07-02'), 12, 'Pro', 40, f('=C2*E2'), 0.05, 24, null, 0, 0],
  ['Ben', d('2024-07-09'), 18, 'Pro', 40, f('=C3*E3'), 0.05, 36, null, 50, 0.01],
  ['Cleo', d('2024-07-15'), 25, 'Team', 55, f('=C4*E4'), 0.1, 125, null, 100, 0.02],
  // F5: a typed number over a formula (9 x 55 is 495, so it only looks right until an input changes).
  ['Dev', d('2024-07-23'), 9, 'Team', 55, 500, 0.05, 40, null, 200, 0.03],
  // B6: a date stored as text. H6: a number stored as text.
  ['Esi', '7/30/2024', 30, 'Pro', 40, f('=C6*E6'), 0.08, '$240'],
  // G7: 5 where 0.05 was meant.
  ['Finn', d('2024-08-06'), 14, 'Enterprise', 70, f('=C7*E7'), 5, 70],
  ['Gus', d('2024-08-13'), 22, 'Team', 55, f('=C8*E8'), 0.1, 110],
  ['Hana', d('2024-08-20'), 16, 'Enterprise', 70, f('=C9*E9'), 0.05, 50],
  [],
  // C11: the range stops at row 8 and leaves out Hana's 16 units in C9.
  ['Total units', null, f('=SUM(C2:C8)')],
  [],
  // C13: VLOOKUP with no match mode, so it matches approximately.
  ['Bonus rate', null, f('=VLOOKUP(C11,J2:K5,2)')],
]

// Sample for /excel-sum-not-adding-up. B4 is a number stored as text ($450) (SUM skips it) and the
// total in B9 stops at row 6, leaving out Phone in B7. Shown total 1685, true total 2195.
const SUM_ROWS = [
  ['Expense', 'Amount'],
  ['Rent', 1200],
  ['Utilities', 180],
  ['Groceries', '$450'],
  ['Transport', 95],
  ['Insurance', 210],
  ['Phone', 60],
  [],
  ['Total', f('=SUM(B2:B6)')],
]
// Sample for /vlookup-returns-wrong-value. The price list is sorted, but code 1004 is not in it,
// so the approximate VLOOKUP in C3 returns the 1003 price (8) instead of #N/A.
const LOOKUP_ROWS = [
  ['Order code', 'Qty', 'Unit price', 'Line total', null, 'Price list code', 'Item', 'Price'],
  [1001, 10, f('=VLOOKUP(A2,F2:H5,3)'), f('=B2*C2'), null, 1001, 'Notebook', 4.5],
  [1004, 5, f('=VLOOKUP(A3,F2:H5,3)'), f('=B3*C3'), null, 1002, 'Pen', 1.2],
  [1005, 20, f('=VLOOKUP(A4,F2:H5,3)'), f('=B4*C4'), null, 1003, 'Stapler', 8],
  [null, null, null, null, null, 1005, 'Folder', 2.75],
]
const SAMPLES = [
  { file: 'public/sample-audit.xlsx', sheet: 'Q3 Sales', rows: SALES_ROWS, dateFormat: 'm/d/yyyy', widths: [14, 12, 8, 12, 11, 10, 14, 17, 4, 11, 12] },
  { file: 'public/sample-sum-not-adding-up.xlsx', sheet: 'Expenses', rows: SUM_ROWS, dateFormat: 'm/d/yyyy', widths: [14, 10] },
  { file: 'public/sample-vlookup-wrong-value.xlsx', sheet: 'Orders', rows: LOOKUP_ROWS, dateFormat: 'm/d/yyyy', widths: [12, 6, 11, 11, 4, 15, 12, 8] },
]

function toSheet(rows, dateFormat) {
  const ws = {}
  let maxCol = 0
  rows.forEach((row, r) => {
    row.forEach((v, c) => {
      if (v === null || v === undefined) return
      const ref = XLSX.utils.encode_cell({ r, c })
      if (typeof v === 'number') ws[ref] = { t: 'n', v }
      else if (typeof v === 'string') ws[ref] = { t: 's', v }
      else if (v.f) ws[ref] = { t: 'n', f: v.f.slice(1) }
      else if (v.date) ws[ref] = { t: 'n', v: Math.round(Date.parse(`${v.date}T00:00:00Z`) / 86400000) + 25569, z: dateFormat }
      if (c > maxCol) maxCol = c
    })
  })
  ws['!ref'] = XLSX.utils.encode_range({ s: { r: 0, c: 0 }, e: { r: rows.length - 1, c: maxCol } })
  return ws
}

for (const s of SAMPLES) {
  const ws = toSheet(s.rows, s.dateFormat)
  ws['!cols'] = s.widths.map((wch) => ({ wch }))
  const wb = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(wb, ws, s.sheet)
  const out = resolve(root, s.file)
  mkdirSync(dirname(out), { recursive: true })
  writeFileSync(out, XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' }))
  console.log(`wrote ${s.file}`)
}
