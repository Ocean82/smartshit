/**
 * Spreadsheet Auditor — Main Engine
 *
 * Runs all audit rules against a sheet's cell data and returns a structured
 * result with findings, a health score, and a human-readable summary.
 *
 * This runs entirely client-side using data already in the Zustand store.
 * No server calls, no file uploads, no Python.
 */

import type { SheetData } from '@/types'
import type { AuditResult, AuditContext, AuditFinding, AuditWorkbook, CellInfo, DismissedFindingEntry, FixWrite, Severity } from './types'
import { ALL_RULES } from './rules'
import { trackFunnel } from '@/lib/funnel'
import { computeHealthScore } from './score'
import { createCustomAuditRule, type CustomAuditRule } from './customRules'
import { refToCell, cellToRef, classifyCellType, isErrorValue, getErrorType, findingKey, cellSignature, stableFindingId } from './utils'

export type { AuditResult, AuditFinding, CellInfo, Severity } from './types'
export type { CellLocation, AuditRule, AuditContext, AuditWorkbook, DismissedFindingEntry } from './types'
export { findingKey, cellSignature } from './utils'
export { createCustomAuditRule, loadCustomRules, saveCustomRules, ruleMatches, OPERATOR_LABELS } from './customRules'
export type { CustomAuditRule, CustomRuleOperator, NumericRuleOperator, TextRuleOperator, EmptyRuleOperator } from './customRules'

/**
 * Reason a batch of fix writes cannot be applied, or null if all targets are free.
 */
export function getFixAbortReason(sheet: SheetData, fixActions: FixWrite[]): string | null {
  for (const action of fixActions) {
    if (action.formula || action.value === undefined) continue
    const target = sheet.cells[action.cellId]
    if (action.overwrite) {
      if (target?.formula) return `Could not apply fix: ${action.cellId} now holds a formula. Re-run the audit and try again.`
      continue
    }
    const occupied = Boolean(target && (target.formula ||
      (target.value !== null && target.value !== undefined && target.value !== '')))
    if (occupied) return `Could not apply fix: ${action.cellId} already contains data. Re-run the audit and try again.`
  }
  return null
}

/**
 * Run a full audit on a sheet.
 *
 * @param sheet - The sheet data from the Zustand store.
 * @param getComputedValue - Function to get Formualizer-computed value for a cell.
 * @param customRules - Optional user-defined custom audit rules to run alongside the built-ins.
 * @param dismissed - Findings the user dismissed, keyed by `findingKey`. A
 *   dismissal applies only while every cell it covers is unchanged.
 * @param options.workbook - The whole workbook, so rules can follow references into other
 *   sheets (cross-sheet cycles, missing sheets, inputs read elsewhere). Without it every rule
 *   sees this sheet alone.
 * @returns Structured audit result with findings and score.
 */
