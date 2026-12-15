/**
 * Built-in AI Function Definitions
 *
 * Registers the default set of AI-powered formula functions.
 * These functions call the smartsht AI backend to process cell values
 * through an LLM and return structured results.
 *
 * Usage in cells:
 *   =AI.CATEGORIZE(A1)           → "Food & Dining"
 *   =AI.SENTIMENT(B2)            → "positive"
 *   =AI.SUMMARIZE(A1:A10)        → "Monthly expenses totaling $2,450..."
 *   =AI.EXTRACT(A1, "date")      → "2024-03-15"
 *   =AI.TRANSLATE(A1, "es")      → "Hola mundo"
 *   =AI.CLASSIFY(A1, "high,medium,low") → "high"
 *   =AI.TAG(A1)                  → "recurring, essential"
 *   =AI.EXPLAIN(A1)              → "This is a monthly subscription..."
 */

import type { AIFunctionInfo, AsyncAIFunctionExecutor, AIFunctionRegistry } from './aiFunctions'
import { getAuthHeaders } from '@/lib/cloudSync'
import { getByokPayload } from '@/lib/userApiKey'
import { canCallServer, getAuthStatus, whenAuthSettled } from '@/lib/serverAccess'

// Anonymous visitors never reach the server: AI.* cells use the local fallback and
// the user is told once per session. The notifier is registered by main.tsx so this
// engine module does not import the UI store.
let anonNotifier: (() => void) | null = null
let anonNotified = false
export function setAnonAIFunctionNotifier(fn: (() => void) | null): void {
  anonNotifier = fn
  anonNotified = false
}
function notifyAnonymousOnce(): void {
  if (anonNotified) return
  anonNotified = true
  try {
    anonNotifier?.()
  } catch {
    // notification is best-effort
  }
}

const API_BASE = import.meta.env.VITE_AI_API_URL ?? ''

// ─── Batch Queue ──────────────────────────────────────────────────────────────
// When multiple AI function calls arrive within the same microtask (e.g.,
// fill-down triggering recalculation of many cells), they are collected into a
// batch and sent as a single request to /api/ai-function/batch.
// This reduces N individual LLM calls to ceil(N/10) batched calls.

interface QueuedCall {
  id: string
  functionName: string
  args: Record<string, unknown>
  resolve: (value: string | number | null) => void
  reject: (error: Error) => void
}

let batchQueue: QueuedCall[] = []
let batchFlushScheduled = false
let batchIdCounter = 0

function scheduleBatchFlush(): void {
  if (batchFlushScheduled) return
  batchFlushScheduled = true
  // Use queueMicrotask to collect all calls from the same synchronous recalc pass
  queueMicrotask(() => {
    batchFlushScheduled = false
    void flushBatchQueue()
  })
}

async function flushBatchQueue(): Promise<void> {
  const pending = batchQueue
  batchQueue = []

  if (pending.length === 0) return

  // If only 1-3 items, use individual calls (overhead of batch format not worth it)
  if (pending.length <= 3) {
    await Promise.all(pending.map((item) => executeSingleCall(item)))
    return
  }

  // Status may have flipped (sign-out) since these were queued: never send anonymously.
  if (!canCallServer()) {
    for (const item of pending) item.resolve(localFallback(item.functionName, item.args))
    return
  }
  // Batch mode
  try {
    const headers = await getAuthHeaders()
    // Signed out while the token resolved: local fallbacks, and no BYOK read.
    if (!canCallServer()) {
      for (const item of pending) item.resolve(localFallback(item.functionName, item.args))
      return
    }
    const byok = getByokPayload()

    const inputs = pending.map((item) => ({
      id: item.id,
      function: item.functionName,
      args: item.args,
    }))

    const res = await fetch(`${API_BASE}/api/ai-function/batch`, {
      method: 'POST',
      headers,
      body: JSON.stringify({ inputs, ...(byok ? { byok } : {}) }),
      signal: AbortSignal.timeout(60_000), // Longer timeout for batches
    })

    if (!res.ok) {
      // Batch endpoint failed — fall back to individual calls
      await Promise.all(pending.map((item) => executeSingleCall(item)))
      return
    }

    const data = (await res.json()) as {
      results: Array<{ id: string; result: string | number | null; error?: string }>
    }

    // Map results back to pending promises
    const resultMap = new Map(data.results.map((r) => [r.id, r]))
    for (const item of pending) {
      const result = resultMap.get(item.id)
      if (result?.error) {
        item.resolve(localFallback(item.functionName, item.args))
      } else {
        item.resolve(result?.result ?? null)
      }
    }
  } catch {
    // Network/parse error — fall back to individual calls
    await Promise.all(pending.map((item) => executeSingleCall(item)))
  }
}

