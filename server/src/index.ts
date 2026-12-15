import { newRelicEnabled } from './instrument.js'
import { randomUUID } from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import cors from 'cors'
import express from 'express'
import { clerkMiddleware } from '@clerk/express'
import { config, getRuntimeDiagnostics } from './config.js'
import {
  initErrorReporting,
  captureError,
  flushErrorReporting,
  isErrorReportingEnabled,
  redactSecrets,
} from './errorReporting.js'
import { createOnnxRouter } from './api/onnx-infer.js'
import { SessionPool } from './onnx/sessionPool.js'
import { getOnnxModelSize, resolveOnnxModelPath } from './onnx/modelPaths.js'
import { modelIsRegistered, ollamaReachable } from './ollama.js'
import { groqAvailable } from './groq.js'
import {
  buildActionPrompt,
  buildExplainPrompt,
  type ChatRequestBody,
  type ChatResponseBody,
} from './prompt.js'
import { FEW_SHOT_EXAMPLES, buildFewShotMessages } from './prompts/index.js'
import { parseAgentResponse } from './parseResponse.js'
import {
  MAX_TOKENS_PER_CALL,
  shouldRetryStructuredOutput,
  buildByokOptions,
  isJsonModeRejection,
  repairStructuredOutput as repairStructuredOutputShared,
} from './structuredRetry.js'
import { resolveIntent, isWeakResponse } from './intent.js'
import { classifyMode, isLlmOnlyMode } from './mode.js'
import { resolveServerRouting } from './routing.js'
import type { UserIntent } from '../../shared/intentTypes.js'
import { getContextualServerSuggestions } from './suggestions.js'
import {
  type ProviderName,
  providerOrder,
  providerIsConfigured,
  callProvider,
  callProviderStream,
  getModelName,
  isUsableCompletion,
  isTerminalFinish,
  isCircuitOpen,
  recordSuccess,
  recordFailure,
} from './providers.js'
import {
  allocateBudget,
  trimMessagesForProvider,
  trimMessagesToByteCeiling,
  type ProviderName as BudgetProvider,
} from './tokenBudget.js'

import { checkUsage, getUsageStats, reserveUsage, releaseUsage } from './usage.js'
import { reserveAutoFix } from './autofixUsage.js'
import { decideAiAccess, shouldRecordServerUsage } from './aiAccess.js'
import { dbHealthCheck, closePool } from './db.js'
import { migrationsHealthCheck } from './migrationsHealth.js'
import { s3HealthCheck } from './s3.js'
import { workbooksRouter } from './routes/workbooks.js'
import { versionsRouter } from './routes/versions.js'
import { sharesRouter, publicSharesRouter, revokeShareHandler } from './routes/shares.js'
import { templatesRouter } from './routes/templates.js'
import { aiFunctionRouter } from './routes/aiFunction.js'
import {
  requireAuth,
  getRequestUserId,
  getClerkClient,
  getClerkMiddlewareOptions,
  clerkConfigHealth,
  clerkLiveHealthCheck,
  withMalformedTokenAs401,
} from './auth/clerk.js'
import { getAuthMetrics } from './auth/authMetrics.js'
import { shouldShowHealthDiagnostics } from './healthAccess.js'
import { resolveIsPro, resolveSubscriptionStatus, invalidateProCache } from './plan.js'
import { startBackgroundServices } from './startup.js'
import { validateBody } from './middleware/validate.js'
import { chatStreamBodySchema, chatBodySchema } from './schemas/index.js'
import { assertPublicByokHost } from './schemas/byok.js'
import { chatRateLimiter, checkoutRateLimiter, globalRateLimiter, sharedAccessRateLimiter, funnelEventRateLimiter } from './middleware/rateLimit.js'
import { funnelRouter } from './routes/funnel.js'

/**
 * Output-token budget for a single provider call.
 *
 * Set explicitly rather than left undefined. When it was undefined in explain
 * mode, each client applied its own default — Groq 2048, the OpenAI-compatible
 * clients 768 — so failing over to OpenRouter silently cut the budget by 63%.
 * On a reasoning model that is the difference between a real answer and an empty
 * completion. One number for all providers keeps the failover path honest.
 *
 * Defined once in structuredRetry.ts (so BYOK/repair helpers share it without
 * importing this HTTP-server module) and re-exported here for existing readers.
 */

// ─── Validate critical configuration + start background services ───────────
startBackgroundServices()

// Error reporting must be initialised before routes serve traffic so early
// failures (auth, DB) are captured. Inert without SENTRY_DSN.
initErrorReporting()

const app = express()

// Behind nginx (or any reverse proxy) req.ip is the proxy's address unless we
// trust the X-Forwarded-For header. Without this every IP-derived rate-limit
// key collapses to a single bucket shared by all clients.
app.set('trust proxy', config.trustProxy)

app.use(cors({ origin: config.corsOrigin }))

// ─── Security headers ────────────────────────────────────────────────────────
// Nginx adds HSTS and CSP for the frontend; these protect the API directly in
// case it's ever accessed without the reverse proxy (dev, staging, misconfigured).
app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff')
  res.setHeader('X-Frame-Options', 'DENY')
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin')
  res.setHeader('X-DNS-Prefetch-Control', 'off')
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()')
  next()
})

// Stripe webhook needs raw body — register BEFORE express.json()
app.post('/api/stripe/webhook', express.raw({ type: 'application/json' }), async (req, res) => {
  try {
    const { verifyWebhookSignature, handleStripeWebhook, claimWebhookEvent, releaseWebhookEvent } =
      await import('./stripe.js')
    const { findClerkUserIdByStripeCustomerId } = await import('./subscriptions.js')
    const signatureHeader = req.headers['stripe-signature'] as string | undefined

    const event = verifyWebhookSignature(req.body, signatureHeader)
    if (!claimWebhookEvent(event.id)) {
      // Replay within TTL — acknowledge without re-applying side effects
      res.json({ received: true, duplicate: true })
      return
    }
    try {
      const { getStripeClient } = await import('./stripe.js')
      const result = await handleStripeWebhook(event, {
        lookupUserIdByCustomerId: findClerkUserIdByStripeCustomerId,
        retrieveSubscription: async (id) => {
          const sub = await getStripeClient().subscriptions.retrieve(id)
          return {
            id: sub.id,
            status: typeof sub.status === 'string' ? sub.status : null,
            customer: typeof sub.customer === 'string' ? sub.customer : sub.customer.id,
            metadata: (sub.metadata ?? {}) as Record<string, unknown>,
          }
        },
      })

      if (result) {
        const client = getClerkClient()
        let stripeCustomerId = result.stripeCustomerId
        // Demotion may omit customer on the event; keep any id already stored.
        if (stripeCustomerId == null) {
          const existing = await client.users.getUser(result.userId)
          const meta = (existing.publicMetadata ?? {}) as Record<string, unknown>
          if (typeof meta.stripeCustomerId === 'string') stripeCustomerId = meta.stripeCustomerId
        }
        await client.users.updateUserMetadata(result.userId, {
          publicMetadata: {
            plan: result.plan,
            stripeSubscriptionId: result.stripeSubscriptionId ?? null,
            // Match reconciler writeClerkPlan so demotion notices have a reason.
            revocationReason: result.revocationReason,
            stripeCustomerId,
          },
        })
        // Invalidate pro cache so the user sees the change immediately
        invalidateProCache(result.userId)
        console.log(`Stripe webhook: user ${result.userId} -> plan ${result.plan}`)
      }
    } catch (err) {
      // Un-claim so Stripe's retry is processed, not acknowledged as a duplicate.
      releaseWebhookEvent(event.id)
      throw err
    }

    res.json({ received: true })
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Webhook error'
    console.error('Stripe webhook error:', message)
    res.status(400).json({ error: message })
  }
})

