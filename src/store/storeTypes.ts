/**
 * Shared AppState type for the composed Zustand store.
 * Kept separate from useStore.ts so slices and AI helpers can import it
 * without circular dependencies on the store instance.
 */

import type {
  WorkbookData,
  SheetData,
  CellData,
  CellFormat,
  Selection,
  ChatMessage,
  FileItem,
  Skill,
  ChartConfig,
  FilterConfig,
  SortConfig,
  SortRule,
  DataValidation,
} from '@/types'
import type { SpreadsheetEngine } from '@/engine/spreadsheet'
import type { AttachedFilePreview } from '@/ai/types'
import type { HistoryEntry } from '@/lib/historyDiff'
import type { SortPatch } from '@/lib/sheetSort'
import type { AggregateFn } from '@/lib/autoAggregate'
import type { UIState, UIActions } from './slices/uiSlice'
import type { FileActions } from './slices/fileSlice'
import type { ChatActions } from './slices/chatSlice'

/** Hard ceiling on undo stack depth. Most entries are lightweight cell diffs. */
export const MAX_UNDO_STACK = 150

/**
 * Total-byte budget for the undo stack. Structural/macro/restore entries store
 * full workbook clones, so a 150-entry cap alone can retain hundreds of MB on
 * large sheets. Beyond this budget the oldest entries are evicted first.
 * ~64MB balances a deep history against memory pressure on big workbooks.
 */
export const MAX_UNDO_STACK_BYTES = 64 * 1024 * 1024

/**
 * Never evict below this many recent entries for the byte budget, so undo stays
 * useful even when every retained entry is individually large.
 */
export const MIN_UNDO_STACK_ENTRIES = 10

export interface AppState extends UIState, UIActions, FileActions, ChatActions {
  // Workbook
  workbook: WorkbookData
  engine: SpreadsheetEngine

  /**
   * Monotonically increasing counter bumped on every workbook mutation.
   * Pending chat actions capture it so a proposal prepared against one state
   * can be rejected instead of applied against a different one.
   */
  workbookRevision: number

  // Sheet / selection / edit
  activeSheetId: string
  selection: Selection | null
  editingCell: string | null
  /** Sheet the edited cell lives on; differs from activeSheetId while pointing at another sheet. */
  editingSheetId: string | null
  editValue: string

  // Panel system extras
  /** Latest audit (import, panel run, or post-fix re-run); check `sheetId` before showing it. */
  lastAuditResult: import('@/auditor/types').AuditResult | null
  /** `workbookRevision` when `lastAuditResult` was produced; differs once the workbook changes. */
  lastAuditRevision: number | null
  /**
   * Latest audit per sheet, keyed by sheet id. Lets the sheet-tab health badge
   * show every audited sheet, not just the active one. `revision` is the
   * `workbookRevision` at audit time; older entries are shown as stale.
   */
  auditResultsBySheet: Record<string, { result: import('@/auditor/types').AuditResult; revision: number }>
  /** Audit the active sheet with custom rules and store the result. */
  runActiveSheetAudit: () => import('@/auditor/types').AuditResult
  /** Whether the auditor is on. Off: no scans run and no results or badges show. */
  auditorEnabled: boolean
  setAuditorEnabled: (enabled: boolean) => void
  /** Hide one finding. It returns if any of its cells change. Re-audits the active sheet. */
  dismissAuditFinding: (finding: import('@/auditor/types').AuditFinding) => void
  /** Bring dismissed findings back. Re-audits the active sheet. */
  restoreAuditFindings: (findings: import('@/auditor/types').AuditFinding[]) => void

  // History
  undoStack: HistoryEntry[]
  redoStack: HistoryEntry[]

  // Files
  files: FileItem[]
  activeFileId: string | null
  /** Non-active workbooks keyed by workbookId (the active one lives in `workbook`). */
  workbookSlots: Record<string, WorkbookData>
  /** Undo/redo history of recently used inactive files, by file id. In memory only. */
  undoSlots: Record<string, import('@/lib/fileWorkbooks').UndoSlot>
  /** Bring a trashed file or folder back from Trash. */
  restoreFile: (id: string) => void
  /** Permanently delete one item from Trash. */
  deleteFileForever: (id: string) => void
  /** Permanently delete everything in Trash. */
  emptyTrash: () => void

