/**
 * Chat Service — orchestrates the full message flow for the AI chat.
 *
 * Uses the unified PipelineRouter to process messages through ordered stages:
 * 1. @-mention sheet switching (pre-pipeline input normalization)
 * 2. GoalRouter — Total / By Category / By Month
 * 3. AgentParser — instant regex tool calls
 * 4. TemplateResolver — gallery template matching
 * 5. IntentClassifier — enriches context (never claims)
 * 6. SemanticCapabilityRouter — MiniLM capability scoring (Tier 2)
 * 7. MacroPlanner — multi-clause → pending execute_macro
 * 8. DeterministicDispatcher — local skills (clean/report/budget/query)
 * 9. LLMGateway — server-side LLM terminal stage
 *
 * The service receives thin callbacks for state mutations rather than
 * depending on the store directly. This allows tests to verify behavior
 * without spinning up the full Zustand store.
 */

import type { ChatMessage, ProviderMeta, SheetData, Selection, WorkbookData, ActionScope, AgentAction, InsightsSnapshot, InsightsScope } from '@/types'
import type { ExecutionContext } from '@/agent/executor'
import { toolResultToChatMessage } from '@/ai/responseBuilder'
import { buildSpreadsheetContext } from '@/ai/buildContext'
import { summarizeOlderMessages } from '@/ai/conversationSummary'
import { classifyMode, isLlmOnlyMode } from '@/ai/mode'
import type { SheetInsights } from '@/ai/sheetInsights'
import type { AttachedFilePreview } from '@/ai/types'
import { captureActionScope } from '@/lib/actionScope'
import { classifyRequestSafety } from '@shared/requestSafety'
import { sanitizeActionParams } from '@shared/actionParams'
import {
  createPipelineRouter,
  createGoalRouterStage,
  createAgentParserStage,
  createTemplateResolverStage,
  createNavigationStage,
  createIntentClassifierStage,
  createSemanticCapabilityRouterStage,
  createMacroPlannerStage,
  createDeterministicDispatcherStage,
  createLLMGatewayStage,
  type PipelineContext,
  type PipelineStage,
  type StageResult,
} from '@/ai/pipeline'

// ─── Types ───────────────────────────────────────────────────────────────────

export interface ChatServiceDeps {
  /** Get the current workbook */
  getWorkbook: () => WorkbookData
  /** Get the active sheet */
  getActiveSheet: () => SheetData
  /** Get computed cell value on the active sheet */
  getComputedValue: (row: number, col: number) => string
  /** Get a computed value from any sheet (used by cross-sheet comparisons). */
  getSheetComputedValue: (sheetId: string, row: number, col: number) => string
  /** Get the current selection */
  getSelection: () => Selection | null
  /** Get the active sheet ID */
  getActiveSheetId: () => string
  /** Get the monotonic workbook revision counter */
  getWorkbookRevision: () => number
  /** Get the attached file preview */
  getAttachedPreview: () => AttachedFilePreview | null
  /** Get the chat messages for history */
  getMessages: () => ChatMessage[]
  /** Switch to a different sheet */
  setActiveSheet: (sheetId: string) => void
  /** Push a history snapshot for undo */
  pushHistory: (desc: string) => void
  /** Build an execution context for running tools */
  buildExecContext: (opts?: { suppressHistory?: boolean }) => ExecutionContext
  /** Update the streaming message with a token */
  appendToken: (msgId: string, token: string) => void
  /** Finalize a message (replace the streaming placeholder) */
  finalizeMessage: (msgId: string, msg: ChatMessage) => void
  /** Set processing state */
  setProcessing: (v: boolean) => void
  /** Fallback handler for when LLM fails */
  processLocalFallback: (input: string) => ChatMessage
  /** Skip Tier-2 capability router (user chose "Something else…") */
  skipCapabilityRouter?: boolean
  /** User clarified to this capability — Tier 2 short-circuits (no re-clarify). */
  resolvedCapabilityId?: string
  /** User picked act vs analyze after intent conflict — forces mode, skips re-clarify. */
  resolvedMode?: import('@shared/mode').AgentMode
  /** Aborts the server call when the user presses Stop */
  signal?: AbortSignal
  /** Current user apply posture ('auto' | 'preview'); defaults to 'preview'. */
  getApplyPosture?: () => import('@/types').ApplyPosture
}