app.use(withMalformedTokenAs401(clerkMiddleware(getClerkMiddlewareOptions())))
// Workbook payloads carry the whole sheet as JSON and routinely exceed the
// default 1mb budget (imports allow 5,000 rows x 200 cols), so those routes get
// a larger cap. Everything else stays tight.
app.use('/api/workbooks', express.json({ limit: config.workbookBodyLimit }))
app.use('/api/e', express.json({ limit: '1kb' }))
app.use(express.json({ limit: '1mb' }))

// Global rate limiter — generous backstop (skips /health)
app.use(globalRateLimiter)
// Intentionally public: anonymous funnel counter (event name only, no identifiers).
app.use('/api/e', funnelEventRateLimiter, funnelRouter)

// ─── Cloud workbook routes (Clerk JWT required) ──────────────────────────────
app.use('/api/workbooks', requireAuth, workbooksRouter)
app.use('/api/workbooks', requireAuth, versionsRouter)
app.use('/api/workbooks', requireAuth, sharesRouter)
app.delete('/api/shares/:token', requireAuth, revokeShareHandler)
// Intentionally public: view-only share links are opened by recipients who may
// have no Clerk account. Access is gated by an unguessable share token + expiry.
app.use('/api/shared', sharedAccessRateLimiter, publicSharesRouter)
// Browsing published marketplace templates is public; install, publish, rate
// and delete require a Clerk session (checked inside templatesRouter handlers).
app.use('/api/community-templates', templatesRouter)

// ─── AI Function endpoint (formula-level AI calls) ───────────────────────────
app.use('/api/ai-function', aiFunctionRouter)

// ─── ONNX Path B (server-side inference via onnxruntime-node) ────────────────
// Models live under server/models/ when the process cwd is server/.
const modelsRoot = path.resolve(process.cwd(), 'models')
const onnxSessionPool = new SessionPool({
  maxSessions: 10,
  idleTimeoutMs: 1_800_000,
  maxQueueDepth: 50,
  frequentlyUsedModels: ['minilm'],
  resolveModelPath: (name) => resolveOnnxModelPath(modelsRoot, name),
  getModelSize: (name) => getOnnxModelSize(modelsRoot, name),
})
app.use('/api/onnx', requireAuth, createOnnxRouter(onnxSessionPool))

// Re-export for any modules that still import from index (backwards compat)
export { providerOrder, providerIsConfigured, callProvider, callProviderStream, getModelName }
export type { ProviderName }

/** Human-readable labels for intent types used in clarification messages. */
const INTENT_LABELS: Record<string, string> = {
  read: 'view some data',
  analyze: 'analyze your data',
  write: 'modify cells or rows',
  format: 'apply formatting',
  create_chart: 'create a chart',
  create_formula: 'create a formula',
  summarize: 'get a summary',
  filter: 'filter your data',
  sort: 'sort your data',
  clean: 'clean up the data',
  budget: 'work with a budget',
  report: 'generate a report',
  compare: 'compare data',
  find: 'find something specific',
  calculate: 'perform a calculation',
  export: 'export the data',
  chat: 'have a conversation',
  unknown: 'do something with your spreadsheet',
}

function buildClarificationMessage(intent: UserIntent): string {
  const label = INTENT_LABELS[intent.intentType] ?? 'do something with your spreadsheet'
  return `I'm not quite sure what you'd like to do. Did you mean to ${label}? Could you rephrase or give me a bit more detail?`
}

/**
 * Low-confidence keyword intent should ask for clarification — unless an act
 * template already produced concrete actions (e.g. "find and highlight cells
 * containing 4" scores ~0.5 across find+format but templates understand it).
 */
function shouldClarifyLowConfidence(
  userIntent: UserIntent,
  mode: ReturnType<typeof classifyMode>,
  templateActionCount: number,
): boolean {
  return (
    userIntent.confidence < config.intentConfidenceThreshold
    && !isLlmOnlyMode(mode)
    && mode !== 'help'
    && templateActionCount === 0
  )
}

function sendSseComplete(
  res: express.Response,
  payload: ChatResponseBody & { errors?: string[] },
): void {
  res.write(`data: ${JSON.stringify({ type: 'complete', ...payload })}\n\n`)
  res.end()
}

type LlmChatResult = ChatResponseBody & { usedServerProvider: boolean }

/**
 * Reconcile the reservation made at the gate (reserveUsage) with the turn's
 * actual outcome, and return the authoritative post-request usage to echo back
 * to the client so it reconciles its local counter (F16a/F16c).
 *
 * The gate already incremented the counter by one. To keep exactly one net
 * increment per billable turn:
 *  - billable (server LLM, free): the reserve's +1 stands; just read and echo.
 *  - non-billable (local/deterministic/BYOK-only/Pro): release the reservation.
 * Returns undefined when the turn wasn't metered (not server LLM, or Pro/BYOK).
 */
async function meterAndReportUsage(
  result: LlmChatResult,
  userId: string | undefined,
  isPro: boolean,
): Promise<ChatResponseBody['usage']> {
  if (result.source !== 'llm' || !shouldRecordServerUsage({ usedServerProvider: result.usedServerProvider, isPro })) {
    // The gate reserved a slot it didn't spend on app-funded inference — undo it.
    // Pro never reserved (reserveUsage returns unlimited), so skip the release.
    if (!isPro) await releaseUsage(userId)
    return undefined
  }
  const after = await checkUsage(userId, isPro)
  if (after.isPro || after.limit === null || after.remaining === null) return undefined
  return { used: after.used, remaining: after.remaining, limit: after.limit }
}

// ─── Decomposed Conditionals (business rule predicates) ──────────────────────

/** Whether the request has valid BYOK (Bring Your Own Key) credentials. */
function hasByokConfig(byok: ChatRequestBody['byok']): boolean {
  return Boolean(byok?.apiKey && byok?.baseUrl)
}

/** Whether a streaming call should be dispatched (requires both callback and signal). */
function shouldStream(stream: boolean, onChunk?: (chunk: string) => void, signal?: AbortSignal): boolean {
  return stream && Boolean(onChunk) && Boolean(signal)
}

