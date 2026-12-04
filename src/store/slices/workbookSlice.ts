/**
 * Workbook / sheet mutation slice.
 * Sheet CRUD, cells, format, clipboard, charts, sort/filter, structure, import.
 */

import type {
  WorkbookData,
  SheetData,
  CellData,
  CellFormat,
  Selection,
  ChartConfig,
  FilterConfig,
  SortConfig,
  SortRule,
  DataValidation,
  NamedRange,
  SheetImage,
} from '@/types'
import {
  createEmptyWorkbook,
  createEmptySheet,
  refToCell,
  cellToRef,
  type SpreadsheetEngine,
} from '@/engine/spreadsheet'
import { computeSortedCellUpdates, computeMultiSortedCellUpdates, type SortPatch } from '@/lib/sheetSort'
import { conditionToRule, attachConditionalRuleToColumn } from '@/lib/conditionalFormat'
import { getActionRecorder } from '@/lib/actionRecorder'
import { validateCell } from '@/lib/validation'
import { renameSheetInFormula, validateSheetName, type RenameSheetResult } from '@/lib/sheetRename'
import { capUndoStack, newHistoryEntryId, type HistoryEntry } from '@/lib/historyDiff'
import { mergeChartLayout } from '@/lib/chartLayout'
import { toMergeRange, parseMergeRange, rangesOverlap, shiftMergesOnDelete, shiftMergesOnInsert, type MergeAxis } from '@/lib/merge'
import { encodeCellBlock, parseGridClipboard } from '@/lib/clipboardCodec'
import { buildFillPattern, adjustFormulaRefs, fillCellAt, type FilledCell, shiftFormulaRefsOnDelete, shiftFormulaRefsOnInsert } from '@/lib/autofill'
import { buildRelocatePlan } from '@/lib/relocateRange'
import { buildTransposePasteWrites } from '@/lib/transposePaste'
import { buildAutoAggregatePlan, type AggregateFn } from '@/lib/autoAggregate'
import { clampColWidth, getColWidth, setColAt } from '@/lib/colLayout'
import { clampRowHeight, getRowHeight, setRowAt, shiftRowHeightsOnDelete, shiftRowHeightsOnInsert, shiftSparseMapOnDelete, shiftSparseMapOnInsert } from '@/lib/rowLayout'
import { setHidden, shiftHiddenOnDelete, shiftHiddenOnInsert } from '@/lib/rowColVisibility'
import { autoFitRowHeights, createCanvasTextMeasurer } from '@/lib/rowAutoFit'
import { resolveHyperlinkOnEdit, type Hyperlink } from '@/lib/hyperlink'
import {
  findNamedRangeConflict,
  isValidNamedRangeName,
  normalizeRangeText,
  shiftA1Range,
  shiftNamedRangesOnSheet,
} from '@/lib/namedRanges'
import { MAX_UNDO_STACK, MAX_UNDO_STACK_BYTES, MIN_UNDO_STACK_ENTRIES } from '../storeTypes'
import { v4 as uuid } from 'uuid'
import { resolveTypedInput } from '@/lib/parseTypedValue'
import { canonicalizeFormula } from '@/lib/formulaLocale'

/** Compare clipboard text ignoring CRLF vs LF and one trailing newline (OS-dependent). */
function sameClipboardText(a: string, b: string): boolean {
  const normalize = (s: string) => s.replace(/\r\n/g, '\n').replace(/\n$/, '')
  return normalize(a) === normalize(b)
}

/**
 * Best-effort write of a cell block to the OS clipboard. Never throws.
 *
 * Plain text only: Chrome's async clipboard rejects any item carrying a type
 * outside text/plain, text/html and image/png, so the old item with
 * text/tab-separated-values and text/csv failed every time, silently, and
 * nothing reached the OS clipboard. Spreadsheets read tab-separated text/plain.
 */
async function writeToOsClipboard(
  cells: Record<string, CellData>,
  selection: Selection,
): Promise<void> {
  try {
    if (typeof navigator === 'undefined' || !navigator.clipboard?.writeText) return
    await navigator.clipboard.writeText(encodeCellBlock(cells, selection).text)
  } catch {
    // Clipboard unavailable, not in a user gesture, or permission denied: non-fatal.
  }
}

function remapRangeField(
  raw: string | undefined,
  axis: MergeAxis,
  index: number,
  mode: 'insert' | 'delete',
): string | undefined {
  if (!raw) return raw
  return shiftA1Range(raw, axis, index, mode) ?? undefined
}

/** Remap chart A1 ranges on a sheet after insert/delete. Pixel positions stay put. */
function shiftChartsOnSheet(
  charts: ChartConfig[] | undefined,
  axis: MergeAxis,
  index: number,
  mode: 'insert' | 'delete',
): ChartConfig[] | undefined {
  if (!charts?.length) return charts
  return charts.map((ch) => ({
    ...ch,
    dataRange: remapRangeField(ch.dataRange, axis, index, mode) ?? ch.dataRange,
    labelRange: remapRangeField(ch.labelRange, axis, index, mode),
    series: ch.series?.map((s) => ({
      ...s,
      dataRange: remapRangeField(s.dataRange, axis, index, mode) ?? s.dataRange,
    })),
  }))
}

/** Shift cell keys and rewrite formula refs for structural insert/delete. */
function remapCellsOnAxis(
  cells: Record<string, CellData>,
  axis: MergeAxis,
  index: number,
  mode: 'insert' | 'delete',
  isAIFormula: (f: string) => boolean,
  opts: { editedSheetName: string; formulaSheetIsEdited: boolean },
  moveKeys = true,
): Record<string, CellData> {
  const rewrite = (formula: string | undefined): string | undefined => {
    if (!formula || isAIFormula(formula)) return formula
    return mode === 'insert'
      ? shiftFormulaRefsOnInsert(formula, axis, index, opts)
      : shiftFormulaRefsOnDelete(formula, axis, index, opts)
  }

  const next: Record<string, CellData> = {}
  for (const [cellId, data] of Object.entries(cells)) {
    const ref = cellToRef(cellId)
    if (moveKeys) {
      const coord = axis === 'row' ? ref.row : ref.col
      if (mode === 'delete' && coord === index) continue

      let row = ref.row
      let col = ref.col
      if (mode === 'insert') {
        if (axis === 'row' && row > index) row += 1
        if (axis === 'col' && col > index) col += 1
      } else {
        if (axis === 'row' && row > index) row -= 1
        if (axis === 'col' && col > index) col -= 1
      }

      const formula = rewrite(data.formula)
      next[refToCell(row, col)] = formula === data.formula ? data : { ...data, formula }
      continue
    }

    const formula = rewrite(data.formula)
    next[cellId] = formula === data.formula ? data : { ...data, formula }
  }
  return next
}

/** After structural edit on one sheet, rewrite SheetX! refs on every other sheet. */
function remapForeignSheetFormulas(
  sheets: { id: string; name: string; cells: Record<string, CellData> }[],
  editedSheetId: string,
  editedSheetName: string,
  axis: MergeAxis,
  index: number,
  mode: 'insert' | 'delete',
  isAIFormula: (f: string) => boolean,
): void {
  for (const sh of sheets) {
    if (sh.id === editedSheetId) continue
    sh.cells = remapCellsOnAxis(
      sh.cells, axis, index, mode, isAIFormula,
      { editedSheetName, formulaSheetIsEdited: false },
      false,
    )
  }
}

