import React, { useCallback, useEffect, useState, useMemo, useRef } from 'react';
import { Check, XCircle } from 'lucide-react';
import { useShallow } from 'zustand/react/shallow';
import { useStore } from '@/store/useStore';
import { colToLetter, refToCell, cellToRef } from '@/engine/spreadsheet';
import { ColumnFilterButton } from '@/components/grid/ColumnFilterPopover';
import { FormulaAutocomplete } from './FormulaAutocomplete';
import { tryStartPoint, tryTouchPoint, refHighlightShadow, targetAtPoint, type PointTarget } from '@/lib/formulaPoint';
import { extractFormulaRefs } from '@/lib/formulaRefs';
import { FindReplaceDialog } from './FindReplaceDialog';
import { SelectionOverlay } from '@/components/SelectionOverlay';
import { getCheckboxToggleValue } from '@/lib/checkbox';
import { findLastDataRow } from '@/lib/sheetSort';
import { columnDataBarPeerValues, columnColorScalePeerValues, columnIconSetPeerValues } from '@/lib/conditionalFormat';
import { selectPendingPreviewAction, buildPendingPreview } from '@/lib/pendingActionPreview';
import type { AppState } from '@/store/storeTypes';
import { getRowHeight, clampRowHeight } from '@/lib/rowLayout';
import { clampColWidth, MIN_COL_WIDTH, MAX_COL_WIDTH } from '@/lib/colLayout';
import { frozenRowStickyTop, splitRectAcrossFreeze } from '@/lib/gridFreeze';
import { visibleContentSpan } from '@/lib/rowColVisibility';
import { useTouch } from '@/hooks/useTouch';
import { getCellNotesService } from '@/lib/cellNotes';
import { buildMergeIndex, isMergeAnchor, type MergeIndex, type MergeRange } from '@/lib/merge';
import { pointToCell } from '@/lib/autofill';
import { hitSelectionBorder } from '@/lib/relocateRange';
import { openHyperlink } from '@/lib/hyperlink';
import { GridCell, FillHandle } from './grid';
import { useGridViewport } from './grid/GridViewport';
import { useEditingController } from './grid/EditingController';
import { useSelectionManager } from './grid/SelectionManager';

// ─── Constants ────────────────────────────────────────────────────────────────

const DEFAULT_CELL_WIDTH = 100;
const ROW_HEADER_WIDTH = 46;
const COL_HEADER_HEIGHT = 26;
const MEASURE_FONT = '13px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';

// ─── Conditional Format Peer Cache Hook ───────────────────────────────────────

interface ConditionalPeerCaches {
  dataBarPeersByCol: Map<number, number[]>;
  colorScalePeersByCol: Map<number, number[]>;
  iconSetPeersByCol: Map<number, number[]>;
}

function useConditionalFormatPeers(
  sheet: ReturnType<typeof useStore.getState>['getActiveSheet'] extends () => infer R ? R : never,
  getComputedValue: (row: number, col: number) => string,
): ConditionalPeerCaches {
  const conditionalCols = useMemo(() => {
    const dataBar = new Set<number>();
    const colorScale = new Set<number>();
    const iconSet = new Set<number>();
    for (const cellId of Object.keys(sheet.cells)) {
      const cell = sheet.cells[cellId];
      const rules = cell?.format?.conditionalRules;
      if (!rules) continue;
      const col = cellToRef(cellId).col;
      for (const r of rules) {
        if (r.type === 'dataBar') dataBar.add(col);
        else if (r.type === 'colorScale') colorScale.add(col);
        else if (r.type === 'iconSet') iconSet.add(col);
      }
    }
    return { dataBar, colorScale, iconSet };
  }, [sheet.cells]);

  const buildColFingerprint = useCallback((cols: Set<number>) => {
    if (cols.size === 0) return '';
    const parts: string[] = [];
    for (const cellId of Object.keys(sheet.cells)) {
      const ref = cellToRef(cellId);
      if (cols.has(ref.col)) {
        parts.push(`${cellId}:${getComputedValue(ref.row, ref.col)}`);
      }
    }
    return parts.join('|');
  }, [sheet.cells, getComputedValue]);

  const dataBarFingerprint = useMemo(() => buildColFingerprint(conditionalCols.dataBar), [buildColFingerprint, conditionalCols.dataBar]);
  const colorScaleFingerprint = useMemo(() => buildColFingerprint(conditionalCols.colorScale), [buildColFingerprint, conditionalCols.colorScale]);
  const iconSetFingerprint = useMemo(() => buildColFingerprint(conditionalCols.iconSet), [buildColFingerprint, conditionalCols.iconSet]);

  const dataBarPeersByCol = useMemo(() => {
    const map = new Map<number, number[]>();
    for (const col of conditionalCols.dataBar) map.set(col, columnDataBarPeerValues(sheet, col, getComputedValue));
    return map;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dataBarFingerprint]);

  const colorScalePeersByCol = useMemo(() => {
    const map = new Map<number, number[]>();
    for (const col of conditionalCols.colorScale) map.set(col, columnColorScalePeerValues(sheet, col, getComputedValue));
    return map;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [colorScaleFingerprint]);

  const iconSetPeersByCol = useMemo(() => {
    const map = new Map<number, number[]>();
    for (const col of conditionalCols.iconSet) map.set(col, columnIconSetPeerValues(sheet, col, getComputedValue));
    return map;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [iconSetFingerprint]);

  return { dataBarPeersByCol, colorScalePeersByCol, iconSetPeersByCol };
}

// ─── Column Resize Hook ───────────────────────────────────────────────────────

function useColumnResize(
  getColWidthFor: (col: number) => number,
  getActiveSheet: () => ReturnType<typeof useStore.getState>['getActiveSheet'] extends () => infer R ? R : never,
  getComputedValue: (row: number, col: number) => string,
  onCommit: (col: number, width: number) => void,
) {
  const [columnWidths, setColumnWidths] = useState<Record<number, number>>({});
  const resizeStartRef = useRef<{ col: number; startX: number; startWidth: number } | null>(null);

  const workbookId = useStore((s) => s.workbook.id);
  const activeSheetId = useStore((s) => s.activeSheetId);
  useEffect(() => { setColumnWidths({}); }, [workbookId, activeSheetId]);

  useEffect(() => () => {
    resizeStartRef.current = null;
    document.body.style.cursor = '';
    document.body.style.userSelect = '';
  }, []);

  const handleResizeEnd = useCallback((e: React.PointerEvent<HTMLDivElement>) => {
    const start = resizeStartRef.current;
    resizeStartRef.current = null;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    document.body.style.cursor = '';
    document.body.style.userSelect = '';
    if (!start) return;
    const finalWidth = clampColWidth(start.startWidth + (e.clientX - start.startX));
    if (finalWidth !== start.startWidth) onCommit(start.col, finalWidth);
    setColumnWidths((prev) => {
      const next = { ...prev };
      delete next[start.col];
      return next;
    });
  }, [onCommit]);

  const handleResizeStart = useCallback((col: number, e: React.PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Capture can fail for synthetic events; move/up still land on the handle.
    }
    resizeStartRef.current = { col, startX: e.clientX, startWidth: getColWidthFor(col) };
    document.body.style.cursor = 'col-resize';
    document.body.style.userSelect = 'none';
  }, [getColWidthFor]);

  const handleResizeMove = useCallback((e: React.PointerEvent<HTMLDivElement>) => {
    const start = resizeStartRef.current;
    if (!start) return;
    if ((e.buttons & 1) === 0) { handleResizeEnd(e); return; }
    setColumnWidths((prev) => ({
      ...prev,
      [start.col]: clampColWidth(start.startWidth + (e.clientX - start.startX)),
    }));
  }, [handleResizeEnd]);

  const handleAutoFitColumn = useCallback((col: number) => {
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.font = MEASURE_FONT;

    let maxWidth = MIN_COL_WIDTH;
    maxWidth = Math.max(maxWidth, ctx.measureText(colToLetter(col)).width + 24);

    const sheet = getActiveSheet();
    for (const [cellId, cellData] of Object.entries(sheet.cells)) {
      const ref = cellToRef(cellId);
      if (ref.col !== col) continue;
      const text = getComputedValue(ref.row, ref.col) || String(cellData.value ?? '');
      if (text) maxWidth = Math.max(maxWidth, ctx.measureText(text).width + 20);
    }

    onCommit(col, Math.ceil(Math.min(maxWidth, MAX_COL_WIDTH)));
  }, [getComputedValue, getActiveSheet, onCommit]);

  return { columnWidths, handleResizeStart, handleResizeMove, handleResizeEnd, handleAutoFitColumn };
}

// ─── Row Resize Hook ──────────────────────────────────────────────────────────

function useRowResize(getRowHeightFor: (row: number) => number, onCommit: (row: number, height: number) => void) {
  const [rowHeights, setRowHeights] = useState<Record<number, number>>({});
  const resizeStartRef = useRef<{ row: number; startY: number; startHeight: number } | null>(null);

  const workbookId = useStore((s) => s.workbook.id);
  const activeSheetId = useStore((s) => s.activeSheetId);
  useEffect(() => { setRowHeights({}); }, [workbookId, activeSheetId]);

  useEffect(() => () => {
    resizeStartRef.current = null;
    document.body.style.cursor = '';
    document.body.style.userSelect = '';
  }, []);

  const handleResizeEnd = useCallback((e: React.PointerEvent<HTMLDivElement>) => {
    const start = resizeStartRef.current;
    resizeStartRef.current = null;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    document.body.style.cursor = '';
    document.body.style.userSelect = '';
    if (!start) return;
    const finalHeight = clampRowHeight(start.startHeight + (e.clientY - start.startY));
    // Commit first so the store update and the local-overlay clear land in the
    // same paint. Clearing first would flash the old committed height for a frame.
    if (finalHeight !== start.startHeight) onCommit(start.row, finalHeight);
    setRowHeights((prev) => {
      const next = { ...prev };
      delete next[start.row];
      return next;
    });
  }, [onCommit]);

  const handleResizeMove = useCallback((e: React.PointerEvent<HTMLDivElement>) => {
    const start = resizeStartRef.current;
    if (!start) return;
    if ((e.buttons & 1) === 0) { handleResizeEnd(e); return; }
    setRowHeights((prev) => ({
      ...prev,
      [start.row]: clampRowHeight(start.startHeight + (e.clientY - start.startY)),
    }));
  }, [handleResizeEnd]);

  const handleResizeStart = useCallback((row: number, e: React.PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Capture can fail for synthetic/untrusted events; move/up still land on the handle.
    }
    resizeStartRef.current = { row, startY: e.clientY, startHeight: getRowHeightFor(row) };
    document.body.style.cursor = 'row-resize';
    document.body.style.userSelect = 'none';
  }, [getRowHeightFor]);

  return { rowHeights, handleResizeStart, handleResizeMove, handleResizeEnd };
}