async function executeSingleCall(item: QueuedCall): Promise<void> {
  try {
    const result = await callAIFunctionDirect(item.functionName, item.args)
    item.resolve(result)
  } catch {
    item.resolve(localFallback(item.functionName, item.args))
  }
}

// ─── Helper: Call the AI backend (direct, single request) ─────────────────────

async function callAIFunctionDirect(
  functionName: string,
  args: Record<string, unknown>,
): Promise<string | number | null> {
  if (!canCallServer()) return localFallback(functionName, args)
  const headers = await getAuthHeaders()
  if (!canCallServer()) return localFallback(functionName, args)
  const byok = getByokPayload()
  const res = await fetch(`${API_BASE}/api/ai-function`, {
    method: 'POST',
    headers,
    // Omit `byok` entirely when unset: the server schema is `.optional()`, which
    // accepts `undefined` but rejects `null` (400), which would silently force
    // every single call onto the local fallback.
    body: JSON.stringify({ function: functionName, args, ...(byok ? { byok } : {}) }),
    signal: AbortSignal.timeout(30_000),
  })

  if (!res.ok) {
    return localFallback(functionName, args)
  }

  const data = (await res.json()) as { result: string | number | null }
  return data.result
}

// ─── Helper: Call the AI backend (batched or direct) ──────────────────────────

async function callAIFunction(
  functionName: string,
  args: Record<string, unknown>,
): Promise<string | number | null> {
  // While Clerk is still loading, wait (bounded) so a returning signed-in user
  // still reaches the server; anything but signed-in/dev uses the local fallback.
  let status = getAuthStatus()
  if (status === 'pending') status = await whenAuthSettled(3000)
  if (status !== 'signed-in' && status !== 'dev') {
    notifyAnonymousOnce()
    return localFallback(functionName, args)
  }
  return new Promise<string | number | null>((resolve, reject) => {
    batchQueue.push({
      id: `cell-${++batchIdCounter}`,
      functionName,
      args,
      resolve,
      reject,
    })
    scheduleBatchFlush()
  })
}

/**
 * Local fallback for when the AI server is offline.
 * Provides basic heuristic results without LLM.
 */
const OFFLINE_MARKER = '⚠ AI offline';

function localFallback(
  functionName: string,
  args: Record<string, unknown>,
): string | number | null {
  const input = String(args.input ?? args.text ?? '')

  switch (functionName) {
    case 'AI.CATEGORIZE':
      return heuristicCategorize(input)
    case 'AI.SENTIMENT':
      return heuristicSentiment(input)
    case 'AI.EXTRACT':
      return heuristicExtract(input, String(args.field ?? ''))
    case 'AI.SUMMARIZE':
      return `${OFFLINE_MARKER} Summary unavailable`
    case 'AI.TRANSLATE':
      return `${OFFLINE_MARKER} Translation unavailable`
    case 'AI.CLASSIFY':
      return `${OFFLINE_MARKER} Classification unavailable`
    case 'AI.TAG':
      return `${OFFLINE_MARKER} Tags unavailable`
    case 'AI.EXPLAIN':
      return `${OFFLINE_MARKER} Explanation unavailable`
    case 'AI.PREDICT':
      return `${OFFLINE_MARKER} Prediction unavailable`
    case 'AI.SCORE':
      return `${OFFLINE_MARKER} Score unavailable`
    default:
      return `${OFFLINE_MARKER} Unknown function`
  }
}

function heuristicCategorize(text: string): string {
  const lower = text.toLowerCase()
  const categories: [string[], string][] = [
    [['grocery', 'food', 'restaurant', 'dining', 'cafe', 'coffee', 'lunch', 'dinner', 'breakfast', 'uber eats', 'doordash'], 'Food & Dining'],
    [['rent', 'mortgage', 'housing', 'apartment'], 'Housing'],
    [['electric', 'gas', 'water', 'internet', 'phone', 'utility', 'utilities'], 'Utilities'],
    [['uber', 'lyft', 'gas station', 'fuel', 'parking', 'transit', 'bus', 'train', 'metro'], 'Transportation'],
    [['netflix', 'spotify', 'hulu', 'disney', 'subscription', 'membership', 'gym'], 'Subscriptions'],
    [['amazon', 'walmart', 'target', 'shopping', 'store', 'purchase'], 'Shopping'],
    [['doctor', 'pharmacy', 'hospital', 'medical', 'health', 'dental', 'insurance'], 'Healthcare'],
    [['salary', 'paycheck', 'income', 'deposit', 'transfer in', 'payment received'], 'Income'],
    [['entertainment', 'movie', 'concert', 'game', 'ticket', 'bar'], 'Entertainment'],
  ]

  for (const [keywords, category] of categories) {
    if (keywords.some((kw) => lower.includes(kw))) return category
  }
  return 'Other'
}