export interface WorkbookSliceState {
  workbook: WorkbookData
  engine: SpreadsheetEngine
  activeSheetId: string
  selection: Selection | null
  editingCell: string | null
  /** Sheet the edited cell lives on; differs from activeSheetId while pointing at another sheet. */
  editingSheetId: string | null
  editValue: string
  additionalSelections: Selection[]
  clipboard: { cells: Record<string, CellData>; selection: Selection; mode: 'copy' | 'cut' } | null
  copiedRange: Selection | null
  activeFilters: FilterConfig[]
  /** Filter turned on for the active sheet (mirrors `sheet.filters !== undefined`). */
  filterOn: boolean
  activeSortConfig: SortConfig | null
  undoStack: HistoryEntry[]
  redoStack: HistoryEntry[]
  pushHistory: (desc: string) => void
  setCellValue: (cellId: string, value: string | number | boolean | null, formula?: string) => void
  setCellHyperlink: (cellId: string, hyperlink: Hyperlink | null) => void
  upsertNamedRange: (nr: NamedRange, opts?: { previousName?: string }) => { ok: true } | { ok: false; error: string }
  deleteNamedRange: (name: string) => void
  setCellFormat: (cellId: string, format: Partial<CellFormat>) => void
  deleteSelectedCells: () => void
  applySortPatch: (patch: SortPatch) => void
  copy: () => void
  cut: () => void
  paste: () => void
  /** Paste clipboard with rows/cols swapped at the selection anchor. */
  pasteTranspose: () => void
  pasteFromClipboard: () => Promise<void>
  clearClipboard: () => void
  autofillTo: (endRow: number, endCol: number) => void
  relocateRange: (args: { mode: 'move' | 'copy'; destRow: number; destCol: number }) => void
  applyAutoAggregate: (fn: AggregateFn) => void
  setRowHeight: (row: number, height: number) => void
  setColumnWidth: (col: number, width: number) => void
  /** Autofit one or more rows to wrapped cell content (undoable). */
  autoFitRows: (rows: number[]) => void
  insertRow: (afterRow: number) => void
  deleteRow: (row: number) => void
  renameSheet: (sheetId: string, name: string) => RenameSheetResult
  addSheet: (name?: string) => void
  duplicateSheet: (sheetId: string) => void
  moveSheet: (sheetId: string, toIndex: number) => void
  setSheetTabColor: (sheetId: string, color: string | null) => void
  hideSheet: (sheetId: string) => void
  unhideSheet: (sheetId: string) => void
  addChart: (chart: ChartConfig) => void
  setFilters: (filters: FilterConfig[]) => void
  getActiveSheet: () => SheetData
  getComputedValue: (row: number, col: number) => string
}

export interface WorkbookActions {
  initWorkbook: (name?: string) => void
  /** Switch sheets. Ends any edit unless `keepEdit` (formula pointing across sheets). */
  setActiveSheet: (sheetId: string, opts?: { keepEdit?: boolean }) => void
  addSheet: (name?: string) => void
  deleteSheet: (sheetId: string) => void
  renameSheet: (sheetId: string, name: string) => RenameSheetResult
  duplicateSheet: (sheetId: string) => void
  moveSheet: (sheetId: string, toIndex: number) => void
  setSheetTabColor: (sheetId: string, color: string | null) => void
  hideSheet: (sheetId: string) => void
  unhideSheet: (sheetId: string) => void
  setCellValue: (cellId: string, value: string | number | boolean | null, formula?: string) => void
  setCellHyperlink: (cellId: string, hyperlink: Hyperlink | null) => void
  upsertNamedRange: (nr: NamedRange, opts?: { previousName?: string }) => { ok: true } | { ok: false; error: string }
  deleteNamedRange: (name: string) => void
  setCellFormat: (cellId: string, format: Partial<CellFormat>) => void
  setRangeFormat: (format: Partial<CellFormat>) => void
  /** Strip CellFormat from the selection; keep value/formula/validation. */
  clearRangeFormat: () => void
  setSelection: (sel: Selection | null) => void
  addSelection: (sel: Selection) => void
  mergeSelection: (desc?: string) => void
  unmergeSelection: (desc?: string) => void
  setEditingCell: (cellId: string | null) => void
  setEditValue: (val: string) => void
  setCellValidation: (cellId: string, validation: DataValidation | null) => void
  validateCellValue: (cellId: string, value: string | number | null) => { valid: boolean; message?: string }
  setCellValidationError: (cellId: string, message?: string) => void
  copy: () => void
  cut: () => void
  paste: () => void
  pasteTranspose: () => void
  pasteFromClipboard: () => Promise<void>
  clearClipboard: () => void
  autofillTo: (endRow: number, endCol: number) => void
  relocateRange: (args: { mode: 'move' | 'copy'; destRow: number; destCol: number }) => void
  applyAutoAggregate: (fn: AggregateFn) => void
  setRowHeight: (row: number, height: number) => void
  setColumnWidth: (col: number, width: number) => void
  autoFitRows: (rows: number[]) => void
  addChart: (chart: ChartConfig) => void
  removeChart: (chartId: string) => void
  updateChartPosition: (chartId: string, x: number, y: number, size?: { width: number; height: number }) => void
  addImage: (image: SheetImage) => void
  removeImage: (imageId: string) => void
  updateImagePosition: (imageId: string, x: number, y: number, size?: { width: number; height: number }) => void
  setFreeze: (rows: number, cols: number) => void
  hideRows: (rows: number[]) => void
  hideCols: (cols: number[]) => void
  unhideRows: (rows: number[]) => void
  unhideCols: (cols: number[]) => void
  setSortConfig: (config: SortConfig | null) => void
  setFilters: (filters: FilterConfig[]) => void
  /** Turn the active sheet's filter on (show header buttons) or off (clear all criteria). */
  toggleFilter: () => void
  sortByColumn: (column: number, direction: 'asc' | 'desc') => void
  multiSort: (rules: SortRule[]) => void
  applySortPatch: (patch: SortPatch) => void
  applyOuterBorders: (borderValue: string) => void
  applyConditionalFormat: (
    column: number,
    condition: string,
    color: string,
    threshold?: number,
  ) => void
  deleteSelectedCells: () => void
  insertRow: (afterRow: number) => void
  insertColumn: (afterCol: number) => void
  deleteRow: (row: number) => void
  deleteColumn: (col: number) => void
  bulkSetCells: (cells: Record<string, { value: string | number | boolean | null; formula?: string }>) => void
  importWorkbook: (workbook: WorkbookData, meta?: { fileName?: string; warnings?: string[] }) => void
  loadWorkbookData: (workbook: WorkbookData, opts?: { pushUndo?: boolean }) => void
  getActiveSheet: () => SheetData
  getCellData: (cellId: string) => CellData | undefined
  getComputedValue: (row: number, col: number) => string
}