export function runAudit(
  sheet: SheetData,
  getComputedValue: (row: number, col: number) => string,
  customRules: CustomAuditRule[] = [],
  dismissed: Record<string, DismissedFindingEntry> = {},
  options: { workbook?: AuditWorkbook } = {},
): AuditResult {
  const startTime = performance.now()

  // Build cell info list from the sheet's cell map
  const allCells: CellInfo[] = []
  const formulaCells: CellInfo[] = []
  const cellMap = new Map<string, CellInfo>()

  let maxRow = 0
  let maxCol = 0

  for (const [cellId, cellData] of Object.entries(sheet.cells)) {
    if (cellData.value === null && !cellData.formula) continue

    const ref = cellToRef(cellId)
    // One cell the engine cannot evaluate must not abort the whole audit.
    let computedValue: string
    try {
      computedValue = getComputedValue(ref.row, ref.col)
    } catch {
      computedValue = ''
    }
    const formula = cellData.formula
      ? (cellData.formula.startsWith('=') ? cellData.formula.slice(1) : cellData.formula)
      : null
    const type = classifyCellType(cellData.value, formula, computedValue)

    const info: CellInfo = {
      cellId,
      row: ref.row,
      col: ref.col,
      rawValue: cellData.value,
      formula,
      computedValue,
      type,
      errorType: isErrorValue(computedValue) ? getErrorType(computedValue) : undefined,
      numberFormat: cellData.format?.numberFormat,
    }

    allCells.push(info)
    cellMap.set(cellId, info)

    if (formula) formulaCells.push(info)
    if (ref.row > maxRow) maxRow = ref.row
    if (ref.col > maxCol) maxCol = ref.col
  }

  // Index once: rules call getColumn/getRow per cell, and a full scan per call
  // made the audit quadratic on large sheets. Callers must not mutate these.
  const byCol = new Map<number, CellInfo[]>()
  const byRow = new Map<number, CellInfo[]>()
  for (const info of allCells) {
    const col = byCol.get(info.col)
    if (col) col.push(info)
    else byCol.set(info.col, [info])
    const row = byRow.get(info.row)
    if (row) row.push(info)
    else byRow.set(info.row, [info])
  }

  // Build the audit context
  const ctx: AuditContext = {
    sheetName: sheet.name,
    workbook: options.workbook,
    allCells,
    formulaCells,
    maxRow,
    maxCol,

    getCellAt(row: number, col: number): CellInfo | null {
      const id = refToCell(row, col)
      return cellMap.get(id) ?? null
    },

    getColumn(col: number): CellInfo[] {
      return byCol.get(col) ?? []
    },

    getRow(row: number): CellInfo[] {
      return byRow.get(row) ?? []
    },
  }

  // Execute all rules (built-in + custom), catching errors so one bad rule doesn't crash the audit
  const allFindings: AuditFinding[] = []
  const rules = [...ALL_RULES, ...customRules.map(createCustomAuditRule)]
  for (const rule of rules) {
    try {
      const ruleFindings = rule.run(ctx)
      allFindings.push(...ruleFindings)
    } catch (err) {
      console.warn(`Audit rule "${rule.id}" failed:`, err)
    }
  }

  // Sort by severity
  const severityOrder: Record<Severity, number> = {
    critical: 0,
    high: 1,
    medium: 2,
    low: 3,
    info: 4,
  }
  allFindings.sort((a, b) => severityOrder[a.severity] - severityOrder[b.severity])

  // Ids derive from what a finding is about, so they survive a re-scan.
  const takenIds = new Set<string>()
  for (const finding of allFindings) finding.id = stableFindingId(findingKey(sheet.id, finding), takenIds)

  // Split out findings the user dismissed (and whose cells are unchanged since).
  const findings: AuditFinding[] = []
  const dismissedFindings: AuditFinding[] = []
  const unchangedSince = (entry: DismissedFindingEntry, cellId: string) =>
    !entry.valueSnapshot || entry.valueSnapshot[cellId] === cellSignature(sheet.cells[cellId])
  // Like Excel's per-cell "Ignore Error", a dismissal also covers each of its cells for that rule,
  // so it survives a finding being regrouped (per-cell findings merged into one filled-down finding,
  // or a group split by an edit). Only cells unchanged since the dismissal count.
  const sheetPrefix = `${sheet.id}|`
  const ignoredCells = new Set<string>()
  for (const [key, entry] of Object.entries(dismissed)) {
    if (!key.startsWith(sheetPrefix)) continue
    const ruleId = key.slice(sheetPrefix.length).split('|')[0]
    for (const cellId of entry.cellIds) if (unchangedSince(entry, cellId)) ignoredCells.add(`${ruleId}|${cellId}`)
  }
  for (const finding of allFindings) {
    const entry = dismissed[findingKey(sheet.id, finding)]
    const stillApplies = entry !== undefined
      ? finding.cells.every((c) => unchangedSince(entry, c.cellId))
      : finding.cells.length > 0 && finding.cells.every((c) => ignoredCells.has(`${finding.ruleId}|${c.cellId}`))
    ;(stillApplies ? dismissedFindings : findings).push(finding)
  }

  const score = computeHealthScore(findings, formulaCells.length)

  // Generate summary
  const durationMs = Math.round(performance.now() - startTime)
  const critCount = findings.filter((f) => f.severity === 'critical').length
  const highCount = findings.filter((f) => f.severity === 'high').length

  let summary: string
  if (findings.length === 0) {
    summary = 'Nothing flagged. These checks found no possible issues, which does not guarantee the sheet is correct.'
  } else if (critCount > 0) {
    summary = `Found ${findings.length} possible issue${findings.length > 1 ? 's' : ''} including ${critCount} critical. Immediate attention recommended. 🔴`
  } else if (highCount > 0) {
    summary = `Found ${findings.length} possible issue${findings.length > 1 ? 's' : ''} including ${highCount} high priority. Review recommended. 🟠`
  } else {
    summary = `Found ${findings.length} low-priority possible issue${findings.length > 1 ? 's' : ''}. Overall health is good. 🟡`
  }

  trackFunnel('audit_run')
  return {
    timestamp: Date.now(),
    durationMs,
    sheetId: sheet.id,
    sheetName: sheet.name,
    totalCells: allCells.length,
    formulaCells: formulaCells.length,
    findings,
    dismissed: dismissedFindings,
    score,
    summary,
  }
}

/**
 * Format audit findings for inclusion in LLM context.
 * Returns a concise string summarizing critical/high findings
 * that the AI can reference when explaining the spreadsheet.
 */
export function formatAuditForContext(result: AuditResult): string {
  if (result.findings.length === 0) return ''

  const significant = result.findings.filter((f) => f.severity === 'critical' || f.severity === 'high')
  if (significant.length === 0) return ''

  const lines = [
    `Spreadsheet audit (score ${result.score}/100):`,
    ...significant.slice(0, 8).map((f) => `  • [${f.severity.toUpperCase()}] ${f.title}: ${f.suggestion ?? f.message}`),
  ]

  if (significant.length > 8) {
    lines.push(`  … and ${significant.length - 8} more issues.`)
  }

  return lines.join('\n')
}
