/**
 * Chat slice — messages, AI send/apply flow, attachments, templates.
 */

import type { ChatMessage, Skill, WorkbookData, Selection, SheetData, ActionStatus } from '@/types'
import type { AttachedFilePreview } from '@/ai/types'
import type { SpreadsheetEngine } from '@/engine/spreadsheet'
import { refToCell } from '@/engine/spreadsheet'
import { executeTemplateTool } from '@/templates'
import { buildFilePreview } from '@/ai/filePreview'
import { recordTelemetry } from '@/ai/telemetry'
import {
  isCapabilitySkipMessage,
  stripCapabilitySkipPrefix,
  parseCapabilityPickMessage,
  parseModePickMessage,
} from '@/ai/capabilities/clarifyChips'
import type { AgentMode } from '@shared/mode'
import { AI_ANALYSIS_CONFIG } from '@/ai/config'
import type { ExecutionResult } from '@/agent'
import { buildScriptPreview } from '@/lib/scriptPreview'
import { scriptPatchSignature } from '@/lib/scriptPatch'
import { reserveAutoFixForApply } from '@/lib/autoFixReserver'
import { trackFunnel } from '@/lib/funnel'
import { captureActionScope, validateActionScope } from '@/lib/actionScope'
import { shouldAutoApply } from '@/lib/applyPosture'
import { validateToolParams } from '@shared/validateToolParams'
import { workbookHasContent } from '@/lib/workbookGuard'
import { v4 as uuid } from 'uuid'
import {
  processAICommand,
  estimateActionChangeCount,
  buildExecutionContext,
  executeAction,
  applyPreparedScriptAction,
} from '../aiExecution'

export const DEFAULT_WELCOME_CONTENT =
  `Welcome to **smartsh!t** — your budgeting copilot.\n\nStart by importing a spreadsheet, then ask:\n- *"Explain this spreadsheet I just loaded"*\n- *"Where am I overspending?"*\n- *"What should I cut first to save more?"*\n\nI only apply major changes after you review and approve them.`

export function createWelcomeMessage(): ChatMessage {
  return {
    id: uuid(),
    role: 'assistant',
    content: DEFAULT_WELCOME_CONTENT,
    timestamp: Date.now(),
  }
}

export interface ChatState {
  messages: ChatMessage[]
  chatInput: string
  isAiProcessing: boolean
  attachedFilePreview: AttachedFilePreview | null
  skills: Skill[]
}

/**
 * Actions currently being previewed or applied. The status flip happens
 * synchronously in the store, but an in-flight promise can still be resolved by
 * a stale click handler, so the id set is checked too. Prevents a double Apply
 * from executing a script (or any async action) twice.
 */
const inFlightActions = new Set<string>()
/** Gated actions whose free auto-fix slot was just taken; consumed by the re-entrant Apply. */
const autoFixReserved = new Set<string>()

/**
 * Identity of the newest chat turn. Incremented by `sendMessage` and by
 * `clearChat` so abandoned work cannot write into a newer turn.
 */
let activeTurnId = 0

/** Cancels the in-flight turn's server call (Stop button / clear chat). */
let activeTurnAbort: AbortController | null = null

/** Dependencies chat actions need from the composed store. */
export interface ChatStoreAccess extends ChatState {
  workbook: WorkbookData
  engine: SpreadsheetEngine
  selection: Selection | null
  activeSheetId: string
  /** Monotonic workbook revision used to stale-check pending actions. */
  workbookRevision: number
  showChat: boolean
  /** User apply posture; drives the auto-apply post-process in sendMessage. */
  applyPosture: import('@/types').ApplyPosture
  getActiveSheet: () => SheetData
  getComputedValue: (row: number, col: number) => string
  setShowChat: (v: boolean) => void
  setActivePanel: (panel: 'chat' | 'insights' | 'auditor' | 'inspector' | null) => void
  showToast: (toast: Omit<import('@/types').Toast, 'id'>) => void
  pushHistory: (desc: string) => void
  undo: () => void
  /** Undo history; the chat slice reads only the top entry's id to guard the Undo toast. */
  undoStack: ReadonlyArray<{ id: string }>
  /**
   * Redo history. `pushHistory` clears it when an action starts; a failed Apply
   * restores the pre-action stack because nothing was actually changed.
   */
  redoStack: ReadonlyArray<{ id: string }>
  applyAction: (actionId: string) => void
  importWorkbook: (workbook: WorkbookData, meta?: { fileName?: string; warnings?: string[]; asNewFile?: boolean }) => void
  setCellValue: (cellId: string, value: string | number | boolean | null, formula?: string) => void
  setCellFormat: (cellId: string, format: Partial<import('@/types').CellFormat>) => void
  bulkSetCells: (cells: Record<string, { value: string | number | boolean | null; formula?: string }>) => void
  applySortPatch: (patch: import('@/lib/sheetSort').SortPatch) => void
  setFilters: (filters: import('@/types').FilterConfig[]) => void
  deleteRow: (row: number) => void
  insertRow: (afterRow: number) => void
  addSheet: (name?: string) => void
  renameSheet: (sheetId: string, name: string) => import('@/lib/sheetRename').RenameSheetResult
  addChart: (chart: import('@/types').ChartConfig) => void
  additionalSelections: Selection[]
}