export function createWorkbookActions(
  set: (fn: (s: WorkbookSliceState) => void) => void,
  get: () => WorkbookSliceState,
): WorkbookActions {
  const measureWidth = createCanvasTextMeasurer()

  function fitWrappedRows(sheet: SheetData, rows: Iterable<number>) {
    const next = autoFitRowHeights(
      sheet,
      rows,
      (row, col) => {
        const computed = get().getComputedValue(row, col)
        if (computed) return computed
        const cell = sheet.cells[refToCell(row, col)]
        if (cell?.value == null) return ''
        return String(cell.value)
      },
      measureWidth,
    )
    sheet.rowHeights = next
  }

  return {
      initWorkbook: (name = 'Untitled Workbook') => {
        const wb = createEmptyWorkbook(name);
        const eng = get().engine;
        eng.loadWorkbook(wb);
        set((s) => {
          s.workbook = wb;
          s.activeSheetId = wb.activeSheetId;
          s.undoStack = [];
          s.redoStack = [];
        });
      },

      setActiveSheet: (sheetId, opts) => {
        set((s) => {
          s.activeSheetId = sheetId;
          s.workbook.activeSheetId = sheetId;
          s.selection = null;
          if (!opts?.keepEdit) {
            s.editingCell = null;
            s.editingSheetId = null;
          }
        });
        // Execute AI formulas for the newly active sheet
        const state = get();
        const activeSheet = state.getActiveSheet();
        state.engine.executeAIFormulasForSheet(
          activeSheet.id,
          activeSheet.cells,
          (ref) => {
            const refPos = cellToRef(ref);
            return state.engine.getComputedValue(state.activeSheetId, refPos.row, refPos.col) || null;
          }
        );
      },

      addSheet: (name?: string) => {
        const sheets = get().workbook.sheets;
        const sheetName = name || `Sheet ${sheets.length + 1}`;
        const sheet = createEmptySheet(sheetName);
        const eng = get().engine;
        set((s) => {
          s.workbook.sheets.push(sheet);
          s.activeSheetId = sheet.id;
          s.workbook.activeSheetId = sheet.id;
          s.workbook.updatedAt = Date.now();
        });
        eng.loadSheet(sheet);
      },

      deleteSheet: (sheetId) => {
        const state = get();
        if (state.workbook.sheets.length <= 1) return;
        get().pushHistory('Delete sheet');
        set((s) => {
          s.workbook.sheets = s.workbook.sheets.filter((sh) => sh.id !== sheetId);
          if (s.workbook.namedRanges?.length) {
            s.workbook.namedRanges = s.workbook.namedRanges.filter((n) => n.sheetId !== sheetId);
          }
          if (s.activeSheetId === sheetId) {
            s.activeSheetId = s.workbook.sheets[0].id;
            s.workbook.activeSheetId = s.workbook.sheets[0].id;
          }
          s.workbook.updatedAt = Date.now();
        });
        get().engine.loadWorkbook(get().workbook);
      },

      renameSheet: (sheetId, rawName) => {
        const name = rawName.trim();
        const sheets = get().workbook.sheets;
        const target = sheets.find((sh) => sh.id === sheetId);
        if (!target) return { ok: false, error: 'Sheet not found.' };
        const error = validateSheetName(name, sheets, sheetId);
        if (error) return { ok: false, error };
        if (target.name === name) return { ok: true };

        const oldName = target.name;
        get().pushHistory('Rename sheet');
        set((s) => {
          for (const sheet of s.workbook.sheets) {
            if (sheet.id === sheetId) sheet.name = name;
            for (const cell of Object.values(sheet.cells)) {
              if (!cell.formula) continue;
              const next = renameSheetInFormula(cell.formula, oldName, name);
              if (next !== cell.formula) cell.formula = next;
            }
          }
          s.workbook.updatedAt = Date.now();
        });
        get().engine.loadWorkbook(get().workbook);
        return { ok: true };
      },

      duplicateSheet: (sheetId) => {
        const sheets = get().workbook.sheets;
        const idx = sheets.findIndex((sh) => sh.id === sheetId);
        if (idx < 0) return;
        const source = sheets[idx];
        const base = source.name;
        let name = `${base} (2)`;
        let n = 2;
        while (sheets.some((sh) => sh.name === name)) {
          n += 1;
          name = `${base} (${n})`;
        }
        const clone: SheetData = {
          ...structuredClone(source),
          id: uuid(),
          name,
          hidden: false,
        };
        get().pushHistory('Duplicate sheet');
        set((s) => {
          s.workbook.sheets.splice(idx + 1, 0, clone);
          s.activeSheetId = clone.id;
          s.workbook.activeSheetId = clone.id;
          s.workbook.updatedAt = Date.now();
        });
        get().engine.loadWorkbook(get().workbook);
      },

      moveSheet: (sheetId, toIndex) => {
        const sheets = get().workbook.sheets;
        const from = sheets.findIndex((sh) => sh.id === sheetId);
        if (from < 0) return;
        const to = Math.max(0, Math.min(sheets.length - 1, toIndex));
        if (from === to) return;
        get().pushHistory('Move sheet');
        set((s) => {
          const [sheet] = s.workbook.sheets.splice(from, 1);
          s.workbook.sheets.splice(to, 0, sheet);
          s.workbook.updatedAt = Date.now();
        });
        get().engine.loadWorkbook(get().workbook);
      },

      setSheetTabColor: (sheetId, color) => {
        get().pushHistory('Sheet tab color');
        set((s) => {
          const sheet = s.workbook.sheets.find((sh) => sh.id === sheetId);
          if (!sheet) return;
          if (color) sheet.tabColor = color;
          else delete sheet.tabColor;
          s.workbook.updatedAt = Date.now();
        });
      },

      hideSheet: (sheetId) => {
        const sheets = get().workbook.sheets;
        const sheet = sheets.find((sh) => sh.id === sheetId);
        if (!sheet || sheet.hidden) return;
        const visible = sheets.filter((sh) => !sh.hidden);
        if (visible.length <= 1) return;
        get().pushHistory('Hide sheet');
        set((s) => {
          const target = s.workbook.sheets.find((sh) => sh.id === sheetId);
          if (!target) return;
          target.hidden = true;
          if (s.activeSheetId === sheetId) {
            const next = s.workbook.sheets.find((sh) => !sh.hidden);
            if (next) {
              s.activeSheetId = next.id;
              s.workbook.activeSheetId = next.id;
            }
          }
          s.workbook.updatedAt = Date.now();
        });
      },

      unhideSheet: (sheetId) => {
        get().pushHistory('Unhide sheet');
        set((s) => {
          const sheet = s.workbook.sheets.find((sh) => sh.id === sheetId);
          if (!sheet) return;
          delete sheet.hidden;
          s.activeSheetId = sheet.id;
          s.workbook.activeSheetId = sheet.id;
          s.workbook.updatedAt = Date.now();
        });
      },

      setCellValue: (cellId, value, formula) => {
        const state = get();
        const ref = cellToRef(cellId);
        // AI formulas are handled by our registry, not Formualizer
        const isAI = formula && state.engine.isAIFormula(formula);
        if (!isAI) {
          state.engine.setCellValue(state.activeSheetId, ref.row, ref.col, formula || value);
        }
        set((s) => {
          const sheet = s.workbook.sheets.find((sh) => sh.id === s.activeSheetId);
          if (!sheet) return;
          if (value === null && !formula) {
            delete sheet.cells[cellId];
          } else {
            const prev = sheet.cells[cellId];
            if (!sheet.cells[cellId]) {
              sheet.cells[cellId] = { value: null };
            }
            const nextLink = resolveHyperlinkOnEdit({
              prevValue: prev?.value,
              prevHyperlink: prev?.hyperlink,
              nextValue: value,
              formula,
            });
            sheet.cells[cellId].value = value;
            sheet.cells[cellId].formula = formula;
            // Clear stale displayValue when formula changes
            if (isAI) {
              sheet.cells[cellId].displayValue = undefined;
            }
            if (nextLink) sheet.cells[cellId].hyperlink = nextLink;
            else delete sheet.cells[cellId].hyperlink;
          }
          // Grow/shrink wrapped rows with content (no extra history — undo
          // restores the pre-edit workbook snapshot including rowHeights).
          if (sheet.cells[cellId]?.format?.textWrap) {
            fitWrappedRows(sheet, [ref.row]);
          }
          s.workbook.updatedAt = Date.now();
        });
        // Trigger AI formula execution after state update
        if (isAI) {
          const newState = get();
          void newState.engine.executeAIFormula(
            cellId,
            formula!,
            (ref) => {
              const refPos = cellToRef(ref);
              return newState.engine.getComputedValue(newState.activeSheetId, refPos.row, refPos.col) || null;
            },
            newState.activeSheetId,
          );
        }
      },

      setCellHyperlink: (cellId, hyperlink) => {
        set((s) => {
          const sheet = s.workbook.sheets.find((sh) => sh.id === s.activeSheetId);
          if (!sheet) return;
          if (!hyperlink) {
            if (sheet.cells[cellId]) delete sheet.cells[cellId].hyperlink;
            return;
          }
          if (!sheet.cells[cellId]) sheet.cells[cellId] = { value: null };
          sheet.cells[cellId].hyperlink = hyperlink;
          s.workbook.updatedAt = Date.now();
        });
      },

      upsertNamedRange: (nr, opts) => {
        const name = nr.name.trim();
        if (!isValidNamedRangeName(name)) {
          return { ok: false, error: 'Invalid name (use letters/digits/._; not a cell ref)' };
        }
        const range = normalizeRangeText(nr.range);
        if (!range) return { ok: false, error: 'Invalid range (e.g. B2:B10)' };
        const sheets = get().workbook.sheets;
        if (!sheets.some((s) => s.id === nr.sheetId)) {
          return { ok: false, error: 'Sheet not found' };
        }
        const existing = get().workbook.namedRanges ?? [];
        if (findNamedRangeConflict(name, existing, opts?.previousName)) {
          return { ok: false, error: 'Name already exists' };
        }
        const next: NamedRange = { name, sheetId: nr.sheetId, range };
        get().pushHistory(opts?.previousName ? 'Edit named range' : 'Define named range');
        set((s) => {
          const list = [...(s.workbook.namedRanges ?? [])];
          const prevKey = (opts?.previousName ?? name).toUpperCase();
          const idx = list.findIndex((n) => n.name.toUpperCase() === prevKey);
          if (idx >= 0) list[idx] = next;
          else list.push(next);
          list.sort((a, b) => a.name.localeCompare(b.name));
          s.workbook.namedRanges = list;
          s.workbook.updatedAt = Date.now();
        });
        get().engine.loadWorkbook(get().workbook);
        return { ok: true };
      },

      deleteNamedRange: (name) => {
        const upper = name.trim().toUpperCase();
        if (!(get().workbook.namedRanges ?? []).some((n) => n.name.toUpperCase() === upper)) return;
        get().pushHistory('Delete named range');
        set((s) => {
          s.workbook.namedRanges = (s.workbook.namedRanges ?? []).filter(
            (n) => n.name.toUpperCase() !== upper,
          );
          s.workbook.updatedAt = Date.now();
        });
        get().engine.loadWorkbook(get().workbook);
      },

      setCellFormat: (cellId, format) => {
        // Callers that batch many format writes (templates/AI) pushHistory once upstream.
        set((s) => {
          const sheet = s.workbook.sheets.find((sh) => sh.id === s.activeSheetId);
          if (!sheet) return;
          if (!sheet.cells[cellId]) {
            sheet.cells[cellId] = { value: null };
          }
          const existing = sheet.cells[cellId].format;
          sheet.cells[cellId].format = {
            ...existing,
            ...format,
            borders: format.borders
              ? { ...existing?.borders, ...format.borders }
              : existing?.borders,
          };
          if (sheet.cells[cellId].format?.textWrap) {
            fitWrappedRows(sheet, [cellToRef(cellId).row]);
          }
        });
      },

      setRangeFormat: (format) => {
        const sel = get().selection;
        if (!sel) return;
        get().pushHistory('Format cells');
        set((s) => {
          const sheet = s.workbook.sheets.find((sh) => sh.id === s.activeSheetId);
          if (!sheet) return;
          const affectedRows = new Set<number>();
          // Apply to primary selection + any additional Ctrl+click ranges
          const allRanges = [sel, ...s.additionalSelections];
          for (const range of allRanges) {
            const minR = Math.min(range.startRow, range.endRow);
            const maxR = Math.max(range.startRow, range.endRow);
            const minC = Math.min(range.startCol, range.endCol);
            const maxC = Math.max(range.startCol, range.endCol);
            for (let r = minR; r <= maxR; r++) {
              affectedRows.add(r);
              for (let c = minC; c <= maxC; c++) {
                const cid = refToCell(r, c);
                if (!sheet.cells[cid]) {
                  sheet.cells[cid] = { value: null };
                }
                const existing = sheet.cells[cid].format;
                sheet.cells[cid].format = {
                  ...existing,
                  ...format,
                  borders: format.borders
                    ? { ...existing?.borders, ...format.borders }
                    : existing?.borders,
                };
              }
            }
          }
          // Enabling wrap (or changing size while wrap is on) autofits row heights.
          if (format.textWrap === true || format.fontSize !== undefined) {
            const rowsToFit = [...affectedRows].filter((r) => {
              // Any wrapped cell on the row is enough to trigger a fit pass.
              for (const [cid, cell] of Object.entries(sheet.cells)) {
                if (cellToRef(cid).row === r && cell.format?.textWrap) return true;
              }
              return false;
            });
            if (rowsToFit.length > 0) fitWrappedRows(sheet, rowsToFit);
          }
        });
      },

      clearRangeFormat: () => {
        const sel = get().selection;
        if (!sel) return;
        get().pushHistory('Clear formatting');
        set((s) => {
          const sheet = s.workbook.sheets.find((sh) => sh.id === s.activeSheetId);
          if (!sheet) return;
          const allRanges = [sel, ...s.additionalSelections];
          for (const range of allRanges) {
            const minR = Math.min(range.startRow, range.endRow);
            const maxR = Math.max(range.startRow, range.endRow);
            const minC = Math.min(range.startCol, range.endCol);
            const maxC = Math.max(range.startCol, range.endCol);
            for (let r = minR; r <= maxR; r++) {
              for (let c = minC; c <= maxC; c++) {
                const cid = refToCell(r, c);
                const cell = sheet.cells[cid];
                if (!cell?.format) continue;
                delete cell.format;
              }
            }
          }
          s.workbook.updatedAt = Date.now();
        });
      },

      setSelection: (sel) => set((s) => { s.selection = sel; s.additionalSelections = []; }),
      addSelection: (sel: Selection) => set((s) => {
        if (s.selection) {
          s.additionalSelections = [...s.additionalSelections, s.selection];
        }
        s.selection = sel;
      }),
      mergeSelection: (desc) => {
        const sel = get().selection;
        if (!sel) return;
        const minR = Math.min(sel.startRow, sel.endRow);
        const maxR = Math.max(sel.startRow, sel.endRow);
        const minC = Math.min(sel.startCol, sel.endCol);
        const maxC = Math.max(sel.startCol, sel.endCol);
        const newRange = toMergeRange(minR, minC, maxR, maxC);
        if (!newRange) return;
        get().pushHistory(desc ?? 'Merge cells');
        set((s) => {
          const sheet = s.workbook.sheets.find((sh) => sh.id === s.activeSheetId);
          if (!sheet) return;
          const parsedNew = parseMergeRange(newRange);
          if (!parsedNew) return;
          const existing = sheet.mergedCells ? [...sheet.mergedCells] : [];
          const remaining = existing.filter((ref) => {
            const parsed = parseMergeRange(ref);
            if (!parsed) return false;
            return !rangesOverlap(parsed, parsedNew);
          });
          remaining.push(newRange);
          sheet.mergedCells = remaining.sort();
          s.workbook.updatedAt = Date.now();
        });
      },

      unmergeSelection: (desc) => {
        const sel = get().selection;
        if (!sel) return;
        const minR = Math.min(sel.startRow, sel.endRow);
        const maxR = Math.max(sel.startRow, sel.endRow);
        const minC = Math.min(sel.startCol, sel.endCol);
        const maxC = Math.max(sel.startCol, sel.endCol);
        const selRange = { startRow: minR, startCol: minC, endRow: maxR, endCol: maxC };
        get().pushHistory(desc ?? 'Unmerge cells');
        set((s) => {
          const sheet = s.workbook.sheets.find((sh) => sh.id === s.activeSheetId);
          if (!sheet) return;
          const existing = sheet.mergedCells ? [...sheet.mergedCells] : [];
          sheet.mergedCells = existing.filter((ref) => {
            const parsed = parseMergeRange(ref);
            if (!parsed) return false;
            return !rangesOverlap(parsed, selRange);
          });
          s.workbook.updatedAt = Date.now();
        });
      },
      setRowHeight: (row, height) => {
        if (row < 0) return;
        const sheet = get().getActiveSheet();
        const current = getRowHeight(sheet.rowHeights, row);
        const clamped = clampRowHeight(height);
        if (clamped === current) return;
        get().pushHistory('Row height');
        set((s) => {
          const sh = s.workbook.sheets.find((x) => x.id === s.activeSheetId);
          if (!sh) return;
          sh.rowHeights = setRowAt(sh.rowHeights, row, clamped);
          s.workbook.updatedAt = Date.now();
        });
      },

      setColumnWidth: (col, width) => {
        if (col < 0) return;
        const sheet = get().getActiveSheet();
        const current = getColWidth(sheet.columnWidths, col);
        const clamped = clampColWidth(width);
        if (clamped === current) return;
        get().pushHistory('Column width');
        set((s) => {
          const sh = s.workbook.sheets.find((x) => x.id === s.activeSheetId);
          if (!sh) return;
          sh.columnWidths = setColAt(sh.columnWidths, col, clamped);
          s.workbook.updatedAt = Date.now();
        });
      },

      autoFitRows: (rows) => {
        const unique = [...new Set(rows.filter((r) => r >= 0 && Number.isFinite(r)))];
        if (unique.length === 0) return;
        const sheet = get().getActiveSheet();
        const next = autoFitRowHeights(sheet, unique, (row, col) => {
          const computed = get().getComputedValue(row, col);
          if (computed) return computed;
          const cell = sheet.cells[refToCell(row, col)];
          if (cell?.value == null) return '';
          return String(cell.value);
        }, measureWidth);
        const meaningful = unique.some((r) => getRowHeight(next, r) !== getRowHeight(sheet.rowHeights, r));
        if (!meaningful) return;
        get().pushHistory(unique.length === 1 ? 'Autofit row height' : 'Autofit row heights');
        set((s) => {
          const sh = s.workbook.sheets.find((x) => x.id === s.activeSheetId);
          if (!sh) return;
          sh.rowHeights = next;
          s.workbook.updatedAt = Date.now();
        });
      },

      setEditingCell: (cellId) => set((s) => {
        // A new edit belongs to the sheet it starts on; ending one clears it. Re-setting the
        // same cell (while pointing on another sheet) keeps the original sheet.
        const isNewEdit = s.editingCell !== cellId || !s.editingSheetId;
        s.editingCell = cellId;
        if (!cellId) s.editingSheetId = null;
        else if (isNewEdit) s.editingSheetId = s.activeSheetId;
      }),
      setEditValue: (val) => set((s) => { s.editValue = val; }),

      setCellValidation: (cellId, validation) => {
        set((s) => {
          const sheet = s.workbook.sheets.find((sh) => sh.id === s.activeSheetId);
          if (!sheet) return;
          if (!sheet.cells[cellId]) {
            sheet.cells[cellId] = { value: null };
          }
          sheet.cells[cellId].validation = validation || undefined;
        });
      },

      setCellValidationError: (cellId, message) => {
        set((s) => {
          const cell = s.workbook.sheets.find((sh) => sh.id === s.activeSheetId)?.cells[cellId];
          if (!cell || cell.validationError === message) return;
          if (message) cell.validationError = message;
          else delete cell.validationError;
        });
      },
      validateCellValue: (cellId, value) => {
        const sheet = get().getActiveSheet();
        const cell = sheet.cells[cellId];
        if (!cell?.validation) return { valid: true };
        return validateCell(value, cell.validation);
      },













      copy: () => {
        const sel = get().selection;
        if (!sel) return;
        const sheet = get().getActiveSheet();
        const cells: Record<string, CellData> = {};
        const minR = Math.min(sel.startRow, sel.endRow);
        const maxR = Math.max(sel.startRow, sel.endRow);
        const minC = Math.min(sel.startCol, sel.endCol);
        const maxC = Math.max(sel.startCol, sel.endCol);
        for (let r = minR; r <= maxR; r++) {
          for (let c = minC; c <= maxC; c++) {
            const cid = refToCell(r, c);
            if (sheet.cells[cid]) {
              cells[cid] = { ...sheet.cells[cid] };
            }
          }
        }
        set((s) => { s.clipboard = { cells, selection: sel, mode: 'copy' }; s.copiedRange = sel; });
        void writeToOsClipboard(cells, sel);
      },

      cut: () => {
        const sel = get().selection;
        if (!sel) return;
        const sheet = get().getActiveSheet();
        const cells: Record<string, CellData> = {};
        const minR = Math.min(sel.startRow, sel.endRow);
        const maxR = Math.max(sel.startRow, sel.endRow);
        const minC = Math.min(sel.startCol, sel.endCol);
        const maxC = Math.max(sel.startCol, sel.endCol);
        for (let r = minR; r <= maxR; r++) {
          for (let c = minC; c <= maxC; c++) {
            const cid = refToCell(r, c);
            if (sheet.cells[cid]) {
              cells[cid] = { ...sheet.cells[cid] };
            }
          }
        }
        set((s) => { s.clipboard = { cells, selection: sel, mode: 'cut' }; s.copiedRange = sel; });
        void writeToOsClipboard(cells, sel);
      },

      clearClipboard: () => {
        set((s) => { s.clipboard = null; s.copiedRange = null; });
      },

      paste: () => {
        const { clipboard, selection } = get();
        if (!clipboard || !selection) return;
        const isCut = clipboard.mode === 'cut';
        get().pushHistory(isCut ? 'Cut' : 'Paste');
        const srcMinR = Math.min(clipboard.selection.startRow, clipboard.selection.endRow);
        const srcMaxR = Math.max(clipboard.selection.startRow, clipboard.selection.endRow);
        const srcMinC = Math.min(clipboard.selection.startCol, clipboard.selection.endCol);
        const srcMaxC = Math.max(clipboard.selection.startCol, clipboard.selection.endCol);
        const dstR = Math.min(selection.startRow, selection.endRow);
        const dstC = Math.min(selection.startCol, selection.endCol);

        const destIds = new Set<string>();
        for (let r = srcMinR; r <= srcMaxR; r++) {
          for (let c = srcMinC; c <= srcMaxC; c++) {
            destIds.add(refToCell(r - srcMinR + dstR, c - srcMinC + dstC));
          }
        }
        for (const [cellId, cellData] of Object.entries(clipboard.cells)) {
          const ref = cellToRef(cellId);
          const newR = ref.row - srcMinR + dstR;
          const newC = ref.col - srcMinC + dstC;
          const newCellId = refToCell(newR, newC);
          get().setCellValue(newCellId, cellData.value, cellData.formula);
          if (cellData.format) {
            get().setCellFormat(newCellId, cellData.format);
          }
          // Always replace dest link (including clear) so paste cannot leave a stale labeled link.
          get().setCellHyperlink(newCellId, cellData.hyperlink ?? null);
        }

        if (isCut) {
          set((s) => {
            const sheet = s.workbook.sheets.find((sh) => sh.id === s.activeSheetId);
            if (!sheet) return;
            for (let r = srcMinR; r <= srcMaxR; r++) {
              for (let c = srcMinC; c <= srcMaxC; c++) {
                const id = refToCell(r, c);
                if (destIds.has(id)) continue;
                const ref = cellToRef(id);
                s.engine.setCellValue(s.activeSheetId, ref.row, ref.col, null);
                delete sheet.cells[id];
              }
            }
            s.workbook.updatedAt = Date.now();
          });
          set((s) => { s.clipboard = null; s.copiedRange = null; });
        } else {
          set((s) => { s.copiedRange = null; });
        }
      },

      pasteTranspose: () => {
        const { clipboard, selection } = get();
        if (!clipboard || !selection) return;
        const isCut = clipboard.mode === 'cut';
        get().pushHistory(isCut ? 'Cut transpose' : 'Paste transpose');
        const dstR = Math.min(selection.startRow, selection.endRow);
        const dstC = Math.min(selection.startCol, selection.endCol);
        const { writes, destIds, sourceRect } = buildTransposePasteWrites({
          cells: clipboard.cells,
          source: clipboard.selection,
          destRow: dstR,
          destCol: dstC,
        });
        for (const w of writes) {
          get().setCellValue(w.cellId, w.value, w.formula);
          if (w.format) get().setCellFormat(w.cellId, w.format);
          get().setCellHyperlink(w.cellId, w.hyperlink ?? null);
        }
        if (isCut) {
          set((s) => {
            const sheet = s.workbook.sheets.find((sh) => sh.id === s.activeSheetId);
            if (!sheet) return;
            for (let r = sourceRect.minR; r <= sourceRect.maxR; r++) {
              for (let c = sourceRect.minC; c <= sourceRect.maxC; c++) {
                const id = refToCell(r, c);
                if (destIds.has(id)) continue;
                const ref = cellToRef(id);
                s.engine.setCellValue(s.activeSheetId, ref.row, ref.col, null);
                delete sheet.cells[id];
              }
            }
            s.workbook.updatedAt = Date.now();
          });
          set((s) => { s.clipboard = null; s.copiedRange = null; });
        } else {
          set((s) => { s.copiedRange = null; });
        }
      },

      pasteFromClipboard: async () => {
        const { selection } = get();
        if (!selection) return;

        let text: string | null = null;
        if (typeof navigator !== 'undefined' && navigator.clipboard) {
          try {
            text = await navigator.clipboard.readText();
          } catch {
            text = null;
          }
        }

        // Our own copy/cut round-trips through the OS clipboard as text; paste it in-app
        // so formats, links, and the cut-move survive.
        const { clipboard } = get();
        if (text && clipboard && sameClipboardText(text, encodeCellBlock(clipboard.cells, clipboard.selection).text)) {
          get().paste();
          return;
        }

        if (text) {
          const format = text.includes('\t') ? 'tsv' : text.includes(',') ? 'csv' : 'text'
          const parsed = parseGridClipboard(text, format);
          if (parsed && parsed.cellRefs.length > 0) {
            const { selection: sel } = get();
            if (!sel) return;
            get().pushHistory('Paste');
            const dstR = Math.min(sel.startRow, sel.endRow);
            const dstC = Math.min(sel.startCol, sel.endCol);
            for (const [cellId, raw] of Object.entries(parsed.valuesByRef)) {
              const ref = cellToRef(cellId);
              const newCellId = refToCell(ref.row + dstR, ref.col + dstC);
              // Pasted text that starts with = is a formula, written in the user's notation or the English one.
              if (raw.trim().length > 1 && raw.trim().startsWith('=')) {
                get().setCellValue(newCellId, null, canonicalizeFormula(raw.trim()));
                continue;
              }
              // Read pasted text exactly as typing does (numbers with separators, currency, percent, dates).
              const typed = resolveTypedInput(raw, get().getActiveSheet().cells[newCellId]?.format?.numberFormat);
              get().setCellValue(newCellId, typed.value);
              if (typed.numberFormat) get().setCellFormat(newCellId, { numberFormat: typed.numberFormat });
            }
            // OS paste cancels pending cut without clearing the cut source.
            set((s) => { s.clipboard = null; s.copiedRange = null; });
            return;
          }
        }

        get().paste();
      },

      autofillTo: (dragRow, dragCol) => {
        const state = get();
        const sel = state.selection;
        if (!sel || state.editingCell) return;

        const sr0 = Math.min(sel.startRow, sel.endRow);
        const sr1 = Math.max(sel.startRow, sel.endRow);
        const sc0 = Math.min(sel.startCol, sel.endCol);
        const sc1 = Math.max(sel.startCol, sel.endCol);
        const endRow = Math.max(sr1, dragRow);
        const endCol = Math.max(sc1, dragCol);
        if (endRow <= sr1 && endCol <= sc1) return;

        const sheet = get().getActiveSheet();
        // Excel disables the fill handle when the destination touches a merge.
        if ((sheet.mergedCells?.length ?? 0) > 0) {
          const dest = { startRow: sr0, startCol: sc0, endRow, endCol };
          for (const ref of sheet.mergedCells ?? []) {
            const range = parseMergeRange(ref);
            if (range && rangesOverlap(range, dest)) return;
          }
        }

        get().pushHistory('Autofill');

        const read = (r: number, c: number): CellData | undefined =>
          get().getActiveSheet().cells[refToCell(r, c)];

        const applyCell = (r: number, c: number, filled: FilledCell, dr: number, dc: number) => {
          const id = refToCell(r, c);
          let formula = filled.formula;
          if (formula && (dr !== 0 || dc !== 0) && !get().engine.isAIFormula(formula)) {
            formula = adjustFormulaRefs(formula, dr, dc);
          }
          if (formula) get().setCellValue(id, filled.value ?? null, formula);
          else if (filled.value !== null) get().setCellValue(id, filled.value);
          if (filled.format) get().setCellFormat(id, filled.format);
          get().setCellHyperlink(id, filled.hyperlink ?? null);
        };

        // 1. Fill right: extend each source row across the new columns.
        for (let r = sr0; r <= sr1; r++) {
          const strip: Array<CellData | undefined> = [];
          for (let c = sc0; c <= sc1; c++) strip.push(read(r, c));
          const pattern = buildFillPattern(strip);
          for (let c = sc1 + 1; c <= endCol; c++) {
            const filled = fillCellAt(pattern, c - sc1);
            if (!filled) continue;
            applyCell(r, c, filled, 0, c - (sc0 + filled.sourceStripIndex));
          }
        }

        // 2. Fill down: extend each column (source, then freshly filled) downward.
        for (let c = sc0; c <= endCol; c++) {
          const strip: Array<CellData | undefined> = [];
          for (let r = sr0; r <= sr1; r++) strip.push(read(r, c));
          const pattern = buildFillPattern(strip);
          for (let r = sr1 + 1; r <= endRow; r++) {
            const filled = fillCellAt(pattern, r - sr1);
            if (!filled) continue;
            applyCell(r, c, filled, r - (sr0 + filled.sourceStripIndex), 0);
          }
        }

        set((s) => { s.selection = { startRow: sr0, startCol: sc0, endRow, endCol }; s.additionalSelections = []; });
      },

      relocateRange: ({ mode, destRow, destCol }) => {
        const state = get();
        const sel = state.selection;
        if (!sel || state.editingCell) return;

        const sheet = get().getActiveSheet();
        const plan = buildRelocatePlan({
          cells: sheet.cells,
          source: sel,
          destRow,
          destCol,
          mode,
        });
        if (!plan) return;

        get().pushHistory(mode === 'move' ? 'Move cells' : 'Copy cells');

        for (const { cellId, data } of plan.writes) {
          get().setCellValue(cellId, data.value, data.formula);
          if (data.format) get().setCellFormat(cellId, data.format);
          get().setCellHyperlink(cellId, data.hyperlink ?? null);
        }

        if (plan.clears.length > 0) {
          set((s) => {
            const active = s.workbook.sheets.find((sh) => sh.id === s.activeSheetId);
            if (!active) return;
            for (const cellId of plan.clears) {
              const ref = cellToRef(cellId);
              s.engine.setCellValue(s.activeSheetId, ref.row, ref.col, null);
              delete active.cells[cellId];
            }
            s.workbook.updatedAt = Date.now();
          });
        }

        set((s) => {
          s.selection = plan.destSelection;
          s.additionalSelections = [];
        });
      },

      applyAutoAggregate: (fn) => {
        const sel = get().selection;
        if (!sel || get().editingCell) return;
        const plan = buildAutoAggregatePlan({
          selection: sel,
          fn,
          maxRow: 9999,
          maxCol: 99,
        });
        if (!plan) return;
        const label = fn === 'SUM' ? 'AutoSum' : `Auto${fn.charAt(0)}${fn.slice(1).toLowerCase()}`;
        get().pushHistory(label);
        for (const { cellId, formula } of plan.writes) {
          get().setCellValue(cellId, null, formula);
        }
        set((s) => {
          s.selection = plan.focus;
          s.additionalSelections = [];
        });
      },

      addChart: (chart) => {
        set((s) => {
          const sheet = s.workbook.sheets.find((sh) => sh.id === s.activeSheetId);
          if (sheet) {
            if (!sheet.charts) sheet.charts = [];
            sheet.charts.push(chart);
          }
        });
      },

      removeChart: (chartId) => {
        set((s) => {
          const sheet = s.workbook.sheets.find((sh) => sh.id === s.activeSheetId);
          if (sheet && sheet.charts) {
            sheet.charts = sheet.charts.filter((c) => c.id !== chartId);
          }
        });
      },

      updateChartPosition: (chartId, x, y, size) => {
        set((s) => {
          const sheet = s.workbook.sheets.find((sh) => sh.id === s.activeSheetId);
          if (sheet && sheet.charts) {
            const chart = sheet.charts.find((c) => c.id === chartId);
            if (chart) {
              chart.position = mergeChartLayout(chart.position, { x, y, ...size });
            }
          }
        });
      },

      addImage: (image) => {
        set((s) => {
          const sheet = s.workbook.sheets.find((sh) => sh.id === s.activeSheetId);
          if (!sheet) return;
          if (!sheet.images) sheet.images = [];
          sheet.images.push(image);
          s.workbook.updatedAt = Date.now();
        });
      },

      removeImage: (imageId) => {
        set((s) => {
          const sheet = s.workbook.sheets.find((sh) => sh.id === s.activeSheetId);
          if (sheet?.images) {
            sheet.images = sheet.images.filter((img) => img.id !== imageId);
            s.workbook.updatedAt = Date.now();
          }
        });
      },

      updateImagePosition: (imageId, x, y, size) => {
        set((s) => {
          const sheet = s.workbook.sheets.find((sh) => sh.id === s.activeSheetId);
          const img = sheet?.images?.find((i) => i.id === imageId);
          if (!img) return;
          const next = mergeChartLayout(
            { x: img.x, y: img.y, width: img.width, height: img.height },
            { x, y, ...size },
          );
          img.x = next.x;
          img.y = next.y;
          img.width = next.width;
          img.height = next.height;
          s.workbook.updatedAt = Date.now();
        });
      },

      // Counts of leading display rows/cols to pin (post-filter indices in the grid UI).
      setFreeze: (rows, cols) => {
        set((s) => {
          const sheet = s.workbook.sheets.find((sh) => sh.id === s.activeSheetId);
          if (sheet) {
            sheet.frozenRows = rows;
            sheet.frozenCols = cols;
          }
        });
      },

      hideRows: (rows) => {
        set((s) => {
          const sheet = s.workbook.sheets.find((sh) => sh.id === s.activeSheetId);
          if (!sheet || rows.length === 0) return;
          const next = setHidden(sheet.hiddenRows, rows, true);
          if (Object.keys(next).length === 0) delete sheet.hiddenRows;
          else sheet.hiddenRows = next;
        });
      },

      hideCols: (cols) => {
        set((s) => {
          const sheet = s.workbook.sheets.find((sh) => sh.id === s.activeSheetId);
          if (!sheet || cols.length === 0) return;
          const next = setHidden(sheet.hiddenCols, cols, true);
          if (Object.keys(next).length === 0) delete sheet.hiddenCols;
          else sheet.hiddenCols = next;
        });
      },

      unhideRows: (rows) => {
        set((s) => {
          const sheet = s.workbook.sheets.find((sh) => sh.id === s.activeSheetId);
          if (!sheet || rows.length === 0) return;
          const next = setHidden(sheet.hiddenRows, rows, false);
          if (Object.keys(next).length === 0) delete sheet.hiddenRows;
          else sheet.hiddenRows = next;
        });
      },

      unhideCols: (cols) => {
        set((s) => {
          const sheet = s.workbook.sheets.find((sh) => sh.id === s.activeSheetId);
          if (!sheet || cols.length === 0) return;
          const next = setHidden(sheet.hiddenCols, cols, false);
          if (Object.keys(next).length === 0) delete sheet.hiddenCols;
          else sheet.hiddenCols = next;
        });
      },

      setSortConfig: (config) => {
        set((s) => { s.activeSortConfig = config; });
      },

      setFilters: (filters) => {
        set((s) => {
          s.activeFilters = filters;
          // Applying criteria (dialog, header popover, assistant) turns the filter on, as in Excel.
          // Clearing them keeps it on, so the header buttons stay until the user removes the filter.
          if (filters.length > 0) s.filterOn = true;
          // Saved with the sheet (sheet.filters), like Excel keeps the AutoFilter in the file.
          const sheet = s.workbook.sheets.find((sh) => sh.id === s.activeSheetId);
          if (sheet && s.filterOn) {
            sheet.filters = filters;
            s.workbook.updatedAt = Date.now();
          }
        });
        getActionRecorder().recordAction('filter', { filters }, `Set ${filters.length} filter(s)`);
      },
      toggleFilter: () => {
        const turnOn = !get().filterOn;
        // Removing the filter shows every row again (Excel's Data > Filter off, Sheets' Remove filter).
        if (!turnOn && get().activeFilters.length > 0) get().setFilters([]);
        set((s) => {
          s.filterOn = turnOn;
          if (!turnOn) s.activeFilters = [];
          const sheet = s.workbook.sheets.find((sh) => sh.id === s.activeSheetId);
          if (!sheet) return;
          if (turnOn) sheet.filters = s.activeFilters;
          else delete sheet.filters;
          s.workbook.updatedAt = Date.now();
        });
      },

      sortByColumn: (column, direction) => {
        const sheet = get().getActiveSheet();
        get().pushHistory(`Sort by column ${column}`);
        const patch = computeSortedCellUpdates(
          sheet,
          column,
          direction,
          (row, col) => get().getComputedValue(row, col),
        );
        get().applySortPatch(patch);
        set((s) => { s.activeSortConfig = { column, direction }; });
        getActionRecorder().recordAction('sort_sheet', { column, direction }, `Sort by column ${column} (${direction})`);
      },

      multiSort: (rules) => {
        if (!rules.length) return;
        const sheet = get().getActiveSheet();
        get().pushHistory(`Multi-sort by ${rules.length} column(s)`);
        const patch = computeMultiSortedCellUpdates(
          sheet,
          rules,
          (row, col) => get().getComputedValue(row, col),
        );
        get().applySortPatch(patch);
        set((s) => { s.activeSortConfig = { column: rules[0].column, direction: rules[0].direction }; });
        getActionRecorder().recordAction('multi_sort', { rules }, `Multi-sort by ${rules.length} column(s)`);
      },

      applySortPatch: (patch) => {
        const state = get();
        set((s) => {
          const sheet = s.workbook.sheets.find((sh) => sh.id === s.activeSheetId);
          if (!sheet) return;
          for (const cellId of patch.deletes) {
            const ref = cellToRef(cellId);
            state.engine.setCellValue(s.activeSheetId, ref.row, ref.col, null);
            delete sheet.cells[cellId];
          }
          for (const [cellId, cell] of Object.entries(patch.writes)) {
            const ref = cellToRef(cellId);
            state.engine.setCellValue(s.activeSheetId, ref.row, ref.col, cell.formula || cell.value);
            sheet.cells[cellId] = {
              value: cell.value,
              formula: cell.formula,
              format: cell.format,
              validation: cell.validation,
              validationError: cell.validationError,
              displayValue: cell.displayValue,
            };
          }
          s.workbook.updatedAt = Date.now();
        });
      },

      applyOuterBorders: (borderValue) => {
        const sel = get().selection;
        if (!sel) return;
        get().pushHistory('Outer borders');
        const minR = Math.min(sel.startRow, sel.endRow);
        const maxR = Math.max(sel.startRow, sel.endRow);
        const minC = Math.min(sel.startCol, sel.endCol);
        const maxC = Math.max(sel.startCol, sel.endCol);
        for (let r = minR; r <= maxR; r++) {
          for (let c = minC; c <= maxC; c++) {
            const borders: NonNullable<CellFormat['borders']> = {};
            if (r === minR) borders.top = borderValue;
            if (r === maxR) borders.bottom = borderValue;
            if (c === minC) borders.left = borderValue;
            if (c === maxC) borders.right = borderValue;
            if (Object.keys(borders).length === 0) continue;
            get().setCellFormat(refToCell(r, c), { borders });
          }
        }
      },

      applyConditionalFormat: (column, condition, color, threshold = 0) => {
        const sheet = get().getActiveSheet();
        get().pushHistory(`Conditional format column ${column}`);
        const rule = conditionToRule(condition, color, threshold);
        attachConditionalRuleToColumn(sheet, column, rule, (cellId, format) => {
          get().setCellFormat(cellId, format);
        });
        getActionRecorder().recordAction('conditional_format', { column, condition, color, threshold }, `Conditional format column ${column}`);
      },

      deleteSelectedCells: () => {
        const sel = get().selection;
        if (!sel) return;
        set((s) => {
          const sheet = s.workbook.sheets.find((sh) => sh.id === s.activeSheetId);
          if (!sheet) return;
          const minR = Math.min(sel.startRow, sel.endRow);
          const maxR = Math.max(sel.startRow, sel.endRow);
          const minC = Math.min(sel.startCol, sel.endCol);
          const maxC = Math.max(sel.startCol, sel.endCol);
          for (let r = minR; r <= maxR; r++) {
            for (let c = minC; c <= maxC; c++) {
              const cid = refToCell(r, c);
              delete sheet.cells[cid];
            }
          }
        });
        get().engine.loadWorkbook(get().workbook);
      },

      insertRow: (afterRow) => {
        set((s) => {
          const sheet = s.workbook.sheets.find((sh) => sh.id === s.activeSheetId);
          if (!sheet) return;
          const isAI = (f: string) => s.engine.isAIFormula(f);
          sheet.cells = remapCellsOnAxis(
            sheet.cells, 'row', afterRow, 'insert', isAI,
            { editedSheetName: sheet.name, formulaSheetIsEdited: true },
          );
          remapForeignSheetFormulas(
            s.workbook.sheets, sheet.id, sheet.name, 'row', afterRow, 'insert', isAI,
          );
          sheet.rowHeights = shiftRowHeightsOnInsert(sheet.rowHeights, afterRow);
          sheet.hiddenRows = shiftHiddenOnInsert(sheet.hiddenRows, afterRow);
          sheet.mergedCells = shiftMergesOnInsert(sheet.mergedCells, 'row', afterRow);
          sheet.charts = shiftChartsOnSheet(sheet.charts, 'row', afterRow, 'insert');
          s.workbook.namedRanges = shiftNamedRangesOnSheet(
            s.workbook.namedRanges, sheet.id, 'row', afterRow, 'insert',
          );
        });
        get().engine.loadWorkbook(get().workbook);
      },

      insertColumn: (afterCol) => {
        set((s) => {
          const sheet = s.workbook.sheets.find((sh) => sh.id === s.activeSheetId);
          if (!sheet) return;
          const isAI = (f: string) => s.engine.isAIFormula(f);
          sheet.cells = remapCellsOnAxis(
            sheet.cells, 'col', afterCol, 'insert', isAI,
            { editedSheetName: sheet.name, formulaSheetIsEdited: true },
          );
          remapForeignSheetFormulas(
            s.workbook.sheets, sheet.id, sheet.name, 'col', afterCol, 'insert', isAI,
          );
          sheet.hiddenCols = shiftHiddenOnInsert(sheet.hiddenCols, afterCol);
          sheet.columnWidths = shiftSparseMapOnInsert(sheet.columnWidths, afterCol);
          sheet.mergedCells = shiftMergesOnInsert(sheet.mergedCells, 'col', afterCol);
          sheet.charts = shiftChartsOnSheet(sheet.charts, 'col', afterCol, 'insert');
          s.workbook.namedRanges = shiftNamedRangesOnSheet(
            s.workbook.namedRanges, sheet.id, 'col', afterCol, 'insert',
          );
        });
        get().engine.loadWorkbook(get().workbook);
      },

      deleteRow: (row) => {
        set((s) => {
          const sheet = s.workbook.sheets.find((sh) => sh.id === s.activeSheetId);
          if (!sheet) return;
          const isAI = (f: string) => s.engine.isAIFormula(f);
          sheet.cells = remapCellsOnAxis(
            sheet.cells, 'row', row, 'delete', isAI,
            { editedSheetName: sheet.name, formulaSheetIsEdited: true },
          );
          remapForeignSheetFormulas(
            s.workbook.sheets, sheet.id, sheet.name, 'row', row, 'delete', isAI,
          );
          sheet.rowHeights = shiftRowHeightsOnDelete(sheet.rowHeights, row);
          sheet.hiddenRows = shiftHiddenOnDelete(sheet.hiddenRows, row);
          sheet.mergedCells = shiftMergesOnDelete(sheet.mergedCells, 'row', row);
          sheet.charts = shiftChartsOnSheet(sheet.charts, 'row', row, 'delete');
          s.workbook.namedRanges = shiftNamedRangesOnSheet(
            s.workbook.namedRanges, sheet.id, 'row', row, 'delete',
          );
        });
        get().engine.loadWorkbook(get().workbook);
      },

      deleteColumn: (col) => {
        set((s) => {
          const sheet = s.workbook.sheets.find((sh) => sh.id === s.activeSheetId);
          if (!sheet) return;
          const isAI = (f: string) => s.engine.isAIFormula(f);
          sheet.cells = remapCellsOnAxis(
            sheet.cells, 'col', col, 'delete', isAI,
            { editedSheetName: sheet.name, formulaSheetIsEdited: true },
          );
          remapForeignSheetFormulas(
            s.workbook.sheets, sheet.id, sheet.name, 'col', col, 'delete', isAI,
          );
          sheet.hiddenCols = shiftHiddenOnDelete(sheet.hiddenCols, col);
          sheet.columnWidths = shiftSparseMapOnDelete(sheet.columnWidths, col);
          sheet.mergedCells = shiftMergesOnDelete(sheet.mergedCells, 'col', col);
          sheet.charts = shiftChartsOnSheet(sheet.charts, 'col', col, 'delete');
          s.workbook.namedRanges = shiftNamedRangesOnSheet(
            s.workbook.namedRanges, sheet.id, 'col', col, 'delete',
          );
        });
        get().engine.loadWorkbook(get().workbook);
      },

      bulkSetCells: (cells) => {
        const state = get();
        for (const [cellId, data] of Object.entries(cells)) {
          // Skip AI formulas — they're handled by the AI registry, not Formualizer
          if (data.formula && state.engine.isAIFormula(data.formula)) continue;
          const ref = cellToRef(cellId);
          state.engine.setCellValue(state.activeSheetId, ref.row, ref.col, data.formula || data.value);
        }
        set((s) => {
          const sheet = s.workbook.sheets.find((sh) => sh.id === s.activeSheetId);
          if (!sheet) return;
          for (const [cellId, data] of Object.entries(cells)) {
            if (!sheet.cells[cellId]) {
              sheet.cells[cellId] = { value: null };
            }
            sheet.cells[cellId].value = data.value;
            sheet.cells[cellId].formula = data.formula;
          }
          s.workbook.updatedAt = Date.now();
        });
      },

      importWorkbook: (workbook, _meta) => {
        // Data load only — chat/insights/audit side effects live in importOrchestration
        // and are applied by the composed store's importWorkbook wrapper.
        const eng = get().engine;
        eng.loadWorkbook(workbook);

        set((s) => {
          s.workbook = workbook;
          s.activeSheetId = workbook.activeSheetId;
          s.undoStack = [];
          s.redoStack = [];
          s.workbook.updatedAt = Date.now();
        });

        const state = get();
        const activeSheet = state.getActiveSheet();
        eng.executeAIFormulasForSheet(
          activeSheet.id,
          activeSheet.cells,
          (ref) => {
            const refPos = cellToRef(ref);
            return state.engine.getComputedValue(state.activeSheetId, refPos.row, refPos.col) || null;
          }
        );
      },

      loadWorkbookData: (workbook, opts) => {
        const eng = get().engine;
        // When requested, snapshot the current workbook BEFORE replacing it so
        // the change is reversible via undo (Ctrl+Z).
        const beforeSnapshot =
          opts?.pushUndo ? structuredClone(get().workbook) : null;

        eng.loadWorkbook(workbook);

        set((s) => {
          s.workbook = workbook;
          s.activeSheetId = workbook.activeSheetId;
          if (opts?.pushUndo && beforeSnapshot) {
            // Structural patch referencing the pre-restore workbook makes
            // undo() restore the exact prior document, including cells,
            // layout, and undo-able history.
            s.undoStack.push({
              id: newHistoryEntryId(),
              patch: {
                sheets: [],
                activeSheetIdBefore: beforeSnapshot.activeSheetId,
                activeSheetIdAfter: beforeSnapshot.activeSheetId,
                structuralBefore: beforeSnapshot,
              },
              description: 'Restore version',
            });
            // Restore-version entries store a full workbook clone; cap by bytes.
            capUndoStack(s.undoStack, {
              maxEntries: MAX_UNDO_STACK,
              maxBytes: MAX_UNDO_STACK_BYTES,
              minEntries: MIN_UNDO_STACK_ENTRIES,
            });
            s.redoStack = [];
          } else {
            s.undoStack = [];
            s.redoStack = [];
          }
        });

        // Execute AI formulas for the active sheet after state is updated
        const state = get();
        const activeSheet = state.getActiveSheet();
        eng.executeAIFormulasForSheet(
          activeSheet.id,
          activeSheet.cells,
          (ref) => {
            const refPos = cellToRef(ref);
            return state.engine.getComputedValue(state.activeSheetId, refPos.row, refPos.col) || null;
          }
        );
      },

      getActiveSheet: () => {
        const state = get();
        return state.workbook.sheets.find((s) => s.id === state.activeSheetId) || state.workbook.sheets[0];
      },

      getCellData: (cellId) => {
        const sheet = get().getActiveSheet();
        return sheet.cells[cellId];
      },

      getComputedValue: (row, col) => {
        const state = get();
        const sheet = state.getActiveSheet();
        const cellId = refToCell(row, col);
        const cell = sheet.cells[cellId];

        // Route AI formulas - only return cached displayValue or placeholder
        if (cell?.formula && state.engine.isAIFormula(cell.formula)) {
          // If we already have a resolved displayValue, use it
          if (cell.displayValue !== undefined) {
            return cell.displayValue;
          }
          // Return loading placeholder - actual execution happens via explicit triggers
          return '⏳ Loading...';
        }

        // For cells with formulas, use the engine's evaluation
        if (cell?.formula) {
          const engineVal = state.engine.getComputedValue(state.activeSheetId, row, col);
          // If the engine returns a valid result, use it; otherwise fall back to stored value
          if (engineVal !== '' && engineVal !== null && engineVal !== undefined) {
            return engineVal;
          }
          // Fallback: use stored value if engine can't evaluate
          return cell.value !== null && cell.value !== undefined ? String(cell.value) : '';
        }

        // For plain-value cells, prefer the store's value (single source of truth after editing)
        // but consult the engine first in case something references this cell with a formula
        if (cell && cell.value !== null && cell.value !== undefined) {
          return String(cell.value);
        }

        return state.engine.getComputedValue(state.activeSheetId, row, col);
      }
  }
}
