/**
 * AuditPanelContent — The audit panel content for embedding inside a DockPanel.
 * This is the inner content of the auditor (no outer wrapper, no visibility toggle).
 */

import { useState, useCallback, useEffect } from 'react'
import { useStore } from '@/store/useStore'
import { useShallow } from 'zustand/react/shallow'
import { stageAuditFix } from '@/lib/auditFixAction'
import type { AuditFinding, Severity } from '@/auditor/types'
import { AuditFindingCard } from '@/components/AuditFindingCard'
import { CustomRulesSection } from './CustomRulesSection'
import { UpgradeGate } from '@/components/UpgradeGate'
import { useUsage } from '@/auth'
import { useWorkbookFileImport } from '@/hooks/useWorkbookFileImport'
import { FREE_AUTOFIX_LIFETIME_LIMIT, getAutoFixUsed } from '@/lib/featureGates'
import { ShieldCheck, Loader2, RefreshCw, X, ChevronDown, ChevronRight, Undo2, Download } from 'lucide-react'
import { exportAuditReport } from '@/auditor/report'

const AUTO_RESCAN_DEBOUNCE_MS = 1200
const AUTO_RESCAN_MAX_CELLS = 20000

const SEVERITY_FILTERS = ['all', 'critical', 'high', 'medium', 'low', 'info'] as const
type FilterValue = (typeof SEVERITY_FILTERS)[number]

