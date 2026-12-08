import { useState } from 'react'
import { ChevronRight, ChevronDown, Wrench, ExternalLink, EyeOff, Copy, Check } from 'lucide-react'
import type { AuditFinding } from '@/auditor/types'
import { colToLetter } from '@/lib/cellRef'
import { AuditBadge } from './AuditBadge'

interface AuditFindingCardProps {
  finding: AuditFinding
  onCellNavigate?: (row: number, col: number) => void
  onFix?: (finding: AuditFinding) => void
  /** Hide just this finding. */
  onDismiss?: (finding: AuditFinding) => void
  /** The formula now in a cell, so a suggestion can be shown beside what it replaces. */
  getCurrentFormula?: (cellId: string) => string | undefined
  /** Displayed value of a cell, so the card can show what surrounds the flagged one. */
  getCellText?: (row: number, col: number) => string
}

const CONTEXT_ROWS = 2
const CONTEXT_COLS = 1
const MAX_CONTEXT_CHARS = 14

/** The flagged cell with the rows and columns around it, flagged cells highlighted. */
function FindingNeighborhood({
  finding,
  getCellText,
}: {
  finding: AuditFinding
  getCellText: (row: number, col: number) => string
}) {
  const focus = finding.cells[0]
  if (!focus) return null
  const flagged = new Set(finding.cells.map((c) => `${c.row},${c.col}`))
  const rows: number[] = []
  for (let r = Math.max(0, focus.row - CONTEXT_ROWS); r <= focus.row + CONTEXT_ROWS; r++) rows.push(r)
  const cols: number[] = []
  for (let c = Math.max(0, focus.col - CONTEXT_COLS); c <= focus.col + CONTEXT_COLS; c++) cols.push(c)
  return (
    <div className="px-1">
      <span className="text-[9px] font-bold uppercase tracking-widest block mb-1" style={{ color: 'var(--ink-muted)' }}>
        Around {focus.cellId}
      </span>
      <table className="w-full border-collapse text-[10px] font-mono" aria-label={`Cells around ${focus.cellId}`}>
        <thead>
          <tr>
            <th className="w-6" />
            {cols.map((c) => (
              <th key={c} scope="col" className="px-1 py-0.5 font-semibold text-left" style={{ color: 'var(--ink-muted)' }}>
                {colToLetter(c)}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r}>
              <th scope="row" className="px-1 py-0.5 font-semibold text-right" style={{ color: 'var(--ink-muted)' }}>{r + 1}</th>
              {cols.map((c) => {
                const text = getCellText(r, c)
                const isFlagged = flagged.has(`${r},${c}`)
                return (
                  <td
                    key={c}
                    className="px-1 py-0.5 border truncate max-w-[84px]"
                    style={{
                      borderColor: isFlagged ? 'var(--accent-500)' : 'var(--neutral-200)',
                      background: isFlagged ? 'var(--accent-50)' : 'var(--surface-panel)',
                      color: 'var(--ink-primary)',
                    }}
                    title={text || undefined}
                  >
                    {text.length > MAX_CONTEXT_CHARS ? `${text.slice(0, MAX_CONTEXT_CHARS - 1)}…` : text}
                  </td>
                )
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

const MAX_SUGGESTED_FORMULAS = 3

export function AuditFindingCard({ finding, onCellNavigate, onFix, onDismiss, getCurrentFormula, getCellText }: AuditFindingCardProps) {
  const [expanded, setExpanded] = useState(false)
  const [copiedCell, setCopiedCell] = useState<string | null>(null)
  // Formula fixes only. Value fixes (text to number) have nothing to paste back.
  const suggestedFormulas = (finding.fixActions ?? [])
    .filter((w) => w.formula)
    .slice(0, MAX_SUGGESTED_FORMULAS)
    .map((w) => ({ cellId: w.cellId, formula: w.formula!.startsWith('=') ? w.formula! : `=${w.formula}` }))

  const copyFormula = async (cellId: string, formula: string) => {
    try {
      await navigator.clipboard.writeText(formula)
      setCopiedCell(cellId)
      setTimeout(() => setCopiedCell((c) => (c === cellId ? null : c)), 2000)
    } catch {
      // Clipboard blocked: the formula is still shown and can be selected by hand.
    }
  }

  return (
    <div
      className="rounded-xl border hover:shadow-md transition-all duration-200 overflow-hidden group"
      style={{ borderColor: 'var(--neutral-200)', background: 'var(--surface-panel)' }}
    >
      {/* Header — always visible */}
      <button
        type="button"
        className="w-full flex items-start gap-3 px-3.5 py-3 text-left transition-colors"
        onClick={() => setExpanded(!expanded)}
        aria-expanded={expanded}
      >
        <span className="mt-1 shrink-0 transition-colors" style={{ color: 'var(--neutral-400)' }}>
          {expanded ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
        </span>

        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1">
            <AuditBadge severity={finding.severity} />
          </div>
          <span className="text-xs font-semibold leading-snug block" style={{ color: 'var(--ink-primary)' }}>
            {finding.title}
          </span>
        </div>

        {finding.autoFixable && (
          <span
            className="shrink-0 px-2 py-0.5 text-[10px] font-bold rounded-full border uppercase tracking-wider"
            style={{ borderColor: 'oklch(0.85 0.1 155)', color: 'oklch(0.4 0.12 155)', background: 'var(--success-soft)' }}
            title="Auto-fixable"
          >
            <Wrench size={10} className="inline -mt-0.5 mr-1" />
            Fix
          </span>
        )}
      </button>

      {/* Expanded details */}
      {expanded && (
        <div className="px-3.5 pb-3.5 pt-0 space-y-3 border-t" style={{ borderColor: 'var(--neutral-100)', background: 'var(--neutral-50)' }}>
          <p className="text-[11px] leading-relaxed mt-3 px-1" style={{ color: 'var(--ink-secondary)' }}>
            {finding.message}
          </p>

          {finding.suggestion && (
            <div className="text-[11px] border-l-4 rounded-r-lg px-3 py-2" style={{ color: 'var(--accent-700)', background: 'var(--accent-50)', borderColor: 'var(--accent-500)' }}>
              <span className="font-semibold block mb-0.5">Consider:</span>
              {finding.suggestion}
            </div>
          )}

          {getCellText && <FindingNeighborhood finding={finding} getCellText={getCellText} />}
          {suggestedFormulas.length > 0 && (
            <div className="space-y-2 px-1">
              <span className="text-[9px] font-bold uppercase tracking-widest block" style={{ color: 'var(--ink-muted)' }}>
                Suggested formula
              </span>
              {suggestedFormulas.map(({ cellId, formula }) => {
                const current = getCurrentFormula?.(cellId)
                return (
                  <div key={cellId} className="rounded-lg border px-2.5 py-2 text-[11px]" style={{ borderColor: 'var(--neutral-200)', background: 'var(--surface-panel)' }}>
                    <div className="font-mono text-[10px] mb-1" style={{ color: 'var(--ink-muted)' }}>{cellId}</div>
                    {current && (
                      <div className="font-mono break-all" style={{ color: 'var(--ink-secondary)' }}>
                        <span className="font-sans font-semibold mr-1">Current:</span>{current}
                      </div>
                    )}
                    <div className="font-mono break-all" style={{ color: 'var(--ink-primary)' }}>
                      <span className="font-sans font-semibold mr-1">Consider:</span>{formula}
                    </div>
                    <button
                      type="button"
                      className="mt-1.5 inline-flex items-center gap-1.5 px-2 py-1 text-[10px] font-bold rounded-md border transition-all active:scale-95"
                      style={{ borderColor: 'var(--neutral-200)', color: 'var(--ink-secondary)' }}
                      onClick={(e) => {
                        e.stopPropagation()
                        void copyFormula(cellId, formula)
                      }}
                      aria-label={`Copy suggested formula for ${cellId}`}
                    >
                      {copiedCell === cellId ? <Check size={10} /> : <Copy size={10} />}
                      {copiedCell === cellId ? 'Copied' : 'Copy formula'}
                    </button>
                  </div>
                )
              })}
              <p className="text-[10px]" style={{ color: 'var(--ink-muted)' }}>
                Check that it is what you intend before you use it in Excel or Google Sheets.
              </p>
            </div>
          )}
          <div className="flex items-center gap-2 flex-wrap pt-1 px-1">
            <span className="text-[9px] font-bold uppercase tracking-widest w-full mb-1" style={{ color: 'var(--ink-muted)' }}>Affected Cells</span>
            {finding.cells.map((cell) => (
              <button
                key={cell.cellId}
                type="button"
                className="inline-flex items-center gap-1.5 px-2 py-1 text-[10px] font-mono font-medium rounded-lg border transition-all"
                style={{ borderColor: 'var(--neutral-200)', background: 'var(--surface-panel)', color: 'var(--ink-primary)' }}
                onClick={(e) => {
                  e.stopPropagation()
                  onCellNavigate?.(cell.row, cell.col)
                }}
                title={`Go to ${cell.cellId}`}
              >
                {cell.cellId}
                <ExternalLink size={9} style={{ color: 'var(--neutral-400)' }} />
              </button>
            ))}

            {onDismiss && (
              <button
                type="button"
                className="ml-auto inline-flex items-center gap-1.5 px-3 py-1.5 text-[10px] font-bold rounded-lg border transition-all active:scale-95"
                style={{ borderColor: 'var(--neutral-200)', background: 'var(--surface-panel)', color: 'var(--ink-secondary)' }}
                onClick={(e) => {
                  e.stopPropagation()
                  onDismiss(finding)
                }}
                title="Hide this finding. It comes back if these cells change."
              >
                <EyeOff size={10} />
                DISMISS
              </button>
            )}

            {finding.autoFixable && onFix && (
              <button
                type="button"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-[10px] font-bold rounded-lg text-white transition-all active:scale-95"
                style={{ background: 'var(--success)', boxShadow: 'var(--shadow-sm)' }}
                onClick={(e) => {
                  e.stopPropagation()
                  onFix(finding)
                }}
              >
                <Wrench size={10} />
                PREVIEW FIX
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
