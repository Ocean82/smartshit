/**
 * AI Function Endpoint
 *
 * Handles requests from the client-side AI formula functions (=AI.CATEGORIZE, etc.)
 * Routes each function to the appropriate LLM prompt and returns a structured result.
 *
 * POST /api/ai-function
 * Body: { function: string, args: Record<string, unknown> }
 * Response: { result: string | number | null }
 */

import { Router } from 'express'
import { providerOrder, providerIsConfigured, callProvider } from '../providers.js'
import { requireAuth, getRequestUserId } from '../auth/clerk.js'
import { resolveIsPro } from '../plan.js'
import { reserveUsage, releaseUsage, recordUsage } from '../usage.js'
import { decideAiAccess, shouldRecordServerUsage } from '../aiAccess.js'
import { aiFunctionRateLimiter } from '../middleware/rateLimit.js'
import { validateBody } from '../middleware/validate.js'
import { aiFunctionBodySchema, aiFunctionBatchSchema, type AIFunctionBatchBody } from '../schemas/aiFunction.js'
import { assertPublicByokHost, byokSchema, type ByokCredentials } from '../schemas/byok.js'
import { runDeterministicFunction } from '../deterministicFunctions.js'
import { validateLabel, parseAllowlist, parseSentiment } from '../labelValidation.js'
import { processBatch, estimateBatchCost, type BatchInput } from '../batch.js'
import { captureError, redactSecrets } from '../errorReporting.js'

export const aiFunctionRouter = Router()

// Every route below is an LLM-backed, billable call. Without authentication
// this endpoint is an open inference proxy that bills the app owner, so the
// gate is applied at the router level rather than per-route.
aiFunctionRouter.use(requireAuth)

// ─── Experimental function burst protection ──────────────────────────────────
// AI.PREDICT.LLM is the deprecated LLM-based path (kept as escape hatch).
// Standard AI.PREDICT and AI.SCORE are now deterministic — no burst limits needed.
const LLM_EXPERIMENTAL_FUNCTIONS = new Set(['AI.PREDICT.LLM'])
const EXPERIMENTAL_BURST_LIMIT = 5
const experimentalBursts = new Map<string, { count: number; resetAt: number }>()

// ─── Deterministic functions are handled before this point (no LLM needed) ──

// ─── Types ───────────────────────────────────────────────────────────────────

interface AIFunctionRequest {
  function: string
  args: Record<string, unknown>
  /** Optional BYOK credentials so users can use their own API key */
  byok?: {
    apiKey: string
    baseUrl: string
    model?: string
    provider?: string
  }
}

interface AIFunctionResponse {
  result: string | number | null
  cached?: boolean
  /** Signals to the client that this function is experimental / LLM-based. */
  experimental?: boolean
  warning?: string
  /** Signals deterministic computation (no LLM involved). */
  deterministic?: boolean
  /** Method used for deterministic computation. */
  method?: string
  /** Confidence metric for deterministic computation. */
  confidence?: number
}

// ─── System prompts per function ─────────────────────────────────────────────

