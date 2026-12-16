/**
 * Import-time reconcile: decide, once, which imported formulas can run live.
 * A formula goes live when the engine reproduces Excel's saved value. Otherwise it keeps the saved
 * value (and its formula text), which `SpreadsheetEngine.loadSheet` loads as a static value.
 * Live formulas get `value: null`, exactly like in-app formulas, so they stay live on every reload.
 */
import type { CellData, SheetData, WorkbookData } from '@/types'
import { cellToRef } from '@/lib/cellRef'
import { dateToSerial } from '@/lib/dateSerial'
import { externalWorkbookRefs } from '@/lib/formulaRefs'

export type KeptReason = 'external' | 'volatile' | 'error' | 'unsupported' | 'mismatch'

/** A formula kept because the engine does not implement a function it calls. */
export interface ImportUnsupportedCell {
  sheetName: string
  cellId: string
  /** Function names called by the formula, in first-seen order. */
  functions: string[]
}

export interface ImportReconcileReport {
  /** Formulas that run live (matched Excel, or had no saved value to compare). */
  live: number
  kept: Record<KeptReason, number>
  /** Linked workbook file names (or `workbook N`), unique, in first-seen order. */
  externalFiles: string[]
  /** Cells kept as `unsupported`, with the functions that could not run. */
  unsupportedCells: ImportUnsupportedCell[]
  /** Set when the file has more than the cap of formulas: all of them kept Excel's value, unchecked. */
  tooLarge?: number
}

/**
 * Most non-AI formulas reconciled at import. The engine's full recalculation grows superlinearly
 * (90k formulas ~2.5 s, 180k ~18-40 s), so above this every formula keeps Excel's saved value as
 * before this feature, and load time stays as it was. Owner decision, see perf.md.
 */
export const RECONCILE_FORMULA_CAP = 50_000

export interface ImportReconcileResult {
  workbook: WorkbookData
  report: ImportReconcileReport
}

/** The slice of SpreadsheetEngine the reconcile needs. */
export interface ReconcileEngine {
  loadWorkbook(workbook: WorkbookData): void
  evaluateCells(cells: ReadonlyArray<{ sheetId: string; row: number; col: number }>): unknown[]
  setCellValue(sheetId: string, row: number, col: number, value: string | number | boolean | null): void
  isAIFormula(formula: string): boolean
}

const VOLATILE_RE = /\b(?:NOW|TODAY|RAND|RANDBETWEEN|RANDARRAY|OFFSET|INDIRECT)\s*\(/i
/** Error text Excel itself saves as a value. */
const ERROR_TEXT_RE = /^#(?:DIV\/0!|N\/A|NAME\?|NULL!|NUM!|REF!|VALUE!|SPILL!|CALC!|GETTING_DATA)$/
/** Error text the engine can return; `#N/IMPL!` means it has no implementation for the function. */
const ENGINE_ERROR_RE = /^#(?:DIV\/0!|N\/A|NAME\?|NULL!|NUM!|REF!|VALUE!|SPILL!|CALC!|GETTING_DATA|N\/IMPL!)$/
/** Engine errors that mean "this function is not implemented", not "the result is different". */
const UNSUPPORTED_ERRORS = new Set(['#NAME?', '#N/IMPL!'])
const MAX_PASSES = 3
const REJUDGE_LIMIT = 500

/**
 * Number tolerance: |a-b| <= 1e-12 + 1e-10 * max(|a|,|b|). Doubles carry about 1e-15 relative noise
 * (a 5,000-term SUM adds ~5e-13), so 1e-10 clears legitimate noise by four orders of magnitude yet
 * still rejects a one-cent error on totals up to ~1e8. A false mismatch only keeps Excel's value
 * (safe); a false match would make a wrong number live (unsafe), so the tolerance stays tight.
 */
function numbersMatch(a: number, b: number): boolean {
  return Math.abs(a - b) <= 1e-12 + 1e-10 * Math.max(Math.abs(a), Math.abs(b))
}

/** True when the engine result `live` reproduces Excel's saved value `saved`. */
export function valuesMatch(saved: string | number | boolean | null | undefined, live: unknown): boolean {
  if (saved === null || saved === undefined || saved === '') return live === null || live === undefined || live === ''
  if (typeof saved === 'boolean') return typeof live === 'boolean' && live === saved
  if (typeof saved === 'number') {
    const n = live instanceof Date ? dateToSerial(live) : live
    return typeof n === 'number' && Number.isFinite(n) && numbersMatch(saved, n)
  }
  return typeof live === 'string' && live === saved
}

/** Error text of an engine result (`#NAME?`), or null when the result is not an error. */
function engineError(live: unknown): string | null {
  if (typeof live === 'string') return ENGINE_ERROR_RE.test(live) ? live : null
  if (typeof live === 'object' && live !== null && !(live instanceof Date)) {
    const v = (live as { value?: unknown }).value
    return typeof v === 'string' && v.startsWith('#') ? v : '#ERROR!'
  }
  return null
}

function stripStrings(formula: string): string {
  return formula.replace(/"(?:[^"]|"")*"/g, '""')
}