/** Whether all AI providers have been exhausted without success. */
function allProvidersFailed(byokSucceeded: boolean, usedProvider: ProviderName | null): boolean {
  return !byokSucceeded && usedProvider === null
}

/**
 * Whether the request body carries a non-empty deterministic summary
 * that can serve as a partial fallback when the LLM is unreachable.
 */
function hasDeterministicFallback(context: ChatRequestBody['context']): boolean {
  if (!context || typeof context !== 'object') return false
  const summary = (context as { deterministicSummary?: string }).deterministicSummary
  return typeof summary === 'string' && summary.trim().length > 0
}

// ─── BYOK Call Helpers ───────────────────────────────────────────────────────

interface ByokCallResult {
  text: string
  meta: { provider: string; model: string }
}

async function callByokProvider(
  byok: NonNullable<ChatRequestBody['byok']>,
  messages: Array<{ role: 'system' | 'user' | 'assistant'; content: string }>,
  stream: boolean,
  llmOnly: boolean,
  onChunk?: (chunk: string) => void,
  signal?: AbortSignal,
): Promise<ByokCallResult> {
  // SSRF guard: re-validate the resolved IP right before the fetch. The Zod
  // schema already blocked private IP literals; this catches DNS names that
  // resolve to private addresses (rebinding / internal-pointing public names).
  await assertPublicByokHost(byok.baseUrl)

  const { chatWithOpenAiCompatibleStream, chatWithOpenAiCompatible } = await import('./openaiCompatible.js')
  const byokParams = { apiKey: byok.apiKey, model: byok.model, baseUrl: byok.baseUrl }

  // Match the server-funded path: forward jsonMode (act mode) + 2048 tokens.
  // leave suppressReasoning off — the BYOK provider is unknown and an
  // unrecognised field can fail the request outright.
  const byokOpts = buildByokOptions(llmOnly)

  // F9: a BYOK endpoint has no declared provider token window, so the token
  // guard can't apply — but the serialized-byte ceiling is a universal
  // transport bound and is exactly the gap the review flagged for BYOK ("sends
  // the same messages with no provider-specific window at all"). Trim once and
  // reuse the trimmed body for both the initial send and the no-jsonMode retry.
  const outbound = trimMessagesToByteCeiling(messages, config.maxProviderBodyBytes)

  // Run the adapter, retrying ONCE without jsonMode if the endpoint rejects
  // response_format. Any other failure propagates (the caller falls through to
  // server providers when not byokOnly). Terminal-reason gating is intentionally
  // NOT applied here: BYOK endpoints may never emit a usable finish reason, and
  // hard-failing on that would break JSON-mode-incapable keys. (F11a/F11d)
  const run = async (opts: { jsonMode: boolean; maxTokens: number }): Promise<string> => {
    if (shouldStream(stream, onChunk, signal)) {
      const completion = await chatWithOpenAiCompatibleStream(byokParams, outbound, onChunk!, signal!, opts)
      return completion.text
    }
    const completion = await chatWithOpenAiCompatible(byokParams, outbound, opts)
    return completion.text
  }

  let text: string
  try {
    text = await run(byokOpts)
  } catch (err) {
    if (byokOpts.jsonMode && isJsonModeRejection(err)) {
      // Endpoint doesn't support JSON mode — retry once without it, keeping
      // the token budget. A streaming retry would double-emit tokens to the
      // client, so the retry is always non-streaming (its text is still parsed
      // for actions downstream; the first attempt streamed nothing usable).
      console.warn('[llm] BYOK endpoint rejected response_format; retrying without jsonMode')
      const completion = await chatWithOpenAiCompatible(byokParams, outbound, { ...byokOpts, jsonMode: false })
      text = completion.text
    } else {
      throw err
    }
  }

  let byokHost = 'custom'
  try { byokHost = new URL(byok.baseUrl).hostname } catch { /* keep 'custom' */ }

  return {
    text,
    meta: {
      provider: byok.provider?.trim() || byokHost || 'byok',
      model: byok.model?.trim() || 'unknown-model',
    },
  }
}

// ─── Server Provider Loop ────────────────────────────────────────────────────

interface ServerProviderResult {
  text: string
  provider: ProviderName
  meta: { provider: string; model: string }
}

async function callServerProviders(
  messages: Array<{ role: 'system' | 'user' | 'assistant'; content: string }>,
  providers: ProviderName[],
  llmOnly: boolean,
  stream: boolean,
  onChunk?: (chunk: string) => void,
  signal?: AbortSignal,
): Promise<{ result: ServerProviderResult | null; errors: string[] }> {
  const providerErrors: string[] = []
  const providerOpts = { jsonMode: !llmOnly, maxTokens: MAX_TOKENS_PER_CALL }

  for (const provider of providers) {
    if (isCircuitOpen(provider)) {
      providerErrors.push(`${provider}: circuit open (skipped)`)
      continue
    }

    // F9: the up-front assembly was sized for the FIRST configured provider's
    // window; a failover to a smaller window (e.g. 8K Ollama) must not receive
    // an oversized payload. Re-budget for THIS candidate before sending: trim
    // to its token window, then enforce the serialized-byte ceiling. Strictly
    // additive — the F11 finish-reason/empty-completion gating below is
    // untouched.
    let outbound = trimMessagesForProvider(provider, messages)
    outbound = trimMessagesToByteCeiling(outbound, config.maxProviderBodyBytes)

    try {
      let text: string
      let finishReason: string | null
      if (shouldStream(stream, onChunk, signal)) {
        const response = await callProviderStream(provider, outbound, onChunk!, signal!, providerOpts)
        text = response.text
        finishReason = response.finishReason
      } else {
        const response = await callProvider(provider, outbound, providerOpts)
        text = response.text
        finishReason = response.finishReason
      }

      // An empty completion is a provider failure, not an answer. Skipping it
      // lets the failover chain continue instead of blaming the user's wording.
      if (!isUsableCompletion(text)) {
        const msg = 'empty completion (no content returned)'
        providerErrors.push(`${provider}: ${msg}`)
        console.warn(`[llm] provider ${provider} returned ${msg}`)
        recordFailure(provider)
        continue
      }

      // A truncated (finish_reason=length) or unconfirmed-terminal completion
      // was cut off mid-answer — parsing it would parse garbage. Treat it as a
      // provider failure and fail over BEFORE parsing. (F11d)
      if (!isTerminalFinish(finishReason)) {
        const msg = `truncated/incomplete (finish_reason=${finishReason ?? 'none'})`
        providerErrors.push(`${provider}: ${msg}`)
        console.warn(`[llm] provider ${provider} returned ${msg}`)
        recordFailure(provider)
        continue
      }

      recordSuccess(provider)
      return {
        result: { text, provider, meta: { provider, model: getModelName(provider) } },
        errors: providerErrors,
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err)
      providerErrors.push(`${provider}: ${msg}`)
      console.warn(`[llm] provider ${provider} failed:`, redactSecrets(msg))
      recordFailure(provider)

      if (provider === 'groq') {
        const { recordGroqFallback } = await import('./providers.js')
        recordGroqFallback()
      }
    }
  }

  return { result: null, errors: providerErrors }
}

