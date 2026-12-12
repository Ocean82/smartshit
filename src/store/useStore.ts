import { create } from 'zustand'
import { immer } from 'zustand/middleware/immer'
import type { FileItem, FilterConfig, SheetData, WorkbookData } from '@/types'
import { sanitizeFilters } from '@/lib/rowFilter'
import {
  SpreadsheetEngine,
  createEmptyWorkbook,
} from '@/engine/spreadsheet'
import { describeImportReport } from '@/engine/importReconcile'
import { loadPersistedState, clearPersistedState } from '@/lib/persistence'
import { clearUserApiKey } from '@/lib/userApiKey'
import { USER_ID_KEY, LAST_CLOUD_USER_KEY, IMPORT_SHARED_KEY } from '@/lib/authKeys'
import {
  resolveInitialState,
  switchFileState,
  computePostDeleteSwitch,
  addFileState,
  trashFiles,
  restoreFiles,
  deleteForever,
  emptyTrash,
  stashUndoSlot,
  dropUndoSlots,
  uniqueFileName,
  type SwitchResult,
} from '@/lib/fileWorkbooks'
import { defaultSkills } from '@/data/chatPresets'
import {
  createUIState,
  createUIActions,
  createFileActions,
  createHistoryActions,
  createWorkbookActions,
  createChatActions,
  createWelcomeMessage,
} from './slices'
import type { AppState } from './storeTypes'
import { applyWorkbookImportEffects } from './importOrchestration'
import { runAudit } from '@/auditor'
import { loadCustomRules } from '@/auditor/customRules'
import { findingKey, cellSignature } from '@/auditor/utils'
import { workbookHasContent } from '@/lib/workbookGuard'
import { isAuditorEnabled, saveAuditorEnabled, loadDismissed, saveDismissed } from '@/auditor/preferences'
import type { AuditFinding } from '@/auditor/types'

export type { AppState } from './storeTypes'