export function AuditPanelContent() {
  const {
    workbook, activeSheetId, lastAuditResult, runActiveSheetAudit, isStale, workbookRevision,
    auditorEnabled, setAuditorEnabled, dismissAuditFinding, restoreAuditFindings, lastImportNotes,
  } = useStore(
    useShallow((s) => ({
      lastImportNotes: s.lastImportNotes,
      auditorEnabled: s.auditorEnabled,
      setAuditorEnabled: s.setAuditorEnabled,
      dismissAuditFinding: s.dismissAuditFinding,
      restoreAuditFindings: s.restoreAuditFindings,
      workbookRevision: s.workbookRevision,
      workbook: s.workbook,
      activeSheetId: s.activeSheetId,
      lastAuditResult: s.lastAuditResult,
      runActiveSheetAudit: s.runActiveSheetAudit,
      isStale: s.lastAuditRevision !== s.workbookRevision,
    })),
  )
  const { isPro } = useUsage()
  const result = lastAuditResult?.sheetId === activeSheetId ? lastAuditResult : null
  const [loading, setLoading] = useState(false)
  const [filter, setFilter] = useState<FilterValue>('all')
  // A severity filter chosen on sheet A must not strand sheet B: zero-count
  // tabs unmount (including the active one), leaving an empty list whose
  // own filter control is gone.
  useEffect(() => {
    setFilter('all')
  }, [activeSheetId])
  const [ruleVersion, setRuleVersion] = useState(0)
  const [fixMessage, setFixMessage] = useState<string | null>(null)
  const [showUpgradeGate, setShowUpgradeGate] = useState(false)
  const [showDismissed, setShowDismissed] = useState(false)
  const { requestImport, fileInput } = useWorkbookFileImport({ verb: 'Import' })

  const activeSheet = workbook.sheets.find((s) => s.id === activeSheetId)
  // Import limits and caveats apply to the workbook they came from only.
  const importNotes = lastImportNotes?.workbookId === workbook.id ? lastImportNotes.notes : []

  const handleRunAudit = useCallback(() => {
    if (!auditorEnabled) return
    setFixMessage(null)
    setLoading(true)
    requestAnimationFrame(() => {
      try {
        runActiveSheetAudit()
      } catch (err) {
        console.error('Audit failed:', err)
      } finally {
        setLoading(false)
      }
    })
    // ruleVersion is read here solely as a version-bump trigger so the callback is
    // recreated (and the auto-run effect re-fires) when custom rules change
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [runActiveSheetAudit, ruleVersion, auditorEnabled])

  // Auto-run on first open, on sheet switch, and whenever custom rules change
  useEffect(() => {
    const state = useStore.getState()
    const sheet = state.workbook.sheets.find((s) => s.id === state.activeSheetId)
    if (sheet && Object.keys(sheet.cells).length > 0) {
      handleRunAudit()
    }
  }, [handleRunAudit, activeSheetId])

  // Keep the result fresh: once the workbook changes, re-audit after a quiet
  // period. Silent (no spinner) and skipped on very large sheets, where the
  // stale banner's manual Re-scan stays the cheap option.
  useEffect(() => {
    if (!auditorEnabled || !isStale || !result) return
    if (Object.keys(activeSheet?.cells ?? {}).length > AUTO_RESCAN_MAX_CELLS) return
    const timer = setTimeout(() => {
      try {
        runActiveSheetAudit()
      } catch (err) {
        console.error('Audit failed:', err)
      }
    }, AUTO_RESCAN_DEBOUNCE_MS)
    return () => clearTimeout(timer)
  }, [auditorEnabled, isStale, result, workbookRevision, activeSheet, runActiveSheetAudit])

  const handleCellNavigate = useCallback((row: number, col: number) => {
    useStore.getState().setSelection({ startRow: row, startCol: col, endRow: row, endCol: col })
  }, [])

  const getCellText = useCallback((row: number, col: number) => {
    return String(useStore.getState().getComputedValue(row, col) ?? '')
  }, [])

  const handleFix = useCallback((finding: AuditFinding) => {
    // Early hint from the cached count; the server still decides on Apply,
    // which is where the free allowance is actually taken.
    if (!isPro && getAutoFixUsed() >= FREE_AUTOFIX_LIFETIME_LIMIT) {
      setShowUpgradeGate(true)
      return
    }
    // Stage the fix as a pending action: the grid previews the cells and the
    // Apply/Reject bar commits (one undo entry) or discards it. Nothing is
    // written to the sheet here.
    const staged = stageAuditFix(finding, useStore.getState())
    setFixMessage(staged.ok
      ? 'Fix staged. Review the highlighted cells on the grid, then Apply or Reject.'
      : staged.message)
  }, [isPro])

  const dismissedFindings = result?.dismissed ?? []

  const filteredFindings = result
    ? filter === 'all'
      ? result.findings
      : result.findings.filter((f) => f.severity === filter)
    : []

  const severityCounts: Record<Severity, number> = result
    ? {
        critical: result.findings.filter((f) => f.severity === 'critical').length,
        high: result.findings.filter((f) => f.severity === 'high').length,
        medium: result.findings.filter((f) => f.severity === 'medium').length,
        low: result.findings.filter((f) => f.severity === 'low').length,
        info: result.findings.filter((f) => f.severity === 'info').length,
      }
    : { critical: 0, high: 0, medium: 0, low: 0, info: 0 }

  const scoreColor = result
    ? result.score >= 80 ? 'text-emerald-600'
      : result.score >= 50 ? 'text-amber-600'
        : 'text-rose-600'
    : ''

  const scoreBarColor = result
    ? result.score >= 80 ? 'bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.3)]'
      : result.score >= 50 ? 'bg-amber-500 shadow-[0_0_8px_rgba(245,158,11,0.3)]'
        : 'bg-rose-500 shadow-[0_0_8px_rgba(244,63,94,0.3)]'
    : ''

  const toggle = (
    <div className="flex items-center justify-between gap-3 px-4 py-2.5 border-b border-slate-100 bg-white shrink-0">
      <div className="min-w-0">
        <span className="text-[11px] font-bold text-slate-700 block">Auditor</span>
        <span className="text-[10px] text-slate-400">
          {auditorEnabled ? 'Checking this sheet for possible issues' : 'Off. Nothing is scanned.'}
        </span>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={auditorEnabled}
        aria-label="Auditor"
        onClick={() => setAuditorEnabled(!auditorEnabled)}
        className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-1 ${auditorEnabled ? 'bg-blue-600' : 'bg-slate-300'}`}
      >
        <span
          className={`inline-block h-4 w-4 rounded-full bg-white shadow transition-transform ${auditorEnabled ? 'translate-x-[18px]' : 'translate-x-0.5'}`}
        />
      </button>
    </div>
  )

  if (!auditorEnabled) {
    return (
      <div className="flex flex-col h-full bg-slate-50/20">
        {toggle}
        <p className="text-center text-[11px] text-gray-400 mt-8 px-4 leading-relaxed">
          The auditor is turned off. Switch it on to scan this sheet again.
        </p>
      </div>
    )
  }

  return (
    <div className="flex flex-col h-full bg-slate-50/20">
      {toggle}
      {/* Score display */}
      <div className="px-4 py-4 border-b border-slate-100 shrink-0 bg-white shadow-sm">
        {!result && !loading && (
          <button
            type="button"
            className="w-full py-3 px-4 rounded-xl bg-gradient-to-br from-blue-600 to-indigo-700 text-white text-xs font-bold hover:shadow-lg hover:-translate-y-0.5 transition-all active:scale-95 flex items-center justify-center gap-2 uppercase tracking-wider"
            onClick={handleRunAudit}
          >
            <ShieldCheck size={14} />
            Scan Spreadsheet
          </button>
        )}

        {loading && (
          <div className="flex flex-col items-center justify-center gap-3 py-4">
            <Loader2 size={24} className="animate-spin text-blue-600 opacity-80" />
            <span className="text-[11px] font-medium text-slate-500 uppercase tracking-widest">Auditing formulas…</span>
          </div>
        )}

        {result && !loading && (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block mb-0.5">Health Score</span>
                <p className="text-[10px] text-slate-400 font-medium">
                  {result.totalCells} cells scanned on “{result.sheetName}”
                  {workbook.sheets.length > 1 ? '. Other sheets are not checked.' : ''}
                </p>
              </div>
              <div className="flex items-center gap-3">
                <div className="text-right">
                  <span className={`text-2xl font-black tabular-nums leading-none ${scoreColor}`}>
                    {result.score}<span className="text-xs font-bold opacity-40">/100</span>
                  </span>
                </div>
                <button
                  type="button"
                  className="p-2 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-xl transition-all active:scale-90 shadow-sm border border-slate-100"
                  onClick={() => exportAuditReport(result, { workbookName: workbook.name, stale: isStale, showFooterLink: !isPro, sheetCount: workbook.sheets.length, importNotes })}
                  title="Export report"
                  aria-label="Export audit report"
                >
                  <Download size={14} />
                </button>
                <button
                  type="button"
                  className="p-2 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-xl transition-all active:scale-90 shadow-sm border border-slate-100"
                  onClick={handleRunAudit}
                  title="Re-run audit"
                  aria-label="Re-run audit"
                >
                  <RefreshCw size={14} />
                </button>
              </div>
            </div>
            <div className="h-2 bg-slate-100 rounded-full overflow-hidden p-0.5 border border-slate-50">
              <div
                className={`h-full rounded-full transition-all duration-1000 ease-out ${scoreBarColor}`}
                style={{ width: `${result.score}%` }}
              />
            </div>
            {isStale && (
              <div role="status" className="flex items-center justify-between gap-2 bg-amber-50 border border-amber-200 rounded-lg px-2 py-1.5">
                <p className="text-[10px] text-amber-800 font-medium leading-tight">
                  Sheet changed since last scan
                </p>
                <button
                  type="button"
                  className="text-[10px] font-semibold text-amber-900 underline hover:no-underline"
                  onClick={handleRunAudit}
                >
                  Re-scan
                </button>
              </div>
            )}
            <div role="status" className="flex items-center gap-2 bg-slate-50 rounded-lg px-2 py-1.5 border border-slate-100">
              <div className="w-1.5 h-1.5 rounded-full bg-blue-500 animate-pulse" />
              <p className="text-[10px] text-slate-600 font-medium leading-tight">
                {result.summary}
              </p>
            </div>
          </div>
        )}
      </div>

      {/* Filter tabs */}
      {result && result.findings.length > 0 && (
        <div className="px-3 py-2.5 flex gap-1.5 flex-wrap border-b border-slate-100 shrink-0 bg-white/50 backdrop-blur-sm">
          {SEVERITY_FILTERS.map((sev) => {
            const count = sev === 'all' ? result.findings.length : severityCounts[sev]
            if (sev !== 'all' && count === 0) return null
            
            const activeColors = sev === 'critical' ? 'bg-rose-100 border-rose-200 text-rose-700'
              : sev === 'high' ? 'bg-orange-100 border-orange-200 text-orange-700'
              : 'bg-blue-100 border-blue-200 text-blue-700'

            return (
              <button
                key={sev}
                type="button"
                className={`px-2.5 py-1 text-[10px] font-bold rounded-lg border transition-all uppercase tracking-tight ${
                  filter === sev
                    ? activeColors
                    : 'bg-white border-slate-200 text-slate-500 hover:bg-slate-50 hover:border-slate-300 shadow-sm'
                }`}
                onClick={() => setFilter(sev)}
              >
                {sev === 'all' ? 'All' : sev} <span className="opacity-50 ml-0.5">{count}</span>
              </button>
            )
          })}
        </div>
      )}

      {activeSheet && (
        <CustomRulesSection
          sheet={activeSheet}
          onRulesChanged={() => setRuleVersion((v) => v + 1)}
        />
      )}

      {fileInput}

      {/* Findings list */}
      <div className="flex-1 overflow-y-auto px-3 py-3 space-y-2.5 scrollbar-thin">
        {!result && !loading && (
          <div className="text-center text-[11px] text-gray-400 mt-8 px-4 leading-relaxed">
            <p>Import a file, or scan the sheet that's open. The check runs in this browser.</p>
            <button
              type="button"
              className="mt-3 px-3 py-1.5 rounded-lg text-xs font-medium text-white"
              style={{ background: 'var(--accent-600)' }}
              onClick={requestImport}
            >
              Import a spreadsheet
            </button>
          </div>
        )}

        {result && importNotes.length > 0 && (
          <details className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-[11px] text-slate-600">
            <summary className="cursor-pointer font-semibold text-slate-700">
              Import notes ({importNotes.length}): what may not match your original
            </summary>
            <ul className="mt-2 list-disc pl-4 space-y-1 leading-relaxed">
              {importNotes.map((note) => <li key={note}>{note}</li>)}
            </ul>
          </details>
        )}

        {result && filteredFindings.length === 0 && (
          <div className="text-center text-[11px] text-gray-400 mt-8">
            No findings for this filter ✨
          </div>
        )}

        {fixMessage && (
          <div
            role="alert"
            className="flex items-start justify-between gap-2 bg-amber-50 border border-amber-200 text-amber-800 rounded-lg px-3 py-2 text-[11px] leading-relaxed"
          >
            <p className="font-medium">{fixMessage}</p>
            <button
              type="button"
              onClick={() => setFixMessage(null)}
              aria-label="Dismiss"
              className="shrink-0 p-0.5 text-amber-500 hover:text-amber-800 hover:bg-amber-100 rounded transition-colors"
            >
              <X size={14} />
            </button>
          </div>
        )}

        {showUpgradeGate && (
          <UpgradeGate
            feature="auto-fix"
            contextDetail={`${FREE_AUTOFIX_LIFETIME_LIMIT} of ${FREE_AUTOFIX_LIFETIME_LIMIT} free fixes used`}
            onDismiss={() => setShowUpgradeGate(false)}
          />
        )}

        {filteredFindings.map((finding) => (
          <AuditFindingCard
            key={finding.id}
            finding={finding}
            onCellNavigate={handleCellNavigate}
            onFix={handleFix}
            onDismiss={dismissAuditFinding}
            getCurrentFormula={(cellId) => activeSheet?.cells[cellId]?.formula}
            getCellText={getCellText}
          />
        ))}

        {dismissedFindings.length > 0 && (
          <div className="pt-2">
            <div className="flex items-center justify-between">
              <button
                type="button"
                className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-slate-500 hover:text-slate-700"
                onClick={() => setShowDismissed((v) => !v)}
                aria-expanded={showDismissed}
              >
                {showDismissed ? <ChevronDown size={12} /> : <ChevronRight size={12} />}
                Dismissed ({dismissedFindings.length})
              </button>
              {showDismissed && (
                <button
                  type="button"
                  className="text-[10px] font-semibold text-blue-700 hover:underline"
                  onClick={() => restoreAuditFindings(dismissedFindings)}
                >
                  Restore all
                </button>
              )}
            </div>
            {showDismissed && (
              <ul className="mt-2 space-y-1.5">
                {dismissedFindings.map((finding) => (
                  <li
                    key={finding.id}
                    className="flex items-center justify-between gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2"
                  >
                    <span className="text-[11px] text-slate-500 truncate" title={finding.title}>{finding.title}</span>
                    <button
                      type="button"
                      className="shrink-0 inline-flex items-center gap-1 text-[10px] font-semibold text-blue-700 hover:underline"
                      onClick={() => restoreAuditFindings([finding])}
                    >
                      <Undo2 size={10} />
                      Restore
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