/** Function names called by `formula`, in first-seen order (strings are ignored). */
function formulaFunctionNames(formula: string): string[] {
  const names: string[] = []
  const code = stripStrings(formula)
  const re = /([A-Za-z_][A-Za-z0-9_.]*)\s*\(/g
  for (let match = re.exec(code); match; match = re.exec(code)) {
    if (!names.includes(match[1])) names.push(match[1])
  }
  return names
}

interface Candidate {
  sheetId: string
  sheetName: string
  cellId: string
  row: number
  col: number
  original: CellData
  kept: KeptReason | null
}

export function reconcileImportedFormulas(
  engine: ReconcileEngine,
  workbook: WorkbookData,
  cap: number = RECONCILE_FORMULA_CAP,
): ImportReconcileResult {
  const report: ImportReconcileReport = {
    live: 0,
    kept: { external: 0, volatile: 0, error: 0, unsupported: 0, mismatch: 0 },
    externalFiles: [],
    unsupportedCells: [],
  }
  let total = 0
  for (const sheet of workbook.sheets) {
    for (const cell of Object.values(sheet.cells)) if (cell.formula && !engine.isAIFormula(cell.formula)) total++
  }
  if (total > cap) return { workbook, report: { ...report, tooLarge: total } }
  const files = new Set<string>()
  const candidates: Candidate[] = []
  const probeSheets: SheetData[] = []

  for (const sheet of workbook.sheets) {
    let cells: SheetData['cells'] | null = null
    for (const [cellId, cell] of Object.entries(sheet.cells)) {
      const formula = cell.formula
      if (!formula || engine.isAIFormula(formula)) continue
      const ext = externalWorkbookRefs(formula)
      if (ext.length) {
        report.kept.external++
        for (const e of ext) files.add(/^\d+$/.test(e) ? `workbook ${e}` : e)
        continue
      }
      const saved = cell.value
      // A formula with no saved value runs live in loadSheet, volatile or not.
      if (saved === null || saved === undefined) { report.live++; continue }
      if (VOLATILE_RE.test(stripStrings(formula))) { report.kept.volatile++; continue }
      if (typeof saved === 'string' && ERROR_TEXT_RE.test(saved)) { report.kept.error++; continue }
      const ref = cellToRef(cellId)
      candidates.push({ sheetId: sheet.id, sheetName: sheet.name, cellId, row: ref.row, col: ref.col, original: cell, kept: null })
      cells ??= { ...sheet.cells }
      cells[cellId] = { ...cell, value: null }
    }
    probeSheets.push(cells ? { ...sheet, cells } : sheet)
  }

  if (candidates.length) {
    // Probe copy: every candidate is a null-valued formula, which loadSheet sets live.
    engine.loadWorkbook({ ...workbook, sheets: probeSheets })
    const keep = (c: Candidate, reason: KeptReason) => {
      c.kept = reason
      // Give dependents Excel's value so they are judged on their own formula. A saved string that
      // starts with "=" would be read as a formula by setCellValue, so it is left out (rare).
      const v = c.original.value
      if (!(typeof v === 'string' && v.startsWith('='))) engine.setCellValue(c.sheetId, c.row, c.col, v ?? null)
    }
    // ponytail: ceiling of 3 passes; a longer chain of wrong upstream cells is judged on the last pass.
    for (let pass = 0; pass < MAX_PASSES; pass++) {
      const pending = candidates.filter((c) => !c.kept)
      const results = engine.evaluateCells(pending)
      const failed: Candidate[] = []
      for (let i = 0; i < pending.length; i++) {
        const c = pending[i]
        const live = results[i]
        if (valuesMatch(c.original.value, live)) continue
        const error = engineError(live)
        if (error && UNSUPPORTED_ERRORS.has(error)) {
          keep(c, 'unsupported')
          report.unsupportedCells.push({
            sheetName: c.sheetName,
            cellId: c.cellId,
            functions: formulaFunctionNames(c.original.formula!),
          })
        } else {
          keep(c, 'mismatch')
        }
        failed.push(c)
      }
      if (!failed.length) break
      // A cell may have failed only because an upstream cell was wrong. With every failed cell now
      // frozen at Excel's value, put each one's formula back and judge it on its own.
      // ponytail: one evaluation per failed cell, so this is skipped above REJUDGE_LIMIT failures
      // (they all stay kept); batching by dependency level would lift the ceiling.
      if (failed.length > REJUDGE_LIMIT) continue
      for (const c of failed) {
        if (c.kept !== 'mismatch') continue
        engine.setCellValue(c.sheetId, c.row, c.col, c.original.formula!)
        if (valuesMatch(c.original.value, engine.evaluateCells([c])[0])) c.kept = null
        else keep(c, 'mismatch')
      }
    }
  }

  for (const c of candidates) {
    if (c.kept) report.kept[c.kept]++
    else report.live++
  }
  report.externalFiles = [...files]

  // Final copy: matched candidates stay value:null (set in the probe sheets); kept ones get their cell back.
  const sheets = probeSheets.map((sheet) => {
    const mine = candidates.filter((c) => c.sheetId === sheet.id && c.kept)
    if (!mine.length) return sheet
    const cells = { ...sheet.cells }
    for (const c of mine) cells[c.cellId] = c.original
    return { ...sheet, cells }
  })
  return { workbook: { ...workbook, sheets }, report }
}

const plural = (n: number, one: string, many: string) => (n === 1 ? one : many)

/** Import notes for `meta.warnings`: live/kept summary and external-workbook note. */
export function describeImportReport(report: ImportReconcileReport): string[] {
  if (report.tooLarge) {
    return [`${report.tooLarge} ${plural(report.tooLarge, 'formula', 'formulas')} kept Excel's saved values because the file is large; edit a cell to make it live.`]
  }
  const notes: string[] = []
  const { kept } = report
  const keptCount = kept.unsupported + kept.mismatch + kept.volatile + kept.error
  if (report.live > 0 || keptCount > 0) {
    const parts: string[] = []
    if (report.live > 0) {
      parts.push(
        `${report.live} ${plural(report.live, 'formula is', 'formulas are')} live and recalculate${report.live === 1 ? 's' : ''} when you change an input.`,
      )
    }
    if (keptCount > 0) {
      const reasons = [
        [kept.unsupported, 'unsupported function'],
        [kept.mismatch, 'different result'],
        [kept.volatile, 'volatile'],
        [kept.error, 'error'],
      ]
        .filter(([n]) => (n as number) > 0)
        .map(([n, label]) => `${n} ${label}`)
        .join(', ')
      parts.push(
        `${keptCount} ${plural(keptCount, 'formula', 'formulas')} kept Excel's saved value (${reasons}); ${plural(keptCount, 'it', 'they')} will not recalculate until you edit ${plural(keptCount, 'it', 'them')}. Open the Auditor to see which cells.`,
      )
    }
    notes.push(parts.join(' '))
  }
  if (report.unsupportedCells.length > 0) {
    const shown = report.unsupportedCells.slice(0, 3).map((c) => {
      const functions = c.functions.length ? ` (${c.functions.join(', ')})` : ''
      return `${c.sheetName}!${c.cellId}${functions}`
    })
    const more = report.unsupportedCells.length - shown.length
    notes.push(`Unsupported: ${shown.join(', ')}${more > 0 ? ` and ${more} more` : ''}.`)
  }
  if (kept.external > 0) {
    const shown = report.externalFiles.slice(0, 3)
    const more = report.externalFiles.length - shown.length
    const list = shown.join(', ') + (more > 0 ? ` and ${more} more` : '')
    notes.push(
      `${kept.external} ${plural(kept.external, 'formula links', 'formulas link')} to other workbooks (${list}). smartsh!t cannot read those files, so ${plural(kept.external, 'it keeps', 'they keep')} Excel's last saved value.`,
    )
  }
  return notes
}