export const useStore = create<AppState>()(
  immer((set, get) => {
    const engine = new SpreadsheetEngine()
    const persisted = loadPersistedState()
    const seeded = resolveInitialState(persisted)

    // Wire AI function registry to push async results back into the owning sheet
    engine.aiRegistry.setUpdateCallback((sheetId, cellId, value) => {
      setTimeout(() => {
        useStore.setState((s) => {
          const sh = s.workbook.sheets.find((sheet: SheetData) => sheet.id === sheetId)
          if (sh && sh.cells[cellId]) {
            sh.cells[cellId].displayValue = value === null ? undefined : String(value)
          }
        })
      }, 0)
    })

    engine.setSheetLoadErrorHandler((sheetName) => {
      // Deferred: loads can run during store creation or inside set().
      setTimeout(() => {
        useStore.getState().showToast({
          type: 'warning',
          message: `Sheet "${sheetName}" couldn't be fully loaded. Formulas that use it may show wrong results.`,
        })
      }, 0)
    })

    /**
     * Make `next` the open file. The outgoing file's undo history is parked and
     * the incoming file's restored, and per-document UI state (selection, edit
     * in progress, filters, sort) is cleared so nothing leaks between files.
     */
    const applyFileSwitch = (next: SwitchResult) => {
      const s = useStore.getState()
      let undoSlots = s.activeFileId
        ? stashUndoSlot(s.undoSlots, s.activeFileId, { undoStack: s.undoStack, redoStack: s.redoStack })
        : s.undoSlots
      const incoming = undoSlots[next.activeFileId]
      if (incoming) undoSlots = dropUndoSlots(undoSlots, [next.activeFileId])
      s.loadWorkbookData(next.workbook)
      useStore.setState((st) => {
        st.workbook = next.workbook
        st.workbookSlots = next.workbookSlots
        st.files = next.files
        st.activeFileId = next.activeFileId
        st.undoSlots = undoSlots
        st.undoStack = incoming?.undoStack ?? []
        st.redoStack = incoming?.redoStack ?? []
        st.selection = null
        st.editingCell = null
        st.editingSheetId = null
        st.editValue = ''
        st.additionalSelections = []
        st.copiedRange = null
        st.activeFilters = []
        st.filterOn = false
        st.activeSortConfig = null
      })
    }
    /** Switch the live workbook to another file. Saves the current one first. */
    const swapToFile = (id: string) => {
      const s = useStore.getState()
      const next = switchFileState({
        workbookSlots: s.workbookSlots,
        files: s.files,
        activeFileId: s.activeFileId,
        workbook: s.workbook,
        targetId: id,
      })
      if (next) applyFileSwitch(next)
    }
    /** Open `workbook` as a new file next to the others. The current file is kept as it is. */
    const openAsNewFile = (workbook: WorkbookData, name: string) => {
      const s = useStore.getState()
      applyFileSwitch(addFileState({
        workbookSlots: s.workbookSlots,
        files: s.files,
        activeFileId: s.activeFileId,
        workbook: s.workbook,
        newWorkbook: workbook,
        name: uniqueFileName(s.files, name),
      }))
    }

    const uiState = createUIState()
    const uiActions = createUIActions(
      set as unknown as (fn: (s: typeof uiState) => void) => void,
      () => get() as unknown as typeof uiState,
    )
    const fileActions = createFileActions(
      set as unknown as (fn: (s: { files: FileItem[]; activeFileId: string | null }) => void) => void,
    )
    const historyActions = createHistoryActions(
      set as unknown as Parameters<typeof createHistoryActions>[0],
      get as unknown as Parameters<typeof createHistoryActions>[1],
    )
    const workbookActions = createWorkbookActions(
      set as unknown as Parameters<typeof createWorkbookActions>[0],
      get as unknown as Parameters<typeof createWorkbookActions>[1],
    )
    const chatActions = createChatActions(
      set as unknown as Parameters<typeof createChatActions>[0],
      get as unknown as Parameters<typeof createChatActions>[1],
    )

    return {
      workbook: seeded.workbook,
      engine,
      activeSheetId: seeded.workbook.activeSheetId,
      workbookRevision: 0,
      selection: null,
      editingCell: null,
      editingSheetId: null,
      editValue: '',
      ...uiState,
      ...uiActions,

      lastAuditResult: null,
      lastAuditRevision: null,
      auditResultsBySheet: {},
      lastImportNotes: null,
      auditorEnabled: isAuditorEnabled(),
      runActiveSheetAudit: () => {
        const state = useStore.getState()
        const result = runAudit(
          state.getActiveSheet(),
          state.getComputedValue,
          loadCustomRules(),
          loadDismissed(state.workbook.id),
          { workbook: state.workbook },
        )
        useStore.setState((st) => {
          st.lastAuditResult = result
          st.lastAuditRevision = st.workbookRevision
          st.auditResultsBySheet[result.sheetId] = { result, revision: st.workbookRevision }
        })
        return result
      },
      setAuditorEnabled: (enabled: boolean) => {
        saveAuditorEnabled(enabled)
        useStore.setState((st) => {
          st.auditorEnabled = enabled
          if (!enabled) {
            // Drop results so the badges, status bar and rail counts disappear.
            st.lastAuditResult = null
            st.lastAuditRevision = null
            st.auditResultsBySheet = {}
          }
        })
      },
      dismissAuditFinding: (finding: AuditFinding) => {
        const state = useStore.getState()
        const sheet = state.getActiveSheet()
        // ponytail: entries are never pruned; a workbook would need thousands of dismissals to matter.
        const dismissed = loadDismissed(state.workbook.id)
        dismissed[findingKey(sheet.id, finding)] = {
          cellIds: finding.cells.map((c) => c.cellId),
          dismissedAt: Date.now(),
          valueSnapshot: Object.fromEntries(finding.cells.map((c) => [c.cellId, cellSignature(sheet.cells[c.cellId])])),
        }
        saveDismissed(state.workbook.id, dismissed)
        state.runActiveSheetAudit()
      },
      restoreAuditFindings: (findings: AuditFinding[]) => {
        const state = useStore.getState()
        const sheetId = state.getActiveSheet().id
        const dismissed = loadDismissed(state.workbook.id)
        for (const finding of findings) delete dismissed[findingKey(sheetId, finding)]
        saveDismissed(state.workbook.id, dismissed)
        state.runActiveSheetAudit()
      },

      undoStack: [],
      redoStack: [],
      files: seeded.files,
      activeFileId: seeded.activeFileId,
      workbookSlots: seeded.workbookSlots,
      undoSlots: {},
      messages: persisted?.messages?.length ? persisted.messages : [createWelcomeMessage()],
      chatInput: '',
      isAiProcessing: false,
      attachedFilePreview: null,
      skills: defaultSkills,
      clipboard: null,
      copiedRange: null,
      additionalSelections: [],
      activeFilters: [],
      filterOn: false,
      activeSortConfig: null,

      ...fileActions,

      // Per-file workbook switching: saves the live workbook to its slot, then
      // loads the target file's workbook (created lazily if never opened).
      openFile: (id: string) => swapToFile(id),

      // Delete moves the file (or folder and its contents) to Trash. Its workbook
      // is kept, so Restore brings back exactly what was there. If the open file
      // is trashed, another live file opens first (its content is saved to its slot).
      deleteFile: (id: string) => {
        const state = useStore.getState()
        const { files, trashedIds } = trashFiles(state.files, id, Date.now())
        if (trashedIds.length === 0) return
        useStore.setState((st) => {
          st.files = files
        })
        if (state.activeFileId && trashedIds.includes(state.activeFileId)) {
          const decision = computePostDeleteSwitch(useStore.getState().files)
          if (decision.type === 'switch') {
            swapToFile(decision.fileId)
          } else {
            fileActions.createFile(decision.name)
            const all = useStore.getState().files
            swapToFile(all[all.length - 1].id)
          }
        }
      },
      restoreFile: (id: string) => {
        useStore.setState((st) => {
          st.files = restoreFiles(st.files, id)
        })
      },
      deleteFileForever: (id: string) => {
        const s = useStore.getState()
        const r = deleteForever(s.files, s.workbookSlots, id)
        if (r.removedIds.length === 0) return
        useStore.setState((st) => {
          st.files = r.files
          st.workbookSlots = r.workbookSlots
          st.undoSlots = dropUndoSlots(st.undoSlots, r.removedIds)
        })
      },
      emptyTrash: () => {
        const s = useStore.getState()
        const r = emptyTrash(s.files, s.workbookSlots)
        if (r.removedIds.length === 0) return
        useStore.setState((st) => {
          st.files = r.files
          st.workbookSlots = r.workbookSlots
          st.undoSlots = dropUndoSlots(st.undoSlots, r.removedIds)
        })
      },
      // The file name is the workbook's name: exports, the AI and reports use
      // workbook.name, so rename keeps both in step.
      renameFile: (id: string, name: string) => {
        const trimmed = name.trim()
        if (!trimmed) return
        set((st) => {
          const file = st.files.find((f) => f.id === id)
          if (!file) return
          file.name = trimmed
          // The open file's content lives in `workbook` (its id can differ from the file's slot id after a replace).
          if (id === st.activeFileId) st.workbook.name = trimmed
          else if (file.workbookId && st.workbookSlots[file.workbookId]) st.workbookSlots[file.workbookId].name = trimmed
        })
      },
      clearCloudBindings: () => {
        set((st) => {
          for (const f of st.files) delete f.cloudWorkbookId
        })
      },

      // Keys WIPED: smartsht-state-v1 (+ .corrupt backup) and IndexedDB state-v1
      // (workbooks, chat), smartsht-user-id, smartsht-last-cloud-user,
      // smartsht-import-shared, smartsht-user-api-key (plaintext BYOK key).
      // Keys KEPT on purpose: smartsht_autofix_used (advisory lifetime limit; wiping
      // would let anyone reset it by signing out), UI preferences, custom audit
      // rules, cell notes, locally installed templates, telemetry.
      clearLocalWorkbooks: async () => {
        const fresh = resolveInitialState(null)
        useStore.getState().loadWorkbookData(fresh.workbook)
        useStore.setState((st) => {
          st.workbook = fresh.workbook
          st.workbookSlots = fresh.workbookSlots
          st.undoSlots = {}
          st.files = fresh.files
          st.activeFileId = fresh.activeFileId
          st.activeSheetId = fresh.workbook.activeSheetId
          st.messages = [createWelcomeMessage()]
          st.chatInput = ''
          st.attachedFilePreview = null
          st.undoStack = []
          st.redoStack = []
        })
        clearUserApiKey()
        try {
          localStorage.removeItem(USER_ID_KEY)
          localStorage.removeItem(LAST_CLOUD_USER_KEY)
          localStorage.removeItem(IMPORT_SHARED_KEY)
        } catch {
          // storage unavailable
        }
        await clearPersistedState()
      },

      ...historyActions,
      ...workbookActions,
      ...chatActions,

      // Wrap data-only import with chat/insights/audit orchestration.
      // Default replaces the open file's content (it is a new local workbook, not the
      // file's cloud workbook, so the cloud binding is cleared). With `asNewFile` the
      // workbook opens as its own file and nothing existing is touched.
      importWorkbook: (imported: WorkbookData, meta?: { fileName?: string; warnings?: string[]; asNewFile?: boolean }) => {
        // Decide once, at import, which formulas run live (matched Excel) and which keep Excel's
        // saved value. Both branches below reload the engine, so the probe load is discarded.
        let workbook = imported
        if (imported.sheets.some((sh) => Object.values(sh.cells).some((c) => c.formula && !engine.isAIFormula(c.formula)))) {
          const result = engine.reconcileImportedFormulas(imported)
          workbook = result.workbook
          const notes = describeImportReport(result.report)
          if (notes.length) meta = { ...meta, warnings: [...(meta?.warnings ?? []), ...notes] }
        }
        if (meta?.asNewFile) {
          const base = (meta.fileName ?? workbook.name).replace(/\.(xlsx|xls|csv)$/i, '').trim()
          openAsNewFile(workbook, base || 'Imported workbook')
        } else {
          workbookActions.importWorkbook(workbook, meta)
          useStore.getState().setActiveFileCloudId(null)
          const active = useStore.getState().files.find((f) => f.id === useStore.getState().activeFileId)
          if (active) useStore.getState().renameFile(active.id, active.name)
        }
        applyWorkbookImportEffects(
          set as unknown as Parameters<typeof applyWorkbookImportEffects>[0],
          get as unknown as Parameters<typeof applyWorkbookImportEffects>[1],
          useStore.getState().workbook,
          meta,
        )
      },
      // A restore (pushUndo: version history, JSON backup) puts an earlier copy back into the
      // open file, so the file keeps its own name instead of taking the backup's.
      loadWorkbookData: (workbook: WorkbookData, opts?: { pushUndo?: boolean }) => {
        workbookActions.loadWorkbookData(workbook, opts)
        if (!opts?.pushUndo) return
        const { files, activeFileId } = useStore.getState()
        const name = files.find((f) => f.id === activeFileId)?.name
        if (name) useStore.setState((st) => { st.workbook.name = name })
      },
      // Opening a cloud workbook never replaces work: with content in the open file it opens as
      // its own file; an empty file is filled and takes the cloud workbook's name. Either way the
      // file is bound to the cloud workbook so autosave targets the right slot.
      openCloudWorkbook: (workbook: WorkbookData, cloudId: string) => {
        const s = useStore.getState()
        if (workbookHasContent(s.workbook)) {
          openAsNewFile(workbook, workbook.name || 'Cloud workbook')
        } else {
          s.loadWorkbookData(workbook)
          if (s.activeFileId) s.renameFile(s.activeFileId, workbook.name)
        }
        useStore.getState().setActiveFileCloudId(cloudId)
      },
      // New Workbook opens a blank file next to the others; nothing is replaced.
      initWorkbook: (name?: string) => {
        const title = name ?? 'Untitled Workbook'
        openAsNewFile(createEmptyWorkbook(title), title)
      },
    }
  }),
)