const FUNCTION_PROMPTS: Record<string, (args: Record<string, unknown>) => string> = {
  'AI.CATEGORIZE': (args) => {
    const categories = args.categories
      ? `Classify into one of these categories ONLY: ${args.categories}`
      : `Classify into a standard spending/income category (e.g., Food & Dining, Housing, Utilities, Transportation, Subscriptions, Shopping, Healthcare, Entertainment, Income, Savings, Insurance, Education, Travel, Gifts, Other).`
    return `You are a transaction categorization engine inside a spreadsheet.
${categories}
Return ONLY the category name, nothing else. No explanation, no quotes, no punctuation beyond what's in the category name.`
  },

  'AI.SENTIMENT': () =>
    `You are a sentiment analysis engine inside a spreadsheet.
Analyze the sentiment of the given text.
Return ONLY in this exact format: LABEL|CONFIDENCE
Where LABEL is one of: positive, negative, neutral
And CONFIDENCE is a decimal between 0 and 1 (e.g., 0.85).
Example: positive|0.92
No other text.`,

  'AI.SUMMARIZE': (args) => {
    const maxWords = args.maxWords ?? 50
    return `You are a text summarization engine inside a spreadsheet.
Summarize the following text in ${maxWords} words or fewer.
Return ONLY the summary text. No preamble, no "Summary:" prefix, no quotes.`
  },

  'AI.EXTRACT': (args) => {
    const field = String(args.field ?? 'date').toLowerCase()
    return `You are a data extraction engine inside a spreadsheet.
Extract the ${field} from the given text.
Return ONLY the extracted value with no extra text. If the ${field} cannot be found, return an empty string.
For dates: use YYYY-MM-DD format.
For amounts: return the numeric value only (no currency symbols).
For emails: return the full email address.
For phones: return in a standard format.
For names: return the full name.`
  },

  'AI.TRANSLATE': (args) => {
    const lang = String(args.language ?? 'English')
    return `You are a translation engine inside a spreadsheet.
Translate the given text to ${lang}.
Return ONLY the translated text. No quotes, no explanation, no "Translation:" prefix.`
  },

  'AI.CLASSIFY': (args) => {
    const labels = String(args.labels ?? '')
    return `You are a text classification engine inside a spreadsheet.
Classify the given text into exactly one of these labels: ${labels}
Return ONLY the label, nothing else. The label must match exactly one from the list above.`
  },

  'AI.TAG': (args) => {
    const maxTags = args.maxTags ?? 3
    return `You are an auto-tagging engine inside a spreadsheet.
Generate up to ${maxTags} relevant, concise tags for the given text.
Return ONLY the tags as a comma-separated list (e.g., "recurring, essential, monthly"). No explanation.`
  },

  'AI.EXPLAIN': () =>
    `You are an explanation engine inside a spreadsheet.
Provide a brief, plain-English explanation of the given value, formula, or transaction.
Keep it to 1-2 sentences. Be specific and useful. No preamble.`,

  'AI.PREDICT': (args) => {
    const periods = args.periods ?? 1
    return `You are a numeric prediction engine inside a spreadsheet.
Given the historical data values below, predict the next ${periods} value(s) using trend analysis.
Return ONLY a single number (the predicted value for the next period). No explanation, no units, just the number.
If predicting multiple periods, return only the final predicted value.
Round to 2 decimal places.`
  },

  'AI.SCORE': (args) => {
    const criteria = String(args.criteria ?? 'quality')
    return `You are a scoring engine inside a spreadsheet.
Score the given value from 0 to 100 based on: ${criteria}
Return ONLY a number between 0 and 100. No explanation, no units, just the integer.`
  },
}

// ─── Build the messages array for LLM ────────────────────────────────────────

function buildMessages(
  funcName: string,
  args: Record<string, unknown>,
): Array<{ role: 'system' | 'user'; content: string }> {
  const promptBuilder = FUNCTION_PROMPTS[funcName]
  if (!promptBuilder) {
    return [
      { role: 'system', content: 'You are a helpful assistant in a spreadsheet. Return only the requested value.' },
      { role: 'user', content: String(args.input ?? '') },
    ]
  }

  const systemPrompt = promptBuilder(args)
  let userContent: string

  if (funcName === 'AI.PREDICT') {
    const values = args.values
    userContent = Array.isArray(values)
      ? `Historical values: ${(values as number[]).join(', ')}`
      : String(args.input ?? '')
  } else {
    userContent = String(args.input ?? args.text ?? '')
  }

  return [
    { role: 'system', content: systemPrompt },
    { role: 'user', content: userContent },
  ]
}

// ─── Parse LLM output into the expected type ─────────────────────────────────