function heuristicSentiment(text: string): string {
  const lower = text.toLowerCase()
  const positive = ['good', 'great', 'excellent', 'love', 'happy', 'wonderful', 'fantastic', 'amazing', 'profit', 'gain', 'increase', 'growth']
  const negative = ['bad', 'terrible', 'awful', 'hate', 'sad', 'horrible', 'loss', 'decrease', 'decline', 'debt', 'overdue', 'late']

  const posScore = positive.filter((w) => lower.includes(w)).length
  const negScore = negative.filter((w) => lower.includes(w)).length

  if (posScore > negScore) return 'positive'
  if (negScore > posScore) return 'negative'
  return 'neutral'
}

function heuristicExtract(text: string, field: string): string {
  const lower = field.toLowerCase()
  if (lower === 'date' || lower === 'dates') {
    const dateMatch = text.match(/\d{1,2}[/-]\d{1,2}[/-]\d{2,4}|\d{4}[/-]\d{1,2}[/-]\d{1,2}/)
    return dateMatch?.[0] ?? ''
  }
  if (lower === 'number' || lower === 'amount') {
    const numMatch = text.match(/[\d,]+\.?\d*/)
    return numMatch?.[0]?.replace(/,/g, '') ?? ''
  }
  if (lower === 'email') {
    const emailMatch = text.match(/[\w.-]+@[\w.-]+\.\w+/)
    return emailMatch?.[0] ?? ''
  }
  if (lower === 'phone') {
    // Match common phone formats: (123) 456-7890, 123-456-7890, 123.456.7890, +1 123 456 7890
    // Requires at least 10 digits with optional country code
    const phoneMatch = text.match(
      /\b(?:\+?1[-.\s]?)?\(?\d{3}\)?[-.\s]?\d{3}[-.\s]?\d{4}\b/
    )
    return phoneMatch?.[0] ?? ''
  }
  return ''
}

// ─── Function Definitions ──────────────────────────────────────────────────────

const AI_CATEGORIZE: AIFunctionInfo = {
  name: 'AI.CATEGORIZE',
  description: 'Categorizes a transaction or text into a spending/income category using AI',
  abstract: 'AI-powered expense categorization',
  category: 'AI/Finance',
  syntax: 'AI.CATEGORIZE(text, [categories])',
  parameters: [
    { name: 'text', description: 'The text to categorize (e.g., a transaction description)', required: true, type: 'string', example: '"Starbucks Coffee"' },
    { name: 'categories', description: 'Optional comma-separated list of custom categories', required: false, type: 'string', example: '"Food,Transport,Bills"' },
  ],
  isAsync: true,
}

const AI_SENTIMENT: AIFunctionInfo = {
  name: 'AI.SENTIMENT',
  description: 'Analyzes the sentiment of text and returns positive, negative, or neutral',
  abstract: 'AI sentiment analysis',
  category: 'AI/Text',
  syntax: 'AI.SENTIMENT(text)',
  parameters: [
    { name: 'text', description: 'The text to analyze', required: true, type: 'string', example: '"Great service, will return!"' },
  ],
  isAsync: true,
}

const AI_SUMMARIZE: AIFunctionInfo = {
  name: 'AI.SUMMARIZE',
  description: 'Summarizes a range of text values into a concise description',
  abstract: 'AI text summarization',
  category: 'AI/Text',
  syntax: 'AI.SUMMARIZE(range, [max_words])',
  parameters: [
    { name: 'range', description: 'A range of cells or text to summarize', required: true, type: 'range', example: 'A1:A10' },
    { name: 'max_words', description: 'Maximum words in the summary (default: 50)', required: false, type: 'number', example: '30' },
  ],
  isAsync: true,
}

const AI_EXTRACT: AIFunctionInfo = {
  name: 'AI.EXTRACT',
  description: 'Extracts a specific piece of information from text (date, amount, email, phone, name)',
  abstract: 'AI data extraction from text',
  category: 'AI/Text',
  syntax: 'AI.EXTRACT(text, field)',
  parameters: [
    { name: 'text', description: 'The text to extract from', required: true, type: 'string', example: '"Invoice #123 due 03/15/2024 for $500"' },
    { name: 'field', description: 'What to extract: "date", "amount", "email", "phone", "name"', required: true, type: 'string', example: '"date"' },
  ],
  isAsync: true,
}