// ─── Service ─────────────────────────────────────────────────────────────────

/**
 * Process a user chat message through the unified pipeline.
 *
 * Stage order (first to claim wins):
 * 1. IntentClassifier — mode/intent enrich; claims only on mutate↔analyze conflict
 * 2. GoalRouter / AgentParser / TemplateResolver — act mode only (fast path)
 * 3. SemanticCapabilityRouter — MiniLM capability match / ambiguity clarify
 * 4. MacroPlanner — multi-clause plans as pending execute_macro
 * 5. DeterministicDispatcher — local skills (may claim or pass)
 * 6. LLMGateway — server LLM (always claims)
 */
/** Store snapshot `captureActionScope` needs, derived from the deps callbacks. */
function getScopeSource(deps: ChatServiceDeps) {
  return {
    workbook: deps.getWorkbook(),
    activeSheetId: deps.getActiveSheetId(),
    selection: deps.getSelection(),
    workbookRevision: deps.getWorkbookRevision(),
  }
}

/**
 * Map an action's lifecycle status to the factual word carried into history.
 * Rendered verbatim so a pending/preview turn never reads as if it were
 * applied — the model must see what actually happened, not what was proposed.
 */
function outcomeWord(status: AgentAction['status']): string {
  switch (status) {
    case 'applied':
      return 'applied'
    case 'rejected':
      return 'rejected'
    case 'failed':
      return 'failed'
    case 'stale':
      return 'stale'
    case 'applying':
      return 'applying'
    case 'previewing':
    case 'preview':
      return 'preview'
    case 'pending':
    default:
      return 'pending'
  }
}

/**
 * F15(b): append a compact, structured outcome line to a past assistant turn
 * that had actions, e.g. `[applied clear_sheet (a1b2); rejected set_formula (c3d4)]`.
 * Tool name + outcome + short id only — no params, no prose — so the model
 * gains execution memory at minimal input-token cost. Turns with no actions are
 * returned unchanged.
 */
function appendActionOutcomes(message: ChatMessage): string {
  if (message.role !== 'assistant' || !message.actions?.length) return message.content
  const parts = message.actions.map(
    (a) => `${outcomeWord(a.status)} ${a.tool} (${a.id.slice(0, 4)})`,
  )
  const note = `[${parts.join('; ')}]`
  return message.content ? `${message.content}\n${note}` : note
}

/**
 * True when prior insights were computed against the current scope. A snapshot
 * restored from older persisted history may predate the scope key; an absent
 * scope is treated as a mismatch (dropped), the same safe default as a stale
 * action.
 */
function insightsScopeMatches(snapshotScope: InsightsScope | undefined, current: ActionScope): boolean {
  if (!snapshotScope) return false
  return (
    snapshotScope.workbookId === current.workbookId &&
    snapshotScope.sheetId === current.sheetId &&
    snapshotScope.revision === current.revision
  )
}

/**
 * Build the stage chain.
 *
 * IntentClassifier always runs first so mode/intent exist before any fast path.
 * `isNonCommand` drops Goal/AgentParser/Template so negation / explain /
 * hypothetical / quoted fragments cannot mutate. Those stages also no-op unless
 * mode is `act` (set by IntentClassifier or a mode-pick chip).
 */
function buildStages(deps: ChatServiceDeps, isNonCommand: boolean): PipelineStage[] {
  const stages: PipelineStage[] = [createIntentClassifierStage()]
  if (!isNonCommand) {
    // Navigation first and in any mode: it only moves the selection, and
    // "where is the rent?" is a question whose answer is the cell.
    stages.push(createNavigationStage({ buildExecContext: deps.buildExecContext }))
    stages.push(createGoalRouterStage({ buildExecContext: deps.buildExecContext, pushHistory: deps.pushHistory }))
    stages.push(createAgentParserStage({ buildExecContext: deps.buildExecContext, pushHistory: deps.pushHistory }))
    stages.push(createTemplateResolverStage({ buildExecContext: deps.buildExecContext, pushHistory: deps.pushHistory }))
  }
  stages.push(createSemanticCapabilityRouterStage({ buildExecContext: deps.buildExecContext, pushHistory: deps.pushHistory }))
  stages.push(createMacroPlannerStage())
  stages.push(createDeterministicDispatcherStage())
  stages.push(createLLMGatewayStage({ buildExecContext: deps.buildExecContext }))
  return stages
}