// ─── Main LLM Chat Function ─────────────────────────────────────────────────

async function runLlmChat(params: {
  body: ChatRequestBody
  userMessage: string
  mode: ReturnType<typeof classifyMode>
  intent: ReturnType<typeof resolveIntent>
  userIntent: UserIntent
  stream: boolean
  /** When true, never fall through to app-funded providers after BYOK failure. */
  byokOnly?: boolean
  onChunk?: (chunk: string) => void
  signal?: AbortSignal
}): Promise<LlmChatResult> {
  const { body, userMessage, mode, intent, userIntent, stream, byokOnly = false, onChunk, signal } = params
  const llmOnly = isLlmOnlyMode(mode)

  const history = (body.history ?? []).filter((m) => m.role === 'user' || m.role === 'assistant')

  // ─── Token budget — determine context ceiling for the target provider ─────
  const isCloudAvailable = providerOrder().filter(providerIsConfigured)
    .some((p) => p !== 'ollama')
  const targetProvider: BudgetProvider = isCloudAvailable
    ? (providerOrder().find((p) => p !== 'ollama' && providerIsConfigured(p)) as BudgetProvider ?? 'ollama')
    : 'ollama'

  // Build system prompt with budget-aware context truncation
  // First pass: build without context to measure base prompt cost
  const basePrompt = llmOnly
    ? buildExplainPrompt(undefined, mode, userIntent)
    : buildActionPrompt(undefined)

  // Allocate budget to determine how much context we can include
  const budget = allocateBudget({
    provider: targetProvider,
    systemPromptText: basePrompt,
    historyMessages: history,
    userMessageText: userMessage,
  })

  // Now build the real prompt with context, capping at the budget's context allocation
  const maxContextTokens = budget.isConstrained ? budget.context : undefined
  const systemPrompt = llmOnly
    ? buildExplainPrompt(body.context, mode, userIntent, maxContextTokens)
    : buildActionPrompt(body.context, maxContextTokens)

  // Few-shot examples for explain/advise mode — teaches the model the response style.
  const contextSize = systemPrompt.length
  const maxExamples = contextSize > 3000 ? 4 : FEW_SHOT_EXAMPLES.length
  const fewShot: Array<{ role: 'user' | 'assistant'; content: string }> = llmOnly
    ? FEW_SHOT_EXAMPLES.slice(0, maxExamples)
    : []

  // ─── Conversation history — use larger window for cloud providers ───────────
  const maxHistory = isCloudAvailable ? config.maxHistoryCloud : config.maxHistoryLocal

  let conversationSummary: string | null = null
  let trimmedHistory = history
  if (history.length > maxHistory) {
    const older = history.slice(0, -(maxHistory - 2))
    trimmedHistory = history.slice(-(maxHistory - 2))

    const userTopics = older
      .filter((m) => m.role === 'user')
      .map((m) => m.content.slice(0, 80).replace(/\n/g, ' ').trim())
      .slice(-4)
    if (userTopics.length > 0) {
      conversationSummary = `[Earlier in this conversation, the user asked about: ${userTopics.join('; ')}]`
    }
  }

  const messages: Array<{ role: 'system' | 'user' | 'assistant'; content: string }> = [
    { role: 'system', content: systemPrompt },
    ...buildFewShotMessages(fewShot),
    ...(conversationSummary
      ? [{ role: 'system' as const, content: conversationSummary }]
      : []),
    ...trimmedHistory,
    { role: 'user', content: userMessage },
  ]

  let fullText = ''
  let usedProvider: ProviderName | null = null
  let providerMeta: { provider: string; model: string } | null = null
  let byokSucceeded = false
  const providerErrors: string[] = []

  // ─── Phase 1: Try BYOK if configured ───────────────────────────────────────
  if (hasByokConfig(body.byok)) {
    try {
      const byokResult = await callByokProvider(body.byok!, messages, stream, llmOnly, onChunk, signal)
      fullText = byokResult.text
      providerMeta = byokResult.meta
      byokSucceeded = true
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err)
      providerErrors.push(`byok(${body.byok!.provider}): ${msg}`)
      console.warn(`[llm] BYOK provider failed:`, redactSecrets(msg))
    }
  }

  // ─── Phase 1b: BYOK-only mode exhausted ────────────────────────────────────
  if (!byokSucceeded && byokOnly) {
    return {
      message:
        'Your own API key failed, and you have used all free AI questions for today. ' +
        'Fix your BYOK key/settings or upgrade to Pro for unlimited access.',
      actions: [],
      source: 'fallback',
      usedServerProvider: false,
    }
  }

  // ─── Phase 2: Try server-configured providers ──────────────────────────────
  if (!byokSucceeded) {
    const availableProviders = providerOrder().filter(providerIsConfigured)
    const { result, errors } = await callServerProviders(
      messages, availableProviders, llmOnly, stream, onChunk, signal,
    )
    providerErrors.push(...errors)

    if (result) {
      fullText = result.text
      usedProvider = result.provider
      providerMeta = result.meta
    }
  }

  // ─── Phase 3: All providers failed — return fallback ───────────────────────
  if (allProvidersFailed(byokSucceeded, usedProvider)) {
    if (providerErrors.length) {
      // Provider error text can echo a (masked) key or a key= URL.
      console.warn('[llm] all providers failed:', redactSecrets(providerErrors.join(' | ')))
    }
    return {
      message: intent.message || (hasDeterministicFallback(body.context)
        ? '⚠️ AI is currently unavailable. The analysis above is based on local calculations only — for deeper questions, please try again in a moment.'
        : '⚠️ AI is currently unavailable. Please check your connection or try again in a moment.'),
      actions: llmOnly ? [] : intent.actions,
      source: 'fallback',
      usedServerProvider: false,
    }
  }

  // ─── Phase 4: Explain/advise mode — return LLM text directly ───────────────
  if (llmOnly) {
    const text = fullText.trim()
    return {
      // Empty text should now be unreachable — the provider loop skips empty
      // completions, which routes us to Phase 3's "AI unavailable" copy. If we
      // still land here it was the BYOK path, so don't blame the user's wording.
      message: text || '⚠️ The AI provider returned an empty response. Please try again in a moment.',
      actions: [],
      source: 'llm',
      meta: providerMeta ?? undefined,
      usedServerProvider: Boolean(usedProvider),
    }
  }

  // ─── Phase 5: Act mode — parse structured output ───────────────────────────
  let parsed = parseAgentResponse(fullText)

  // Structured-output repair: if the response failed to parse (not merely an
  // intentional empty-actions clarification), re-request once with a correction
  // hint. Runs on BOTH stream and non-stream act-mode paths (F11b/F11c). On the
  // streaming path the tokens were already streamed to the client during the
  // first call; this repair is an internal non-stream re-request whose result
  // replaces only the final structured message/actions spliced into the
  // terminal `complete` SSE event — it never re-emits a token stream and is not
  // separately metered (metering stays the single post-turn call in the route).
  if (shouldRetryStructuredOutput(parsed.parseStatus, fullText, usedProvider)) {
    const repaired = await repairStructuredOutputShared(messages, fullText, usedProvider!, callProvider)
    if (repaired) parsed = repaired
  }

  if (isWeakResponse(parsed.message, parsed.actions)) {
    parsed = {
      message: intent.message || fullText || 'Try a specific request like "build a monthly budget".',
      actions: intent.actions,
      parseStatus: parsed.parseStatus,
    }
  }

  return {
    message: parsed.message,
    actions: parsed.actions,
    source: 'llm',
    meta: providerMeta ?? undefined,
    usedServerProvider: Boolean(usedProvider),
  }
}