const AI_TRANSLATE: AIFunctionInfo = {
  name: 'AI.TRANSLATE',
  description: 'Translates text to a target language',
  abstract: 'AI translation',
  category: 'AI/Text',
  syntax: 'AI.TRANSLATE(text, language)',
  parameters: [
    { name: 'text', description: 'The text to translate', required: true, type: 'string', example: '"Hello world"' },
    { name: 'language', description: 'Target language code or name (e.g., "es", "Spanish", "fr")', required: true, type: 'string', example: '"es"' },
  ],
  isAsync: true,
}

const AI_CLASSIFY: AIFunctionInfo = {
  name: 'AI.CLASSIFY',
  description: 'Classifies text into one of the provided labels',
  abstract: 'AI multi-class classification',
  category: 'AI',
  syntax: 'AI.CLASSIFY(text, labels)',
  parameters: [
    { name: 'text', description: 'The text to classify', required: true, type: 'string', example: '"The server is down and users cannot login"' },
    { name: 'labels', description: 'Comma-separated list of possible labels', required: true, type: 'string', example: '"bug,feature,question"' },
  ],
  isAsync: true,
}

const AI_TAG: AIFunctionInfo = {
  name: 'AI.TAG',
  description: 'Generates relevant tags for the given text',
  abstract: 'AI auto-tagging',
  category: 'AI/Text',
  syntax: 'AI.TAG(text, [max_tags])',
  parameters: [
    { name: 'text', description: 'The text to tag', required: true, type: 'string', example: '"Monthly gym membership payment"' },
    { name: 'max_tags', description: 'Maximum number of tags (default: 3)', required: false, type: 'number', example: '5' },
  ],
  isAsync: true,
}

const AI_EXPLAIN: AIFunctionInfo = {
  name: 'AI.EXPLAIN',
  description: 'Provides a plain-English explanation of a value, formula, or transaction',
  abstract: 'AI explanation generator',
  category: 'AI',
  syntax: 'AI.EXPLAIN(value)',
  parameters: [
    { name: 'value', description: 'The value or text to explain', required: true, type: 'any', example: '"=VLOOKUP(A1,B:C,2,FALSE)"' },
  ],
  isAsync: true,
}

const AI_PREDICT: AIFunctionInfo = {
  name: 'AI.PREDICT',
  description: 'Predicts the next value based on a range of historical data',
  abstract: 'AI-powered value prediction',
  category: 'AI/Analysis',
  syntax: 'AI.PREDICT(range, [periods])',
  parameters: [
    { name: 'range', description: 'Historical values to base prediction on', required: true, type: 'range', example: 'B2:B12' },
    { name: 'periods', description: 'Number of periods ahead to predict (default: 1)', required: false, type: 'number', example: '3' },
  ],
  isAsync: true,
}

const AI_SCORE: AIFunctionInfo = {
  name: 'AI.SCORE',
  description: 'Scores a value from 0 to 100 based on specified criteria',
  abstract: 'AI scoring/rating',
  category: 'AI/Analysis',
  syntax: 'AI.SCORE(value, criteria)',
  parameters: [
    { name: 'value', description: 'The value to score', required: true, type: 'any', example: '"Premium plan, 24/7 support, unlimited storage"' },
    { name: 'criteria', description: 'What to score against (e.g., "value for money", "urgency", "risk")', required: true, type: 'string', example: '"value for money"' },
  ],
  isAsync: true,
}

// ─── Executor Implementations ──────────────────────────────────────────────────

const categorizeExecutor: AsyncAIFunctionExecutor = async (...args) => {
  const text = String(args[0] ?? '')
  const categories = args[1] ? String(args[1]) : undefined
  if (!text.trim()) return ''
  return await callAIFunction('AI.CATEGORIZE', { input: text, categories })
}

const sentimentExecutor: AsyncAIFunctionExecutor = async (...args) => {
  const text = String(args[0] ?? '')
  if (!text.trim()) return ''
  return await callAIFunction('AI.SENTIMENT', { input: text })
}

const summarizeExecutor: AsyncAIFunctionExecutor = async (...args) => {
  // args[0] can be a 2D array (range) or a string
  let text: string
  if (Array.isArray(args[0])) {
    const flat = (args[0] as (string | number | boolean | null)[][])
      .flat()
      .filter((v) => v !== null && v !== '')
      .map(String)
    text = flat.join('; ')
  } else {
    text = String(args[0] ?? '')
  }
  const maxWords = args[1] ? Number(args[1]) : 50
  if (!text.trim()) return ''
  return await callAIFunction('AI.SUMMARIZE', { input: text, maxWords })
}