/**
 * True when `next` differs from `prev` only in sheets' `filters` (and the workbook's `updatedAt`
 * stamp that a filter change sets). Relies on immer's structural sharing: untouched parts keep
 * their identity, so this is a shallow compare per sheet.
 */
export function onlyFiltersChanged(prev: WorkbookData, next: WorkbookData): boolean {
  if (prev.sheets.length !== next.sheets.length) return false
  const sameExcept = (a: object, b: object, ignore: string) => {
    const ka = Object.keys(a), kb = Object.keys(b)
    const keys = new Set([...ka, ...kb])
    for (const k of keys) {
      if (k === ignore) continue
      if ((a as Record<string, unknown>)[k] !== (b as Record<string, unknown>)[k]) return false
    }
    return true
  }
  if (!sameExcept({ ...prev, sheets: null }, { ...next, sheets: null }, 'updatedAt')) return false
  let changed = false
  for (let i = 0; i < next.sheets.length; i++) {
    const a = prev.sheets[i], b = next.sheets[i]
    if (a === b) continue
    if (a.id !== b.id || !sameExcept(a, b, 'filters')) return false
    changed = true
  }
  return changed
}

// ─── Workbook revision tracking ──────────────────────────────────────────────
// `workbookRevision` is the single monotonic counter that pending chat actions
// are bound to. It is derived here rather than at each mutation site so that
// *every* workbook change — a typed cell, a paste, a sort, an undo, an import,
// an async AI-formula result — invalidates proposals that were prepared against
// an earlier state. Anything that only touches selection or chat state leaves
// the reference untouched and therefore does not bump it.
//
// One exception: turning a filter on/off or changing its criteria only changes which rows are
// shown, never a value or a formula result, so it must not mark the audit stale or void a
// pending proposal. It is still a workbook change, so autosave and cloud sync pick it up.
let lastTrackedWorkbook = useStore.getState().workbook
let trackingRevision = false
useStore.subscribe((state) => {
  if (trackingRevision) return
  if (state.workbook === lastTrackedWorkbook) return
  const onlyFilters = onlyFiltersChanged(lastTrackedWorkbook, state.workbook)
  lastTrackedWorkbook = state.workbook
  if (onlyFilters) return
  trackingRevision = true
  try {
    // Plain object update, NOT an immer producer: producing here would deep-freeze
    // the workbook that other code (and tests) still mutate in place.
    useStore.setState({ workbookRevision: useStore.getState().workbookRevision + 1 })
  } finally {
    trackingRevision = false
  }
})

// ─── Per-sheet filters ──────────────────────────────────────────────────────
// A sheet's filter is saved on the sheet (`sheet.filters`, like Excel's AutoFilter in the file).
// `filterOn` / `activeFilters` mirror the ACTIVE sheet's value so the grid and toolbars can read
// it cheaply. Mirroring here, once, covers every way the active sheet or workbook changes: tabs,
// add/delete/duplicate/hide sheet, undo, assistant actions, opening a file, reload from storage.
// Saved values are untrusted (backups, cloud, older versions), so they are sanitized on the way in.
let mirroredFrom: FilterConfig[] | undefined
useStore.subscribe((state) => {
  const saved = state.workbook.sheets.find((s) => s.id === state.activeSheetId)?.filters
  const on = Array.isArray(saved)
  if (saved === mirroredFrom && state.filterOn === on) return
  mirroredFrom = saved
  if (on && state.filterOn && state.activeFilters === saved) return // written by setFilters/toggleFilter
  useStore.setState({ filterOn: on, activeFilters: on ? (sanitizeFilters(saved) ?? []) : [] })
})