// ─── Health ──────────────────────────────────────────────────────────────────

app.get('/health', async (req, res) => {
  const ollama = await ollamaReachable()
  const modelReady = ollama ? await modelIsRegistered() : false
  const groq = groqAvailable()
  const openrouter = providerIsConfigured('openrouter')
  const huggingface = providerIsConfigured('huggingface')

  // Liveness: an AI path is reachable (server can answer *something*).
  const isOk = groq || openrouter || huggingface || (ollama && modelReady)

  // ─── Strict readiness (?strict=1) ────────────────────────────────────────
  // The deploy gate uses this. Liveness (isOk) is not enough: a deploy that
  // breaks the DB/S3 layer would still answer 200 and never roll back. Strict
  // mode probes the deploy-critical subsystems and returns 503 if any is down.
  //
  // Deploy-critical = DB, S3, Clerk (mirrors config.ts error/warn tiers: cloud
  // save/sharing/versions/usage need DB+S3; auth needs Clerk). AI providers and
  // Stripe are intentionally NOT gated — they degrade gracefully, so gating
  // rollback on a Groq/Stripe blip would revert a healthy deploy.
  if (req.query.strict !== undefined && req.query.strict !== '0') {
    const [db, s3, migrations] = await Promise.all([dbHealthCheck(), s3HealthCheck(), migrationsHealthCheck()])
    // Config-only: a live Clerk API probe would make deploys flake on brief outages.
    const clerk = clerkConfigHealth()
    // Unapplied migrations = new code against an old schema; fail so deploy rolls back.
    const ready = db.ok && s3.ok && clerk.ok && migrations.ok

    // The deploy gate only reads the HTTP status (curl -f → 503 rolls back), so
    // the per-subsystem `critical` object — which carries raw DB/S3 driver error
    // messages (dbHealthCheck/s3HealthCheck return err.message) — must not reach
    // an anonymous public caller. Expose it only to an authenticated operator or
    // a *direct* loopback request (deploy curl to 127.0.0.1 with no
    // X-Forwarded-For). Nginx proxies also peer as 127.0.0.1, so loopback alone
    // would leak diagnostics to the internet.
    const showDiagnostics = shouldShowHealthDiagnostics({
      peer: req.socket.remoteAddress ?? '',
      forwardedFor: req.headers['x-forwarded-for'],
      authenticated: Boolean(getRequestUserId(req)),
    })

    res.status(ready ? 200 : 503).json({
      ok: ready,
      service: 'smartsht-server',
      mode: 'strict',
      liveness: isOk,
      ...(showDiagnostics ? { critical: { database: db, s3, clerk, migrations } } : {}),
    })
    return
  }

  // Authenticated requests get full diagnostics; public gets minimal status
  const userId = getRequestUserId(req)
  if (!userId) {
    res.json({ ok: isOk, service: 'smartsht-server' })
    return
  }

  const order = providerOrder()
  const [db, s3, clerk] = await Promise.all([dbHealthCheck(), s3HealthCheck(), clerkLiveHealthCheck()])
  const { getGroqUsageStats } = await import('./groq.js')

  res.json({
    ok: isOk,
    service: 'smartsht-server',
    groq,
    openrouter,
    huggingface,
    providerOrder: order,
    groqModel: groq ? config.groqModel : null,
    groqUsage: groq ? getGroqUsageStats() : null,
    ollama,
    modelRegistered: modelReady,
    modelName: config.modelName,
    cloud: {
      database: db,
      s3: s3,
      clerk,
    },
    auth: getAuthMetrics(),
    // Non-secret runtime snapshot: which .env/cwd/model ids are actually in
    // effect. Lets an operator confirm the live config matches the templates
    // without SSHing in to diff files (auth-gated, so not publicly exposed).
    runtime: getRuntimeDiagnostics(),
  })
})

// ─── AI Health endpoint ──────────────────────────────────────────────────────

app.get('/api/health/ai', requireAuth, async (req, res) => {
  const ollama = await ollamaReachable()
  const modelReady = ollama ? await modelIsRegistered() : false
  const groq = groqAvailable()
  const openrouter = providerIsConfigured('openrouter')
  const huggingface = providerIsConfigured('huggingface')
  const { getGroqUsageStats } = await import('./groq.js')
  const groqStats = groq ? getGroqUsageStats() : null

  res.json({
    providers: {
      groq: {
        configured: groq,
        healthy: groq, // Groq is healthy if the API key is present (actual check is per-call)
        model: groq ? config.groqModel : null,
        remainingRequests: groqStats?.remainingRequests ?? null,
        rateLimitsToday: groqStats?.rateLimitsToday ?? 0,
      },
      openrouter: {
        configured: openrouter,
        healthy: openrouter,
        model: openrouter ? config.openRouterModel : null,
      },
      huggingface: {
        configured: huggingface,
        healthy: huggingface,
        model: huggingface ? config.huggingFaceModel : null,
      },
      ollama: {
        configured: true,
        healthy: ollama && modelReady,
        model: config.modelName,
        reachable: ollama,
        modelRegistered: modelReady,
      },
    },
    providerOrder: providerOrder(),
    consecutiveFallbacks: groqStats?.consecutiveFallbacks ?? 0,
    lastFallbackAt: groqStats?.lastRateLimitAt ?? null,
  })
})

// ─── Streaming SSE endpoint (primary) ────────────────────────────────────────

