import { useStore } from '@/store/useStore';
import { cellToRef } from '@/lib/cellRef';
import { useSaveStatus } from '@/lib/saveStatus';
import { useMemo, useEffect, useCallback } from 'react';
import type { ChangeEvent } from 'react';
import { useShallow } from 'zustand/react/shallow';
import { Minus, Plus, ShieldCheck } from 'lucide-react';
import type { ChatMessage } from '@/types';
import type { AppState } from '@/store/storeTypes';

const ZOOM_LEVELS = [50, 75, 85, 100, 125, 150, 175, 200];

/**
 * Last AI response time as a display string (or null). Computed from message
 * timestamps only — not content — so it's stable while a reply streams and can
 * be selected as a primitive instead of subscribing to the whole messages array.
 */
function computeResponseTime(messages: ChatMessage[]): string | null {
  if (messages.length < 2) return null;
  for (let i = messages.length - 1; i >= 1; i--) {
    if (messages[i].role === 'assistant' && messages[i].content) {
      for (let j = i - 1; j >= 0; j--) {
        if (messages[j].role === 'user') {
          const diff = messages[i].timestamp - messages[j].timestamp;
          if (diff > 0 && diff < 120_000) {
            return diff < 1000 ? `${diff}ms` : `${(diff / 1000).toFixed(1)}s`;
          }
          return null;
        }
      }
    }
  }
  return null;
}