const extractExecutor: AsyncAIFunctionExecutor = async (...args) => {
  const text = String(args[0] ?? '')
  const field = String(args[1] ?? 'date')
  if (!text.trim()) return ''
  return await callAIFunction('AI.EXTRACT', { input: text, field })
}

const translateExecutor: AsyncAIFunctionExecutor = async (...args) => {
  const text = String(args[0] ?? '')
  const language = String(args[1] ?? 'en')
  if (!text.trim()) return ''
  return await callAIFunction('AI.TRANSLATE', { input: text, language })
}

const classifyExecutor: AsyncAIFunctionExecutor = async (...args) => {
  const text = String(args[0] ?? '')
  const labels = String(args[1] ?? '')
  if (!text.trim() || !labels.trim()) return ''
  return await callAIFunction('AI.CLASSIFY', { input: text, labels })
}

const tagExecutor: AsyncAIFunctionExecutor = async (...args) => {
  const text = String(args[0] ?? '')
  const maxTags = args[1] ? Number(args[1]) : 3
  if (!text.trim()) return ''
  return await callAIFunction('AI.TAG', { input: text, maxTags })
}

const explainExecutor: AsyncAIFunctionExecutor = async (...args) => {
  const value = String(args[0] ?? '')
  if (!value.trim()) return ''
  return await callAIFunction('AI.EXPLAIN', { input: value })
}

const predictExecutor: AsyncAIFunctionExecutor = async (...args) => {
  let values: number[]
  if (Array.isArray(args[0])) {
    values = (args[0] as (string | number | boolean | null)[][])
      .flat()
      .map(Number)
      .filter((n) => !isNaN(n))
  } else {
    values = [Number(args[0])].filter((n) => !isNaN(n))
  }
  const periods = args[1] ? Number(args[1]) : 1

  // Simple local linear regression fallback for numeric prediction
  if (values.length < 2) return '#NEED_DATA'

  // Try server first
  const result = await callAIFunction('AI.PREDICT', { values, periods })
  if (result !== null) return result

  // Local fallback: simple linear extrapolation
  const n = values.length
  const sumX = (n * (n - 1)) / 2
  const sumY = values.reduce((a, b) => a + b, 0)
  const sumXY = values.reduce((sum, y, i) => sum + i * y, 0)
  const sumX2 = (n * (n - 1) * (2 * n - 1)) / 6
  const slope = (n * sumXY - sumX * sumY) / (n * sumX2 - sumX * sumX)
  const intercept = (sumY - slope * sumX) / n
  const prediction = slope * (n - 1 + periods) + intercept
  return Math.round(prediction * 100) / 100
}

const scoreExecutor: AsyncAIFunctionExecutor = async (...args) => {
  const value = String(args[0] ?? '')
  const criteria = String(args[1] ?? '')
  if (!value.trim() || !criteria.trim()) return ''
  return await callAIFunction('AI.SCORE', { input: value, criteria })
}

// ─── Registration ──────────────────────────────────────────────────────────────

/**
 * Register all built-in AI functions into the registry.
 * Returns a dispose function that unregisters everything.
 */
export function registerBuiltinAIFunctions(
  registry: AIFunctionRegistry,
): () => void {
  const disposers = [
    registry.registerAsyncFunction(AI_CATEGORIZE, categorizeExecutor),
    registry.registerAsyncFunction(AI_SENTIMENT, sentimentExecutor),
    registry.registerAsyncFunction(AI_SUMMARIZE, summarizeExecutor),
    registry.registerAsyncFunction(AI_EXTRACT, extractExecutor),
    registry.registerAsyncFunction(AI_TRANSLATE, translateExecutor),
    registry.registerAsyncFunction(AI_CLASSIFY, classifyExecutor),
    registry.registerAsyncFunction(AI_TAG, tagExecutor),
    registry.registerAsyncFunction(AI_EXPLAIN, explainExecutor),
    registry.registerAsyncFunction(AI_PREDICT, predictExecutor),
    registry.registerAsyncFunction(AI_SCORE, scoreExecutor),
  ]

  return () => {
    disposers.forEach((dispose) => dispose())
  }
}

/** Get all AI function infos formatted for the autocomplete component */
export function getAIFunctionList(
  registry: AIFunctionRegistry,
): Array<{
  name: string
  description: string
  category: string
  syntax: string
}> {
  return registry.getAllFunctions().map((info) => ({
    name: info.name,
    description: info.abstract,
    category: info.category,
    syntax: info.syntax,
  }))
}