app.post('/api/chat/stream', requireAuth, chatRateLimiter, validateBody(chatStreamBodySchema), async (req, res) => {
  const body = req.body as ChatRequestBody
  const userMessage = body.message?.trim()

  if (!userMessage) {
    res.status(400).json({ error: 'message is required' })
    return
  }

  // Generate contextual suggestions using sheet metadata when available
  const sheetCtx = body.context ? {
    detectedPurpose: body.context.profile?.detectedPurpose,
    hasMultipleSheets: (body.context.sheetNames?.length ?? 0) > 1,
    sheetNames: body.context.sheetNames,
    hasDateColumn: body.context.profile?.columns?.some((c) => c.role === 'date'),
    hasCategoryColumn: body.context.profile?.columns?.some((c) => c.role === 'category'),
    categoryColumnName: body.context.profile?.columns?.find((c) => c.role === 'category')?.name,
    hasOutliers: Boolean(body.context.insights?.columnStats?.some((c) => c.sum !== undefined)),
    hasFinancialData: Boolean(body.context.insights?.totalIncome || body.context.insights?.totalExpenses),
  } : undefined
  const suggestions = getContextualServerSuggestions(userMessage, sheetCtx)

  const { mode, userIntent, intent, decidedBy } = resolveServerRouting(userMessage, body.clientRouting)
  const llmOnly = isLlmOnlyMode(mode) || body.forceLlm

  // Low-confidence intent — clarify only when no template already resolved it.
  // Gate on decidedBy === 'server': a trusted client decision must not be
  // second-guessed by the weak keyword gate — fall through to the planner.
  if (!body.forceLlm && decidedBy === 'server'
    && shouldClarifyLowConfidence(userIntent, mode, intent.actions.length)) {
    res.setHeader('Content-Type', 'text/event-stream')
    res.setHeader('Cache-Control', 'no-cache')
    res.setHeader('Connection', 'keep-alive')
    res.setHeader('X-Accel-Buffering', 'no')
    sendSseComplete(res, {
      message: buildClarificationMessage(userIntent),
      actions: [],
      source: 'clarification',
      suggestions,
    })
    return
  }

  res.setHeader('Content-Type', 'text/event-stream')
  res.setHeader('Cache-Control', 'no-cache')
  res.setHeader('Connection', 'keep-alive')
  res.setHeader('X-Accel-Buffering', 'no')

  // Static help response
  if (mode === 'help' && !body.forceLlm) {
    sendSseComplete(res, { message: intent.message, actions: [], source: 'template', suggestions })
    return
  }

  // Act-mode template fast path
  if (!llmOnly && (intent.actions.length > 0 || intent.message.length > 0)) {
    sendSseComplete(res, {
      message: intent.message,
      actions: intent.actions,
      source: 'template',
      suggestions,
    })
    return
  }

  // ─── Usage gate (free tier enforcement) ────────────────────────────────────
  // BYOK credentials alone do NOT grant Pro. Over-quota free users may attempt
  // BYOK-only; server providers stay locked until BYOK succeeds or they upgrade.
  const hasByokCredentials = Boolean(body.byok?.apiKey && body.byok?.baseUrl)
  const userId = getRequestUserId(req) ?? undefined
  const isPro = await resolveIsPro(userId ?? null)
  // Reserve a slot atomically before inference (F16c). A denied reserve consumes
  // nothing; a successful reserve is released below on non-billable/failed turns.
  const usage = await reserveUsage(userId, isPro)
  const access = decideAiAccess({
    isPro,
    usageAllowed: usage.allowed,
    hasByokCredentials,
    dailyLimit: usage.limit ?? 0,
  })

  if (!access.allowed) {
    sendSseComplete(res, {
      message: access.denialMessage ?? `You've used all ${usage.limit} free AI questions for today. Upgrade to Pro for unlimited access.`,
      actions: [],
      source: 'fallback',
    })
    return
  }

  res.flushHeaders()

  // Abort on client disconnect or hard timeout (120s). `req` 'close' fires once the
  // body is consumed (before this handler), so watch the response socket instead.
  const reqAbort = new AbortController()
  const reqTimeout = setTimeout(() => reqAbort.abort(), 120_000)
  const onClientGone = () => {
    clearTimeout(reqTimeout)
    if (!res.writableEnded) reqAbort.abort()
  }
  res.on('close', onClientGone)
  if (res.destroyed) onClientGone()

  // LLM has its own 90s cap, but must ALSO stop when the client disconnects or
  // the 120s hard timeout fires — otherwise a closed tab keeps the provider
  // stream (and token spend) running for up to 90s. Compose both signals so the
  // call is aborted by whichever fires first. The res.writableEnded guards below
  // already handle the close race the provider stream could lose.
  const llmAbort = new AbortController()
  const llmTimeout = setTimeout(() => llmAbort.abort(), 90_000)
  const llmSignal = AbortSignal.any([llmAbort.signal, reqAbort.signal])

  try {
    const result = await runLlmChat({
      body,
      userMessage,
      mode,
      intent,
      userIntent,
      stream: true,
      byokOnly: access.byokOnly,
      onChunk: (chunk) => {
        if (!res.writableEnded) {
          res.write(`data: ${JSON.stringify({ type: 'token', content: chunk })}\n\n`)
        }
      },
      signal: llmSignal,
    })

    clearTimeout(llmTimeout)
    clearTimeout(reqTimeout)

    // Meter only app-funded inference for free users; echo the authoritative
    // post-request count so the client reconciles its optimistic local counter.
    const usage = await meterAndReportUsage(result, userId, isPro)
    const { usedServerProvider: _used, ...payload } = result

    if (!res.writableEnded) {
      sendSseComplete(res, { ...payload, suggestions, usage })
    }
  } catch (err) {
    clearTimeout(llmTimeout)
    clearTimeout(reqTimeout)

    // The reserve at the gate billed nothing on a failed turn — undo it.
    // Pro never reserved, so only release for free users.
    if (!isPro) await releaseUsage(userId)

    if (!res.writableEnded) {
      const message = redactSecrets(err instanceof Error ? err.message : 'Unknown error')
      sendSseComplete(res, {
        message: `${intent.message || 'Something went wrong.'}\n\n(${message})`,
        actions: llmOnly ? [] : intent.actions,
        source: 'fallback',
        suggestions,
      })
    }
  }
})

// ─── Classic JSON endpoint (non-streaming, kept for compatibility) ────────────