export function StatusBar() {
  const saveStatus = useSaveStatus();
  // Narrow subscription: re-render on selection, active-sheet, zoom, or a
  // completed AI response — but NOT on every streamed token (which only grows
  // the streaming message's content, leaving responseTime and the sheet
  // unchanged). Previously this used a no-selector useStore() and re-rendered
  // on every store mutation, including each token.
  const {
    selection,
    sheet,
    getComputedValue,
    responseTime,
    gridZoom,
    setGridZoom,
    lastAuditResult,
    lastAuditRevision,
    workbookRevision,
    setActivePanel,
  } = useStore(
    useShallow((s: AppState) => ({
      selection: s.selection,
      sheet: s.getActiveSheet(),
      getComputedValue: s.getComputedValue,
      responseTime: computeResponseTime(s.messages),
      gridZoom: s.gridZoom,
      setGridZoom: s.setGridZoom,
      lastAuditResult: s.lastAuditResult,
      lastAuditRevision: s.lastAuditRevision,
      workbookRevision: s.workbookRevision,
      setActivePanel: s.setActivePanel,
    })),
  );

  // Only show a count for a fresh audit of the active sheet — a stale result
  // describes cells that may have changed since the audit ran.
  const auditIssueCount =
    lastAuditResult?.sheetId === sheet.id && lastAuditRevision === workbookRevision
      ? lastAuditResult.findings.length
      : null;

  // Apply zoom as a CSS custom property on the grid container.
  // The grid reads --grid-zoom and scales its font/cell sizes accordingly.
  // This avoids transform: scale() which breaks virtual scroll geometry.
  useEffect(() => {
    const gridEl = document.querySelector('[data-spreadsheet-grid]') as HTMLElement | null;
    if (gridEl) {
      gridEl.style.setProperty('--grid-zoom', String(gridZoom / 100));
      // Reset any legacy transform that may have been applied previously
      gridEl.style.transform = '';
      gridEl.style.transformOrigin = '';
    }
  }, [gridZoom]);

  const zoomIn = useCallback(() => {
    const next = ZOOM_LEVELS.find((z) => z > gridZoom) ?? 200;
    setGridZoom(next);
  }, [gridZoom, setGridZoom]);

  const zoomOut = useCallback(() => {
    const prev = [...ZOOM_LEVELS].reverse().find((z) => z < gridZoom) ?? 50;
    setGridZoom(prev);
  }, [gridZoom, setGridZoom]);

  const handleZoomSelect = useCallback((e: ChangeEvent<HTMLSelectElement>) => {
    setGridZoom(Number(e.target.value));
  }, [setGridZoom]);

  const stats = useMemo(() => {
    if (!selection) return null;

    const minR = Math.min(selection.startRow, selection.endRow);
    const maxR = Math.max(selection.startRow, selection.endRow);
    const minC = Math.min(selection.startCol, selection.endCol);
    const maxC = Math.max(selection.startCol, selection.endCol);

    const values: number[] = [];
    let count = 0;

    // Walk populated cells only; walking the rectangle freezes the tab on select-all.
    for (const cellId in sheet.cells) {
      const data = sheet.cells[cellId];
      if (data?.value == null && !data?.formula) continue;
      const { row: r, col: c } = cellToRef(cellId);
      if (r < minR || r > maxR || c < minC || c > maxC) continue;
      count++;
      const num = parseFloat(getComputedValue(r, c));
      if (!isNaN(num)) values.push(num);
    }

    if (values.length === 0) return { count, sum: null, avg: null, min: null, max: null };

    const sum = values.reduce((a, b) => a + b, 0);
    return {
      count,
      sum: Math.round(sum * 100) / 100,
      avg: Math.round((sum / values.length) * 100) / 100,
      min: Math.min(...values),
      max: Math.max(...values),
    };
  }, [selection, sheet.cells, getComputedValue]);

  const cellCount = Object.keys(sheet.cells).filter((k) => sheet.cells[k]?.value != null).length;

  return (
    <>
    {((stats && stats.count > 1) || saveStatus === 'failed') && (
      <div
        className="md:hidden h-6 border-t flex items-center px-3 text-[10px] gap-3 shrink-0"
        style={{ background: 'var(--surface-secondary)', borderColor: 'var(--neutral-200)', color: 'var(--neutral-600)' }}
        role="status"
        aria-live="polite"
      >
        {stats && stats.count > 1 && (
          <>
            <span>Count: {stats.count}</span>
            {stats.sum !== null && (
              <>
                <span className="font-medium">Sum: {stats.sum.toLocaleString()}</span>
                <span>Avg: {stats.avg?.toLocaleString()}</span>
              </>
            )}
          </>
        )}
        {saveStatus === 'failed' && <span style={{ color: 'var(--error)' }}>Save failed</span>}
      </div>
    )}
    <div
      className="h-6 border-t flex items-center px-3 text-[10px] gap-3 shrink-0 hidden md:flex"
      style={{ background: 'var(--surface-secondary)', borderColor: 'var(--neutral-200)', color: 'var(--neutral-500)' }}
    >
      <span className="font-medium" style={{ color: 'var(--neutral-700)' }}>{sheet.name}</span>
      <span style={{ color: 'var(--neutral-300)' }}>·</span>
      <span>{cellCount} cells</span>
      {saveStatus !== 'idle' && (
        <span role="status" aria-live="polite" style={{ color: saveStatus === 'failed' ? 'var(--error)' : undefined }}>
          {saveStatus === 'saving' ? 'Saving…' : saveStatus === 'saved' ? 'Saved locally' : 'Save failed'}
        </span>
      )}

      {stats && stats.count > 0 && (
        <>
          <span style={{ color: 'var(--neutral-300)' }}>·</span>
          <span>Count: {stats.count}</span>
          {stats.sum !== null && (
            <>
              <span className="font-medium" style={{ color: 'var(--neutral-700)' }}>
                Sum: {stats.sum.toLocaleString()}
              </span>
              <span>Avg: {stats.avg?.toLocaleString()}</span>
              <span>Min: {stats.min?.toLocaleString()}</span>
              <span>Max: {stats.max?.toLocaleString()}</span>
            </>
          )}
        </>
      )}

      {auditIssueCount !== null && (
        <>
          <span style={{ color: 'var(--neutral-300)' }}>·</span>
          <button
            type="button"
            onClick={() => setActivePanel('auditor')}
            className="inline-flex items-center gap-1 rounded px-1 transition-colors hover:bg-black/5"
            style={{ color: auditIssueCount === 0 ? 'var(--success)' : 'var(--error)' }}
            title="Open the Auditor panel"
          >
            <ShieldCheck size={11} />
            <span>{auditIssueCount === 0 ? 'Nothing flagged' : `${auditIssueCount} possible issue${auditIssueCount === 1 ? '' : 's'}`}</span>
          </button>
        </>
      )}

      <div className="flex-1" />

      {responseTime && (
        <span title="Last AI response time" style={{ color: 'var(--neutral-400)' }}>
          ⚡ {responseTime}
        </span>
      )}

      {/* Zoom controls — state lives in the store, applied via CSS custom property */}
      <div className="flex items-center gap-1.5 border-l pl-3 ml-1" style={{ borderColor: 'var(--neutral-200)' }}>
        <button
          type="button"
          onClick={zoomOut}
          disabled={gridZoom <= 50}
          className="p-0.5 rounded transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
          style={{ color: 'var(--neutral-500)' }}
          title="Zoom out"
          aria-label="Zoom out"
        >
          <Minus size={11} />
        </button>
        <select
          value={gridZoom}
          onChange={handleZoomSelect}
          className="text-[10px] bg-transparent border-none cursor-pointer font-medium w-[42px] text-center appearance-none"
          style={{ color: 'var(--neutral-600)' }}
          title="Zoom level"
        >
          {ZOOM_LEVELS.map((z) => (
            <option key={z} value={z}>{z}%</option>
          ))}
        </select>
        <button
          type="button"
          onClick={zoomIn}
          disabled={gridZoom >= 200}
          className="p-0.5 rounded transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
          style={{ color: 'var(--neutral-500)' }}
          title="Zoom in"
          aria-label="Zoom in"
        >
          <Plus size={11} />
        </button>
      </div>
    </div>
    </>
  );
}
