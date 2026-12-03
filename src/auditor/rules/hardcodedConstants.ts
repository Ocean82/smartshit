/**
 * Rule: Hardcoded Constants
 * Detects "magic numbers" embedded directly in formulas that should
 * probably be input cells. Structural constants (0 to 10, 12, 24, 52, 60,
 * 100, 365, 1000 and similar) are excluded. Rates such as a tax or markup
 * (0.08, 1.2) are deliberately NOT excluded: a wrong rate is a common error.
 */

import type { AuditRule, AuditFinding, AuditContext, CellInfo, FixWrite } from '../types'
import { findingId, refToCell, findNumericLiterals, copyPattern, enclosingFunction, type NumericLiteral } from '../utils'

/** Numbers that are commonly used as formula constants and aren't suspicious. */
const ACCEPTABLE_CONSTANTS = new Set([
  '0', '1', '2', '3', '4', '5', '6', '7', '8', '9', '10',
  '12', '24', '30', '31', '52', '60', '100', '365', '366',
  '1000', '0.5', '0.01', '0.1',
  // Common denominators and statistical
  '7', '14', '26', '90', '180', '360',
])

/**
 * Functions whose arguments are dates, times or offsets by nature: `DATE(2024,1,15)` and
 * `EDATE(A1,18)` are not magic numbers, and moving the year into its own cell would only
 * make the formula harder to read.
 */
const LITERAL_ARGUMENT_FUNCTIONS = new Set(['DATE', 'TIME', 'EDATE', 'EOMONTH', 'WORKDAY', 'WORKDAY.INTL'])

/** Whether the literal is a whole argument of one of those functions (`DATE(2024,...)`, not `DATE(A1*1.08,...)`). */
function isDateArgument(formula: string, literal: NumericLiteral): boolean {
  const before = formula.slice(0, literal.start).trimEnd().slice(-1)
  const after = formula.slice(literal.start + literal.text.length).trimStart()[0]
  if ((before !== '(' && before !== ',') || (after !== ',' && after !== ')')) return false
  return LITERAL_ARGUMENT_FUNCTIONS.has(enclosingFunction(formula, literal.start) ?? '')
}

/** `.50`, `1.0` and `1E1` compare equal to their canonical form. */
const canonical = (text: string) => String(Number(text))

/** `D1` as `$D$1`, so every filled cell keeps pointing at the one input. */
const absoluteRef = (ref: string) => ref.replace(/^([A-Z]+)(\d+)$/, '$$$1$$$2')

/** First empty cell in the row, scanning right from the formula's column. */
function findFirstEmptyCellRight(ctx: AuditContext, row: number, col: number): string | null {
  for (let c = col + 1; c <= col + 50; c++) {
    if (!ctx.getCellAt(row, c)) return refToCell(row, c)
  }
  return null
}

/**
 * Where a filled range's shared input goes: the top row of the first column right of the range
 * that is empty on every row the range covers, so the input never lands on top of a data column.
 */
function findInputCellBeside(ctx: AuditContext, cells: CellInfo[]): string | null {
  const top = Math.min(...cells.map((c) => c.row))
  const bottom = Math.max(...cells.map((c) => c.row))
  const right = Math.max(...cells.map((c) => c.col))
  for (let c = right + 1; c <= right + 50; c++) {
    let clear = true
    for (let r = top; r <= bottom && clear; r++) clear = !ctx.getCellAt(r, c)
    if (clear) return refToCell(top, c)
  }
  return null
}

interface Hit { cell: CellInfo; first: NumericLiteral; all: string[] }

/**
 * Split cells holding the same copied formula into touching runs (filled down, across, or both).
 * Separate tables that happen to share a formula stay separate findings with separate inputs.
 * ponytail: 4-neighbour adjacency, so a range interrupted by a different row (a subtotal) splits
 * in two; tolerating such gaps is the upgrade path if that proves noisy.
 */
function touchingRuns(hits: Hit[]): Hit[][] {
  const at = new Map(hits.map((h) => [`${h.cell.row},${h.cell.col}`, h]))
  const seen = new Set<Hit>()
  const runs: Hit[][] = []
  for (const start of hits) {
    if (seen.has(start)) continue
    const run: Hit[] = []
    const stack = [start]
    seen.add(start)
    while (stack.length) {
      const h = stack.pop()!
      run.push(h)
      for (const [dr, dc] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const next = at.get(`${h.cell.row + dr},${h.cell.col + dc}`)
        if (next && !seen.has(next)) { seen.add(next); stack.push(next) }
      }
    }
    runs.push(run.sort((a, b) => a.cell.row - b.cell.row || a.cell.col - b.cell.col))
  }
  return runs
}

export const hardcodedConstantsRule: AuditRule = {
  id: 'hardcoded-constants',
  name: 'Hardcoded Constants',
  description: 'Detects magic numbers embedded in formulas',
  defaultSeverity: 'medium',
  run(ctx: AuditContext): AuditFinding[] {
    // A formula filled down or across is one formula (same R1C1 pattern, touching cells): it gets
    // one finding and one shared input cell, the way audit tools count copied formulas once.
    const byPattern = new Map<string, Hit[]>()
    for (const cell of ctx.formulaCells) {
      if (!cell.formula) continue
      const suspicious = findNumericLiterals(cell.formula).filter((n) => !ACCEPTABLE_CONSTANTS.has(canonical(n.text)) && !isDateArgument(cell.formula!, n))
      if (suspicious.length === 0) continue
      const key = copyPattern(cell.formula, cell.row, cell.col)
      const hit = { cell, first: suspicious[0], all: [...new Set(suspicious.map((n) => n.text))] }
      const same = byPattern.get(key)
      if (same) same.push(hit)
      else byPattern.set(key, [hit])
    }
    const findings: AuditFinding[] = []
    for (const members of [...byPattern.values()].flatMap(touchingRuns)) {
      const { cell, first, all } = members[0]
      const shared = members.length > 1
      const target = shared ? findInputCellBeside(ctx, members.map((m) => m.cell)) : findFirstEmptyCellRight(ctx, cell.row, cell.col)
      // The fix moves the first suspicious constant; the message lists them all. Positional
      // rewrite: only that literal changes, never a reference or quoted text.
      const reference = shared && target ? absoluteRef(target) : target
      const fixActions: FixWrite[] | undefined = reference && target
        ? [
            { cellId: target, value: Number(first.text) },
            ...members.map((m) => ({
              cellId: m.cell.cellId,
              formula: `=${m.cell.formula!.slice(0, m.first.start)}${reference}${m.cell.formula!.slice(m.first.start + m.first.text.length)}`,
            })),
          ]
        : undefined
      const where = shared ? `${members.length} cells (${members.slice(0, 3).map((m) => m.cell.cellId).join(', ')}${members.length > 3 ? ', …' : ''})` : cell.cellId
      findings.push({
        id: findingId(),
        ruleId: 'hardcoded-constants',
        severity: 'medium',
        title: shared ? `Magic number ${first.text} in ${members.length} cells` : `Magic number ${first.text} in ${cell.cellId}`,
        message: `${shared ? `${where} have` : `Cell ${cell.cellId} has`} hardcoded ${all.length > 1 ? `values ${all.join(', ')}` : `value ${first.text}`} in formula =${cell.formula}. Hardcoded values are fragile — if the number changes, you have to find every formula that uses it.`,
        cells: members.map((m) => ({ cellId: m.cell.cellId, row: m.cell.row, col: m.cell.col })),
        suggestion: `Move ${first.text} to a dedicated input cell and reference that cell instead`,
        autoFixable: !!fixActions,
        fixActions,
      })
    }
    return findings
  },
}