// ─── Touch Adapter Hook ───────────────────────────────────────────────────────

interface TouchAdapterConfig {
  gridRef: React.RefObject<HTMLDivElement | null>;
  selectionManager: ReturnType<typeof useSelectionManager>;
  getColWidth: (col: number) => number;
  visibleRange: { startRow: number; endRow: number; startCol: number; endCol: number };
  visibleColOffsets: { offsets: number[]; baseOffset: number };
  rowOffsets: number[];
  /** For formula pointing: merged cells point at their top-left, ranges widen over merges. */
  mergeIndex: MergeIndex;
}

function useGridTouch({ gridRef, selectionManager, getColWidth, visibleRange, visibleColOffsets, rowOffsets, mergeIndex }: TouchAdapterConfig) {
  const getScrollOffset = useCallback(() => {
    if (!gridRef.current) return { scrollTop: 0, scrollLeft: 0 };
    return { scrollTop: gridRef.current.scrollTop, scrollLeft: gridRef.current.scrollLeft };
  }, [gridRef]);

  // Mid-formula, taps and touch-drags point at cells (like clicks/drags) instead of selecting;
  // a double-tap on the same cell just points again rather than starting a new edit there.
  const pointCell = (row: number, col: number) => ({ kind: 'cell' as const, row, col });
  const { handleTouchStart, handleTouchMove, handleTouchEnd, handleTouchCancel } = useTouch({
    onTap: (row, col, target) => {
      if (tryTouchPoint(pointCell(row, col), pointCell(row, col), target ?? null, mergeIndex)) return;
      selectionManager.handleCellClick(row, col, { preventDefault: () => {}, nativeEvent: new MouseEvent('click') } as React.MouseEvent);
    },
    onDoubleTap: (row, col, target) => {
      if (tryTouchPoint(pointCell(row, col), pointCell(row, col), target ?? null, mergeIndex)) return;
      selectionManager.handleCellDoubleClick(row, col);
    },
    onLongPress: (row, col, x, y) => selectionManager.handleContextMenu({ preventDefault: () => {}, clientX: x, clientY: y } as React.MouseEvent, row, col),
    onDragSelect: (row, col, start) => {
      if (start && tryTouchPoint(pointCell(start.row, start.col), pointCell(row, col), start.target, mergeIndex)) return;
      selectionManager.handleMouseMove(row, col, { buttons: 1 } as React.MouseEvent);
    },
    onDragEnd: selectionManager.handleMouseUp,
    rowOffsets,
    rowHeaderWidth: ROW_HEADER_WIDTH,
    colHeaderHeight: COL_HEADER_HEIGHT,
    getColWidth,
    getScrollOffset,
    visibleRange,
    colOffsets: visibleColOffsets,
  });

  const onTouchStart = useCallback((e: React.TouchEvent) => {
    const rect = gridRef.current?.getBoundingClientRect();
    if (rect) handleTouchStart(e, rect);
  }, [handleTouchStart, gridRef]);

  const onTouchMove = useCallback((e: React.TouchEvent) => {
    const rect = gridRef.current?.getBoundingClientRect();
    if (rect) handleTouchMove(e, rect);
  }, [handleTouchMove, gridRef]);

  const onTouchEnd = useCallback((e: React.TouchEvent) => {
    const rect = gridRef.current?.getBoundingClientRect();
    if (rect) handleTouchEnd(e, rect);
  }, [handleTouchEnd, gridRef]);

  const onTouchCancel = useCallback(() => { handleTouchCancel(); }, [handleTouchCancel]);

  return { onTouchStart, onTouchMove, onTouchEnd, onTouchCancel };
}

// ─── Freeze Pane Indicator ────────────────────────────────────────────────────

function FreezePaneIndicators({ frozenRows, frozenCols, frozenRowHeight, frozenColLeft }: {
  frozenRows: number;
  frozenCols: number;
  /** Total height of the frozen row block in display-row pixels. */
  frozenRowHeight: number;
  /** Total width of the frozen col block (incl. row header offset already applied by caller? no — full left edge). */
  frozenColLeft: number;
}) {
  return (
    <>
      {frozenRows > 0 && (
        <div className="absolute pointer-events-none z-[8]" style={{ top: frozenRowHeight + COL_HEADER_HEIGHT, left: 0, right: 0, height: 2, backgroundColor: '#3b82f6', opacity: 0.6 }} />
      )}
      {frozenCols > 0 && (
        <div className="absolute pointer-events-none z-[8]" style={{ top: 0, left: frozenColLeft, bottom: 0, width: 2, backgroundColor: '#3b82f6', opacity: 0.6 }} />
      )}
    </>
  );
}

// ─── Pending Action Bar ───────────────────────────────────────────────────────

interface PendingActionBarProps {
  description: string;
  changeCount: number;
  actionId: string;
  onApply: (id: string) => void;
  onReject: (id: string) => void;
}

function PendingActionBar({ description, changeCount, actionId, onApply, onReject }: PendingActionBarProps) {
  return (
    <div role="status" className="sticky bottom-0 left-0 right-0 z-40 flex items-center justify-between gap-3 px-3 py-2 bg-emerald-700 text-white shadow-lg border-t border-emerald-500">
      <div className="min-w-0 text-xs">
        <span className="font-bold tracking-wide">AI action staged: </span>
        <span className="font-medium text-emerald-100 truncate">{description}</span>
        <span className="ml-2 text-emerald-200">({changeCount} cell{changeCount === 1 ? '' : 's'})</span>
      </div>
      <div className="flex gap-2 shrink-0">
        <button type="button" className="flex items-center gap-1 px-3 py-1.5 text-xs font-semibold bg-white text-emerald-800 rounded-lg hover:bg-emerald-50 transition-colors" onClick={() => onApply(actionId)}>
          <Check size={12} /> Apply
        </button>
        <button type="button" className="flex items-center gap-1 px-3 py-1.5 text-xs font-semibold bg-emerald-900/40 text-white rounded-lg border border-emerald-400/50 hover:bg-emerald-900/60 transition-colors" onClick={() => onReject(actionId)}>
          <XCircle size={12} /> Reject
        </button>
      </div>
    </div>
  );
}