  // Chat
  messages: ChatMessage[]
  chatInput: string
  isAiProcessing: boolean
  attachedFilePreview: AttachedFilePreview | null

  // Skills
  skills: Skill[]

  // Clipboard
  clipboard: { cells: Record<string, CellData>; selection: Selection; mode: 'copy' | 'cut' } | null
  copiedRange: Selection | null

  // Multi-range selection (Ctrl+click)
  additionalSelections: Selection[]

  // Sort/Filter
  activeFilters: FilterConfig[]
  /** Filter turned on for the active sheet (Excel's Data > Filter): headers show filter buttons. */
  filterOn: boolean
  /** Filter state of the sheets not on screen, restored when they become active again. */
  filtersBySheet: Record<string, { on: boolean; filters: FilterConfig[] }>
  activeSortConfig: SortConfig | null

  // Workbook / sheet actions
  /** New Workbook: adds a blank file and opens it. The current file is kept as it is. */
  initWorkbook: (name?: string) => void
  /** Open a cloud workbook: as its own file when the open file has content, else into the empty file. Binds it to the cloud workbook. */
  openCloudWorkbook: (workbook: WorkbookData, cloudId: string) => void
  /** Unbind every file's cloudWorkbookId (account switch). Local data is untouched. */
  clearCloudBindings: () => void
  /**
   * Explicit "Clear this device's data": reset to one empty workbook and a fresh
   * chat, wipe persisted state, saved API key and cloud identity keys.
   */
  clearLocalWorkbooks: () => Promise<void>
  /** Switch sheets. Ends any edit unless `keepEdit` (formula pointing across sheets). */
  setActiveSheet: (sheetId: string, opts?: { keepEdit?: boolean }) => void
  addSheet: (name?: string) => void
  deleteSheet: (sheetId: string) => void
  renameSheet: (sheetId: string, name: string) => import('@/lib/sheetRename').RenameSheetResult
  duplicateSheet: (sheetId: string) => void
  moveSheet: (sheetId: string, toIndex: number) => void
  setSheetTabColor: (sheetId: string, color: string | null) => void
  hideSheet: (sheetId: string) => void
  unhideSheet: (sheetId: string) => void
  setCellValue: (cellId: string, value: string | number | boolean | null, formula?: string) => void
  setCellHyperlink: (cellId: string, hyperlink: import('@/types').Hyperlink | null) => void
  upsertNamedRange: (
    nr: import('@/types').NamedRange,
    opts?: { previousName?: string },
  ) => { ok: true } | { ok: false; error: string }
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

  // Validation
  setCellValidation: (cellId: string, validation: DataValidation | null) => void
  validateCellValue: (cellId: string, value: string | number | null) => { valid: boolean; message?: string }
  /** Set (message) or clear (undefined) the validation warning shown on a cell. */
  setCellValidationError: (cellId: string, message?: string) => void

  // History
  pushHistory: (desc: string) => void
  undo: () => void
  redo: () => void

  // Clipboard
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
  /** Autofit one or more rows to wrapped cell content (undoable). */
  autoFitRows: (rows: number[]) => void

  // Data operations
  addChart: (chart: ChartConfig) => void
  removeChart: (chartId: string) => void
  updateChartPosition: (chartId: string, x: number, y: number, size?: { width: number; height: number }) => void
  addImage: (image: import('@/types').SheetImage) => void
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

  // Bulk operations (for AI)
  bulkSetCells: (cells: Record<string, { value: string | number | boolean | null; formula?: string }>) => void
  /** `asNewFile` opens the workbook as its own file and leaves the current file untouched. */
  importWorkbook: (workbook: WorkbookData, meta?: { fileName?: string; warnings?: string[]; asNewFile?: boolean }) => void
  loadWorkbookData: (workbook: WorkbookData, opts?: { pushUndo?: boolean }) => void

  // Get helpers
  getActiveSheet: () => SheetData
  getCellData: (cellId: string) => CellData | undefined
  getComputedValue: (row: number, col: number) => string
}

/** Immer middleware set — kept loose to match Zustand draft typing. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type StoreSet = any
export type StoreGet = () => AppState