export async function processChatMessage(
  input: string,
  streamingMsgId: string,
  deps: ChatServiceDeps,
): Promise<void> {
  const {
    getWorkbook,
    getActiveSheet,
    getComputedValue,
    getSheetComputedValue,
    getSelection,
    getActiveSheetId,
    getAttachedPreview,
    getMessages,
    setActiveSheet,
    appendToken,
    finalizeMessage,
    setProcessing,
    processLocalFallback,
    skipCapabilityRouter = false,
    resolvedCapabilityId,
    resolvedMode,
  } = deps

  try {
    // ─── @-mention sheet switching (pre-pipeline input normalization) ─────
    // Resolve against the actual sheet names instead of a regex capture: the
    // old /@([A-Za-z0-9_ -]+)/ greedily ate trailing words ("@My Budget
    // please" captured "My Budget please" and never matched) and could not
    // match names with punctuation ("Bob's Budget"). Longest/exact-name
    // match with token boundaries: the char before "@" must not be a word
    // char (emails like bob@Budget.com must not switch sheets), and the
    // char after the name must not continue a word or a domain.
    {
      const workbook = getWorkbook()
      const lowerInput = input.toLowerCase()
      let best: { id: string; index: number; nameLength: number } | undefined
      for (const sheet of workbook.sheets) {
        const needle = `@${sheet.name.toLowerCase()}`
        let index = lowerInput.indexOf(needle)
        while (index !== -1) {
          const before = index > 0 ? lowerInput[index - 1] : ''
          const afterIndex = index + needle.length
          const after = input[afterIndex] ?? ''
          const beforeOk = !/[a-z0-9_]/i.test(before)
          const afterOk = !/[a-z0-9_]/i.test(after)
            && !(after === '.' && /[a-z0-9_]/i.test(input[afterIndex + 1] ?? ''))
          if (beforeOk && afterOk) {
            if (
              !best
              || index < best.index
              || (index === best.index && needle.length > best.nameLength)
            ) {
              best = { id: sheet.id, index, nameLength: needle.length }
            }
            break
          }
          index = lowerInput.indexOf(needle, index + 1)
        }
      }
      if (best && best.id !== getActiveSheetId()) {
        setActiveSheet(best.id)
      }
    }

    // ─── Build pipeline context ──────────────────────────────────────────
    const sheet = getActiveSheet()
    const messages = getMessages()
    // Drop the current turn's placeholders, then condense older turns beyond
    // the recent window into one summary line instead of silently discarding
    // them (the old `.slice(-12)` dropped everything older).
    //
    // Placeholder exclusion is by identity, not blind position: the store
    // appends [user echo, streaming placeholder] before calling us, but the
    // old `.slice(0, -2)` would also eat two real messages for any caller
    // that did not. Find the streaming placeholder by id and drop the user
    // echo immediately before it (matched on content); with no placeholder
    // present, drop only a trailing user echo of this input, if any.
    //
    // F15(b): a past assistant turn that produced actions carries a compact,
    // factual outcome line (`[applied clear_sheet (a1b2); rejected …]`) appended
    // to its content, so the model can see what it previously did and whether it
    // succeeded. Kept short and param-free to minimise input-token cost.
    const conversational = messages.filter((m) => m.role === 'user' || m.role === 'assistant')
    let streamIndex = -1
    for (let i = conversational.length - 1; i >= 0; i--) {
      if (conversational[i].id === streamingMsgId) { streamIndex = i; break }
    }
    let historyEnd = streamIndex >= 0 ? streamIndex : conversational.length
    if (
      historyEnd > 0
      && conversational[historyEnd - 1].role === 'user'
      && conversational[historyEnd - 1].content === input
    ) {
      historyEnd -= 1
    }
    const recent = conversational
      .slice(0, historyEnd)
      .map((m) => ({
        role: m.role as 'user' | 'assistant',
        content: appendActionOutcomes(m),
      }))
    const { summary, recentMessages } = summarizeOlderMessages(recent)
    const history = summary
      ? [{ role: 'user' as const, content: summary }, ...recentMessages]
      : recentMessages

    // Scope captured once, before any stage runs. Every proposal this turn
    // produces is bound to it, so it can be rejected if the workbook, sheet,
    // selection or revision moves before the user clicks Apply.
    const scope: ActionScope = captureActionScope(getScopeSource(deps))

    // F15(d): prior-turn insights are only reused as follow-up context when the
    // snapshot was computed against the current workbook/sheet/revision. A
    // snapshot from a different sheet or a stale revision is silently dropped
    // (treated as no prior insights) — mirroring how a stale action is rejected
    // rather than applied somewhere else.
    const lastSnapshot = messages
      .filter((m) => m.role === 'assistant' && m.insightsSnapshot)
      .at(-1)?.insightsSnapshot
    const priorInsights =
      lastSnapshot && insightsScopeMatches(lastSnapshot.scope, scope)
        ? (lastSnapshot.insights as unknown as SheetInsights)
        : undefined

    const pipelineContext: PipelineContext = {
      message: input,
      workbook: getWorkbook(),
      sheet,
      selection: getSelection(),
      getComputedValue,
      getSheetComputedValue,
      attachedPreview: getAttachedPreview(),
      priorInsights: priorInsights ?? null,
      history,
      onToken: (token) => appendToken(streamingMsgId, token),
      signal: deps.signal,
      skipCapabilityRouter,
      resolvedCapabilityId,
      resolvedMode,
      clarificationSource: resolvedCapabilityId ? 'clarification_chip' : undefined,
      applyPosture: deps.getApplyPosture?.() ?? 'preview',
    }

    // ─── Create and run pipeline ─────────────────────────────────────────
    // A non-command (negation, explanation, hypothetical, quoted example) is
    // never allowed to reach a stage that mutates immediately. Those stages are
    // simply not in the chain, so the request falls through to the
    // proposal-only and explanatory stages.
    const router = createPipelineRouter(buildStages(deps, classifyRequestSafety(input).isNonCommand), getWorkbook)

    const result = await router.process(pipelineContext)

    // ─── Convert StageResult → ChatMessage ───────────────────────────────
    const finalMsg = stageResultToChatMessage(result, streamingMsgId, {
      sheet,
      getComputedValue,
      input,
      scope,
      processLocalFallback,
      insightsSnapshot: {
        insights: buildSpreadsheetContext(getWorkbook(), sheet, getSelection(), getComputedValue).insights as unknown as Record<string, unknown>,
        scope: { workbookId: scope.workbookId, sheetId: scope.sheetId, revision: scope.revision },
      },
    })

    finalizeMessage(streamingMsgId, finalMsg)
    setProcessing(false)
  } catch (err) {
    // On unexpected error, finalize with a generic error message
    const message = err instanceof Error ? err.message : 'An unexpected error occurred'
    finalizeMessage(streamingMsgId, {
      id: streamingMsgId,
      role: 'assistant',
      content: `⚠️ ${message}`,
      timestamp: Date.now(),
    })
    setProcessing(false)
  }
}