function parseResult(funcName: string, raw: string): string | number | null {
  const trimmed = raw.trim()

  if (!trimmed) return null

  // Functions that should return numbers
  if (funcName === 'AI.PREDICT' || funcName === 'AI.SCORE') {
    // Extract first number from the response
    const numMatch = trimmed.match(/-?\d+(\.\d+)?/)
    if (numMatch) {
      const num = parseFloat(numMatch[0])
      if (!isNaN(num)) return num
    }
    return null
  }

  // All other functions return strings
  // Remove wrapping quotes if present
  if (
    (trimmed.startsWith('"') && trimmed.endsWith('"')) ||
    (trimmed.startsWith("'") && trimmed.endsWith("'"))
  ) {
    return trimmed.slice(1, -1)
  }

  return trimmed
}

// ─── Route Handler ───────────────────────────────────────────────────────────

// Rate limiting is handled by the shared express-rate-limit middleware, which
// keys on the Clerk user id and falls back to an IPv6-safe address key.
// validateBody ensures Zod schema validation (including SSRF-hardened BYOK URLs)
// runs before the handler — invalid requests get a 400 with field-level errors.
aiFunctionRouter.post('/', aiFunctionRateLimiter, validateBody(aiFunctionBodySchema), async (req, res) => {
  const body = req.body as AIFunctionRequest

  const funcName = body.function.toUpperCase()

  // ─── Deterministic functions (AI.PREDICT, AI.SCORE) ─────────────────────
  // These use local math — no LLM, no API costs, no rate limits.
  const deterministic = runDeterministicFunction(funcName, body.args)
  if (deterministic) {
    if (!deterministic.ok) {
      res.status(400).json({ error: deterministic.error, result: null })
      return
    }
    const { result, method, confidence } = deterministic
    res.json({ result, method, confidence, deterministic: true })
    return
  }

  // ─── AI.PREDICT.LLM — Deprecated LLM-based path (escape hatch) ─────────
  // Users can explicitly call AI.PREDICT.LLM to get the old nondeterministic behavior.
  const effectiveFuncName = funcName === 'AI.PREDICT.LLM' ? 'AI.PREDICT' : funcName

  if (!FUNCTION_PROMPTS[effectiveFuncName]) {
    res.status(400).json({ error: `Unknown AI function: ${body.function}` })
    return
  }

  // ─── LLM experimental function burst protection ──────────────────────────
  if (LLM_EXPERIMENTAL_FUNCTIONS.has(funcName)) {
    const userId = getRequestUserId(req) ?? '__anon__'
    const now = Date.now()
    const burst = experimentalBursts.get(userId)
    if (burst && burst.resetAt > now) {
      if (burst.count >= EXPERIMENTAL_BURST_LIMIT) {
        res.status(429).json({
          error: `${funcName} is limited to ${EXPERIMENTAL_BURST_LIMIT} calls per minute. Use AI.PREDICT (deterministic) or FORECAST/TREND formulas for bulk predictions.`,
          result: null,
          experimental: true,
        })
        return
      }
      burst.count++
    } else {
      experimentalBursts.set(userId, { count: 1, resetAt: now + 60_000 })
    }
  }

  // Validate input isn't empty
  const input = String(body.args.input ?? body.args.text ?? body.args.values ?? '')
  if (!input.trim() && effectiveFuncName !== 'AI.PREDICT') {
    res.json({ result: '' } satisfies AIFunctionResponse)
    return
  }

  // ─── Usage gate (free tier enforcement) ────────────────────────────────────
  // BYOK credentials alone do NOT grant Pro. Over-quota free users may attempt
  // BYOK-only; app-funded providers stay locked until BYOK succeeds or they upgrade.
  const hasByokCredentials = Boolean(body.byok?.apiKey && body.byok?.baseUrl)
  const userId = getRequestUserId(req) ?? undefined
  const isPro = await resolveIsPro(userId)
  // Reserve atomically before inference so parallel calls can't overrun the
  // quota; released below whenever app-funded inference didn't happen.
  const usage = await reserveUsage(userId, isPro)
  const holdsReservation = !isPro && usage.allowed
  const releaseReservation = async () => {
    if (holdsReservation) await releaseUsage(userId)
  }
  const access = decideAiAccess({
    isPro,
    usageAllowed: usage.allowed,
    hasByokCredentials,
    dailyLimit: usage.limit ?? 0,
  })

  if (!access.allowed) {
    res.status(429).json({
      error: access.denialMessage ?? `You've used all ${usage.limit} free AI requests for today. Upgrade to Pro for unlimited access.`,
      result: null,
    })
    return
  }

  // Build messages and call LLM
  const messages = buildMessages(effectiveFuncName, body.args)
  const availableProviders = providerOrder().filter(providerIsConfigured)

  if (availableProviders.length === 0 && !hasByokCredentials) {
    await releaseReservation()
    res.status(503).json({
      error: 'No AI providers available',
      result: null,
    })
    return
  }

  let rawResult: string | null = null
  let lastError: string | null = null
  let usedServerProvider = false

  // Try BYOK first if provided
  if (hasByokCredentials && body.byok) {
    try {
      // SSRF guard: re-validate the resolved IP before fetching (catches DNS
      // names that resolve to private addresses; IP literals were blocked by Zod).
      await assertPublicByokHost(body.byok.baseUrl)
      const { chatWithOpenAiCompatible } = await import('../openaiCompatible.js')
      const byokCompletion = await chatWithOpenAiCompatible(
        { apiKey: body.byok.apiKey, model: body.byok.model ?? 'gpt-4o-mini', baseUrl: body.byok.baseUrl },
        messages,
      )
      rawResult = byokCompletion.text
    } catch (err) {
      lastError = err instanceof Error ? err.message : String(err)
      if (access.byokOnly) {
        res.status(402).json({
          error:
            'Your own API key failed, and you have used all free AI requests for today. ' +
            'Fix your BYOK key/settings or upgrade to Pro.',
          result: null,
        })
        return
      }
      // Fall through to server providers when quota remains (or Pro)
    }
  }

  // Fall back to server-configured providers (never when byokOnly)
  if (rawResult === null && !access.byokOnly) {
    for (const provider of availableProviders) {
      try {
        const response = await callProvider(provider, messages)
        rawResult = response.text
        usedServerProvider = true
        break
      } catch (err) {
        lastError = err instanceof Error ? err.message : String(err)
        console.warn(`[ai-function] Provider ${provider} failed for ${effectiveFuncName}:`, redactSecrets(lastError))
      }
    }
  }

  if (rawResult === null) {
    await releaseReservation()
    console.error(`[ai-function] All providers failed for ${funcName}:`, redactSecrets(lastError ?? 'unknown error'))
    captureError(new Error(`All providers failed: ${lastError}`), { context: 'ai-function.providers', funcName })
    res.status(502).json({
      // Don't echo provider internals back to the client
      error: 'AI providers are currently unavailable. Please try again shortly.',
      result: null,
    })
    return
  }

  // Meter only app-funded inference: a BYOK success gives the slot back.
  if (!shouldRecordServerUsage({ usedServerProvider, isPro })) await releaseReservation()

  const result = parseResult(effectiveFuncName, rawResult)
  const response: AIFunctionResponse = { result }

  // ─── Post-processing: Label validation for CATEGORIZE/CLASSIFY ───────────
  if ((effectiveFuncName === 'AI.CATEGORIZE' || effectiveFuncName === 'AI.CLASSIFY') && typeof result === 'string') {
    const allowlist = parseAllowlist(body.args.categories ?? body.args.labels)
    if (allowlist.length > 0) {
      const validated = validateLabel(result, allowlist)
      response.result = validated.label
      if (validated.warning) {
        response.warning = validated.warning
      }
    }
  }

  // ─── Post-processing: Sentiment with confidence ──────────────────────────
  if (effectiveFuncName === 'AI.SENTIMENT' && rawResult) {
    const sentiment = parseSentiment(rawResult)
    response.result = sentiment.label
    response.confidence = sentiment.confidence
  }

  if (LLM_EXPERIMENTAL_FUNCTIONS.has(funcName)) {
    response.experimental = true
    response.warning = `${funcName} uses AI estimation — results are non-deterministic. Consider using AI.PREDICT (deterministic) instead.`
  }

  res.json(response)
})