app.post('/api/chat', requireAuth, chatRateLimiter, validateBody(chatBodySchema), async (req, res) => {
  const body = req.body as ChatRequestBody
  const userMessage = body.message?.trim()

  if (!userMessage) {
    res.status(400).json({ error: 'message is required' })
    return
  }

  // ─── Usage gate (free tier enforcement) ────────────────────────────────────
  const hasByokCredentials = Boolean(body.byok?.apiKey && body.byok?.baseUrl)
  const userId = getRequestUserId(req) ?? undefined
  const isPro = await resolveIsPro(userId ?? null)
  // Reserve a slot atomically before inference (F16c); released below on
  // non-billable/failed turns so there is one net increment per billable turn.
  const usage = await reserveUsage(userId, isPro)
  const access = decideAiAccess({
    isPro,
    usageAllowed: usage.allowed,
    hasByokCredentials,
    dailyLimit: usage.limit ?? 0,
  })

  if (!access.allowed) {
    res.status(429).json({
      message: access.denialMessage ?? `You've used all ${usage.limit} free AI questions for today. Upgrade to Pro for unlimited access.`,
      actions: [],
      source: 'fallback',
    })
    return
  }

  // Generate contextual suggestions using sheet metadata when available
  const sheetCtx = body.context ? {
    detectedPurpose: body.context.profile?.detectedPurpose,
    hasMultipleSheets: (body.context.sheetNames?.length ?? 0) > 1,
    sheetNames: body.context.sheetNames,
    hasDateColumn: body.context.profile?.columns?.some((c) => c.role === 'date'),
    hasCategoryColumn: body.context.profile?.columns?.some((c) => c.role === 'category'),
    categoryColumnName: body.context.profile?.columns?.find((c) => c.role === 'category')?.name,
    hasOutliers: Boolean(body.context.insights?.columnStats?.some((c) => c.sum !== undefined)),
    hasFinancialData: Boolean(body.context.insights?.totalIncome || body.context.insights?.totalExpenses),
  } : undefined
  const suggestions = getContextualServerSuggestions(userMessage, sheetCtx)

  const { mode, userIntent, intent, decidedBy } = resolveServerRouting(userMessage, body.clientRouting)
  const llmOnly = isLlmOnlyMode(mode) || body.forceLlm

  // Low-confidence intent — clarify only when no template already resolved it.
  // Gate on decidedBy === 'server': a trusted client decision must not be
  // second-guessed by the weak keyword gate — fall through to the planner.
  if (!body.forceLlm && decidedBy === 'server'
    && shouldClarifyLowConfidence(userIntent, mode, intent.actions.length)) {
    // Non-LLM early return: the gate reserved a slot it won't spend — release it.
    if (!isPro) await releaseUsage(userId)
    res.json({
      message: buildClarificationMessage(userIntent),
      actions: [],
      source: 'clarification',
      suggestions,
    })
    return
  }

  if (mode === 'help' && !body.forceLlm) {
    if (!isPro) await releaseUsage(userId)
    res.json({ message: intent.message, actions: [], source: 'template', suggestions })
    return
  }

  if (!llmOnly && (intent.actions.length > 0 || intent.message.length > 0)) {
    if (!isPro) await releaseUsage(userId)
    res.json({
      message: intent.message,
      actions: intent.actions,
      source: intent.actions.length > 0 ? 'template' : 'fallback',
      suggestions,
    })
    return
  }

  try {
    const result = await runLlmChat({
      body,
      userMessage,
      mode,
      intent,
      userIntent,
      stream: false,
      byokOnly: access.byokOnly,
    })
    const usage = await meterAndReportUsage(result, userId, isPro)
    const { usedServerProvider: _used, ...payload } = result
    res.json({ ...payload, suggestions, usage })
  } catch (err) {
    // The reserve at the gate billed nothing on a failed turn — undo it.
    if (!isPro) await releaseUsage(userId)

    const message = redactSecrets(err instanceof Error ? err.message : 'Unknown error')
    res.json({
      message: `${intent.message || 'Something went wrong.'}\n\n(${message})`,
      actions: llmOnly ? [] : intent.actions,
      source: 'fallback',
      suggestions,
    })
  }
})

// ─── Usage check endpoint ────────────────────────────────────────────────────

app.post('/api/usage', requireAuth, async (req, res) => {
  const userId = getRequestUserId(req)
  const status = await resolveSubscriptionStatus(userId)
  const stats = await getUsageStats(userId ?? undefined, status.isPro, status.revocationReason)
  res.json(stats)
})

// ─── Auditor auto-fix metering ───────────────────────────────────────────────

app.post('/api/autofix/reserve', requireAuth, async (req, res) => {
  const userId = getRequestUserId(req)
  if (!userId) {
    res.status(401).json({ error: 'Authentication required' })
    return
  }
  const isPro = await resolveIsPro(userId)
  res.json(await reserveAutoFix(userId, isPro))
})

// ─── Stripe Checkout ─────────────────────────────────────────────────────────

app.post('/api/checkout', requireAuth, checkoutRateLimiter, async (req, res) => {
  const userId = getRequestUserId(req)
  if (!userId) {
    res.status(401).json({ error: 'Authentication required' })
    return
  }

  const bodyEmail = (req.body as { email?: string }).email
  let email = bodyEmail ?? ''
  try {
    const user = await getClerkClient().users.getUser(userId)
    const primary =
      user.emailAddresses.find((e) => e.id === user.primaryEmailAddressId) ?? user.emailAddresses[0]
    email = email || primary?.emailAddress || ''
  } catch (err) {
    const message = err instanceof Error ? err.message : 'unknown'
    console.error(`[checkout] Clerk getUser failed (falling back to body email): ${message}`)
  }

  if (!email) {
    res.status(400).json({ error: 'email is required' })
    return
  }

  try {
    const { createCheckoutSession, createStripeCustomer } = await import('./stripe.js')
    const { isMissingResource } = await import('./subscriptions.js')
    const interval = (req.body as { interval?: string }).interval === 'annual' ? 'annual' : 'monthly'
    const client = getClerkClient()
    const user = await client.users.getUser(userId)
    const meta = (user.publicMetadata ?? {}) as Record<string, unknown>
    let customerId = typeof meta.stripeCustomerId === 'string' ? meta.stripeCustomerId : null

    const persistCustomerId = async (cusId: string) => {
      await client.users.updateUserMetadata(userId, {
        publicMetadata: { stripeCustomerId: cusId },
      })
    }

    if (!customerId) {
      customerId = await createStripeCustomer(userId, email)
      await persistCustomerId(customerId)
    }

    try {
      const session = await createCheckoutSession(userId, email, interval, customerId)
      res.json({ url: session.url })
    } catch (err) {
      // Stale/missing customer: recreate once and retry.
      const message = err instanceof Error ? err.message : String(err)
      const looksMissing =
        isMissingResource(err) ||
        /no such customer/i.test(message) ||
        /\(404\)/.test(message)
      if (!looksMissing) throw err
      await client.users.updateUserMetadata(userId, {
        publicMetadata: { stripeCustomerId: null },
      })
      customerId = await createStripeCustomer(userId, email)
      await persistCustomerId(customerId)
      const session = await createCheckoutSession(userId, email, interval, customerId)
      res.json({ url: session.url })
    }
  } catch (err) {
    // Stripe errors can embed account/price details — log, don't echo
    const errorId = randomUUID().slice(0, 8)
    console.error(`[checkout] (${errorId})`, err)
    captureError(err, { errorId, context: 'checkout.createSession' })
    res.status(500).json({ error: 'Could not start checkout. Please try again.', errorId })
  }
})

// ─── Stripe billing portal ───────────────────────────────────────────────────
// Lets a paying user update their card, view invoices, or cancel. The customer is
// derived server-side from the subscription id stored in Clerk; the client sends nothing.