// ─── Result Conversion ───────────────────────────────────────────────────────

interface ConversionContext {
  sheet: SheetData
  getComputedValue: (row: number, col: number) => string
  input: string
  /** Scope every emitted action is bound to. */
  scope: ActionScope
  processLocalFallback: (input: string) => ChatMessage
  insightsSnapshot?: InsightsSnapshot
}

/**
 * A server refusal (auth / rate limit / quota) is a real, actionable answer.
 * It must survive to the user instead of being replaced by a local fallback
 * that pretends the request was handled.
 */
function isServerRefusal(result: StageResult): boolean {
  return result.metadata?.source === 'ai-server-refused'
}

/**
/**
 * Runtime shape check for providerMeta to avoid rendering malformed values.
 */
function isProviderMeta(value: unknown): value is ProviderMeta {
  return (
    typeof value === 'object' &&
    value !== null &&
    typeof (value as Record<string, unknown>).provider === 'string' &&
    typeof (value as Record<string, unknown>).model === 'string'
  );
}

/**
 * Convert a pipeline StageResult into a ChatMessage for display.
 *
 * Active stages that emit ToolResult-compatible output
 * (`deterministic-dispatcher`, `llm-gateway`) get full action preview rendering.
 * `macro-planner` / `agent-parser` with actions use the same path.
 */