export interface ChatActions {
  setChatInput: (val: string) => void
  addMessage: (msg: ChatMessage) => void
  sendMessage: () => Promise<void>
  stopAiResponse: () => void
  clearChat: () => void
  togglePinMessage: (messageId: string) => void
  getPinnedMessages: () => ChatMessage[]
  runTemplateTool: (tool: string) => void
  attachFileForChat: (file: File) => Promise<void>
  importAttachedFile: () => Promise<void>
  clearAttachedFile: () => void
  applyAction: (actionId: string) => void
  rejectAction: (actionId: string) => void
}

/**
 * Build the chat store actions (send/stop, message management, and the
 * Apply/Reject lifecycle).
 *
 * `sendMessage` serializes turns, streams the reply, and — under `auto` posture
 * — clicks Apply for the user on any low-risk pending action via the normal
 * `applyAction` path (so scope/stale/high-impact guards still hold). `applyAction`
 * runs an action after scope-binding and preview gates, surfacing an Undo toast
 * on success; `rejectAction` discards a pending proposal.
 */
export function createChatActions(
  set: (fn: (s: ChatStoreAccess) => void) => void,
  get: () => ChatStoreAccess,
): ChatActions {
  return {
    setChatInput: (val) => set((s) => { s.chatInput = val }),

    addMessage: (msg) => set((s) => { s.messages.push(msg) }),

    clearChat: () => {
      // Abandon any in-flight turn: its late tokens must not reappear and its
      // completion must not clear the processing flag of a newer turn.
      activeTurnId += 1
      activeTurnAbort?.abort()
      inFlightActions.clear()
      set((s) => {
        s.messages = [createWelcomeMessage()]
        s.chatInput = ''
        s.isAiProcessing = false
      })
    },

    stopAiResponse: () => activeTurnAbort?.abort(),

    togglePinMessage: (messageId) => set((s) => {
      const msg = s.messages.find((m) => m.id === messageId)
      if (msg) msg.pinned = !msg.pinned
    }),

    // Allocates a fresh array each call. NEVER call this inside a Zustand
    // selector body (e.g. useStore((s) => s.getPinnedMessages())) — the new
    // reference fails Object.is every render and causes an infinite re-render
    // loop (React error #185). Select the function reference and call it in
    // an effect/handler, or wrap the result with useShallow.
    getPinnedMessages: () => get().messages.filter((m) => m.pinned),

    sendMessage: () => {
      // Serialize turns at the store boundary. The Send button is disabled
      // while processing, but the textarea stays enabled and Enter reaches
      // this action directly — a second concurrent turn would interleave
      // placeholders, streamed tokens and the processing flag.
      if (get().isAiProcessing) return Promise.resolve()

      let input = get().chatInput.trim()
      if (!input) return Promise.resolve()

      let skipCapabilityRouter = false
      let resolvedCapabilityId: string | undefined
      let resolvedMode: AgentMode | undefined
      // Strip capability-skip / pick / mode-pick encoding so the bubble shows NL only.
      if (isCapabilitySkipMessage(input)) {
        skipCapabilityRouter = true
        input = stripCapabilitySkipPrefix(input).trim()
        if (!input) return Promise.resolve()
      } else {
        const modePick = parseModePickMessage(input)
        if (modePick) {
          resolvedMode = modePick.mode
          input = modePick.original
        } else {
          const pick = parseCapabilityPickMessage(input)
          if (pick) {
            resolvedCapabilityId = pick.capabilityId
            input = pick.label
          }
        }
      }

      // Lazy-init NLP engine on first message (downloads 22MB model in background).
      // Respects data-saver mode — skips if user has requested reduced data usage.
      import('@/ai/nlp/nlpEngine').then(({ getNLPEngine }) => {
        const engine = getNLPEngine()
        if (!engine.isReady && !engine.status.initialized) {
          const conn = (navigator as unknown as { connection?: { saveData?: boolean } }).connection
          if (!conn?.saveData) {
            engine.startInit()
          }
        }
      })

      const userMsg: ChatMessage = {
        id: uuid(),
        role: 'user',
        content: input,
        timestamp: Date.now(),
      }

      const streamingMsgId = uuid()
      const streamingMsg: ChatMessage = {
        id: streamingMsgId,
        role: 'assistant',
        content: '',
        timestamp: Date.now(),
      }

      set((s) => {
        s.messages.push(userMsg)
        s.messages.push(streamingMsg)
        s.chatInput = ''
        s.isAiProcessing = true
      })
      get().setActivePanel('chat')

      // Turn identity: clearing the chat (or a reload) invalidates this turn so
      // a late token/finalize from abandoned work cannot resurrect it or reset
      // the processing flag for a newer turn.
      const turnId = ++activeTurnId
      const isCurrentTurn = () => turnId === activeTurnId
      const turnAbort = new AbortController()
      activeTurnAbort = turnAbort

      return import('@/services/chatService').then(({ processChatMessage }) =>
        processChatMessage(input, streamingMsgId, {
          getWorkbook: () => get().workbook,
          getActiveSheet: () => get().getActiveSheet(),
          getComputedValue: (row, col) => get().getComputedValue(row, col),
          getSheetComputedValue: (sheetId, row, col) => {
            const state = get()
            const targetSheet = state.workbook.sheets.find((candidate) => candidate.id === sheetId)
            const cell = targetSheet?.cells[refToCell(row, col)]
            if (cell?.formula && state.engine.isAIFormula(cell.formula)) {
              return cell.displayValue == null ? String(cell.value ?? '') : String(cell.displayValue)
            }
            return state.engine.getComputedValue(sheetId, row, col)
          },
          getSelection: () => get().selection,
          getActiveSheetId: () => get().activeSheetId,
          getWorkbookRevision: () => get().workbookRevision,
          getAttachedPreview: () => get().attachedFilePreview,
          getMessages: () => get().messages,
          setActiveSheet: (sheetId) => set((s) => { s.activeSheetId = sheetId }),
          pushHistory: (desc) => get().pushHistory(desc),
          buildExecContext: (opts) => buildExecutionContext(get as never, set as never, opts),
          appendToken: (msgId, token) => {
            if (!isCurrentTurn()) return
            set((s) => {
              const msg = s.messages.find((m) => m.id === msgId)
              if (msg) msg.content += token
            })
          },
          finalizeMessage: (msgId, msg) => {
            if (!isCurrentTurn()) return
            set((s) => {
              const idx = s.messages.findIndex((m) => m.id === msgId)
              if (idx >= 0) s.messages[idx] = msg
            })
          },
          setProcessing: (v) => {
            if (!isCurrentTurn()) return
            set((s) => { s.isAiProcessing = v })
          },
          processLocalFallback: (fallbackInput) => processAICommand(fallbackInput, get as never),
          skipCapabilityRouter,
          resolvedCapabilityId,
          resolvedMode,
          getApplyPosture: () => get().applyPosture,
          signal: turnAbort.signal,
        }).then(() => {
          // Auto posture: after the message is finalized, click Apply for the
          // user on any low-risk pending action. Routing through the existing
          // applyAction keeps scope/stale/requiresPreview guards in force, so a
          // high-impact tool or anything off the allowlist stays pending.
          if (!isCurrentTurn()) return
          if (get().applyPosture !== 'auto') return
          const msg = get().messages.find((m) => m.id === streamingMsgId)
          if (!msg?.actions) return
          for (const action of msg.actions) {
            if (action.status === 'pending' && shouldAutoApply(action.tool, 'auto')) {
              get().applyAction(action.id)
            }
          }
        })
      ).finally(() => {
        if (activeTurnAbort === turnAbort) activeTurnAbort = null
      })
    },

    runTemplateTool: (tool) => {
      const label = tool.replace(/^create_/, '').replace(/_/g, ' ')
      get().pushHistory(`Template: ${label}`)
      const ctx = buildExecutionContext(get as never, set as never, { suppressHistory: true })
      const result = executeTemplateTool(tool, {}, ctx)
      set((s) => {
        s.messages.push({
          id: uuid(),
          role: 'assistant',
          content: result.success
            ? `✓ ${result.message}${result.modified > 0 ? ` (${result.modified} cell${result.modified === 1 ? '' : 's'} filled)` : ''}`
            : `⚠️ ${result.message}`,
          timestamp: Date.now(),
        })
      })
      get().showToast({
        type: result.success ? 'success' : 'error',
        message: result.success ? `${result.message}` : result.message,
        action: {
          label: 'View in chat',
          onClick: () => get().setActivePanel('chat'),
        },
      })
    },

    attachFileForChat: async (file) => {
      const maxBytes = AI_ANALYSIS_CONFIG.maxFileSizeMb * 1024 * 1024
      if (file.size > maxBytes) {
        set((s) => {
          s.messages.push({
            id: uuid(),
            role: 'assistant',
            content: `File is too large (${(file.size / 1024 / 1024).toFixed(1)} MB). Maximum is ${AI_ANALYSIS_CONFIG.maxFileSizeMb} MB.`,
            timestamp: Date.now(),
          })
        })
        return
      }

      try {
        const preview = await buildFilePreview(file, (workbook, row, col) => {
          const sheet = workbook.sheets.find((s) => s.id === workbook.activeSheetId) ?? workbook.sheets[0]
          const cellId = refToCell(row, col)
          const val = sheet.cells[cellId]?.value
          return val === null || val === undefined ? '' : String(val)
        })
        if (preview.importWarnings?.length) {
          recordTelemetry('importTruncationEvents', `Chat attach: ${file.name}`)
        }
        set((s) => { s.attachedFilePreview = preview })
      } catch {
        set((s) => {
          s.messages.push({
            id: uuid(),
            role: 'assistant',
            content: `Could not read **${file.name}**. Make sure it is a valid .xlsx or .csv file.`,
            timestamp: Date.now(),
          })
        })
      }
    },

    importAttachedFile: async () => {
      const preview = get().attachedFilePreview
      if (!preview) return
      // Never overwrite work the user already has: with content in the open
      // file, the attachment opens as its own file.
      const asNewFile = workbookHasContent(get().workbook)
      get().importWorkbook(preview.workbook, {
        fileName: preview.fileName,
        warnings: preview.importWarnings,
        asNewFile,
      })
      trackFunnel('file_imported')
      set((s) => {
        s.attachedFilePreview = null
        s.messages.push({
          id: uuid(),
          role: 'assistant',
          content: asNewFile
            ? `Opened **${preview.fileName}** as a new file. Your other file is untouched. Ask me to explain the data or build a budget from it.`
            : `Imported **${preview.fileName}** into your workbook. Ask me to explain the data or build a budget from it.`,
          timestamp: Date.now(),
        })
      })
    },

    clearAttachedFile: () => set((s) => { s.attachedFilePreview = null }),

    applyAction: (actionId) => {
      const state = get()
      const highImpactTools = new Set([
        'clear_sheet',
        'clean_sheet_data',
        'delete_row',
        'modify_column',
        'apply_formula',
        'execute_script',
        'style_recipe',
      ])

      const markActionStatus = (id: string, status: ActionStatus) => {
        set((s) => {
          for (const m of s.messages) {
            if (!m.actions) continue
            const target = m.actions.find((act) => act.id === id)
            if (target) target.status = status
          }
        })
      }

      const pushAssistant = (content: string) => {
        set((s) => {
          s.messages.push({
            id: uuid(),
            role: 'assistant',
            content,
            timestamp: Date.now(),
          })
        })
      }

      const storedStatus = (id: string): ActionStatus | undefined => {
        for (const m of get().messages) {
          const target = m.actions?.find((act) => act.id === id)
          if (target) return target.status
        }
        return undefined
      }

      for (const msg of state.messages) {
        if (!msg.actions) continue
        const action = msg.actions.find((a) => a.id === actionId)
        if (!action) continue

        // ─── Duplicate-Apply guard ───────────────────────────────────────────
        // An action is actionable only while pending. The status flips to
        // `previewing`/`applying` synchronously below (before any await), so a
        // second click — or a click landing while an async run is in flight —
        // can never execute the same action twice.
        if (action.status !== 'pending' || inFlightActions.has(actionId)) return

        // ─── Scope binding ──────────────────────────────────────────────────
        // A proposal is a promise about one workbook/sheet/selection/revision.
        // If any of those moved since it was prepared, applying it would write
        // the right patch into the wrong place — so reject it instead.
        const scopeCheck = validateActionScope(action, captureActionScope(get() as never, { withCells: true }))
        if (!scopeCheck.ok) {
          markActionStatus(actionId, 'stale')
          recordTelemetry('previewDeniedActions', `${action.tool}:stale`)
          pushAssistant(
            `⚠️ I did not apply **${action.tool}** because ${scopeCheck.reason}. ` +
            'Nothing was changed — ask me again and I will re-check the current data.',
          )
          return
        }

        const paramCheck = validateToolParams(action.tool, action.params ?? {})
        if (!paramCheck.valid) {
          markActionStatus(actionId, 'rejected')
          recordTelemetry('previewDeniedActions', `${action.tool}:invalid-params`)
          pushAssistant(
            `⚠️ I did not apply **${action.tool}** because ${paramCheck.reason ?? 'its parameters were invalid'}. ` +
            'Nothing was changed — ask me again with clearer details.',
          )
          return
        }

        // ─── Free auto-fix allowance ────────────────────────────────────────
        // Taken only here, on Apply, so previewing/rejecting a fix is free. The
        // status flips to `applying` synchronously (duplicate-Apply guard), and
        // the re-entrant call below re-validates scope after the async reservation.
        if (action.gate === 'autofix' && !autoFixReserved.delete(actionId)) {
          markActionStatus(actionId, 'applying')
          inFlightActions.add(actionId)
          void reserveAutoFixForApply().then((decision) => {
            inFlightActions.delete(actionId)
            if (storedStatus(actionId) !== 'applying') return // rejected while reserving
            markActionStatus(actionId, 'pending')
            if (!decision.allowed) {
              pushAssistant('⚠️ You have used all your free auto-fixes. Upgrade to Pro to apply this fix. Nothing was changed.')
              return
            }
            autoFixReserved.add(actionId)
            get().applyAction(actionId)
          })
          return
        }

        // execute_script is the most powerful (and least predictable) tool —
        // its side effects cannot be statically predicted. Before it can be
        // applied we must run a collect-only dry-run and show the exact
        // changes for approval. This mirrors the real sandbox so the preview
        // reflects precisely what would be written to the sheet, and the
        // collected patch is what Apply later commits verbatim.
        if (action.tool === 'execute_script' && !action.prepared) {
          const code = String(action.params.code ?? '')
          if (!code.trim()) {
            recordTelemetry('previewDeniedActions', action.tool)
            pushAssistant('⚠️ execute_script requires a non-empty `code` parameter before it can run.')
            return
          }
          markActionStatus(actionId, 'previewing')
          inFlightActions.add(actionId)
          buildScriptPreview(code, {
            sheet: get().getActiveSheet(),
            getComputedValue: get().getComputedValue,
          }).then((preview) => {
            inFlightActions.delete(actionId)
            if (!preview.success) {
              markActionStatus(actionId, 'rejected')
              pushAssistant(`⚠️ The script could not be reviewed: ${preview.error ?? 'unknown error'}`)
              return
            }
            // The user may have rejected while the dry-run was in flight — do
            // not resurrect the action with a fresh preview.
            if (storedStatus(actionId) !== 'previewing') return
            set((s) => {
              for (const m of s.messages) {
                if (!m.actions) continue
                const target = m.actions.find((act) => act.id === actionId)
                if (!target) continue
                const changes = preview.changes ?? []
                target.preview = { changes }
                target.prepared = preview.patch
                  ? { kind: 'script', patch: preview.patch, signature: scriptPatchSignature(preview.patch) }
                  : undefined
                const changeLabel = changes.length ? ` (about ${changes.length} changes)` : ''
                target.description = `${target.description.replace(/ \(about \d+ changes\)$/, '')}${changeLabel}`
                target.status = 'pending'
              }
            })
          }).catch((err) => {
            inFlightActions.delete(actionId)
            markActionStatus(actionId, 'failed')
            pushAssistant(`⚠️ The script could not be reviewed: ${err instanceof Error ? err.message : 'unknown error'}`)
          })
          return
        }

        const estimatedChanges = estimateActionChangeCount(action)
        const requiresPreview = highImpactTools.has(action.tool) && !action.preview
        if (requiresPreview) {
          recordTelemetry('previewDeniedActions', action.tool)
          pushAssistant(`I need to show a preview before applying **${action.tool}** because it can affect many cells. Ask me to regenerate this action with a preview.`)
          return
        }

        // Reviewed script patches carry their own history entry (an explicit
        // before/after diff) and their own rollback, so they must not also go
        // through pushHistory()'s microtask diff.
        const ownsHistory = action.prepared?.kind === 'script' || action.tool === 'execute_macro'

        // A failed Apply must not leave a phantom undo entry behind: pushHistory
        // snapshots BEFORE the mutation, so a failure means the entry describes
        // no change (and its label claims changes that never happened). Capture
        // the entry id and the pre-clear redo stack so failure can undo both.
        let pushedHistoryId: string | null = null
        let redoBefore: ReadonlyArray<{ id: string }> | null = null
        if (!ownsHistory) {
          // The proposal's description already carries "(about N changes)" from
          // the preview builder; strip it so the history label does not read
          // "… (about 1 changes) (~1 changes)".
          const baseDescription = action.description.replace(/\s*\(about \d+ changes\)$/, '')
          const historyLabel = estimatedChanges > 0
            ? `AI Action: ${baseDescription} (~${estimatedChanges} changes)`
            : `AI Action: ${baseDescription}`
          redoBefore = get().redoStack
          get().pushHistory(historyLabel)
          pushedHistoryId = get().undoStack.at(-1)?.id ?? null
        }

        const rollbackHistory = () => {
          if (!pushedHistoryId) return
          set((s) => {
            // The entry describes no change (its push snapshotted before the
            // failed mutation), so drop it wherever it sits.
            s.undoStack = s.undoStack.filter((e) => e.id !== pushedHistoryId)
            // Only restore if nothing has populated the redo stack since (an
            // Undo during the in-flight Apply owns the newer history).
            if (redoBefore && s.redoStack.length === 0) s.redoStack = redoBefore
          })
        }

        const finishAction = (result: ExecutionResult) => {
          inFlightActions.delete(actionId)
          // A Reject that landed mid-flight wins: the badge must not flip back
          // to Applied when the work it cancelled completes anyway.
          if (storedStatus(actionId) === 'rejected') {
            if (!result.success) {
              rollbackHistory()
              pushAssistant(`⚠️ ${result.message}`)
            }
            return
          }
          markActionStatus(actionId, result.success ? 'applied' : 'failed')
          if (result.success && action.gate === 'autofix') trackFunnel('fix_applied')
          if (result.success) {
            // Applied-state Undo affordance: a self-expiring toast. Capture the
            // identity of the undo entry this action just created (the current
            // top of the LIFO stack) and only undo if it is STILL on top at
            // click time. Within the toast's lifetime the user can make another
            // edit, which would push a newer entry; a bare get().undo() would
            // then revert THAT edit instead of this one. Validating the id keeps
            // newer history untouched (and makes the Undo a no-op if this
            // action's entry has already been undone or buried).
            const undoEntryId = get().undoStack.at(-1)?.id
            get().showToast({
              type: 'success',
              message: `Applied: ${action.description ?? action.tool}`,
              undoAction: () => {
                if (!undoEntryId) return
                if (get().undoStack.at(-1)?.id !== undoEntryId) return
                get().undo()
              },
            })
          } else {
            rollbackHistory()
            pushAssistant(`⚠️ ${result.message}`)
          }
        }

        markActionStatus(actionId, 'applying')
        inFlightActions.add(actionId)

        // An explicit Apply after a preview was shown is the user's confirmation.
        // apply_formula blocks on range-gap risk unless confirmGaps is set, so an
        // action the user has reviewed and approved must carry that override —
        // otherwise the reviewed formula is silently rejected on Apply. The
        // warning is rendered in the ActionCard, so the click is informed.
        const confirmedAction = action.tool === 'apply_formula' && action.preview
          ? { ...action, params: { ...action.params, confirmGaps: true } }
          : action

        const execution = action.prepared?.kind === 'script'
          ? applyPreparedScriptAction(action, get as never, set as never)
          : executeAction(confirmedAction, get as never, set as never)

        if (execution instanceof Promise) {
          void execution
            .then(finishAction)
            .catch((err) => finishAction({
              success: false,
              message: err instanceof Error ? err.message : 'The action failed unexpectedly.',
              modified: 0,
            }))
        } else {
          finishAction(execution)
        }
        return
      }
    },

    rejectAction: (actionId) => {
      inFlightActions.delete(actionId)
      set((s) => {
        for (const msg of s.messages) {
          if (msg.actions) {
            const action = msg.actions.find((a) => a.id === actionId)
            if (action) action.status = 'rejected'
          }
        }
      })
    },
  }
}