app.post('/api/billing-portal', requireAuth, checkoutRateLimiter, async (req, res) => {
  const userId = getRequestUserId(req)
  if (!userId) {
    res.status(401).json({ error: 'Authentication required' })
    return
  }
  try {
    const {
      createBillingPortalSession,
      getCustomerIdForSubscription,
      resolvePortalCustomerId,
    } = await import('./stripe.js')
    const { isMissingResource, isForeignAccountStripeId } = await import('./subscriptions.js')
    const client = getClerkClient()
    const user = await client.users.getUser(userId)
    const meta = (user.publicMetadata ?? {}) as Record<string, unknown>
    const resolved = resolvePortalCustomerId(meta)
    let customerId = resolved.customerId

    if (!customerId && resolved.needsSubscriptionLookup) {
      const subId = meta.stripeSubscriptionId
      if (typeof subId !== 'string' || !subId || isForeignAccountStripeId(subId)) {
        res.status(404).json({ error: 'No subscription found for this account.' })
        return
      }
      try {
        customerId = await getCustomerIdForSubscription(subId)
        await client.users.updateUserMetadata(userId, {
          publicMetadata: { stripeCustomerId: customerId },
        })
      } catch (err) {
        if (isMissingResource(err)) {
          res.status(404).json({ error: 'No subscription found for this account.' })
          return
        }
        throw err
      }
    }

    if (!customerId) {
      res.status(404).json({ error: 'No subscription found for this account.' })
      return
    }

    const { url } = await createBillingPortalSession(customerId)
    res.json({ url })
  } catch (err) {
    const errorId = randomUUID().slice(0, 8)
    console.error(`[billing-portal] (${errorId})`, err)
    captureError(err, { errorId, context: 'billing.portalSession' })
    res.status(500).json({ error: 'Could not open billing. Please try again.', errorId })
  }
})

// ─── Error handler ───────────────────────────────────────────────────────────
// Must be registered last. Without it Express falls back to its default HTML
// handler, which renders a stack trace (absolute file paths and all) to the
// client — most visibly on body-size 413s.

app.use((err: unknown, req: express.Request, res: express.Response, next: express.NextFunction) => {
  if (res.headersSent) {
    next(err)
    return
  }

  const status = (err as { status?: number; statusCode?: number })?.status
    ?? (err as { statusCode?: number })?.statusCode
    ?? 500

  if (status === 413) {
    res.status(413).json({
      error: 'Request too large. Try removing unused rows or splitting the workbook.',
    })
    return
  }

  if (status === 400 && err instanceof SyntaxError) {
    res.status(400).json({ error: 'Malformed JSON body.' })
    return
  }

  const errorId = randomUUID().slice(0, 8)
  console.error(`[server] Unhandled error (${errorId})`, err)
  // 4xx are caller mistakes; only 5xx are ours to wake up for.
  if (status >= 500) {
    captureError(err, { errorId, method: req.method, path: req.path, status })
  }
  res.status(status >= 400 && status < 600 ? status : 500).json({
    error: 'Something went wrong on our end. Please try again.',
    errorId,
  })
})

// ─── Start ───────────────────────────────────────────────────────────────────

app.listen(config.port, config.host, () => {
  console.log(`smartsh!t server listening on http://${config.host}:${config.port}`)
  // Boot diagnostics: which .env and cwd are actually in effect. Printed first
  // so a template-vs-live drift (e.g. stale GROQ_MODEL) is obvious in the log.
  const diag = getRuntimeDiagnostics()
  console.log(`Env: NODE_ENV=${diag.nodeEnv} | cwd=${diag.cwd}`)
  console.log(`Env file: ${diag.envFile.loaded ? `✓ loaded ${diag.envFile.path} (${diag.envFile.keyCount} keys)` : `✗ NOT loaded (${diag.envFile.path}) — using process env / defaults`}`)
  console.log(`Provider order: ${providerOrder().join(' -> ')}`)
  console.log(`OpenRouter: ${providerIsConfigured('openrouter') ? `✓ (${config.openRouterModel})` : '✗ (no API key)'}`)
  console.log(`HuggingFace: ${providerIsConfigured('huggingface') ? `✓ (${config.huggingFaceModel})` : '✗ (no API key)'}`)
  console.log(`Groq: ${groqAvailable() ? `✓ (${config.groqModel})` : '✗ (no API key)'}`)
  console.log(`Ollama: ${config.ollamaBaseUrl} (model: ${config.modelName})`)
  console.log(`Stripe: ${config.stripeSecretKey ? '✓' : '✗ (no secret key)'}`)
  const clerkBoot = clerkConfigHealth()
  console.log(
    `Clerk: ${clerkBoot.ok ? '✓' : '✗'} secret=${clerkBoot.ok ? 'set' : 'missing'} ` +
      `publishable=${clerkBoot.publishableKeyConfigured ? 'set' : 'missing'} ` +
      `authorizedParties=${clerkBoot.authorizedPartyCount}`,
  )
  console.log(`New Relic: ${newRelicEnabled ? `✓ (${process.env.NEW_RELIC_APP_NAME ?? 'smartsht-api'})` : '✗ (no license key)'}`)
  console.log(`Sentry: ${isErrorReportingEnabled() ? '✓' : '✗ (no SENTRY_DSN)'}`)
  console.log(`Database: ${config.databaseUrl ? '✓ (configured)' : '✗ (no DATABASE_URL)'}`)
  console.log(`S3: ${config.awsAccessKeyId ? `✓ (${config.s3Bucket})` : '✗ (no AWS credentials)'}`)
  const minilmPath = resolveOnnxModelPath(modelsRoot, 'minilm')
  console.log(`ONNX Path B: ${fs.existsSync(minilmPath) ? `✓ (${minilmPath})` : `✗ (no model at ${minilmPath} — run npm run model:copy-deploy)`}`)

  onnxSessionPool.startReaper()
  void onnxSessionPool.warmup().then(() => {
    const status = onnxSessionPool.getStatus()
    console.log(`ONNX session pool: warmed ${status.loaded} model(s)`)
  })

  if (config.databaseUrl) {
    void import('./workbookPurge.js').then(({ startWorkbookPurgeScheduler }) => {
      startWorkbookPurgeScheduler()
      console.log('Workbook soft-delete purge scheduler: ✓ (30-day grace)')
    })
  }
})

// Graceful shutdown
process.on('SIGTERM', async () => {
  console.log('SIGTERM received — closing connections...')
  await onnxSessionPool.dispose()
  await closePool()
  await flushErrorReporting()
  process.exit(0)
})

process.on('SIGINT', async () => {
  console.log('SIGINT received — closing connections...')
  await onnxSessionPool.dispose()
  await closePool()
  await flushErrorReporting()
  process.exit(0)
})

// ─── Last-resort error handlers ─────────────────────────────────────────────
// Registered last so any rejection during startup (which happens before these
// lines run) still hits Node's default crash, where the orchestrator restarts.

process.on('unhandledRejection', (reason) => {
  console.error('[server] Unhandled promise rejection', reason)
  captureError(reason, { source: 'unhandledRejection' })
  // Deliberately keep running: one abandoned promise (a timer, a stream that
  // closed early) must not take the API down for every connected user. The
  // event is in Sentry, so repeated noise is visible.
})

process.on('uncaughtException', async (err) => {
  console.error('[server] Uncaught exception — shutting down', err)
  captureError(err, { source: 'uncaughtException' })
  // A synchronous exception can leave the process in an unknown state; flush
  // the event, then let the supervisor restart a clean process.
  await flushErrorReporting()
  process.exit(1)
})
