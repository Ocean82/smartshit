/**
 * Post-import UI/chat/audit orchestration.
 * Kept out of workbookSlice so data load stays free of chat/panel side effects.
 */

import type { WorkbookData, ChatMessage, Toast } from '@/types'
import { cellToRef } from '@/engine/spreadsheet'
import { runAudit } from '@/auditor'
import { loadCustomRules } from '@/auditor/customRules'
import { v4 as uuid } from 'uuid'

export interface ImportEffectAccess {
  workbook: WorkbookData
  activeSheetId: string
  messages: ChatMessage[]
  activePanel: 'chat' | 'insights' | 'auditor' | 'inspector' | null
  lastAuditResult: import('@/auditor/types').AuditResult | null
  lastAuditRevision: number | null
  auditResultsBySheet: Record<string, { result: import('@/auditor/types').AuditResult; revision: number }>
  auditorEnabled?: boolean
  lastImportNotes?: { workbookId: string; notes: string[] } | null
  workbookRevision: number
  getActiveSheet: () => WorkbookData['sheets'][number]
  getComputedValue: (row: number, col: number) => string
  showToast: (toast: Omit<Toast, 'id'>) => void
  setActivePanel: (panel: 'chat' | 'insights' | 'auditor' | 'inspector' | null) => void
}

export interface ImportSheetSummary {
  name: string
  rows: number
}

/** Compute per-sheet row counts used by import messaging / insights gating. */
export function summarizeImportedSheets(workbook: WorkbookData): ImportSheetSummary[] {
  return workbook.sheets.map((s) => {
    const keys = Object.keys(s.cells)
    const rows = keys.length === 0
      ? 0
      : Math.max(...keys.map((id) => cellToRef(id).row)) + 1
    return { name: s.name, rows }
  })
}

let importAuditGeneration = 0

/**
 * Chat welcome, optional insights toast, and background audit after a workbook import.
 * Call after the workbook data has already been loaded into the store.
 */
export function applyWorkbookImportEffects(
  set: (fn: (s: ImportEffectAccess) => void) => void,
  get: () => ImportEffectAccess,
  workbook: WorkbookData,
  meta?: { fileName?: string; warnings?: string[] },
): void {
  const sheet = workbook.sheets.find((s) => s.id === workbook.activeSheetId) ?? workbook.sheets[0]
  const sheetLines = summarizeImportedSheets(workbook)
  const activeRows = sheetLines.find((s) => s.name === sheet?.name)?.rows ?? 0
  const fileLabel = meta?.fileName ?? 'your file'
  const multi = workbook.sheets.length > 1
  const sheetList = sheetLines
    .map((s) => `**${s.name}** (${s.rows} row${s.rows === 1 ? '' : 's'})`)
    .join(', ')
  const honestyNotes = (meta?.warnings ?? []).filter(Boolean)
  const honestyBlock = honestyNotes.length
    ? `\n\n**Import honesty:** ${honestyNotes.join(' ')}`
    : ''
  const importMessage = multi
    ? `Imported **${fileLabel}** with **${workbook.sheets.length} sheets**: ${sheetList}.\n\nYou're on **${sheet?.name ?? 'Sheet1'}**. Use the sheet tabs at the bottom to switch — I analyze the active sheet.${honestyBlock}`
    : `Imported **${fileLabel}** — ${activeRows} rows on **${sheet?.name ?? 'Sheet 1'}**. Ready to analyze.\n\nAsk me anything about this data — try *"Explain this spreadsheet"* or *"Where am I overspending?"*${honestyBlock}`

  set((s) => {
    s.lastImportNotes = { workbookId: workbook.id, notes: honestyNotes }
    s.messages.push({
      id: uuid(),
      role: 'assistant',
      content: importMessage,
      timestamp: Date.now(),
      suggestions: multi
        ? sheetLines.slice(0, 4).map((line) => `Explain the "${line.name}" sheet`)
        : [
            'Run the auditor on this data',
            'Explain this spreadsheet',
            'What looks unusual here?',
          ],
    })
  })

  if (honestyNotes.length > 0) {
    const message = honestyNotes.join(' ')
    get().showToast({
      type: 'warning',
      message: message.length > 240 ? `${message.slice(0, 237)}…` : message,
      duration: 8000,
    })
  }

  if (activeRows > 5) {
    get().showToast({
      type: 'info',
      message: 'Insights are ready for this import',
      action: {
        label: 'View Insights',
        onClick: () => get().setActivePanel('insights'),
      },
    })

    // Signal the ImportInsightsOverlay to display
    if (typeof document !== 'undefined') {
      document.dispatchEvent(new CustomEvent('smartsht:import-complete', { detail: { rows: activeRows } }))
    }

    const auditGeneration = ++importAuditGeneration
    setTimeout(() => {
      if (auditGeneration !== importAuditGeneration) return
      try {
        if (get().auditorEnabled === false) return
        const activeSheet = get().getActiveSheet()
        if (Object.keys(activeSheet.cells).length > 4) {
          const auditResult = runAudit(activeSheet, get().getComputedValue, loadCustomRules(), {}, { workbook: get().workbook })
          set((s) => {
            s.lastAuditResult = auditResult
            s.lastAuditRevision = s.workbookRevision
            s.auditResultsBySheet[auditResult.sheetId] = { result: auditResult, revision: s.workbookRevision }
          })

          // Open the auditor for serious findings, and for the free audit entry (?audit=1).
          // No toast on top of it: the panel shows the same findings (and announces them to
          // screen readers), and the status bar keeps the count.
          const hasSeriousIssues = auditResult.findings.some(
            (f) => f.severity === 'critical' || f.severity === 'high'
          )
          const fromAuditEntry = new URLSearchParams(location.search).get('audit') === '1'
          if (hasSeriousIssues || fromAuditEntry) {
            get().setActivePanel('auditor')
          }
}
      } catch (e) {
        console.error('[import] Background audit failed:', e)
      }
    }, 500)
  }
}