// ─── Column Header ────────────────────────────────────────────────────────────

/**
 * While a formula is being edited, a press anywhere on a header points at it, including the
 * hover-revealed filter/unhide buttons (the filter button sits over the header's centre even
 * while invisible). Only the resize handle keeps its own behaviour.
 */
const isResizeHandle = (t: EventTarget) => t instanceof Element && !!t.closest('[role="separator"]');

/** Swallow the click that follows a pointing press so neither the header nor its buttons act on it. */
const swallowPointedClick = (pointed: { current: boolean }) => (e: React.MouseEvent) => {
  if (!pointed.current) return;
  e.stopPropagation();
  e.preventDefault();
};

interface ColumnHeaderProps {
  col: number;
  width: number;
  isSelected: boolean;
  sortDirection?: 'asc' | 'desc' | null;
  isFiltered: boolean;
  /** The sheet's filter is on and this column is in its range: show the filter button. */
  showFilter: boolean;
  /** When set, pin this header under horizontal scroll (frozen columns). */
  stickyLeft?: number;
  unhideCols?: number[];
  onUnhideCols?: (cols: number[]) => void;
  onSelect: (col: number) => void;
  /** Formula pointing hook; true when the press inserted a reference (the click is then ignored). */
  onPoint?: (target: PointTarget, e: React.MouseEvent) => boolean;
  onResizeStart: (col: number, e: React.PointerEvent<HTMLDivElement>) => void;
  onResizeMove: (e: React.PointerEvent<HTMLDivElement>) => void;
  onResizeEnd: (e: React.PointerEvent<HTMLDivElement>) => void;
  onAutoFit: (col: number) => void;
}

function ColumnHeader({ col, width, isSelected, sortDirection, isFiltered, showFilter, stickyLeft, unhideCols, onUnhideCols, onSelect, onPoint, onResizeStart, onResizeMove, onResizeEnd, onAutoFit }: ColumnHeaderProps) {
  const pointed = useRef(false);
  return (
    <div
      role="columnheader"
      data-col-header={col}
      onMouseDown={(e) => {
        // Re-evaluated on every press so a drag that ends elsewhere can't swallow the next click.
        pointed.current = !isResizeHandle(e.target) && (onPoint?.({ kind: 'col', col }, e) ?? false);
      }}
      onClickCapture={swallowPointedClick(pointed)}
      aria-colindex={col + 2}
      className={`relative group shrink-0 border-b border-r border-gray-300 flex items-center justify-center text-[11px] font-medium cursor-pointer transition-colors ${
        isSelected
          ? 'bg-blue-100 text-blue-700 border-blue-300'
          : 'bg-gradient-to-b from-gray-50 to-gray-100 text-gray-500 hover:bg-gray-200'
      }`}
      style={{
        width,
        height: COL_HEADER_HEIGHT,
        ...(stickyLeft != null
          ? { position: 'sticky', left: stickyLeft, zIndex: 25 }
          : {}),
      }}
      onClick={() => onSelect(col)}
    >
      {colToLetter(col)}
      {sortDirection && <span className="ml-0.5 text-blue-500 text-[9px]">{sortDirection === 'asc' ? '▲' : '▼'}</span>}
      {showFilter && <ColumnFilterButton col={col} isFiltered={isFiltered} />}
      {unhideCols && unhideCols.length > 0 && onUnhideCols && (
        <button
          type="button"
          title={`Unhide columns ${colToLetter(unhideCols[0])}–${colToLetter(unhideCols[unhideCols.length - 1])}`}
          aria-label={`Unhide columns ${colToLetter(unhideCols[0])} to ${colToLetter(unhideCols[unhideCols.length - 1])}`}
          className="absolute -right-1.5 top-1/2 -translate-y-1/2 z-20 w-3 h-3 rounded-sm bg-blue-500 text-white text-[8px] leading-none flex items-center justify-center hover:bg-blue-600"
          onClick={(e) => {
            e.stopPropagation();
            onUnhideCols(unhideCols);
          }}
        >
          +
        </button>
      )}
      <div
        className="col-resize-handle absolute right-0 top-0 bottom-0 w-1.5 cursor-col-resize hover:bg-blue-400 opacity-0 group-hover:opacity-100 z-10 touch-none"
        onPointerDown={(e) => onResizeStart(col, e)}
        onPointerMove={onResizeMove}
        onPointerUp={onResizeEnd}
        onPointerCancel={onResizeEnd}
        onDoubleClick={(e) => { e.stopPropagation(); onAutoFit(col); }}
      />
    </div>
  );
}

// ─── Row Header ───────────────────────────────────────────────────────────────

interface RowHeaderProps {
  row: number;
  height: number;
  isSelected: boolean;
  /** Raise above frozen body cells when this header is in a sticky frozen row. */
  stickyZIndex?: number;
  /** Hidden sheet rows between this row and the next displayed row. */
  unhideRows?: number[];
  onUnhideRows?: (rows: number[]) => void;
  onSelect: (row: number) => void;
  /** Formula pointing hook; true when the press inserted a reference (the click is then ignored). */
  onPoint?: (target: PointTarget, e: React.MouseEvent) => boolean;
  onResizeStart: (row: number, e: React.PointerEvent<HTMLDivElement>) => void;
  onResizeMove: (e: React.PointerEvent<HTMLDivElement>) => void;
  onResizeEnd: (e: React.PointerEvent<HTMLDivElement>) => void;
  onAutoFit: (row: number) => void;
}

function RowHeader({ row, height, isSelected, stickyZIndex = 10, unhideRows, onUnhideRows, onSelect, onPoint, onResizeStart, onResizeMove, onResizeEnd, onAutoFit }: RowHeaderProps) {
  const pointed = useRef(false);
  return (
    <div
      role="rowheader"
      data-row-header={row}
      onMouseDown={(e) => {
        pointed.current = !isResizeHandle(e.target) && (onPoint?.({ kind: 'row', row }, e) ?? false);
      }}
      onClickCapture={swallowPointedClick(pointed)}
      aria-colindex={1}
      className={`group shrink-0 border-b border-r border-gray-300 flex items-center justify-center text-[11px] font-medium cursor-pointer transition-colors sticky left-0 ${
        isSelected
          ? 'bg-blue-100 text-blue-700 border-blue-300'
          : 'bg-gradient-to-r from-gray-50 to-gray-100 text-gray-500 hover:bg-gray-200'
      }`}
      style={{ width: ROW_HEADER_WIDTH, height, zIndex: stickyZIndex, position: 'sticky' }}
      onClick={() => onSelect(row)}
    >
      {row + 1}
      {unhideRows && unhideRows.length > 0 && onUnhideRows && (
        <button
          type="button"
          title={`Unhide rows ${unhideRows[0] + 1}–${unhideRows[unhideRows.length - 1] + 1}`}
          aria-label={`Unhide rows ${unhideRows[0] + 1} to ${unhideRows[unhideRows.length - 1] + 1}`}
          className="absolute -bottom-1.5 left-1/2 -translate-x-1/2 z-20 w-3 h-3 rounded-sm bg-blue-500 text-white text-[8px] leading-none flex items-center justify-center hover:bg-blue-600"
          onClick={(e) => {
            e.stopPropagation();
            onUnhideRows(unhideRows);
          }}
        >
          +
        </button>
      )}
      <div
        className="row-resize-handle absolute bottom-0 left-0 right-0 h-1.5 cursor-row-resize hover:bg-blue-400 opacity-0 group-hover:opacity-100 z-10 touch-none"
        role="separator"
        aria-orientation="horizontal"
        aria-label={`Resize row ${row + 1}`}
        title="Drag to resize · double-click to autofit wrapped text"
        onPointerDown={(e) => onResizeStart(row, e)}
        onPointerMove={onResizeMove}
        onPointerUp={onResizeEnd}
        onPointerCancel={onResizeEnd}
        onDoubleClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
          onAutoFit(row);
        }}
        onClick={(e) => e.stopPropagation()}
      />
    </div>
  );
}

// ─── Main Component ───────────────────────────────────────────────────────────

/** Stable module-level selector so the grid subscribes to the pending action only. */
const selectPendingPreviewActionFromState = (s: AppState) => selectPendingPreviewAction(s.messages)