// ─── Batch Endpoint ──────────────────────────────────────────────────────────
// POST /api/ai-function/batch
// Processes multiple AI function inputs in optimized batches.
// Deduplicates identical inputs, caches results, and coalesces LLM calls.

aiFunctionRouter.post('/batch', aiFunctionRateLimiter, validateBody(aiFunctionBatchSchema), async (req, res) => {
  const body = req.body as AIFunctionBatchBody
  // Older clients put BYOK inside every item's args; never let it reach the
  // cache key or the prompt.
  const byok = body.byok ?? legacyByokFromArgs(body.inputs)
  const inputs: BatchInput[] = body.inputs.map((item) => ({
    id: item.id,
    function: item.function,
    args: stripByok(item.args),
  }))

  // User's own key: their provider pays, so no metering and no app fallback.
  if (byok) {
    try {
      await assertPublicByokHost(byok.baseUrl)
    } catch {
      res.status(400).json({ error: 'BYOK baseUrl must be a public HTTPS endpoint' })
      return
    }
    res.json(await processBatch(inputs, { byok }))
    return
  }

  // App-funded: reserve one slot per expected LLM call up front, give back
  // whatever wasn't actually spent.
  const userId = getRequestUserId(req) ?? undefined
  const isPro = await resolveIsPro(userId)
  const needed = isPro ? 0 : estimateBatchCost(inputs).estimatedCalls
  let reserved = 0
  while (reserved < needed) {
    const slot = await reserveUsage(userId, isPro)
    if (!slot.allowed) break
    reserved++
  }
  const release = async (count: number) => {
    for (let i = 0; i < count; i++) await releaseUsage(userId)
  }
  if (reserved < needed) {
    await release(reserved)
    res.status(429).json({
      error: `Not enough free AI requests left today for this batch (${needed} needed). Upgrade to Pro for unlimited access.`,
    })
    return
  }

  try {
    const response = await processBatch(inputs)
    await release(Math.max(0, reserved - response.llmCalls))
    // A cache entry can expire between the estimate and the run; meter the extra calls.
    if (!isPro) {
      for (let i = reserved; i < response.llmCalls; i++) await recordUsage(userId)
    }
    res.json(response)
  } catch (err) {
    await release(reserved)
    const message = err instanceof Error ? err.message : 'Unknown error'
    console.error('[ai-function/batch] Error:', redactSecrets(message))
    captureError(err, { context: 'ai-function.batch' })
    res.status(502).json({ error: 'Batch processing failed. Please try again.' })
  }
})