/**
 * Convert a pipeline {@link StageResult} into a chat {@link ChatMessage}.
 *
 * LLM/deterministic results have their model-authored action params sanitized,
 * surface a server refusal verbatim, and fall back to local analysis on failure
 * in non-llm-only modes. Stages that return actions for confirmation
 * (agent-parser, goal-router, macro-planner, semantic-capability-router,
 * template-resolver) are rendered with the Apply/Reject preview UI; everything
 * else becomes a plain text message.
 */
function stageResultToChatMessage(
  result: StageResult,
  msgId: string,
  ctx: ConversionContext,
): ChatMessage {
  if (result.stageName === 'llm-gateway' || result.stageName === 'deterministic-dispatcher') {
    // Actions that came back from the model are untrusted input: strip anything
    // that would let the model decide whether a change is safe to apply.
    const actions = result.actions?.map((a) => ({
      tool: a.tool,
      params: sanitizeActionParams(a.params),
      description: a.description,
    }))

    const toolResult = {
      success: result.success,
      message: result.message,
      toolUsed: result.metadata?.toolUsed as string | undefined,
      reasoning: result.metadata?.reasoning as string | undefined,
      suggestions: result.suggestions,
      providerMeta: isProviderMeta(result.metadata?.providerMeta)
        ? result.metadata!.providerMeta as ProviderMeta
        : undefined,
      actions,
    }

    const signIn = result.metadata?.signInAction === 'chat' ? { signInAction: 'chat' as const } : {}
    // An explicit server refusal (sign-in / rate limit / quota) is the answer.
    // Falling back to local insights here would hide the CTA the server worded
    // for the user and pretend the request succeeded.
    if (isServerRefusal(result)) {
      return {
        id: msgId,
        role: 'assistant',
        content: `⚠️ ${result.message}`,
        timestamp: Date.now(),
        suggestions: result.suggestions,
        providerMeta: toolResult.providerMeta,
        toolUsed: toolResult.toolUsed,
        ...signIn,
      }
    }

    // If LLM/deterministic failed and mode isn't explain/advise, try local fallback
    if (!result.success && !isLlmOnlyMode(classifyMode(ctx.input))) {
      return { ...ctx.processLocalFallback(ctx.input), id: msgId }
    }

    return {
      ...toolResultToChatMessage(toolResult, {
        id: msgId,
        insightsSnapshot: ctx.insightsSnapshot,
        previewContext: { sheet: ctx.sheet, getComputedValue: ctx.getComputedValue, scope: ctx.scope },
      }),
      ...signIn,
    }
  }

  // Agent parser / macro / Tier-2 capability router / template overwrite with actions → Apply UI
  if (
    (
      result.stageName === 'agent-parser'
      || result.stageName === 'goal-router'
      || result.stageName === 'macro-planner'
      || result.stageName === 'semantic-capability-router'
      || result.stageName === 'template-resolver'
    )
    && result.actions?.length
  ) {
    const toolResult = {
      success: result.success,
      message: result.message,
      toolUsed: result.metadata?.toolUsed as string | undefined,
      actions: result.actions.map((a) => ({
        tool: a.tool,
        params: a.params,
        description: a.description,
      })),
    }
    return toolResultToChatMessage(toolResult, {
      id: msgId,
      previewContext: { sheet: ctx.sheet, getComputedValue: ctx.getComputedValue, scope: ctx.scope },
    })
  }

  // Simple stages (agent-parser text, template-resolver, pipeline-fallback)
  // produce direct text messages
  return {
    id: msgId,
    role: 'assistant',
    content: result.message,
    timestamp: Date.now(),
    suggestions: result.suggestions,
  }
}