export function SpreadsheetGrid() {
  // Narrow subscription: active sheet + filters/UI flags the grid paints.
  // Bare useStore() re-rendered on every toast/panel/chat token.
  const {
    sheet,
    setCellValue,
    pushHistory,
    getActiveSheet,
    getComputedValue,
    activeFilters,
    filterOn,
    activeSortConfig,
    applyAction,
    rejectAction,
    showFindReplace,
    setShowFindReplace,
    unhideRows,
    unhideCols,
    showGridlines,
  } = useStore(
    useShallow((s: AppState) => ({
      sheet: s.getActiveSheet(),
      setCellValue: s.setCellValue,
      pushHistory: s.pushHistory,
      getActiveSheet: s.getActiveSheet,
      getComputedValue: s.getComputedValue,
      activeFilters: s.activeFilters,
      filterOn: s.filterOn,
      activeSortConfig: s.activeSortConfig,
      applyAction: s.applyAction,
      rejectAction: s.rejectAction,
      showFindReplace: s.showFindReplace,
      setShowFindReplace: s.setShowFindReplace,
      unhideRows: s.unhideRows,
      unhideCols: s.unhideCols,
      showGridlines: s.showGridlines,
    })),
  );

  // Pending preview ACTION only — not the whole messages array (tokens).
  const pendingAction = useStore(selectPendingPreviewActionFromState);

  const notesService = getCellNotesService();

  const pendingPreview = useMemo(() => buildPendingPreview(pendingAction), [pendingAction]);

  // Conditional format caches
  const { dataBarPeersByCol, colorScalePeersByCol, iconSetPeersByCol } = useConditionalFormatPeers(sheet, getComputedValue);

  // Column widths: local overrides during drag, store commit on pointerup / autofit.
  const committedGetColWidth = useCallback((col: number) => {
    return sheet.columnWidths[col] || DEFAULT_CELL_WIDTH;
  }, [sheet.columnWidths]);

  const commitColumnWidth = useCallback((col: number, w: number) => {
    useStore.getState().setColumnWidth(col, w);
  }, []);

  const resizeState = useColumnResize(committedGetColWidth, getActiveSheet, getComputedValue, commitColumnWidth);

  const resolvedGetColWidth = useCallback((col: number) => {
    return resizeState.columnWidths[col] || sheet.columnWidths[col] || DEFAULT_CELL_WIDTH;
  }, [resizeState.columnWidths, sheet.columnWidths]);

  // Row resize: local overrides give live feedback during the drag, then a
  // single store commit writes the final height (undoable) on pointerup.
  const committedGetRowHeight = useCallback((row: number) => getRowHeight(sheet.rowHeights, row), [sheet.rowHeights]);

  const commitRowHeight = useCallback((row: number, h: number) => {
    useStore.getState().setRowHeight(row, h);
  }, []);

  const autoFitRow = useCallback((row: number) => {
    useStore.getState().autoFitRows([row]);
  }, []);

  const rowResize = useRowResize(committedGetRowHeight, commitRowHeight);

  const resolvedRowHeights = useMemo(() => {
    if (Object.keys(rowResize.rowHeights).length === 0) return sheet.rowHeights;
    return { ...sheet.rowHeights, ...rowResize.rowHeights };
  }, [sheet.rowHeights, rowResize.rowHeights]);

  const resolvedGetRowHeight = useCallback(
    (row: number) => getRowHeight(resolvedRowHeights, row),
    [resolvedRowHeights],
  );

  const viewportSheet = useMemo(() => {
    if (Object.keys(rowResize.rowHeights).length === 0) return sheet;
    return { ...sheet, rowHeights: resolvedRowHeights };
  }, [sheet, resolvedRowHeights, rowResize.rowHeights]);

  // Merged-cell index for the active sheet
  const mergeIndex = useMemo(() => buildMergeIndex(sheet.mergedCells), [sheet.mergedCells]);

  const mergeSpanWidth = useCallback((m: MergeRange) => {
    let w = 0;
    for (let c = m.startCol; c <= m.endCol; c++) w += resolvedGetColWidth(c);
    return w;
  }, [resolvedGetColWidth]);

  // Pixel boxes for multi-row merges, drawn behind the cells so the anchor's
  // text/format stay visible while the box unifies the covered region.
  const multiRowMergeBoxes = useMemo(() => {
    const boxes: Array<{ top: number; left: number; width: number; height: number; bg: string; borderColor: string }> = [];
    for (const range of mergeIndex.anchors.values()) {
      if (range.startRow === range.endRow) continue;
      let top = 0;
      for (let r = 0; r < range.startRow; r++) top += resolvedGetRowHeight(r);
      let height = 0;
      for (let r = range.startRow; r <= range.endRow; r++) height += resolvedGetRowHeight(r);
      let left = 0;
      for (let c = 0; c < range.startCol; c++) left += resolvedGetColWidth(c);
      let width = 0;
      for (let c = range.startCol; c <= range.endCol; c++) width += resolvedGetColWidth(c);
      const anchorCell = sheet.cells[refToCell(range.startRow, range.startCol)];
      const bg = anchorCell?.format?.bgColor || '#ffffff';
      const bottomBorder = anchorCell?.format?.borders?.bottom;
      const match = /solid|dashed|dotted\s+(.+)$/.exec(String(bottomBorder ?? ''));
      const borderColor = match?.[1]?.trim() || '#b0b0b0';
      boxes.push({ top, left, width, height, bg, borderColor });
    }
    return boxes;
  }, [mergeIndex, sheet.cells, resolvedGetRowHeight, resolvedGetColWidth]);

  // Viewport (virtualization)
  const viewport = useGridViewport({
    sheet: viewportSheet,
    getComputedValue,
    activeFilters,
    getColWidth: resolvedGetColWidth,
  });

  // Selection & editing
  const scrollCellIntoView = useCallback((row: number, col: number) => {
    const gridEl = viewport.gridRef.current;
    if (!gridEl) return;

    const frozenRows = viewport.frozenRows;
    const frozenCols = viewport.frozenCols;
    const displayRow = viewport.displayRows ? viewport.displayRows.indexOf(row) : row;
    if (displayRow < 0) return;
    const displayCol = viewport.displayCols ? viewport.displayCols.indexOf(col) : col;
    if (displayCol < 0) return;

    const cellTop = viewport.rowOffsets[displayRow] ?? 0;
    const cellBottom = viewport.rowOffsets[displayRow + 1] ?? cellTop;
    const freezeTop = viewport.rowOffsets[frozenRows] ?? 0;
    const { scrollTop, clientHeight } = gridEl;
    const topInset = displayRow < frozenRows ? 0 : freezeTop;

    if (cellBottom > scrollTop + clientHeight) gridEl.scrollTop = cellBottom - clientHeight;
    else if (cellTop < scrollTop + topInset) gridEl.scrollTop = Math.max(0, cellTop - topInset);

    let cellLeft = 0;
    for (let d = 0; d < displayCol; d++) {
      const actual = viewport.displayCols ? viewport.displayCols[d] : d;
      cellLeft += resolvedGetColWidth(actual);
    }
    const cellRight = cellLeft + resolvedGetColWidth(col);
    let freezeLeft = 0;
    for (let d = 0; d < frozenCols; d++) {
      const actual = viewport.displayCols ? viewport.displayCols[d] : d;
      freezeLeft += resolvedGetColWidth(actual);
    }
    const { scrollLeft, clientWidth } = gridEl;
    const leftInset = displayCol < frozenCols ? 0 : freezeLeft;

    if (cellRight > scrollLeft + clientWidth) gridEl.scrollLeft = cellRight - clientWidth;
    else if (cellLeft < scrollLeft + leftInset) gridEl.scrollLeft = Math.max(0, cellLeft - leftInset);
  }, [viewport.gridRef, viewport.frozenRows, viewport.frozenCols, viewport.displayRows, viewport.displayCols, viewport.rowOffsets, resolvedGetColWidth]);

  // Reveal requests from outside the grid (chat find/go-to, Go To dialog, name
  // box, Find & Replace) use the same geometry as keyboard navigation. The ref
  // keeps the effect keyed on the request alone: re-running it when geometry
  // changes would yank the view back to an old target after a column resize.
  const revealRequest = useStore((s) => s.revealRequest);
  const scrollCellIntoViewRef = useRef(scrollCellIntoView);
  scrollCellIntoViewRef.current = scrollCellIntoView;
  useEffect(() => {
    if (revealRequest) scrollCellIntoViewRef.current(revealRequest.row, revealRequest.col);
  }, [revealRequest]);

  // Cumulative pixel offsets in *display* space for point→cell mapping.
  const displayColOffsets = useMemo(() => {
    const count = viewport.displayColCount;
    const offs = new Array<number>(count + 1);
    let acc = 0;
    for (let d = 0; d < count; d++) {
      offs[d] = acc;
      const actual = viewport.displayCols ? viewport.displayCols[d] : d;
      acc += resolvedGetColWidth(actual);
    }
    offs[count] = acc;
    return offs;
  }, [viewport.displayColCount, viewport.displayCols, resolvedGetColWidth]);

  const pointToCellInViewport = useCallback((clientX: number, clientY: number) => {
    const gridEl = viewport.gridRef.current;
    if (!gridEl) return { row: 0, col: 0 };
    const rect = gridEl.getBoundingClientRect();
    const hit = pointToCell(clientX, clientY, {
      gridLeft: rect.left,
      gridTop: rect.top,
      scrollLeft: gridEl.scrollLeft,
      scrollTop: gridEl.scrollTop,
      rowHeaderWidth: ROW_HEADER_WIDTH,
      colHeaderHeight: COL_HEADER_HEIGHT,
      rowOffsets: viewport.rowOffsets,
      colOffsets: displayColOffsets,
      totalRows: viewport.displayRowCount,
      totalCols: viewport.displayColCount,
    });
    return {
      row: viewport.displayRows ? (viewport.displayRows[hit.row] ?? hit.row) : hit.row,
      col: viewport.displayCols ? (viewport.displayCols[hit.col] ?? hit.col) : hit.col,
    };
  }, [viewport.gridRef, viewport.rowOffsets, viewport.displayRowCount, viewport.displayColCount, viewport.displayRows, viewport.displayCols, displayColOffsets]);

  // Drag hit-test for formula pointing: real cells/headers first (exact under frozen panes), then
  // geometry for merge-covered placeholders and merge boxes, which carry no cell id.
  const resolvePointAt = useCallback((x: number, y: number): PointTarget | null => {
    const hit = targetAtPoint(x, y);
    if (hit) return hit;
    const el = viewport.gridRef.current;
    if (!el) return null;
    const r = el.getBoundingClientRect();
    if (x < r.left + ROW_HEADER_WIDTH || y < r.top + COL_HEADER_HEIGHT || x > r.right || y > r.bottom) return null;
    return { kind: 'cell', ...pointToCellInViewport(x, y) };
  }, [viewport.gridRef, pointToCellInViewport]);

  // The grid's cell area in client pixels (headers excluded), for drag auto-scroll.
  const getScrollArea = useCallback(() => {
    const el = viewport.gridRef.current;
    if (!el) return null;
    const r = el.getBoundingClientRect();
    return {
      el,
      top: r.top + COL_HEADER_HEIGHT,
      left: r.left + ROW_HEADER_WIDTH,
      right: r.left + el.clientWidth,
      bottom: r.top + el.clientHeight,
    };
  }, [viewport.gridRef]);

  const onEditStartRef = useRef<() => void>(() => {});

  const selectionManager = useSelectionManager({
    TOTAL_ROWS: viewport.TOTAL_ROWS,
    TOTAL_COLS: viewport.TOTAL_COLS,
    pushHistory,
    setShowFindReplace,
    findLastDataRow,
    scrollCellIntoView,
    onEditStart: () => onEditStartRef.current(),
    pointToCellInViewport,
    getScrollArea,
  });

  const editingController = useEditingController({
    setEditingCell: selectionManager.setEditingCell,
    setEditValue: selectionManager.setEditValue,
    setSelection: selectionManager.setSelection,
    focusGrid: () => viewport.gridRef.current?.focus({ preventScroll: true }),
  });

  onEditStartRef.current = () => {
    const focusEditorInput = () => {
      const input = editingController.inputRef.current;
      if (!input) return false;
      input.focus();
      input.setSelectionRange(input.value.length, input.value.length);
      return true;
    };
    // The editor input commits asynchronously after the store update; focus it on
    // the first frame where it exists so iOS still treats it as gesture-initiated.
    if (focusEditorInput()) return;
    let attempts = 0;
    const retry = () => {
      if (!focusEditorInput() && ++attempts < 3) requestAnimationFrame(retry);
    };
    requestAnimationFrame(retry);
  };

  // Fill-handle position (bottom-right corner of the selection) + live preview rect.
  const freezeTopPx = viewport.rowOffsets[viewport.frozenRows] ?? 0;
  const freezeLeftPx = useMemo(() => {
    let w = 0;
    for (let d = 0; d < viewport.frozenCols; d++) {
      const actual = viewport.displayCols ? viewport.displayCols[d] : d;
      w += resolvedGetColWidth(actual);
    }
    return w;
  }, [viewport.frozenCols, viewport.displayCols, resolvedGetColWidth]);

  const actualColAt = useCallback((displayCol: number) => (
    viewport.displayCols ? viewport.displayCols[displayCol] : displayCol
  ), [viewport.displayCols]);

  const displayColStickyLeft = useCallback((displayCol: number) => {
    let left = ROW_HEADER_WIDTH;
    for (let d = 0; d < displayCol; d++) left += resolvedGetColWidth(actualColAt(d));
    return left;
  }, [actualColAt, resolvedGetColWidth]);

  const fillHandlePos = useMemo(() => {
    const sel = selectionManager.selection;
    if (!sel || editingController.editingCell) return null;
    const rowSpan = visibleContentSpan({
      displayIndices: viewport.displayRows,
      totalCount: viewport.TOTAL_ROWS,
      start: sel.startRow,
      end: sel.endRow,
      getSize: resolvedGetRowHeight,
    });
    const colSpan = visibleContentSpan({
      displayIndices: viewport.displayCols,
      totalCount: viewport.TOTAL_COLS,
      start: sel.startCol,
      end: sel.endCol,
      getSize: resolvedGetColWidth,
    });
    if (!rowSpan || !colSpan) return null;
    const contentTop = rowSpan.offset + rowSpan.size - 5;
    const contentLeft = colSpan.offset + colSpan.size - 5;
    const inFrozenRow = contentTop < freezeTopPx;
    const inFrozenCol = contentLeft < freezeLeftPx;
    return {
      top: COL_HEADER_HEIGHT + contentTop,
      left: ROW_HEADER_WIDTH + contentLeft,
      sticky: inFrozenRow || inFrozenCol,
      contentTop,
      contentLeft,
    };
  }, [selectionManager.selection, editingController.editingCell, resolvedGetRowHeight, resolvedGetColWidth, freezeTopPx, freezeLeftPx, viewport.displayRows, viewport.displayCols, viewport.TOTAL_ROWS, viewport.TOTAL_COLS]);

  const fillPreviewRect = useMemo(() => {
    const sel = selectionManager.selection;
    const target = selectionManager.fillTarget;
    if (!sel || !target) return null;
    const sr0 = Math.min(sel.startRow, sel.endRow);
    const sr1 = Math.max(sel.startRow, sel.endRow);
    const sc0 = Math.min(sel.startCol, sel.endCol);
    const sc1 = Math.max(sel.startCol, sel.endCol);
    const endRow = Math.max(sr1, target.row);
    const endCol = Math.max(sc1, target.col);
    if (endRow <= sr1 && endCol <= sc1) return null;
    const rowSpan = visibleContentSpan({
      displayIndices: viewport.displayRows,
      totalCount: viewport.TOTAL_ROWS,
      start: sr0,
      end: endRow,
      getSize: resolvedGetRowHeight,
    });
    const colSpan = visibleContentSpan({
      displayIndices: viewport.displayCols,
      totalCount: viewport.TOTAL_COLS,
      start: sc0,
      end: endCol,
      getSize: resolvedGetColWidth,
    });
    if (!rowSpan || !colSpan) return null;
    return { top: rowSpan.offset, left: colSpan.offset, width: colSpan.size, height: rowSpan.size };
  }, [selectionManager.selection, selectionManager.fillTarget, resolvedGetRowHeight, resolvedGetColWidth, viewport.displayRows, viewport.displayCols, viewport.TOTAL_ROWS, viewport.TOTAL_COLS]);

  const selectionContentRect = useMemo(() => {
    const sel = selectionManager.selection;
    if (!sel || editingController.editingCell) return null;
    const rowSpan = visibleContentSpan({
      displayIndices: viewport.displayRows,
      totalCount: viewport.TOTAL_ROWS,
      start: Math.min(sel.startRow, sel.endRow),
      end: Math.max(sel.startRow, sel.endRow),
      getSize: resolvedGetRowHeight,
    });
    const colSpan = visibleContentSpan({
      displayIndices: viewport.displayCols,
      totalCount: viewport.TOTAL_COLS,
      start: Math.min(sel.startCol, sel.endCol),
      end: Math.max(sel.startCol, sel.endCol),
      getSize: resolvedGetColWidth,
    });
    if (!rowSpan || !colSpan) return null;
    return { top: rowSpan.offset, left: colSpan.offset, width: colSpan.size, height: rowSpan.size };
  }, [selectionManager.selection, editingController.editingCell, resolvedGetRowHeight, resolvedGetColWidth, viewport.displayRows, viewport.displayCols, viewport.TOTAL_ROWS, viewport.TOTAL_COLS]);

  const relocatePreviewRect = useMemo(() => {
    const sel = selectionManager.selection;
    const target = selectionManager.relocateTarget;
    if (!sel || !target) return null;
    const sr0 = Math.min(sel.startRow, sel.endRow);
    const sr1 = Math.max(sel.startRow, sel.endRow);
    const sc0 = Math.min(sel.startCol, sel.endCol);
    const sc1 = Math.max(sel.startCol, sel.endCol);
    if (target.row === sr0 && target.col === sc0) return null;
    const rowSpan = visibleContentSpan({
      displayIndices: viewport.displayRows,
      totalCount: viewport.TOTAL_ROWS,
      start: target.row,
      end: target.row + (sr1 - sr0),
      getSize: resolvedGetRowHeight,
    });
    const colSpan = visibleContentSpan({
      displayIndices: viewport.displayCols,
      totalCount: viewport.TOTAL_COLS,
      start: target.col,
      end: target.col + (sc1 - sc0),
      getSize: resolvedGetColWidth,
    });
    if (!rowSpan || !colSpan) return null;
    return { top: rowSpan.offset, left: colSpan.offset, width: colSpan.size, height: rowSpan.size };
  }, [selectionManager.selection, selectionManager.relocateTarget, resolvedGetRowHeight, resolvedGetColWidth, viewport.displayRows, viewport.displayCols, viewport.TOTAL_ROWS, viewport.TOTAL_COLS]);

  const handleCellMouseDown = useCallback((row: number, col: number, e: React.MouseEvent) => {
    if (e.button === 0 && (e.ctrlKey || e.metaKey)) {
      const link = sheet.cells[refToCell(row, col)]?.hyperlink?.url
      if (link) {
        e.preventDefault()
        e.stopPropagation()
        openHyperlink(link)
        return
      }
    }
    if (e.button === 0 && selectionContentRect) {
      const gridEl = viewport.gridRef.current;
      if (gridEl) {
        const bounds = gridEl.getBoundingClientRect();
        const contentX = e.clientX - bounds.left + gridEl.scrollLeft - ROW_HEADER_WIDTH;
        const contentY = e.clientY - bounds.top + gridEl.scrollTop - COL_HEADER_HEIGHT;
        if (hitSelectionBorder({ x: contentX, y: contentY, rect: selectionContentRect })) {
          selectionManager.handleRelocatePointerDown(e);
          return;
        }
      }
    }
    if (tryStartPoint({ kind: 'cell', row, col }, e, { merges: mergeIndex, resolveAt: resolvePointAt })) return;
    selectionManager.handleMouseDown(row, col, e);
  }, [selectionContentRect, selectionManager, viewport.gridRef, sheet.cells, mergeIndex, resolvePointAt]);

  // Pointing from a column/row header (B:B, 3:3); the header suppresses its own click when this returns true.
  const handleHeaderPoint = useCallback(
    (target: PointTarget, e: React.MouseEvent) => tryStartPoint(target, e, { merges: mergeIndex, resolveAt: resolvePointAt }),
    [mergeIndex, resolvePointAt],
  );


  // Touch support
  const touch = useGridTouch({
    gridRef: viewport.gridRef,
    selectionManager,
    getColWidth: resolvedGetColWidth,
    visibleRange: viewport.visibleRange,
    visibleColOffsets: viewport.visibleColOffsets,
    rowOffsets: viewport.rowOffsets,
    mergeIndex,
  });

  // While the filter is on, every column of the data range gets a button (Excel's AutoFilter
  // range); on an empty sheet that is every column. A filtered column always keeps its button.
  const filterLastCol = Object.keys(sheet.cells).length > 0 ? viewport.lastDataCol : viewport.TOTAL_COLS - 1;
  const showFilterButton = (col: number) =>
    (filterOn && col <= filterLastCol) || activeFilters.some((f) => f.column === col);

  // ─── Helpers for selection state ────────────────────────────────────────────

  const isColSelected = useCallback((col: number) => {
    if (!selectionManager.selection) return false;
    return col >= Math.min(selectionManager.selection.startCol, selectionManager.selection.endCol) &&
           col <= Math.max(selectionManager.selection.startCol, selectionManager.selection.endCol);
  }, [selectionManager.selection]);

  const isRowSelected = useCallback((row: number) => {
    if (!selectionManager.selection) return false;
    return row >= Math.min(selectionManager.selection.startRow, selectionManager.selection.endRow) &&
           row <= Math.max(selectionManager.selection.startRow, selectionManager.selection.endRow);
  }, [selectionManager.selection]);

  // Combined keyboard handler: editing keys first, then selection/navigation
  const handleGridKeyDown = useCallback((e: React.KeyboardEvent) => {
    if (useStore.getState().editingCell) {
      editingController.handleKeyDown(e);
      return;
    }
    selectionManager.handleKeyDown(e);
  }, [editingController, selectionManager]);

  const { frozenRows, frozenCols } = viewport;

  // The edit may belong to another sheet while pointing across sheets: only that sheet shows the
  // in-cell editor, and unqualified refs in the formula resolve against it.
  const editingSheetId = useStore((s) => s.editingSheetId);
  const editingSheetName = useStore((s) => s.workbook.sheets.find((sh) => sh.id === s.editingSheetId)?.name);
  const editsThisSheet = editingSheetId === sheet.id;

  // References in the formula being edited, outlined on the grid.
  const editRefs = useMemo(
    () => editingController.editingCell && editingController.editValue.startsWith('=')
      ? extractFormulaRefs(editingController.editValue)
      : [],
    [editingController.editingCell, editingController.editValue],
  );

  const renderDataCell = (row: number, col: number, rowHeight: number, stickyLeft: number | null, stickyZ: number) => {
    const cellId = refToCell(row, col);
    const merge = mergeIndex.byCell.get(cellId);
    const isMergeCell = merge != null;
    const isMergeHead = isMergeCell && isMergeAnchor(mergeIndex, row, col);
    const singleRowMerge = isMergeCell && merge.startRow === merge.endRow;

    if (isMergeCell && !isMergeHead && singleRowMerge && row === merge.startRow) return null;

    const colWidth = isMergeHead && singleRowMerge
      ? mergeSpanWidth(merge)
      : resolvedGetColWidth(col);

    if (isMergeCell && !isMergeHead) {
      return (
        <div
          key={col}
          className="shrink-0"
          style={{
            width: colWidth,
            height: rowHeight,
            ...(stickyLeft != null
              ? { position: 'sticky', left: stickyLeft, zIndex: stickyZ }
              : {}),
          }}
          aria-hidden="true"
          // Covered cell of a multi-row merge: act on the merge anchor (select it, or point at it).
          onMouseDown={(e) => handleCellMouseDown(merge.startRow, merge.startCol, e)}
        />
      );
    }

    const selected = selectionManager.isSelected(row, col);
    const active = selectionManager.isActiveCell(row, col);
    const crosshair = !active && !selected && selectionManager.selection != null &&
      (row === selectionManager.selection.startRow || col === selectionManager.selection.startCol);

    return (
      <GridCell
        key={col}
        row={row}
        col={col}
        cellId={cellId}
        cellData={sheet.cells[cellId]}
        computed={getComputedValue(row, col)}
        colWidth={colWidth}
        cellHeight={rowHeight}
        isEditing={editsThisSheet && editingController.editingCell === cellId}
        isActive={active}
        isSelected={selected}
        isCrosshair={crosshair}
        mergeBoxed={isMergeCell && isMergeHead && merge.endRow > merge.startRow}
        refShadow={editRefs.length ? refHighlightShadow(editRefs, row, col, sheet.name, editingSheetName) : undefined}
        editValue={editsThisSheet && editingController.editingCell === cellId ? editingController.editValue : ''}
        hasNote={notesService.hasNote(sheet.id, cellId)}
        noteText={notesService.getNote(sheet.id, cellId)?.text ?? ''}
        pendingChange={pendingPreview?.changeByCell.get(cellId) ?? null}
        dataBarPeers={dataBarPeersByCol.get(col) ?? []}
        colorScalePeers={colorScalePeersByCol.get(col) ?? []}
        iconSetPeers={iconSetPeersByCol.get(col) ?? []}
        editContainerRef={editingController.editContainerRef}
        inputRef={editingController.inputRef}
        stickyLeft={stickyLeft ?? undefined}
        stickyZIndex={stickyLeft != null ? stickyZ : undefined}
        showGridlines={showGridlines}
        onMouseDown={handleCellMouseDown}
        onMouseMove={selectionManager.handleMouseMove}
        onDoubleClick={selectionManager.handleCellDoubleClick}
        onContextMenu={selectionManager.handleContextMenu}
        onEditChange={editingController.setEditValue}
        onEditBlur={editingController.handleEditBlur}
        onCheckboxToggle={(cid, cd) => {
          pushHistory('Toggle checkbox');
          setCellValue(cid, getCheckboxToggleValue(cd));
        }}
      />
    );
  };

  const renderRowColumns = (row: number, rowHeight: number, isFrozenRow: boolean) => {
    const frozenZ = isFrozenRow ? 14 : 11;
    return (
      <>
        {Array.from({ length: frozenCols }, (_, displayCol) =>
          renderDataCell(
            row,
            actualColAt(displayCol),
            rowHeight,
            displayColStickyLeft(displayCol),
            frozenZ,
          ),
        )}

        {viewport.visibleColOffsets.baseOffset > 0 && (
          <div style={{ width: viewport.visibleColOffsets.baseOffset, height: rowHeight, flexShrink: 0 }} />
        )}

        {Array.from({ length: Math.max(0, viewport.visibleRange.endCol - viewport.visibleRange.startCol + 1) }, (_, j) => {
          const displayCol = viewport.visibleRange.startCol + j;
          return renderDataCell(row, actualColAt(displayCol), rowHeight, null, 0);
        })}
      </>
    );
  };

  const gapAfter = useCallback((actual: number, nextActual: number | undefined) => {
    if (nextActual == null || nextActual <= actual + 1) return undefined;
    const gap: number[] = [];
    for (let i = actual + 1; i < nextActual; i++) gap.push(i);
    return gap;
  }, []);

  const handleUnhideRows = useCallback((rows: number[]) => {
    pushHistory('Unhide rows');
    unhideRows(rows);
  }, [pushHistory, unhideRows]);

  const handleUnhideCols = useCallback((cols: number[]) => {
    pushHistory('Unhide columns');
    unhideCols(cols);
  }, [pushHistory, unhideCols]);

  const renderGridRow = (displayIndex: number, stickyTop: number | null) => {
    const row = viewport.displayRows ? viewport.displayRows[displayIndex] : displayIndex;
    if (row == null) return null;

    const rowHeight = resolvedGetRowHeight(row);
    const isFrozenRow = stickyTop != null;
    const nextRow = viewport.displayRows
      ? viewport.displayRows[displayIndex + 1]
      : displayIndex + 1 < viewport.displayRowCount ? displayIndex + 1 : undefined;
    const unhideGap = gapAfter(row, nextRow);

    return (
      <div
        key={`${displayIndex}-${row}`}
        className="flex"
        role="row"
        aria-rowindex={row + 2}
        style={{
          height: rowHeight,
          ...(isFrozenRow
            ? {
                position: 'sticky',
                top: stickyTop,
                zIndex: 12,
              }
            : {}),
        }}
      >
        <RowHeader
          row={row}
          height={rowHeight}
          isSelected={isRowSelected(row)}
          stickyZIndex={isFrozenRow ? 15 : 10}
          unhideRows={unhideGap}
          onUnhideRows={handleUnhideRows}
          onSelect={selectionManager.handleRowSelect}
          onPoint={handleHeaderPoint}
          onResizeStart={rowResize.handleResizeStart}
          onResizeMove={rowResize.handleResizeMove}
          onResizeEnd={rowResize.handleResizeEnd}
          onAutoFit={autoFitRow}
        />
        {renderRowColumns(row, rowHeight, isFrozenRow)}
      </div>
    );
  };

  // ─── Render ─────────────────────────────────────────────────────────────────

  return (
    <div
      ref={viewport.gridRef}
      data-spreadsheet-grid
      role="grid"
      aria-label="Spreadsheet grid"
      aria-rowcount={viewport.TOTAL_ROWS}
      aria-colcount={viewport.TOTAL_COLS}
      className="flex-1 overflow-auto relative touch-pan-x touch-pan-y focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-blue-400/60"
      tabIndex={0}
      onKeyDown={handleGridKeyDown}
      onMouseUp={selectionManager.handleMouseUp}
      onTouchStart={touch.onTouchStart}
      onTouchMove={touch.onTouchMove}
      onTouchEnd={touch.onTouchEnd}
      onTouchCancel={touch.onTouchCancel}
      style={{ outline: 'none', userSelect: 'none', WebkitOverflowScrolling: 'touch' }}
    >
      <div style={{ width: ROW_HEADER_WIDTH + viewport.totalWidth, height: COL_HEADER_HEIGHT + viewport.totalHeight, position: 'relative', isolation: 'isolate' }}>

        {/* ── Sticky column header row ─────────────────────────────────────── */}
        <div
          className="flex"
          style={{ position: 'sticky', top: 0, height: COL_HEADER_HEIGHT, zIndex: 20, width: ROW_HEADER_WIDTH + viewport.totalWidth }}
        >
          <div
            role="columnheader"
            aria-label="Select all"
            className="shrink-0 border-b border-r border-gray-300 bg-gray-100 flex items-center justify-center text-[10px] text-gray-400 font-medium cursor-pointer hover:bg-gray-200 sticky left-0 z-30"
            style={{ width: ROW_HEADER_WIDTH, height: COL_HEADER_HEIGHT }}
            onClick={() => useStore.getState().setSelection({ startRow: 0, startCol: 0, endRow: viewport.TOTAL_ROWS - 1, endCol: viewport.TOTAL_COLS - 1 })}
          >
            ▾
          </div>

          {Array.from({ length: frozenCols }, (_, displayCol) => {
            const col = actualColAt(displayCol);
            const nextDisplayActual = displayCol + 1 < viewport.displayColCount
              ? actualColAt(displayCol + 1)
              : undefined;
            return (
              <ColumnHeader
                key={`fz-${col}`}
                col={col}
                width={resolvedGetColWidth(col)}
                isSelected={isColSelected(col)}
                sortDirection={activeSortConfig?.column === col ? activeSortConfig.direction : null}
                isFiltered={activeFilters.some((f) => f.column === col)}
                showFilter={showFilterButton(col)}
                stickyLeft={displayColStickyLeft(displayCol)}
                unhideCols={gapAfter(col, nextDisplayActual)}
                onUnhideCols={handleUnhideCols}
                onSelect={selectionManager.handleColSelect}
                onPoint={handleHeaderPoint}
                onResizeStart={resizeState.handleResizeStart}
                onResizeMove={resizeState.handleResizeMove}
                onResizeEnd={resizeState.handleResizeEnd}
                onAutoFit={resizeState.handleAutoFitColumn}
              />
            );
          })}

          {viewport.visibleColOffsets.baseOffset > 0 && (
            <div style={{ width: viewport.visibleColOffsets.baseOffset, height: COL_HEADER_HEIGHT, flexShrink: 0 }} />
          )}

          {Array.from({ length: Math.max(0, viewport.visibleRange.endCol - viewport.visibleRange.startCol + 1) }, (_, j) => {
            const displayCol = viewport.visibleRange.startCol + j;
            const col = actualColAt(displayCol);
            const nextDisplayActual = displayCol + 1 < viewport.displayColCount
              ? actualColAt(displayCol + 1)
              : undefined;
            return (
              <ColumnHeader
                key={col}
                col={col}
                width={resolvedGetColWidth(col)}
                isSelected={isColSelected(col)}
                sortDirection={activeSortConfig?.column === col ? activeSortConfig.direction : null}
                isFiltered={activeFilters.some((f) => f.column === col)}
                showFilter={showFilterButton(col)}
                unhideCols={gapAfter(col, nextDisplayActual)}
                onUnhideCols={handleUnhideCols}
                onSelect={selectionManager.handleColSelect}
                onPoint={handleHeaderPoint}
                onResizeStart={resizeState.handleResizeStart}
                onResizeMove={resizeState.handleResizeMove}
                onResizeEnd={resizeState.handleResizeEnd}
                onAutoFit={resizeState.handleAutoFitColumn}
              />
            );
          })}
        </div>

        {/* ── Frozen rows (always mounted, sticky under col header) ─────────── */}
        {Array.from({ length: frozenRows }, (_, displayIndex) =>
          renderGridRow(displayIndex, frozenRowStickyTop(COL_HEADER_HEIGHT, viewport.rowOffsets, displayIndex)),
        )}

        {/* ── Virtualized body rows ─────────────────────────────────────────── */}
        <div style={{ height: viewport.rowOffset }} aria-hidden="true" />

        {Array.from({ length: Math.max(0, viewport.visibleRange.endRow - viewport.visibleRange.startRow + 1) }, (_, i) => {
          const displayIndex = viewport.visibleRange.startRow + i;
          return renderGridRow(displayIndex, null);
        })}

        {/* Multi-row merge boxes — drawn behind cell content so anchor text stays visible */}
        {multiRowMergeBoxes.map((box, idx) => (
          <div
            key={idx}
            className="pointer-events-none"
            style={{
              position: 'absolute',
              zIndex: -1,
              top: box.top + COL_HEADER_HEIGHT,
              left: box.left + ROW_HEADER_WIDTH,
              width: box.width,
              height: box.height,
              backgroundColor: box.bg,
              border: `1px solid ${box.borderColor}`,
              boxSizing: 'border-box',
            }}
          />
        ))}

        <SelectionOverlay
          getColWidth={resolvedGetColWidth}
          totalCols={viewport.TOTAL_COLS}
          totalRows={viewport.TOTAL_ROWS}
          displayRows={viewport.displayRows}
          displayCols={viewport.displayCols}
          rowHeights={resolvedRowHeights}
          rowHeaderWidth={ROW_HEADER_WIDTH}
          colHeaderHeight={COL_HEADER_HEIGHT}
          frozenRowHeight={freezeTopPx}
          frozenColWidth={freezeLeftPx}
          scrollTop={viewport.scrollState.scrollTop}
          scrollLeft={viewport.scrollState.scrollLeft}
          viewportHeight={viewport.scrollState.viewportHeight}
          viewportWidth={viewport.scrollState.viewportWidth}
        />

        {fillHandlePos && !fillHandlePos.sticky && (
          <FillHandle top={fillHandlePos.top} left={fillHandlePos.left} onPointerDown={selectionManager.handleFillPointerDown} />
        )}

        {fillHandlePos?.sticky && (
          <div
            className="z-[14]"
            style={{
              position: 'sticky',
              top: 0,
              left: 0,
              width: viewport.scrollState.viewportWidth,
              height: viewport.scrollState.viewportHeight,
              overflow: 'hidden',
              pointerEvents: 'none',
            }}
          >
            <div style={{ pointerEvents: 'auto' }}>
              <FillHandle
                top={
                  fillHandlePos.contentTop < freezeTopPx
                    ? COL_HEADER_HEIGHT + fillHandlePos.contentTop
                    : COL_HEADER_HEIGHT + fillHandlePos.contentTop - viewport.scrollState.scrollTop
                }
                left={
                  fillHandlePos.contentTop < freezeTopPx
                    ? ROW_HEADER_WIDTH + fillHandlePos.contentLeft - viewport.scrollState.scrollLeft
                    : ROW_HEADER_WIDTH + fillHandlePos.contentLeft
                }
                onPointerDown={selectionManager.handleFillPointerDown}
              />
            </div>
          </div>
        )}

        {fillPreviewRect && (() => {
          const parts = (freezeTopPx > 0 || freezeLeftPx > 0)
            ? splitRectAcrossFreeze(fillPreviewRect, { topInset: freezeTopPx, leftInset: freezeLeftPx })
            : { frozen: [] as { top: number; left: number; width: number; height: number }[], body: fillPreviewRect };
          return (
            <>
              {parts.body && (
                <div
                  className="absolute pointer-events-none z-[6]"
                  style={{
                    top: parts.body.top + COL_HEADER_HEIGHT,
                    left: parts.body.left + ROW_HEADER_WIDTH,
                    width: parts.body.width,
                    height: parts.body.height,
                    border: '2px dashed rgba(59, 130, 246, 0.8)',
                    boxSizing: 'border-box',
                  }}
                />
              )}
              {(freezeTopPx > 0 || freezeLeftPx > 0) && parts.frozen.length > 0 && (
                <div
                  className="pointer-events-none z-[13]"
                  style={{
                    position: 'sticky',
                    top: 0,
                    left: 0,
                    width: viewport.scrollState.viewportWidth,
                    height: viewport.scrollState.viewportHeight,
                    overflow: 'hidden',
                  }}
                >
                  {parts.frozen.map((band, j) => {
                    const inTop = band.top < freezeTopPx;
                    return (
                      <div
                        key={j}
                        className="absolute pointer-events-none"
                        style={{
                          top: inTop
                            ? COL_HEADER_HEIGHT + band.top
                            : COL_HEADER_HEIGHT + band.top - viewport.scrollState.scrollTop,
                          left: inTop
                            ? ROW_HEADER_WIDTH + band.left - viewport.scrollState.scrollLeft
                            : ROW_HEADER_WIDTH + band.left,
                          width: band.width,
                          height: band.height,
                          border: '2px dashed rgba(59, 130, 246, 0.8)',
                          boxSizing: 'border-box',
                        }}
                      />
                    );
                  })}
                </div>
              )}
            </>
          );
        })()}

        {relocatePreviewRect && (() => {
          const parts = (freezeTopPx > 0 || freezeLeftPx > 0)
            ? splitRectAcrossFreeze(relocatePreviewRect, { topInset: freezeTopPx, leftInset: freezeLeftPx })
            : { frozen: [] as { top: number; left: number; width: number; height: number }[], body: relocatePreviewRect };
          return (
            <>
              {parts.body && (
                <div
                  className="absolute pointer-events-none z-[6]"
                  style={{
                    top: parts.body.top + COL_HEADER_HEIGHT,
                    left: parts.body.left + ROW_HEADER_WIDTH,
                    width: parts.body.width,
                    height: parts.body.height,
                    border: '2px dashed rgba(59, 130, 246, 0.8)',
                    boxSizing: 'border-box',
                  }}
                />
              )}
              {(freezeTopPx > 0 || freezeLeftPx > 0) && parts.frozen.length > 0 && (
                <div
                  className="pointer-events-none z-[13]"
                  style={{
                    position: 'sticky',
                    top: 0,
                    left: 0,
                    width: viewport.scrollState.viewportWidth,
                    height: viewport.scrollState.viewportHeight,
                    overflow: 'hidden',
                  }}
                >
                  {parts.frozen.map((band, j) => {
                    const inTop = band.top < freezeTopPx;
                    return (
                      <div
                        key={`relocate-${j}`}
                        className="absolute pointer-events-none"
                        style={{
                          top: inTop
                            ? COL_HEADER_HEIGHT + band.top
                            : COL_HEADER_HEIGHT + band.top - viewport.scrollState.scrollTop,
                          left: inTop
                            ? ROW_HEADER_WIDTH + band.left - viewport.scrollState.scrollLeft
                            : ROW_HEADER_WIDTH + band.left,
                          width: band.width,
                          height: band.height,
                          border: '2px dashed rgba(59, 130, 246, 0.8)',
                          boxSizing: 'border-box',
                        }}
                      />
                    );
                  })}
                </div>
              )}
            </>
          );
        })()}

        <FreezePaneIndicators
          frozenRows={frozenRows}
          frozenCols={frozenCols}
          frozenRowHeight={viewport.rowOffsets[frozenRows] ?? 0}
          frozenColLeft={ROW_HEADER_WIDTH + freezeLeftPx}
        />
      </div>

      <FormulaAutocomplete
        visible={!!editingController.editingCell && editingController.editValue.startsWith('=')}
        editValue={editingController.editValue}
        onSelect={editingController.handleAutocompleteSelect}
        position={editingController.autocompletePos}
      />
      <FindReplaceDialog isOpen={showFindReplace} onClose={() => setShowFindReplace(false)} />

      {pendingPreview && (
        <PendingActionBar
          description={pendingPreview.action.description}
          changeCount={pendingPreview.changes.length}
          actionId={pendingPreview.action.id}
          onApply={applyAction}
          onReject={rejectAction}
        />
      )}

      <div role="status" aria-live="polite" aria-atomic="true" className="sr-only">
        {selectionManager.selection && `Cell ${colToLetter(selectionManager.selection.startCol)}${selectionManager.selection.startRow + 1} selected`}
      </div>
    </div>
  );
}