function stripByok(args: Record<string, unknown>): Record<string, unknown> {
  const { byok: _byok, ...rest } = args
  return rest
}

function legacyByokFromArgs(inputs: AIFunctionBatchBody['inputs']): ByokCredentials | undefined {
  const parsed = byokSchema.safeParse(inputs[0]?.args.byok)
  return parsed.success ? parsed.data : undefined
}

// ─── Cost Estimate Endpoint ──────────────────────────────────────────────────
// POST /api/ai-function/estimate
// Returns an estimate of how many LLM calls a batch would require.

aiFunctionRouter.post('/estimate', async (req, res) => {
  const body = req.body as { inputs?: unknown[] }

  if (!Array.isArray(body.inputs) || body.inputs.length === 0) {
    res.json({ uniqueInputs: 0, estimatedCalls: 0, cachedCount: 0 })
    return
  }

  const inputs: BatchInput[] = body.inputs
    .filter((item): item is Record<string, unknown> => item !== null && typeof item === 'object')
    .map((item) => ({
      id: String(item.id ?? ''),
      function: String(item.function ?? ''),
      args: stripByok((item.args && typeof item.args === 'object' ? item.args : {}) as Record<string, unknown>),
    }))

  const estimate = estimateBatchCost(inputs)
  res.json(estimate)
})
